import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { homeEvents } from "@/components/sites/the-hot/home/content";
import { homeEventsJsonLd } from "@/seo/structured-data";
import { getEvents } from "./get-events";
import type { ParsedEvent } from "./schema";

const post: ParsedEvent = {
  id: "DgzDgtzzgnn",
  title: "Chương trình mới",
  startsAt: "2026-12-18T00:00:00+07:00",
  dateOnly: true,
  imageFile: "dgzdgtzzgnn.jpg",
  sourceUrl: "https://www.instagram.com/p/DgzDgtzzgnn/",
};

const eventDay = Date.parse("2026-12-18T16:30:00+07:00");

let dataDir: string;

beforeEach(async () => {
  dataDir = await mkdtemp(join(tmpdir(), "thehot-events-"));
  vi.stubEnv("EVENTS_DATA_DIR", dataDir);
  vi.spyOn(console, "warn").mockImplementation(() => {});
});

afterEach(async () => {
  vi.restoreAllMocks();
  vi.unstubAllEnvs();
  await rm(dataDir, { force: true, recursive: true });
});

function writeEvents(events: ParsedEvent[]) {
  return writeFile(join(dataDir, "events.json"), JSON.stringify({
    fetchedAt: "2026-12-17T08:00:00.000Z",
    events,
  }));
}

describe("getEvents", () => {
  it("merges a new post with the manual list and converts its date-only timing", async () => {
    await writeEvents([post]);

    const events = await getEvents();
    expect(events.slice(0, -1)).toEqual(homeEvents);
    expect(homeEventsJsonLd(events, eventDay)).toContain('"startDate":"2026-12-18","endDate":"2026-12-18"');
    expect(events.at(-1)).toEqual({
      id: post.id,
      title: post.title,
      poster: "/api/event-image/dgzdgtzzgnn.jpg",
      posterAlt: "Poster Chương trình mới",
      tags: [],
      sourceHref: post.sourceUrl,
      timing: {
        kind: "scheduled",
        startsAt: post.startsAt,
        dateOnly: true,
        endsAt: "2026-12-18T17:00:00.000Z",
      },
    });
  });

  it("uses a stored Instagram caption in JSON-LD without populating the visible description", async () => {
    await writeEvents([{ ...post, captionBody: "Nhạc sống tối nay." }]);

    const events = await getEvents();
    expect(events.at(-1)?.description).toBeUndefined();
    expect(homeEventsJsonLd(events, eventDay)).toContain('"description":"Nhạc sống tối nay.","url":"https://thehot.vn/#events"');
  });

  it("keeps manual details and uses the latest duplicate post’s media on the same Vietnam day", async () => {
    await writeEvents([post, {
      ...post,
      title: "Tên Instagram khác tên nhập tay",
      startsAt: "2026-12-19T00:00:00+07:00",
      captionBody: "Nhạc sống tối nay.",
    }, {
      ...post,
      id: "OtherPost1",
      startsAt: "2026-12-19T12:00:00+07:00",
      dateOnly: false,
    }]);

    const events = await getEvents();
    const manual = homeEvents.find((event) => event.id === "hot-lights-hot-nights");
    expect(events.map((event) => event.id)).toEqual(homeEvents.map((event) => event.id));
    expect(events.find((event) => event.id === manual?.id)).toEqual({
      ...manual,
      poster: "/api/event-image/dgzdgtzzgnn.jpg",
      posterAlt: "Poster Tên Instagram khác tên nhập tay",
      captionBody: "Nhạc sống tối nay.",
      sourceHref: post.sourceUrl,
    });
  });

  it("keeps events with the same title on another Vietnam calendar day", async () => {
    await writeEvents([{ ...post, title: "Hot Lights, Hot Nights", startsAt: "2026-12-20T00:00:00+07:00" }]);
    expect(await getEvents()).toHaveLength(homeEvents.length + 1);
  });

  it.each(["missing config", "missing file", "invalid JSON", "wrong schema"])("falls back on %s", async (scenario) => {
    if (scenario === "missing config") vi.stubEnv("EVENTS_DATA_DIR", undefined);
    if (scenario === "invalid JSON") await writeFile(join(dataDir, "events.json"), "not JSON");
    if (scenario === "wrong schema") await writeFile(join(dataDir, "events.json"), '{"events":[]}');

    expect(await getEvents()).toEqual(homeEvents);
    expect(console.warn).toHaveBeenCalledTimes(1);
  });
});

it("hides a scraped day using its archive month while leaving the snapshot intact", async () => {
  const january = { ...post, startsAt: "2027-01-10T00:00:00+07:00" };
  await writeEvents([january]);
  const month = join(dataDir, "archive", "2027", "01");
  await mkdir(month, { recursive: true });
  const file = join(month, "events.json");
  await writeFile(file, JSON.stringify({
    updatedAt: "2027-01-01T00:00:00Z",
    events: [{ ...january, imageFile: "dgzdgtzzgnn-0123456789abcdef.jpg", hidden: true }],
  }));
  expect(await getEvents()).toEqual(homeEvents);
  await writeFile(file, "{");
  expect(await getEvents()).toHaveLength(homeEvents.length + 1);
});
