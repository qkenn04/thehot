import type { Locale } from "@/i18n/routing";
import type { EventsIndexEvent } from "@/lib/events/archive";
import { getEventDate } from "../home/events";
import type { LightboxImage } from "../home/ImageLightbox";

export function selectLightboxEvents<T extends { poster: string }>(
  events: readonly T[],
  brokenPosters: Readonly<Record<string, boolean>>,
): T[] {
  return events.filter((event) => !brokenPosters[event.poster]);
}

export function findLightboxEventIndex<T extends { id: string }>(
  events: readonly T[],
  selected: Pick<T, "id"> | null,
): number | null {
  if (!selected) return null;
  const index = events.findIndex((event) => event.id === selected.id);
  return index >= 0 ? index : null;
}

export function toEventLightboxImage(
  event: EventsIndexEvent & { illustrative?: boolean },
  locale: Locale,
  sampleLabel?: string,
): LightboxImage {
  const subtitle = event.subtitle?.trim();
  const caption =
    [event.illustrative ? sampleLabel : "", subtitle].filter(Boolean).join(" · ") || undefined;
  const date = getEventDate({ ...event, tags: [] }, locale);
  return {
    src: event.poster,
    alt: event.posterAlt,
    title: event.title,
    meta: date.label,
    caption,
  };
}
