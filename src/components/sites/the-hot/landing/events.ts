import type { HomeEvent } from "@/components/sites/the-hot/home/events";

export function upcomingEvents(events: readonly HomeEvent[], now: number): HomeEvent[] {
  return events.flatMap((event) => {
    if (event.timing.kind !== "scheduled") return [];
    const start = Date.parse(event.timing.startsAt);
    const end = Date.parse(event.timing.endsAt ?? event.timing.startsAt);
    return Number.isFinite(start) && end >= now ? [{ event, start }] : [];
  }).sort((a, b) => a.start - b.start).map(({ event }) => event);
}
