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
