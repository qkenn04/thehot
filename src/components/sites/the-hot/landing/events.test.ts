import { describe, expect, it } from "vitest";
import type { HomeEvent } from "@/components/sites/the-hot/home/events";
import { upcomingEvents } from "./events";

const event = (id: string, timing: HomeEvent["timing"]): HomeEvent => ({
  id, title: id, timing, poster: "/poster.jpg", posterAlt: id, tags: [],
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
