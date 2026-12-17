import type { ParsedEvent, RawPost } from "./schema";

const HASHTAG = /#sukien\b/i;
const DATE_LINE = /^Ngày:\s*(\d{2})\/(\d{2})\/(\d{4})(?:\s+([01]\d|2[0-3]):([0-5]\d))?\s*$/m;

export function parseEventPost(post: RawPost): ParsedEvent | null {
  if (!HASHTAG.test(post.caption)) return null;
  const match = DATE_LINE.exec(post.caption);
  if (!match) return null;

  const [, day, month, year, hour, minute] = match;
  const date = new Date(Date.UTC(Number(year), Number(month) - 1, Number(day)));
  if (date.getUTCDate() !== Number(day) || date.getUTCMonth() !== Number(month) - 1) return null;

  const [titleLine] = post.caption.split("\n", 1);
  if (match.index === 0 || titleLine.trim().toLowerCase() === "#sukien") return null;

  const title = titleLine.replace(/^[^\p{L}\p{N}]+/u, "").trim();
  if (!title || title.length > 120) return null;

  const captionBody = post.caption.slice(match.index + match[0].length)
    .replaceAll(new RegExp(HASHTAG, "gi"), "")
    .trim();

  return {
    id: post.code,
    title,
    ...(captionBody && { captionBody }),
    startsAt: `${year}-${month}-${day}T${hour ?? "00"}:${minute ?? "00"}:00+07:00`,
    dateOnly: hour === undefined,
    imageFile: post.imageFile,
    sourceUrl: `https://www.instagram.com/p/${post.code}/`,
  };
}
