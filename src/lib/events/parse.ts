import type { ParsedEvent, RawPost } from "./schema";

const dateToken = /(?<![\p{L}\p{N}/.,])(\d{1,2})[ \t]?([/.])[ \t]?(\d{1,2})(?:\2(\d{4}|\d{2}))?(?![\p{L}\p{N}/%]|[.,:]\d)/gu;
const eventSignal = /(?<![\p{L}\p{N}])(?:dj|mc|line-?up|performance|special game|party|đêm nhạc|show|dancer|minigame|countdown|halloween|bóng|worldcup|chung kết|sinh nhật|birthday|burning sound)(?![\p{L}\p{N}])/iu;
const excludedCaption = /tạm off|nghỉ 1 ngày|tạm nghỉ|vừa qua|tuyển dụng|recap|nhìn lại|voucher|ngày ly|vừa hạ cánh/iu;
const vagueDay = /tối nay|đêm nay|hôm nay|ngày mai|tối mai|đêm mai/iu;
const weekday = /(?<![\p{L}\p{N}])(?:(?:thứ|t)\s?([2-7]|hai|ba|tư|năm|sáu|bảy)|chủ nhật|cn)\s*(?:tuần )?này/iu;
const weekdayNames = ["hai", "ba", "tư", "năm", "sáu", "bảy"];

export function needsEventReview(caption: string): boolean {
  const normalized = caption.normalize("NFKC");
  return eventSignal.test(normalized) && !excludedCaption.test(normalized) && vagueDay.test(normalized);
}
const dateLine = /^Ngày:[ \t]*\d{2}\/\d{2}\/\d{4}(?:[ \t]+([01]\d|2[0-3]):([0-5]\d))?[ \t]*$/iu;
const dayMs = 86_400_000;

function hasDottedDateContext(before: string, after: string): boolean {
  return /(?:📅|🗓️?|\|)\s*$/u.test(before) ||
    /(?:^|[^\p{L}])(?:ngày|tối(?: nay)?|đêm(?: nay)?)\s*:?\s*$/iu.test(before) ||
    /^\s*(?:này\b|\(\s*mùng\b)/iu.test(after) ||
    (/^[^\p{L}\p{N}]*$/u.test(before) && /^\s*[-–—]\s*\p{L}/u.test(after));
}

export function vietnamDay(timestamp: number): string {
  return new Date(timestamp + 7 * 3_600_000).toISOString().slice(0, 10);
}

export function parseEventPost(post: RawPost): ParsedEvent | null {
  const postedAt = Date.parse(post.postedAt);
  if (!Number.isFinite(postedAt)) return null;
  const postedDay = vietnamDay(postedAt);
  const posted = Date.parse(postedDay);
  const postedYear = Number(postedDay.slice(0, 4));

  const normalized = post.caption.normalize("NFKC");
  if (excludedCaption.test(normalized)) return null;
  const hasSignal = eventSignal.test(normalized);
  const [titleLine, ...lines] = normalized.split(/\r?\n/);
  const title = titleLine.replace(/^[^\p{L}\p{N}]+/u, "").trim();
  if (!title || title.length > 120 || dateLine.test(titleLine.trim()) || titleLine.trim().startsWith("#")) return null;

  const captionBody = lines.filter((line) => !dateLine.test(line) && !/^#sukien\s*$/iu.test(line)).join("\n").trim();

  function eventOn(date: string, hour?: string, minute?: string): ParsedEvent {
    return {
      id: post.code,
      title,
      ...(captionBody && { captionBody }),
      startsAt: `${date}T${hour ?? "00"}:${minute ?? "00"}:00+07:00`,
      dateOnly: hour === undefined,
      imageFile: post.imageFile,
      sourceUrl: `https://www.instagram.com/p/${post.code}/`,
    };
  }

  for (const match of normalized.matchAll(dateToken)) {
    const [token, day, separator, month, year] = match;
    const lineStart = normalized.lastIndexOf("\n", match.index - 1) + 1;
    const rawLine = normalized.slice(lineStart).split(/\r?\n/, 1)[0];
    const line = rawLine.trim();
    const explicit = dateLine.exec(line);
    if (/^Ngày:[ \t]*\d{2}\/\d{2}\/\d{4}[ \t]+\d{1,2}:/iu.test(line) && !explicit) continue;
    const legacy = /^\d{2}\/\d{2}(?:\/\d{4})?$/.test(token);
    if (!hasSignal && !explicit && !legacy) continue;
    if (separator === ".") {
      const offset = match.index - lineStart;
      const after = rawLine.slice(offset + token.length);
      if (/^\s*(?:[%₫]|(?:đ|k|vnd)\b)/iu.test(after)) continue;
      if (!year && !hasDottedDateContext(rawLine.slice(0, offset), after)) continue;
    }

    const years = year ? [Number(year) + (year.length === 2 ? 2000 : 0)] : [postedYear, postedYear + 1];
    for (const candidate of years) {
      const date = `${candidate}-${month.padStart(2, "0")}-${day.padStart(2, "0")}`;
      const start = Date.parse(date);
      if (start >= posted && start - posted <= 60 * dayMs && vietnamDay(start) === date) {
        return eventOn(date, explicit?.[1], explicit?.[2]);
      }
    }
  }

  const relative = hasSignal && !/hằng tuần|hàng tuần/iu.test(normalized) && weekday.exec(normalized);
  if (!relative) return null;
  const name = relative[1]?.toLowerCase();
  const target = name ? (Number(name) || weekdayNames.indexOf(name) + 2) - 1 : 0;
  const offset = (target - new Date(posted).getUTCDay() + 7) % 7;
  return eventOn(vietnamDay(posted + offset * dayMs));
}
