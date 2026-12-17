import type { HomeEvent } from "@/components/sites/the-hot/home/events";

export type EventPosterGroup = {
  poster: string;
  posterAlt: string;
  events: [HomeEvent, ...HomeEvent[]];
};

export function upcomingEvents(events: readonly HomeEvent[], now: number): HomeEvent[] {
  return events.flatMap((event) => {
    if (event.timing.kind !== "scheduled") return [];
    const start = Date.parse(event.timing.startsAt);
    const end = Date.parse(event.timing.endsAt ?? event.timing.startsAt);
    return Number.isFinite(start) && end >= now ? [{ event, start }] : [];
  }).sort((a, b) => a.start - b.start).map(({ event }) => event);
}

export function groupEventsByPoster(events: readonly HomeEvent[]): EventPosterGroup[] {
  const groups = new Map<string, EventPosterGroup>();
  for (const event of events) {
    const existing = groups.get(event.poster);
    if (existing) {
      existing.events.push(event);
    } else {
      groups.set(event.poster, {
        poster: event.poster,
        posterAlt: event.posterAlt,
        events: [event],
      });
    }
  }
  return [...groups.values()];
}
