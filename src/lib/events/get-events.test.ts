import { mkdtemp, rm, writeFile } from "node:fs/promises";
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
  startsAt: "2026-12-19T00:00:00+07:00",
  dateOnly: true,
  imageFile: "dgzdgtzzgnn.jpg",
  sourceUrl: "https://www.instagram.com/p/DgzDgtzzgnn/",
};

const eventDay = Date.parse("2026-12-19T16:30:00+07:00");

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
    expect(homeEventsJsonLd(events, eventDay)).toContain('"startDate":"2026-12-19","endDate":"2026-12-19"');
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
        endsAt: "2026-12-19T17:00:00.000Z",
      },
    });
  });

  it("uses a stored Instagram caption in JSON-LD without populating the visible description", async () => {
    await writeEvents([{ ...post, captionBody: "Nhạc sống tối nay." }]);

    const events = await getEvents();
    expect(events.at(-1)?.description).toBeUndefined();
    expect(homeEventsJsonLd(events, eventDay)).toContain('"description":"Nhạc sống tối nay.","url":"https://thehot.vn/#events"');
  });

  it("keeps the latest duplicate ID and prefers the post over the manual event by local day and title", async () => {
    await writeEvents([post, {
      ...post,
      title: "HOT LIGHTS, HOT NIGHTS",
      startsAt: "2026-12-19T20:00:00+07:00",
      dateOnly: false,
    }]);

    const events = await getEvents();
    expect(events.map((event) => event.id)).toEqual([
      ...homeEvents.filter((event) => event.id !== "hot-lights-hot-nights").map((event) => event.id),
      post.id,
    ]);
    expect(events.at(-1)?.timing).toEqual({
      kind: "scheduled",
      startsAt: "2026-12-19T20:00:00+07:00",
      dateOnly: false,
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
