import en from "../../../../../messages/en.json";
export type EventStatus = "upcoming" | "live" | "past";
export type EventFilter = "all" | EventStatus;
export type EventTiming =
  | { kind: "scheduled"; startsAt: string; endsAt?: string; dateOnly?: boolean }
  | { kind: "announcement"; dateLabel: string };

export type HomeEvent = {
  id: string;
  title: string;
  subtitle?: string;
  description?: string;
  captionBody?: string;
  poster: string;
  posterAlt: string;
  tags: string[];
  timing: EventTiming;
  sourceHref?: string;
  illustrative?: boolean;
  performers?: readonly string[];
};

export const eventStatusLabels: Record<EventStatus, string> = {
  upcoming: "Sắp diễn ra",
  live: "Đang diễn ra",
  past: "Đã diễn ra",
};

/** Schedules use explicit UTC offsets, independent of the visitor's time zone. */
export function getEventStatus(event: HomeEvent, now: number): EventStatus | null {
  if (event.timing.kind !== "scheduled") return null;
  const start = Date.parse(event.timing.startsAt);
  if (!Number.isFinite(start)) return null;
  if (!event.timing.endsAt) {
    if (now < start) return "upcoming";
    const date = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Ho_Chi_Minh" });
    return date.format(now) !== date.format(start) ? "past" : null;
  }
  const end = Date.parse(event.timing.endsAt);
  if (!Number.isFinite(start) || !Number.isFinite(end) || end <= start) return null;
  if (now < start) return "upcoming";
  if (now < end) return event.timing.dateOnly ? null : "live";
  return "past";
}

export function getEventDate(event: HomeEvent, locale = "vi") {
  if (event.timing.kind === "announcement") return { label: event.timing.dateLabel, year: null };
  const date = new Date(event.timing.startsAt);
  if (!Number.isFinite(date.getTime())) return { label: locale === "en" ? en.home.events.dateUnknown : "\u2014", year: null };
  const options = { timeZone: "Asia/Ho_Chi_Minh" };
  const parts = new Intl.DateTimeFormat("vi-VN", { ...options, day: "2-digit", month: "2-digit" }).formatToParts(date);
  const day = parts.find(part => part.type === "day")?.value;
  const month = parts.find(part => part.type === "month")?.value;
  return {
    label: locale === "en" ? new Intl.DateTimeFormat("en-GB", { ...options, day: "numeric", month: "short" }).format(date) : `${day}/${month}`,
    year: new Intl.DateTimeFormat("vi-VN", { ...options, year: "numeric" }).format(date),
  };
}

export function getEventTimeRange(event: HomeEvent, locale = "vi"): string | null {
  if (event.timing.kind !== "scheduled" || event.timing.dateOnly) return null;
  const start = new Date(event.timing.startsAt);
  if (!event.timing.endsAt) {
    if (!Number.isFinite(start.getTime())) return null;
    const time = new Intl.DateTimeFormat("vi-VN", { timeZone: "Asia/Ho_Chi_Minh", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).format(start);
    return locale === "en" ? en.home.events.timeFrom.replace("{time}", time) : `Từ ${time}`;
  }
  const end = new Date(event.timing.endsAt);
  if (!Number.isFinite(start.getTime()) || !Number.isFinite(end.getTime())) return null;
  const timeZone = "Asia/Ho_Chi_Minh";
  const hours = new Intl.DateTimeFormat("vi-VN", { timeZone, hour: "2-digit", minute: "2-digit", hourCycle: "h23" });
  const day = new Intl.DateTimeFormat("en-CA", { timeZone, year: "numeric", month: "2-digit", day: "2-digit" });
  const overnight = day.format(start) !== day.format(end);
  const nextDay = locale === "en" ? en.home.events.timeOvernight : "(hôm sau)";
  return `${hours.format(start)} – ${hours.format(end)}${overnight ? ` ${nextDay}` : ""}`;
}

export function currentEventMinute(): number {
  return Math.floor(Date.now() / 60_000) * 60_000;
}

export function filterEvents(events: HomeEvent[], filter: EventFilter, now: number | null) {
  return events
    .filter(event => filter === "all" || (now !== null && getEventStatus(event, now) === filter))
    .toSorted((a, b) => {
      if (a.timing.kind !== "scheduled") return b.timing.kind === "scheduled" ? 1 : 0;
      if (b.timing.kind !== "scheduled") return -1;
      if (now === null) return 0;
      const aPast = getEventStatus(a, now) === "past";
      const bPast = getEventStatus(b, now) === "past";
      if (aPast !== bPast) return aPast ? 1 : -1;
      const delta = Date.parse(a.timing.startsAt) - Date.parse(b.timing.startsAt);
      return aPast ? -delta : delta;
    });
}

export function orderEventsByDate(events: HomeEvent[]) {
  const startOf = (event: HomeEvent) => {
    const start = event.timing.kind === "scheduled" ? Date.parse(event.timing.startsAt) : Number.NaN;
    return Number.isFinite(start) ? start : Number.MAX_SAFE_INTEGER;
  };
  return events.toSorted((a, b) => startOf(a) - startOf(b));
}

export function isEventOn(event: HomeEvent, now: number) {
  const status = getEventStatus(event, now);
  if (status) return status === "live";
  if (event.timing.kind !== "scheduled") return false;
  const start = Date.parse(event.timing.startsAt);
  const end = event.timing.endsAt ? Date.parse(event.timing.endsAt) : Number.POSITIVE_INFINITY;
  return now >= start && now < end;
}

export function pickDefaultEvent(events: HomeEvent[], now: number | null): HomeEvent | undefined {
  const ordered = orderEventsByDate(events);
  if (now === null) return ordered[0];
  return ordered.find(event => isEventOn(event, now))
    ?? ordered.find(event => getEventStatus(event, now) === "upcoming")
    ?? ordered.findLast(event => getEventStatus(event, now) === "past")
    ?? ordered[0];
}
