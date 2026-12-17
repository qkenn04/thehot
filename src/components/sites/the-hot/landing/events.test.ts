import { describe, expect, it } from "vitest";
import type { HomeEvent } from "@/components/sites/the-hot/home/events";
import { groupEventsByPoster, upcomingEvents } from "./events";

const event = (
  id: string,
  timing: HomeEvent["timing"],
  poster = "/poster.jpg",
  posterAlt = `Poster ${id}`,
): HomeEvent => ({
  id, title: id, timing, poster, posterAlt, tags: [],
});

describe("upcomingEvents", () => {
  const allDay = event("all-day", {
    kind: "scheduled", dateOnly: true, startsAt: "2026-12-19T00:00:00+07:00", endsAt: "2026-12-20T00:00:00+07:00",
  });
  const past = event("past", { kind: "scheduled", startsAt: "2026-12-19T19:00:00+07:00" });
  const next = event("next", { kind: "scheduled", startsAt: "2026-12-20T19:00:00+07:00" });
  const announcement = event("announcement", { kind: "announcement", dateLabel: "Sắp công bố" });

  it("sorts scheduled events and keeps the all-day event visible until its end", () => {
    const events = [next, allDay, past, announcement];
    expect(upcomingEvents(events, Date.parse("2026-12-19T23:59:59+07:00"))).toEqual([allDay, next]);
    expect(upcomingEvents(events, Date.parse("2026-12-20T00:00:00+07:00"))).toEqual([allDay, next]);
    expect(upcomingEvents(events, Date.parse("2026-12-20T00:00:01+07:00"))).toEqual([next]);
  });

  it("keeps a start-only event through its start time", () => {
    expect(upcomingEvents([past], Date.parse("2026-12-19T19:00:00+07:00"))).toEqual([past]);
    expect(upcomingEvents([past], Date.parse("2026-12-19T19:00:01+07:00"))).toEqual([]);
  });
});

describe("groupEventsByPoster", () => {
  const timing: HomeEvent["timing"] = { kind: "scheduled", startsAt: "2026-12-20T19:00:00+07:00" };
  const sharedA1 = event("shared-1", timing, "/shared.jpg", "Lịch sự kiện chung");
  const uniqueB = event("unique-1", timing, "/unique-b.jpg", "Poster riêng B");
  const sharedA2 = event("shared-2", timing, "/shared.jpg", "Lịch sự kiện chung");
  const uniqueC = event("unique-2", timing, "/unique-c.jpg", "Poster riêng C");

  it("groups events sharing a poster once while keeping unique poster cards", () => {
    expect(groupEventsByPoster([sharedA1, uniqueB, sharedA2, uniqueC])).toEqual([
      {
        poster: "/shared.jpg",
        posterAlt: "Lịch sự kiện chung",
        events: [sharedA1, sharedA2],
      },
      {
        poster: "/unique-b.jpg",
        posterAlt: "Poster riêng B",
        events: [uniqueB],
      },
      {
        poster: "/unique-c.jpg",
        posterAlt: "Poster riêng C",
        events: [uniqueC],
      },
    ]);
  });

  it("returns an empty array when there are no events", () => {
    expect(groupEventsByPoster([])).toEqual([]);
  });
});
