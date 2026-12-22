import type { ParsedEvent, RawPost } from "./schema";

const dateToken = /(?<![\p{L}\p{N}/])(\d{2})\/(\d{2})(?:\/(\d{4}))?(?![\p{L}\p{N}/])/gu;
const dateLine = /^Ngày:[ \t]*\d{2}\/\d{2}\/\d{4}(?:[ \t]+([01]\d|2[0-3]):([0-5]\d))?[ \t]*$/iu;
const dayMs = 86_400_000;

export function vietnamDay(timestamp: number): string {
  return new Date(timestamp + 7 * 3_600_000).toISOString().slice(0, 10);
}

export function parseEventPost(post: RawPost): ParsedEvent | null {
  const postedAt = Date.parse(post.postedAt);
  if (!Number.isFinite(postedAt)) return null;
  const postedDay = vietnamDay(postedAt);
  const posted = Date.parse(postedDay);
  const postedYear = Number(postedDay.slice(0, 4));

  const [titleLine, ...lines] = post.caption.split(/\r?\n/);
  const title = titleLine.replace(/^[^\p{L}\p{N}]+/u, "").trim();
  if (!title || title.length > 120 || dateLine.test(titleLine.trim()) || titleLine.trim().startsWith("#")) return null;

  const captionBody = lines.filter((line) => !dateLine.test(line) && !/^#sukien\s*$/iu.test(line)).join("\n").trim();

  for (const match of post.caption.matchAll(dateToken)) {
    const [, day, month, year] = match;
    const lineStart = post.caption.lastIndexOf("\n", match.index - 1) + 1;
    const line = post.caption.slice(lineStart).split(/\r?\n/, 1)[0].trim();
    const explicit = dateLine.exec(line);
    if (/^Ngày:[ \t]*\d{2}\/\d{2}\/\d{4}[ \t]+\d{1,2}:/iu.test(line) && !explicit) continue;

    const dates = (year ? [Number(year)] : [postedYear, postedYear + 1]).map((candidate) => `${candidate}-${month}-${day}`);
    const date = dates.find((candidate) => {
      const start = Date.parse(candidate);
      return start >= posted && start - posted <= 60 * dayMs && vietnamDay(start) === candidate;
    });
    if (!date) continue;

    return {
      id: post.code,
      title,
      ...(captionBody && { captionBody }),
      startsAt: `${date}T${explicit?.[1] ?? "00"}:${explicit?.[2] ?? "00"}:00+07:00`,
      dateOnly: explicit?.[1] === undefined,
      imageFile: post.imageFile,
      sourceUrl: `https://www.instagram.com/p/${post.code}/`,
    };
  }

  return null;
}
