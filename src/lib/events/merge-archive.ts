import type { ArchiveEvent, ArchiveMonthFile, ParsedEvent } from "./schema.ts";

export function mergeArchive(
  stored: ReadonlyMap<string, ArchiveMonthFile>,
  newestFirst: readonly ParsedEvent[],
  today: string,
  updatedAt: string,
): Map<string, ArchiveMonthFile> {
  const original = [...stored.values()].flatMap((month) => month.events);
  const byDay = new Map(original.map((event) => [event.startsAt.slice(0, 10), event]));
  const ids = new Set(original.map((event) => event.id));
  const changes = new Map<string, ArchiveMonthFile>();
  const seenDays = new Set<string>();

  for (const post of newestFirst) {
    const day = post.startsAt.slice(0, 10);
    if (seenDays.has(day)) continue;
    seenDays.add(day);
    const existing = byDay.get(day);
    if (existing && day < today) continue;
    if (!existing && (ids.has(post.id) || original.some((event) =>
      event.endsAt && event.startsAt.slice(0, 10) < day &&
      Date.parse(event.endsAt) > Date.parse(`${day}T00:00:00+07:00`),
    ))) continue;
    if (existing && existing.captionBody === post.captionBody && existing.imageFile === post.imageFile &&
      existing.sourceUrl === post.sourceUrl) continue;

    const event: ArchiveEvent = existing ? {
      ...existing,
      captionBody: post.captionBody,
      imageFile: post.imageFile,
      sourceUrl: post.sourceUrl,
    } : post;
    const slug = day.slice(0, 7);
    const events = changes.get(slug)?.events ?? stored.get(slug)?.events ?? [];
    changes.set(slug, {
      updatedAt,
      events: [...events.filter((item) => item !== existing), event].sort((a, b) => a.startsAt.localeCompare(b.startsAt)),
    });
    ids.add(event.id);
  }

  return changes;
}
