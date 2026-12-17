import { homeEvents } from "@/components/sites/the-hot/home/content";
import type { HomeEvent } from "@/components/sites/the-hot/home/events";
import type { ParsedEvent } from "./schema";
import { readEvents } from "./store";

const localDay = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Ho_Chi_Minh", dateStyle: "short" });

function eventKey(title: string, start: number): string {
  return `${localDay.format(start)}:${title.trim().normalize("NFC").toLocaleLowerCase("vi-VN")}`;
}

function toHomeEvent(event: ParsedEvent): HomeEvent {
  return {
    id: event.id,
    title: event.title,
    ...(event.captionBody && { captionBody: event.captionBody }),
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
  const scrapedKeys = new Set(scraped.map((post) => eventKey(post.title, Date.parse(post.startsAt))));

  const manual = homeEvents.filter((event) => {
    if (event.timing.kind !== "scheduled") return true;
    const start = Date.parse(event.timing.startsAt);
    return !Number.isFinite(start) || !scrapedKeys.has(eventKey(event.title, start));
  });

  return [...manual, ...scraped.map(toHomeEvent)];
}
