import { readFileSync } from "node:fs";
import { join } from "node:path";
import { z } from "zod";
import { hotImage } from "../../nokto/site";

const covers = [
  { slug: "dinner-with-friends-dalat", file: "space.jpg" },
  { slug: "dalat-beer-guide", file: "night.jpg" },
  { slug: "dalat-group-dining-combos", file: "friends.jpg" },
] as const;

export type PostSlug = (typeof covers)[number]["slug"];
export const postSlugs = covers.map(({ slug }) => slug);

const partySize = z.number().int().positive();
const frontMatterSchema = z.object({
  title: z.string().min(1),
  description: z.string().min(1),
  people: z.union([z.tuple([partySize]), z.tuple([partySize, partySize])]),
  perPerson: z.number().int().positive(),
  published: z.iso.date(),
  updated: z.iso.date(),
});

export function getPost(slug: PostSlug) {
  const raw = readFileSync(join(process.cwd(), "src", "content", "blog", `${slug}.md`), "utf8");
  const [, frontMatter, body] = /^---\r?\n([\s\S]*?)\r?\n---\r?\n([\s\S]+)$/.exec(raw) ?? [];
  if (!frontMatter || !body?.trim()) throw new Error(`Missing front matter or body in ${slug}.md`);

  const fields = frontMatter.trim().split(/\r?\n/).map((line) => {
    const separator = line.indexOf(":");
    return [line.slice(0, separator), JSON.parse(line.slice(separator + 1))];
  });

  const cover = covers.find((cover) => cover.slug === slug);
  if (!cover) throw new Error(`Missing cover for ${slug}`);

  return {
    ...frontMatterSchema.parse(Object.fromEntries(fields)),
    slug,
    href: `/blog/${slug}` as const,
    image: hotImage(cover.file),
    body: body.trimStart(),
  };
}

export type BlogArticle = ReturnType<typeof getPost>;
