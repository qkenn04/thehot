import { homeEvents } from "@/components/sites/the-hot/home/content";
import type { HomeEvent } from "@/components/sites/the-hot/home/events";
import type { ParsedEvent } from "./schema";
import { vietnamDay } from "./parse";
import { readArchiveMonth } from "./archive-store";
import { withoutContactFooter } from "./caption";
import { getEventsDataDir } from "./config";
import { readEvents } from "./store";

function toHomeEvent(event: ParsedEvent): HomeEvent {
  const captionBody = withoutContactFooter(event.captionBody);
  return {
    id: event.id,
    title: event.title,
    ...(captionBody && { captionBody }),
    poster: `/api/event-image/${event.imageFile}`,
    posterAlt: `Poster ${event.title}`,
    tags: [],
    sourceHref: event.sourceUrl,
    timing: {
      kind: "scheduled",
      startsAt: event.startsAt,
      dateOnly: event.dateOnly,
      ...(event.dateOnly && { endsAt: new Date(Date.parse(event.startsAt) + 24 * 60 * 60 * 1000).toISOString() }),
    },
  };
}

export async function getEvents(): Promise<HomeEvent[]> {
  const posts = await readEvents();
  const scraped = [...new Map(posts.map((post) => [post.id, post])).values()];
  const months = new Set([
    ...scraped.map((post) => post.startsAt.slice(0, 7)),
    ...homeEvents.flatMap((event) =>
      event.timing.kind === "scheduled" ? [event.timing.startsAt.slice(0, 7)] : [],
    ),
  ]);
  const archive = await Promise.all([...months].map((slug) =>
    readArchiveMonth(getEventsDataDir(), slug).catch(() => undefined),
  ));
  const hidden = new Set(archive.flatMap((file) => file?.events.flatMap((event) =>
    event.hidden ? [event.startsAt.slice(0, 10)] : [],
  ) ?? []));

  const byDay = new Map<string, HomeEvent>();
  for (const post of scraped) {
    const day = post.startsAt.slice(0, 10);
    if (!hidden.has(day) && !byDay.has(day)) byDay.set(day, toHomeEvent(post));
  }

  const manual = homeEvents.flatMap((event) => {
    if (event.timing.kind !== "scheduled") return event;
    const start = Date.parse(event.timing.startsAt);
    if (!Number.isFinite(start)) return event;

    const day = vietnamDay(start);
    if (hidden.has(day)) return [];
    const post = byDay.get(day);
    if (!post) return event;
    byDay.delete(day);

    return {
      ...event,
      poster: post.poster,
      posterAlt: post.posterAlt,
      captionBody: post.captionBody,
      sourceHref: post.sourceHref,
    };
  });

  return [...manual, ...byDay.values()];
}
