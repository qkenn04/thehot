import { readFile, rename, rm, writeFile } from "node:fs/promises";
import { vietnamDay } from "../../src/lib/events/parse.ts";

export async function recordEmptyStreak(file: string, events: number, now: number): Promise<boolean> {
  if (events) {
    await rm(file, { force: true });
    return false;
  }

  const today = vietnamDay(now);
  const yesterday = vietnamDay(now - 86_400_000);
  const previous = await readFile(file, "utf8").catch((error: NodeJS.ErrnoException) => {
    if (error.code !== "ENOENT") throw error;
    return "";
  });
  const [lastDay, count] = previous.trim().split(" ");
  const streak = lastDay === today ? Number(count) : lastDay === yesterday ? Number(count) + 1 : 1;
  const temp = `${file}.tmp`;
  await writeFile(temp, `${today} ${streak}\n`, { mode: 0o600 });
  await rename(temp, file);
  return streak >= 7;
}
