import { createHash } from "node:crypto";
import { mkdir, readFile } from "node:fs/promises";
import { join } from "node:path";
import { getEventsDataDir } from "../../src/lib/events/config.ts";
import { needsEventReview, parseEventPost, vietnamDay } from "../../src/lib/events/parse.ts";
import { eventsFileSchema, parseArchiveMonth, type ParsedEvent } from "../../src/lib/events/schema.ts";
import { isJpeg, readPoster, readStoredPosts } from "./posts.ts";
import { recordEmptyStreak } from "./empty-streak.ts";
import { fixturePosts, InstagramReadError, login, scrapePosts } from "./scrape.ts";

import { archiveMonthDir, isMissingFile, readArchive } from "../../src/lib/events/archive-store.ts";
import { mergeArchive } from "../../src/lib/events/merge-archive.ts";
import { backupArchive, writeAtomic } from "./archive-files.ts";
import { notifyEvents, readReview, updateReview, type ReviewItem } from "./review.ts";

if (process.argv.includes("--login")) {
  try {
    await login();
  } catch {
    console.error("[events-worker] Không mở được Chrome để đăng nhập Instagram");
    process.exit(1);
  }
  process.exit(0);
}

const dataDir = getEventsDataDir();
if (!dataDir) {
  console.error("[events-worker] EVENTS_DATA_DIR is missing");
  process.exit(1);
}

const fixtureDir = process.env.EVENTS_FIXTURE_DIR?.trim();

