import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { expect, it, vi } from "vitest";
import { getArchiveMonth, getArchiveMonths, getArchiveSitemapMonths } from "./archive-pages";

it("opens dates from the manual calendar and includes their month in navigation", async () => {
  const root = await mkdtemp(join(tmpdir(), "thehot-archive-pages-"));
  vi.stubEnv("EVENTS_DATA_DIR", root);
  try {
    const january = join(root, "archive", "2027", "01");
    await mkdir(january, { recursive: true });
    await writeFile(join(january, "events.json"), JSON.stringify({
      updatedAt: "2027-01-01T00:00:00Z",
      events: [{
        id: "firstnight", title: "Đêm nhạc", startsAt: "2027-01-10T00:00:00+07:00", dateOnly: true,
        imageFile: "firstnight-0123456789abcdef.jpg", sourceUrl: "https://www.instagram.com/p/firstnight/",
      }],
    }));
    const months = await getArchiveMonths();
    expect(months.map(({ slug }) => slug)).toEqual(["2027-01", "2026-12"]);
    expect((await getArchiveMonth("2026-12", true))?.events).toEqual(months[1].events);
    expect((await getArchiveMonth("2026-12", true))?.nextSlug).toBe("2027-01");
    expect((await getArchiveMonth("2027-01", true))?.previousSlug).toBe("2026-12");
    expect(await getArchiveMonth("2026-11", true)).toBeUndefined();
    expect(await getArchiveSitemapMonths()).toEqual([{ slug: "2027-01", updatedAt: "2027-01-01T00:00:00Z" }]);
  } finally {
    vi.unstubAllEnvs();
    await rm(root, { recursive: true, force: true });
  }
});
