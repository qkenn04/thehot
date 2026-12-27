import { site } from "@/components/sites/nokto/site";
import type { Locale } from "@/i18n/routing";

function eventMonthSubject(titles: readonly string[], locale: Locale): string {
  const nights = [...new Set(titles)];
  const more = nights.length - 3;
  if (more > 0) {
    const named = nights.slice(0, 3).join(", ");
    return locale === "en" ? `${named} and ${more} more ${more === 1 ? "night" : "nights"}` : `${named} và ${more} đêm khác`;
  }
  if (nights.length === 0) return locale === "en" ? "Events" : "Các sự kiện";
  return new Intl.ListFormat(locale === "en" ? "en-GB" : "vi-VN").format(nights);
}

export function eventMonthDescription(label: string, titles: readonly string[], locale: Locale): string {
  const subject = eventMonthSubject(titles, locale);
  return locale === "en"
    ? `${subject} at ${site.name} Da Lat in ${label}.`
    : `${subject} tại ${site.name} ${site.location} trong ${label.toLowerCase()}.`;
}
