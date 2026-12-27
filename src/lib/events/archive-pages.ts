import { homeEvents } from "@/components/sites/the-hot/home/content";
import type { HomeEvent } from "@/components/sites/the-hot/home/events";
import type { ArchiveMonth } from "./archive";
import { listArchiveMonths, readArchive, readArchiveMonth } from "./archive-store";
import { withoutContactFooter } from "./caption";
import { getEventsDataDir } from "./config";
import { vietnamDay } from "./parse";
import { archiveSlugPattern, type ArchiveEvent } from "./schema";

const manual = new Map<string, HomeEvent>();
for (const event of homeEvents) {
  if (event.timing.kind === "scheduled") manual.set(vietnamDay(Date.parse(event.timing.startsAt)), event);
}

function monthSlugs(archived: Iterable<string>) {
  return [...new Set([...archived, ...[...manual.keys()].map((day) => day.slice(0, 7))])].sort().reverse();
}

function visibleEvents(slug: string, stored: readonly ArchiveEvent[]): HomeEvent[] {
  const byDay = new Map<string, HomeEvent>();
  for (const [day, event] of manual) if (day.startsWith(slug)) byDay.set(day, event);

  for (const event of stored) {
    const day = event.startsAt.slice(0, 10);
    if (event.hidden) {
      byDay.delete(day);
      continue;
    }

    const curated = byDay.get(day);
    const [year, month] = slug.split("-");
    const endsAt = event.endsAt ?? (event.dateOnly
      ? new Date(Date.parse(event.startsAt) + 86_400_000).toISOString()
      : undefined);
    const title = curated?.title ?? event.title;
    byDay.set(day, {
      ...curated,
      id: event.id,
      title,
      subtitle: event.subtitle ?? curated?.subtitle,
      captionBody: withoutContactFooter(event.captionBody) ?? curated?.captionBody,
      poster: `/api/event-image/${year}/${month}/${event.imageFile}`,
      posterAlt: `Poster ${title}`,
      tags: curated?.tags ?? [],
      sourceHref: event.sourceUrl,
      timing: { kind: "scheduled", startsAt: event.startsAt, dateOnly: event.dateOnly, endsAt },
    });
  }
  return [...byDay].sort(([a], [b]) => a.localeCompare(b)).map(([, event]) => event);
}

function toMonth(slug: string, events: HomeEvent[], previousSlug: string | null = null, nextSlug: string | null = null): ArchiveMonth | undefined {
  const lead = events.at(-1);
  if (lead) return { slug, events, coverPoster: lead.poster, coverPosterAlt: lead.posterAlt, previousSlug, nextSlug };
}

export async function getArchiveMonths(): Promise<ArchiveMonth[]> {
  const archive = await readArchive(getEventsDataDir());
  return monthSlugs(archive.keys()).flatMap((slug) => {
    const month = toMonth(slug, visibleEvents(slug, archive.get(slug)?.events ?? []));
    return month ? [month] : [];
  });
}

export async function getArchiveMonth(slug: string, navigation = false): Promise<ArchiveMonth | undefined> {
  if (!archiveSlugPattern.test(slug)) return;
  const root = getEventsDataDir();
  const file = await readArchiveMonth(root, slug);
  const events = visibleEvents(slug, file?.events ?? []);
  if (!events.length) return;
  if (!navigation) return toMonth(slug, events);

  const slugs = monthSlugs(await listArchiveMonths(root));
  async function nearest(candidates: string[]) {
    for (const neighbor of candidates) {
      try {
        const candidate = await readArchiveMonth(root, neighbor);
        if (visibleEvents(neighbor, candidate?.events ?? []).length) return neighbor;
      } catch {
        continue;
      }
    }
    return null;
  }
  const [previousSlug, nextSlug] = await Promise.all([
    nearest(slugs.filter((neighbor) => neighbor < slug)),
    nearest(slugs.filter((neighbor) => neighbor > slug).reverse()),
  ]);
  return toMonth(slug, events, previousSlug, nextSlug);
}

export async function getArchiveSitemapMonths() {
  const archive = await readArchive(getEventsDataDir());
  return [...archive].flatMap(([slug, file]) =>
    file.events.length && visibleEvents(slug, file.events).length ? [{ slug, updatedAt: file.updatedAt }] : [],
  );
}
