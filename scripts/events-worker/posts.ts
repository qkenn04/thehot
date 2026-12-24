import { readdir, readFile, rm } from "node:fs/promises";
import { join } from "node:path";
import { z } from "zod";
import { isMissingFile } from "../../src/lib/events/archive-store.ts";
import { parseEventPost } from "../../src/lib/events/parse.ts";
import { postCodePattern } from "../../src/lib/events/schema.ts";
import { writeAtomic } from "./archive-files.ts";

const postSchema = z.strictObject({
  code: z.string().regex(postCodePattern),
  caption: z.string(),
  postedAt: z.iso.datetime({ offset: true }),
});
const postsSchema = z.array(postSchema).refine((posts) => new Set(posts.map(({ code }) => code)).size === posts.length);

type StoredPost = z.infer<typeof postSchema>;
export type CaptionedPost = StoredPost & { loadImage: () => Promise<Buffer> };

export function isJpeg(image: Uint8Array): boolean {
  return image.length >= 4 && image[0] === 0xff && image[1] === 0xd8;
}

export async function readStoredPosts(root: string) {
  try {
    const posts = postsSchema.parse(JSON.parse(await readFile(join(root, "posts.json"), "utf8")));
    return new Map(posts.map((post) => [post.code, post]));
  } catch (error) {
    if (isMissingFile(error)) return new Map<string, StoredPost>();
    throw error;
  }
}

export async function readPoster(path: string, signal: AbortSignal): Promise<Buffer | null> {
  try {
    const image = await readFile(path, { signal });
    return isJpeg(image) ? image : null;
  } catch (error) {
    if (isMissingFile(error)) return null;
    throw error;
  }
}

export async function* readPosts(
  root: string,
  codes: Iterable<string>,
  stored: Map<string, StoredPost>,
  open: (code: string) => Promise<CaptionedPost>,
  archivePoster: (code: string) => Promise<Buffer | null | undefined>,
  signal: AbortSignal,
): AsyncGenerator<CaptionedPost> {
  const folder = join(root, "posts");
  const keep = new Set(codes);
  const save = () => writeAtomic(join(root, "posts.json"), JSON.stringify([...stored.values()], null, 2) + "\n", signal);
  const isEvent = (post: StoredPost) => parseEventPost({ ...post, imageFile: `${post.code.toLowerCase()}.jpg` });
  for (const code of keep) {
    signal.throwIfAborted();
    const path = join(folder, `${code}.jpg`);
    const cached = stored.get(code);
    const archived = await archivePoster(code);
    const cachedEvent = cached && isEvent(cached);
    if (cached) {
      const image = archived ?? (cachedEvent ? await readPoster(path, signal) : null);
      if (image || !cachedEvent) {
        yield {
          ...cached,
          loadImage: async () => {
            if (!image) throw new Error(`Missing poster for ${code}`);
            return image;
          },
        };
        continue;
      }
    }

    const fresh = await open(code);
    const post = postSchema.parse({ code, caption: fresh.caption, postedAt: fresh.postedAt });
    let image = archived;
    if (isEvent(post) && !image) {
      const downloaded = await fresh.loadImage();
      if (!isJpeg(downloaded)) throw new Error("Invalid JPEG");
      await writeAtomic(path, downloaded, signal);
      image = downloaded;
    }
    stored.set(code, post);
    await save();
    yield { ...post, loadImage: image ? async () => image : fresh.loadImage };
  }

  const before = stored.size;
  for (const code of stored.keys()) if (!keep.has(code)) stored.delete(code);
  if (stored.size !== before) await save();
  const files = await readdir(folder).catch((error: unknown) => {
    if (isMissingFile(error)) return [];
    throw error;
  });
  for (const file of files) {
    const code = file.slice(0, -4);
    if (file.endsWith(".jpg") && postCodePattern.test(code) && !keep.has(code)) {
      await rm(join(folder, file), { force: true });
    }
  }
}
