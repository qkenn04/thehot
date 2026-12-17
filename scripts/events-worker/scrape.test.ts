import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { parseEventPost } from "../../src/lib/events/parse.ts";
import { fixturePosts } from "./scrape.ts";

async function readTitles(dir: string) {
  const titles: Record<string, string | null> = {};
  for await (const post of fixturePosts(dir, new AbortController().signal)) {
    const event = parseEventPost({ ...post, imageFile: `${post.code.toLowerCase()}.jpg` });
    titles[post.code] = event?.title ?? null;
  }
  return titles;
}

describe("Instagram fixture captions", () => {
  it("uses the first content line of two public Instagram captions", async () => {
    const dir = fileURLToPath(new URL("./fixtures/", import.meta.url));
    expect(await readTitles(dir)).toEqual({
      DgzDgtzzgnn: "BIỆT ĐỘI SIÊU HOT – ĐẠI TIỆC BÙNG NỔ TẠI THE HOT! 🔥",
      DgmzpZoTEGS: "THÁNG 12 NÀY, THE HOT CÓ HẸN VỚI HOTIES!",
    });
  });

  it("keeps an unprefixed title and skips captions with only metadata", async () => {
    const dir = await mkdtemp(join(tmpdir(), "thehot-captions-"));
    try {
      await Promise.all([
        writeFile(join(dir, "withtitle.txt"), "🔥 Đêm nhạc Đà Lạt\nNgày: 19/12/2026 20:00\n#sukien"),
        writeFile(join(dir, "withtag.txt"), "thehot.dalat\n\n#sukien"),
        writeFile(join(dir, "withdate.txt"), "thehot.dalat\n\nNgày: 19/12/2026 20:00\n#sukien"),
        writeFile(join(dir, "tagfirst.txt"), "thehot.dalat\n\n#sukien\nNgày: 19/12/2026 20:00"),
      ]);
      expect(await readTitles(dir)).toEqual({
        withtitle: "Đêm nhạc Đà Lạt",
        withtag: null,
        withdate: null,
        tagfirst: null,
      });
    } finally {
      await rm(dir, { recursive: true, force: true });
    }
  });
});
