import { execFile } from "node:child_process";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { promisify } from "node:util";
import { z } from "zod";
import { isMissingFile } from "../../src/lib/events/archive-store.ts";
import { postCodePattern } from "../../src/lib/events/schema.ts";
import { writeAtomic } from "./archive-files.ts";

const reviewSchema = z.array(z.strictObject({
  code: z.string().regex(postCodePattern),
  link: z.url(),
  postedDay: z.iso.date(),
  firstLine: z.string(),
}));

export type ReviewItem = z.infer<typeof reviewSchema>[number];

export async function readReview(root: string): Promise<ReviewItem[]> {
  try {
    return reviewSchema.parse(JSON.parse(await readFile(join(root, "review.json"), "utf8")));
  } catch (error) {
    if (isMissingFile(error)) return [];
    throw error;
  }
}

export async function updateReview(root: string, stored: ReviewItem[], items: ReviewItem[], signal: AbortSignal) {
  if (!items.length) return 0;
  const byCode = new Map(stored.map((item) => [item.code, item]));
  const before = byCode.size;
  for (const item of items) if (!byCode.has(item.code)) byCode.set(item.code, item);
  const added = byCode.size - before;
  if (added) await writeAtomic(join(root, "review.json"), JSON.stringify([...byCode.values()], null, 2) + "\n", signal);
  return added;
}

export async function notifyEvents(added: number, review: number) {
  if (!added && !review) return;
  try {
    await promisify(execFile)("notify-send", ["Sự kiện The Hot", `${added} sự kiện đã lưu, ${review} bài cần xem`], { timeout: 5000 });
  } catch {
    console.warn("[events-worker] Could not send desktop notification");
  }
}
