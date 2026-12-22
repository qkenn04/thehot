import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { expect, it } from "vitest";
import { recordEmptyStreak } from "./empty-streak.ts";

it("alerts on the seventh consecutive Vietnam day and resets after a gap or an event", async () => {
  const dir = await mkdtemp(join(tmpdir(), "thehot-empty-"));
  try {
    const file = join(dir, "streak");
    const first = Date.parse("2026-12-17T18:00:00+07:00");
    const day = 86_400_000;
    for (let offset = 0; offset < 6; offset++) {
      expect(await recordEmptyStreak(file, 0, first + offset * day)).toBe(false);
    }
    expect(await recordEmptyStreak(file, 0, first + 5 * day)).toBe(false);
    expect(await recordEmptyStreak(file, 0, first + 6 * day)).toBe(true);
    expect(await recordEmptyStreak(file, 0, first + 8 * day)).toBe(false);
    expect(await recordEmptyStreak(file, 1, first + 8 * day)).toBe(false);
    expect(await recordEmptyStreak(file, 0, first + 9 * day)).toBe(false);
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});
