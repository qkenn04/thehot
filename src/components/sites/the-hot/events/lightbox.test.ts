import { describe, expect, it } from "vitest";
import type { HomeEvent } from "../home/events";
import { findLightboxEventIndex, selectLightboxEvents, toEventLightboxImage } from "./lightbox";

const sharedPoster = "/sites/the-hot-beer-garden/images/events-2026-12.jpg";

const sampleEvents: HomeEvent[] = [
  {
    id: "oh-hot-christmas",
    title: "Oh Hot! It's Christmas It's Time",
    subtitle: "Performance Pia House",
    poster: sharedPoster,
    posterAlt: "December poster",
    tags: [],
    timing: { kind: "scheduled", dateOnly: true, startsAt: "2026-12-24T00:00:00+07:00" },
  },
  {
    id: "sax-y-night",
    title: "Sax-y Night",
    subtitle: "Biểu diễn Saxophone",
    poster: sharedPoster,
    posterAlt: "December poster",
    tags: [],
    timing: { kind: "scheduled", dateOnly: true, startsAt: "2026-12-26T00:00:00+07:00" },
  },
  {
    id: "the-hot-countdown",
    title: "The Hot Countdown",
    subtitle: "Performance Pia House",
    poster: sharedPoster,
    posterAlt: "December poster",
    tags: [],
    timing: { kind: "scheduled", dateOnly: true, startsAt: "2026-12-31T00:00:00+07:00" },
  },
  {
    id: "broken-event",
    title: "Broken Poster Event",
    poster: "/broken.jpg",
    posterAlt: "Broken",
    tags: [],
    timing: { kind: "scheduled", dateOnly: true, startsAt: "2026-12-05T00:00:00+07:00" },
  },
];

describe("event lightbox helpers", () => {
  it("keeps one entry per event even when multiple events share the same poster", () => {
    const visible = selectLightboxEvents(sampleEvents, { "/broken.jpg": true });
    expect(visible.map((event) => event.id)).toEqual([
      "oh-hot-christmas",
      "sax-y-night",
      "the-hot-countdown",
    ]);
  });

  it("matches the active index by event id rather than poster path", () => {
    const visible = selectLightboxEvents(sampleEvents, {});
    expect(findLightboxEventIndex(visible, sampleEvents[1])).toBe(1);
    expect(findLightboxEventIndex(visible, sampleEvents[2])).toBe(2);
    expect(findLightboxEventIndex(visible, null)).toBeNull();
    expect(findLightboxEventIndex(visible, { id: "missing" })).toBeNull();
  });

  it("builds lightbox metadata with the event's own title and localized date", () => {
    const viImage = toEventLightboxImage(sampleEvents[1], "vi");
    expect(viImage).toEqual({
      src: sharedPoster,
      alt: "December poster",
      title: "Sax-y Night",
      meta: "26/12",
      caption: "Biểu diễn Saxophone",
    });

    const enImage = toEventLightboxImage(sampleEvents[0], "en");
    expect(enImage).toEqual({
      src: sharedPoster,
      alt: "December poster",
      title: "Oh Hot! It's Christmas It's Time",
      meta: "24 Dec",
      caption: "Performance Pia House",
    });
  });
});
