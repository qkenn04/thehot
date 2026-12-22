import { createHash } from "node:crypto";
import { mkdir, rename, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { getEventsDataDir } from "../../src/lib/events/config.ts";
import { parseEventPost } from "../../src/lib/events/parse.ts";
import { eventsFileSchema, type ParsedEvent } from "../../src/lib/events/schema.ts";
import { recordEmptyStreak } from "./empty-streak.ts";
import { fixturePosts, InstagramReadError, login, scrapePosts } from "./scrape.ts";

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
  let phase = "reading captions";
  let status = "ok";

  try {
    const imagesDir = join(dir, "images");
    await mkdir(imagesDir, { recursive: true });

    for await (const post of fixtureDir ? fixturePosts(fixtureDir, signal) : scrapePosts(signal)) {
      signal.throwIfAborted();
      postsRead++;
      const event = parseEventPost({ ...post, imageFile: `${post.code.toLowerCase()}.jpg` });
      if (!event) continue;

      phase = "saving image";
      const image = await post.loadImage();
      if (image.length < 4 || image[0] !== 0xff || image[1] !== 0xd8) throw new Error("Invalid JPEG");
      const hash = createHash("sha256").update(post.code).update(image).digest("hex").slice(0, 16);
      const imageFile = `${post.code.toLowerCase()}-${hash}.jpg`;
      const tempImage = join(imagesDir, ".poster.tmp");
      await writeFile(tempImage, image, { signal });
      signal.throwIfAborted();
      await rename(tempImage, join(imagesDir, imageFile));
      events.set(event.id, { ...event, imageFile });
      phase = "reading captions";
    }

    if (!postsRead) throw new Error("No posts read");

    const streakFile = process.env.EVENTS_EMPTY_STREAK_FILE;
    if (!fixtureDir && streakFile && await recordEmptyStreak(streakFile, events.size, Date.now())) {
      throw new InstagramReadError("Đã đọc Instagram nhưng 7 ngày liên tiếp không nhận được sự kiện");
    }

    phase = "publishing events";
    const snapshot = eventsFileSchema.parse({ fetchedAt: new Date().toISOString(), events: [...events.values()] });
    const tempFile = join(dir, "events.json.tmp");
    await writeFile(tempFile, JSON.stringify(snapshot), { signal });
    signal.throwIfAborted();
    await rename(tempFile, join(dir, "events.json"));
  } catch (error) {
    status = error instanceof InstagramReadError ? error.message : signal.aborted ? "timeout" : `failed while ${phase}`;
  }

  const durationMs = Math.round(performance.now() - started);
  const summary = `[events-worker] status=${JSON.stringify(status)} postsRead=${postsRead} events=${events.size} durationMs=${durationMs}`;
  if (status === "ok") {
    console.info(summary);
    return 0;
  }
  console.error(summary);
  return 1;
}

process.exitCode = await update(dataDir);
