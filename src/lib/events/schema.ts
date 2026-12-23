import { z } from "zod";

export const postCodePattern = /^[a-zA-Z0-9_-]{6,20}$/;
export const eventImagePattern = /^[a-z0-9_-]{6,64}\.jpg$/;
const instagramPostOrigin = "https://www.instagram.com/p/";

export type RawPost = { code: string; caption: string; postedAt: string; imageFile: string };

const eventSchema = z.strictObject({
  id: z.string().regex(postCodePattern),
  title: z.string().min(1).max(120),
  captionBody: z.string().trim().min(1).optional(),
  startsAt: z.iso.datetime({ offset: true }).endsWith("+07:00"),
  dateOnly: z.boolean(),
  imageFile: z.string().regex(eventImagePattern),
  sourceUrl: z.url().startsWith(instagramPostOrigin),
}).refine((event) => !event.dateOnly || event.startsAt.slice(11).split("+")[0].split(":").every((part) => Number(part) === 0));

export type ParsedEvent = z.infer<typeof eventSchema>;

export const eventsFileSchema = z.strictObject({
  fetchedAt: z.iso.datetime(),
  events: z.array(eventSchema).max(50),
});

export const archiveYearPattern = /^\d{4}$/;
export const archiveMonthPattern = /^(?:0[1-9]|1[0-2])$/;
export const archiveSlugPattern = /^\d{4}-(?:0[1-9]|1[0-2])$/;
export const archiveImagePattern = /^[a-z0-9_-]{6,20}-[a-f0-9]{16}\.jpg$/;

const archiveEventSchema = eventSchema.safeExtend({
  id: z.string().regex(/^[a-zA-Z0-9_-]{6,120}$/),
  imageFile: z.string().regex(archiveImagePattern),
  subtitle: z.string().trim().min(1).optional(),
  endsAt: z.iso.datetime({ offset: true }).optional(),
  hidden: z.literal(true).optional(),
}).refine((event) => !event.endsAt || Date.parse(event.endsAt) > Date.parse(event.startsAt));

export const archiveMonthSchema = z.strictObject({
  updatedAt: z.iso.datetime(),
  events: z.array(archiveEventSchema).max(31),
}).refine(({ events }) =>
  new Set(events.map((event) => event.id)).size === events.length &&
  new Set(events.map((event) => event.startsAt.slice(0, 10))).size === events.length,
);

export type ArchiveMonthFile = z.infer<typeof archiveMonthSchema>;
export type ArchiveEvent = z.infer<typeof archiveEventSchema>;

export function parseArchiveMonth(input: unknown, slug: string): ArchiveMonthFile {
  return archiveMonthSchema.refine(({ events }) =>
    events.every((event) => event.startsAt.slice(0, 7) === slug),
  ).parse(input);
}
