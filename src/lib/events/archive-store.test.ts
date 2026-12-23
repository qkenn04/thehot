import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { expect, it } from "vitest";
import { readArchiveMonth } from "./archive-store";

it("distinguishes missing months from corrupt or misplaced data", async () => {
  const root = await mkdtemp(join(tmpdir(), "thehot-archive-"));
  try {
    const dir = join(root, "archive", "2026", "12");
    const file = join(dir, "events.json");
    expect(await readArchiveMonth(root, "2026-12")).toBeUndefined();
    expect(await readArchiveMonth(root, "../..")).toBeUndefined();
    await mkdir(dir, { recursive: true });
    await writeFile(file, "{");
    await expect(readArchiveMonth(root, "2026-12")).rejects.toThrow(SyntaxError);
    await writeFile(file, JSON.stringify({
      updatedAt: "2026-12-23T00:00:00Z",
      events: [{
        id: "hoties-mua-hoi",
        title: "Hoties mùa hội",
        startsAt: "2027-01-05T00:00:00+07:00",
        dateOnly: true,
        imageFile: "post-code-0123456789abcdef.jpg",
        sourceUrl: "https://www.instagram.com/p/PostCode/",
      }],
    }));
    await expect(readArchiveMonth(root, "2026-12")).rejects.toThrow();
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});