async function update(dir: string) {
  const started = performance.now();
  const signal = AbortSignal.timeout(180_000);
  const events = new Map<string, ParsedEvent>();
  let postsRead = 0;
  let postsOpened = 0;
  let phase = "reading captions";
  let status = "ok";

  try {
    const root = process.env.EVENTS_STAGING_DIR?.trim() || dir;
    const now = new Date((fixtureDir && process.env.EVENTS_FIXTURE_NOW) || Date.now()).toISOString();
    const today = vietnamDay(Date.parse(now));
    phase = "validating archive";
    const stored = await readArchive(root);
    phase = "validating review";
    const storedReview = await readReview(root);
    phase = "validating posts";
    const storedPosts = fixtureDir ? new Map() : await readStoredPosts(root);
    const saved = [...stored.values()].flatMap((month) => month.events);
    const byCode = new Map(saved.map((event) => [event.sourceUrl.split("/").filter(Boolean).at(-1), event]));
    const hidden = new Set(saved.filter((event) => event.hidden).map((event) => event.startsAt.slice(0, 10)));
    const candidates: { event: ParsedEvent; postedAt: number; loadImage: () => Promise<Uint8Array> }[] = [];
    const review: ReviewItem[] = [];

    const archivedImages = new Map<string, Buffer | null>();
    async function findArchivePoster(code: string) {
      const cached = byCode.get(code);
      if (!cached) return undefined;
      if (archivedImages.has(code)) return archivedImages.get(code);
      const path = join(archiveMonthDir(root, cached.startsAt.slice(0, 7)), "images", cached.imageFile);
      const image = await readPoster(path, signal);
      archivedImages.set(code, image);
      return image;
    }

    phase = "reading captions";
    const posts = fixtureDir
      ? fixturePosts(fixtureDir, signal)
      : scrapePosts(signal, root, storedPosts, findArchivePoster, () => { postsOpened++; });
    for await (const post of posts) {
      signal.throwIfAborted();
      postsRead++;
      const event = parseEventPost({ ...post, imageFile: `${post.code.toLowerCase()}.jpg` });
      if (event) {
        candidates.push({ event, postedAt: Date.parse(post.postedAt), loadImage: post.loadImage });
      } else if (needsEventReview(post.caption)) {
        review.push({
          code: post.code,
          link: `https://www.instagram.com/p/${post.code}/`,
          postedDay: vietnamDay(Date.parse(post.postedAt)),
          firstLine: post.caption.normalize("NFKC").split(/\r?\n/, 1)[0],
        });
      }
    }
    if (!postsRead) throw new Error("No posts read");

    phase = "saving images";
    const imagesDir = join(dir, "images");
    await mkdir(imagesDir, { recursive: true });
    const posters = new Map<string, Uint8Array>();
    const repairs = new Map<string, Uint8Array>();
    const postedAtById = new Map<string, number>();
    for (const { event, postedAt, loadImage } of candidates) {
      postedAtById.set(event.id, postedAt);
      const cached = byCode.get(event.id);
      const cachedPath = cached && join(archiveMonthDir(root, cached.startsAt.slice(0, 7)), "images", cached.imageFile);
      let image: Uint8Array | undefined;
      let imageFile = cached?.imageFile;
      if (cachedPath && !fixtureDir) {
        image = archivedImages.get(event.id) ?? undefined;
      } else if (cachedPath) {
        try {
          image = await readFile(cachedPath, { signal });
        } catch (error) {
          if (!isMissingFile(error)) throw error;
        }
      }
      if (!image || !imageFile) {
        image = await loadImage();
        const hash = createHash("sha256").update(event.id).update(image).digest("hex").slice(0, 16);
        imageFile = `${event.id.toLowerCase()}-${hash}.jpg`;
        if (cached && cachedPath) {
          if (imageFile === cached.imageFile) repairs.set(cachedPath, image);
          else if (cached.startsAt.slice(0, 10) < today) {
            console.warn(`[events-worker] Missing archived poster for ${event.id}: downloaded bytes differ`);
          }
        }
      }
      if (!isJpeg(image)) throw new Error("Invalid JPEG");
      posters.set(imageFile, image);
      events.set(event.id, { ...event, imageFile });
    }

    const streakFile = process.env.EVENTS_EMPTY_STREAK_FILE;
    if (!fixtureDir && streakFile && await recordEmptyStreak(streakFile, events.size, Date.now())) {
      throw new InstagramReadError("Đã đọc Instagram nhưng 7 ngày liên tiếp không nhận được sự kiện");
    }

    phase = "publishing events";
    const newestFirst = [...events.values()].sort((a, b) =>
      (postedAtById.get(b.id) ?? 0) - (postedAtById.get(a.id) ?? 0),
    );
    const snapshot = eventsFileSchema.parse({
      fetchedAt: now,
      events: newestFirst.filter((event) => !hidden.has(event.startsAt.slice(0, 10))),
    });
    const changes = mergeArchive(stored, newestFirst, today, now);
    const publish = [...changes].map(([slug, file]) => [slug, parseArchiveMonth(file, slug)] as const);
    if (publish.length || repairs.size) await backupArchive(root, today, stored.keys());
    for (const [path, image] of repairs) await writeAtomic(path, image, signal);
    for (const [slug, file] of publish) {
      const folder = archiveMonthDir(root, slug);
      const previous = new Set(stored.get(slug)?.events.map((event) => event.imageFile));
      for (const event of file.events) {
        const image = posters.get(event.imageFile);
        if (image && !previous.has(event.imageFile)) await writeAtomic(join(folder, "images", event.imageFile), image, signal);
      }
      await writeAtomic(join(folder, "events.json"), JSON.stringify(file, null, 2) + "\n", signal);
    }
    for (const event of snapshot.events) {
      const image = posters.get(event.imageFile);
      if (image) await writeAtomic(join(imagesDir, event.imageFile), image, signal);
    }
    await writeAtomic(join(dir, "events.json"), JSON.stringify(snapshot), signal);
    const toReview = await updateReview(root, storedReview, review, signal);
    const added = publish.reduce((count, [slug, file]) => count + file.events.length - (stored.get(slug)?.events.length ?? 0), 0);
    await notifyEvents(added, toReview);
  } catch (error) {
    const message = (error instanceof Error ? error.message : String(error)).split(/\r?\n/, 1)[0];
    status = error instanceof InstagramReadError ? message : signal.aborted ? `timeout while ${phase}` : `failed while ${phase}: ${message}`;
  }

  const durationMs = Math.round(performance.now() - started);
  const summary = `[events-worker] status=${JSON.stringify(status)} postsRead=${postsRead} postsOpened=${postsOpened} events=${events.size} durationMs=${durationMs}`;
  if (status === "ok") {
    console.info(summary);
    return 0;
  }
  console.error(summary);
  return 1;
}

process.exitCode = await update(dataDir);
