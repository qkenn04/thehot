import { localizeHomeEvent } from "@/components/sites/the-hot/home/content";
import { getEventStatus, type EventStatus, type HomeEvent } from "@/components/sites/the-hot/home/events";
import type { Locale } from "@/i18n/routing";
import archiveSample from "./archive-sample.json";

export type ArchiveMonth = {
  slug: string;
  events: HomeEvent[];
  coverPoster: string;
  coverPosterAlt: string;
  previousSlug: string | null;
  nextSlug: string | null;
};

type RawArchiveMonth = {
  slug: string;
  events: HomeEvent[];
};

const rawMonths = (archiveSample as { months: RawArchiveMonth[] }).months
  .slice()
  .sort((a, b) => b.slug.localeCompare(a.slug));

const months: ArchiveMonth[] = rawMonths.map((entry, index) => {
  const leadEvent = entry.events.at(-1) ?? entry.events[0];
  return {
    slug: entry.slug,
    events: entry.events,
    coverPoster: leadEvent?.poster ?? "/sites/the-hot-beer-garden/images/events-2026-12.jpg",
    coverPosterAlt: leadEvent?.posterAlt ?? entry.slug,
    previousSlug: rawMonths[index + 1]?.slug ?? null,
    nextSlug: rawMonths[index - 1]?.slug ?? null,
  };
});

export function getArchiveMonths(): readonly ArchiveMonth[] {
  return months;
}

export function getArchiveMonth(slug: string): ArchiveMonth | undefined {
  return months.find((month) => month.slug === slug);
}

export function localizeArchiveMonth(month: ArchiveMonth, locale: Locale): ArchiveMonth {
  const localizedEvents = month.events.map((event) => localizeHomeEvent(event, locale));
  const leadEvent = localizedEvents.at(-1) ?? localizedEvents[0];
  return {
    ...month,
    events: localizedEvents,
    coverPosterAlt: leadEvent?.posterAlt ?? month.coverPosterAlt,
  };
}

export function formatArchiveMonthLabel(slug: string, locale: Locale): string {
  const match = /^(\d{4})-(\d{2})$/.exec(slug);
  if (!match) return slug;
  const year = Number(match[1]);
  const month = Number(match[2]);
  if (locale === "en") {
    return new Intl.DateTimeFormat("en-US", {
      month: "long",
      year: "numeric",
      timeZone: "UTC",
    }).format(new Date(Date.UTC(year, month - 1, 1)));
  }
  return `Tháng ${month}/${year}`;
}

export function getArchiveMonthStatus(events: readonly HomeEvent[], now: number): EventStatus | null {
  const statuses = events
    .map((event) => getEventStatus(event, now))
    .filter((status): status is EventStatus => status !== null);
  if (statuses.length === 0) return null;
  if (statuses.includes("live")) return "live";
  if (statuses.includes("upcoming")) return "upcoming";
  return "past";
}

export type EventsIndexEvent = Pick<
  HomeEvent,
  "id" | "title" | "subtitle" | "poster" | "posterAlt" | "timing"
>;

export type EventsIndexMonth = {
  slug: string;
  events: EventsIndexEvent[];
};

export type EventsIndexPastMonth = {
  slug: string;
  pastEvents: EventsIndexEvent[];
};

export type EventsIndexGrouping = {
  upcoming: EventsIndexEvent[];
  pastMonths: EventsIndexPastMonth[];
};

export function getEventsIndexMonths(locale: Locale): EventsIndexMonth[] {
  return months.map((month) => {
    const localized = localizeArchiveMonth(month, locale);
    return {
      slug: localized.slug,
      events: localized.events.map((event) => ({
        id: event.id,
        title: event.title,
        ...(event.subtitle !== undefined && { subtitle: event.subtitle }),
        poster: event.poster,
        posterAlt: event.posterAlt,
        timing: event.timing,
      })),
    };
  });
}

function getEventStartTimestamp(event: Pick<HomeEvent, "timing">): number {
  if (event.timing.kind !== "scheduled") return 0;
  const parsed = Date.parse(event.timing.startsAt);
  return Number.isFinite(parsed) ? parsed : 0;
}

export function isEventUpcomingOrLive(event: Pick<HomeEvent, "timing">, now: number): boolean {
  const status = getEventStatus(
    { id: "", title: "", poster: "", posterAlt: "", tags: [], timing: event.timing },
    now,
  );
  return status === "upcoming" || status === "live";
}

export function selectEventsIndexGrouping(
  archiveMonths: readonly EventsIndexMonth[],
  now: number,
): EventsIndexGrouping {
  const upcoming: EventsIndexEvent[] = [];
  const pastMonths: EventsIndexPastMonth[] = [];

  for (const month of archiveMonths) {
    const pastEvents: EventsIndexEvent[] = [];
    for (const event of month.events) {
      if (isEventUpcomingOrLive(event, now)) {
        upcoming.push(event);
      } else {
        pastEvents.push(event);
      }
    }
    if (pastEvents.length > 0) {
      pastEvents.sort((a, b) => getEventStartTimestamp(b) - getEventStartTimestamp(a));
      pastMonths.push({ slug: month.slug, pastEvents });
    }
  }

  upcoming.sort((a, b) => getEventStartTimestamp(a) - getEventStartTimestamp(b));

  return { upcoming, pastMonths };
}

export function getArchiveNow(): number {
  return Date.now();
}

export function selectMonthEvents(events: readonly HomeEvent[], now: number): HomeEvent[] {
  const upcoming: HomeEvent[] = [];
  const past: HomeEvent[] = [];

  for (const event of events) {
    if (isEventUpcomingOrLive(event, now)) {
      upcoming.push(event);
    } else {
      past.push(event);
    }
  }

  upcoming.sort((a, b) => getEventStartTimestamp(a) - getEventStartTimestamp(b));
  past.sort((a, b) => getEventStartTimestamp(a) - getEventStartTimestamp(b));

  return [...upcoming, ...past];
}
