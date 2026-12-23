import en from "../../messages/en.json";
import type { Locale } from "@/i18n/routing";
import { isLocalizedPage, localizedPages, localizedPath } from "./alternates";
import type { BlogArticle } from "@/components/sites/the-hot/blog/posts";
import { pendingFacts, site } from "@/components/sites/nokto/site";
import { galleryPhotos } from "@/components/sites/the-hot/home/content";
import { getEventStatus, type HomeEvent } from "@/components/sites/the-hot/home/events";
import { homeTitle, pageMeta, type PagePath } from "./page-meta";
import { lastModifiedByPath } from "./sitemap-lastmod";

// schema.org JSON-LD for search engines, read from the same data modules the pages render (no hand-typed values), so
// every value matches the visible text. Facts the owner has not confirmed (pendingFacts in site.ts) are left out.

type JsonLdNode = { [key: string]: unknown };

/** Public origin without trailing slashes, as in src/app/sitemap.ts: "https://thehot.vn". */
const origin = (process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000").replace(/\/+$/, "");
/** The home page's canonical URL: the bare origin, like `<link rel="canonical">` and the sitemap. */
const homeUrl = origin;
const restaurantId = `${origin}/#restaurant`;
const websiteId = `${origin}/#website`;

/** Absolute URL of a root-relative path; `new URL` percent-encodes spaces and non-ASCII characters. */
function absolute(path: string): string {
  return new URL(path, origin).href;
}

const address = {
  "@type": "PostalAddress",
  streetAddress: site.address.street,
  addressLocality: site.address.city,
  addressRegion: site.address.region,
  addressCountry: site.address.country,
};

const geo = { "@type": "GeoCoordinates", latitude: site.geo.latitude, longitude: site.geo.longitude };

function amenity(name: string) {
  return { "@type": "LocationFeatureSpecification", name, value: true };
}

function restaurantNode(locale: Locale): JsonLdNode {
  const { openingHours, priceRange, paymentAccepted, liveMusic } = pendingFacts;
  return {
    "@type": ["Restaurant", "BarOrPub"],
    "@id": restaurantId,
    name: site.name,
    description: locale === "en" ? en.schema.restaurant.description : site.schemaDescription,
    inLanguage: locale,
    url: homeUrl,
    telephone: site.phoneHref.replace(/^tel:/, ""),
    address,
    geo,
    hasMap: site.mapHref,
    logo: absolute(site.logo.src),
    // A few real photos of the venue from the home gallery, then the share card.
    image: [...galleryPhotos.slice(0, 5).map((photo) => absolute(photo.src)), absolute("/opengraph-image.png")],
    servesCuisine: site.cuisine,
    menu: absolute(localizedPath("/menu/list", locale)),
    hasMenu: absolute(localizedPath("/menu/list", locale)),
    acceptsReservations: absolute(localizedPath("/reservation", locale)),
    currenciesAccepted: "VND",
    amenityFeature: [
      ...(locale === "en" ? [en.schema.restaurant.outdoor] : site.amenities),
      ...(liveMusic ? [locale === "en" ? en.schema.restaurant.liveMusic : "Nhạc sống"] : []),
    ].map(amenity),
    sameAs: [site.profiles.instagram, site.profiles.tiktok, site.socialHref, site.profiles.google, site.profiles.tripadvisor],
    // Emitted only once set in site.ts (pendingFacts).
    ...(openingHours && openingHours.length > 0
      ? {
          openingHoursSpecification: openingHours.map(({ days, opens, closes }) => ({
            "@type": "OpeningHoursSpecification",
            dayOfWeek: days.map((day) => `https://schema.org/${day}`),
            opens,
            closes,
          })),
        }
      : {}),
    ...(priceRange ? { priceRange } : {}),
    ...(paymentAccepted ? { paymentAccepted } : {}),
  };
}

function websiteNode(locale: Locale): JsonLdNode {
  return {
    "@type": "WebSite",
    "@id": websiteId,
    name: site.name,
    alternateName: locale === "en" ? Object.values(en.schema.website.alternateName) : site.alternateNames,
    url: homeUrl,
    inLanguage: locale === "en" ? "en" : "vi-VN",
    publisher: { "@id": restaurantId },
  };
}

/** Calendar date ("2026-10-10") of an instant in Đà Lạt. */
function localDate(time: number): string {
  const parts = new Intl.DateTimeFormat("en-US", { timeZone: "Asia/Ho_Chi_Minh", year: "numeric", month: "2-digit", day: "2-digit" }).formatToParts(time);
  const part = (type: Intl.DateTimeFormatPartTypes) => parts.find((item) => item.type === type)?.value;
  return `${part("year")}-${part("month")}-${part("day")}`;
}

const ISO_DATE_TIME = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2}(\.\d+)?)?([+-]\d{2}:\d{2}|Z)$/;

/** ISO 8601 start and end, or null when the event has no valid schedule (same rule as getEventStatus). */
function eventDates(event: HomeEvent): { startDate: string; endDate?: string } | null {
  if (event.timing.kind !== "scheduled") return null;
  const { startsAt, endsAt, dateOnly } = event.timing;
  if (!ISO_DATE_TIME.test(startsAt)) return null;
  const start = Date.parse(startsAt);
  if (!Number.isFinite(start)) return null;
  if (!endsAt) return { startDate: dateOnly ? localDate(start) : startsAt };
  if (!ISO_DATE_TIME.test(endsAt)) return null;
  const end = Date.parse(endsAt);
  if (!Number.isFinite(start) || !Number.isFinite(end) || end <= start) return null;
  if (!dateOnly) return { startDate: startsAt, endDate: endsAt };
  // Only the day is known: dates without an hour. endsAt is the midnight after the last day, so step back into it;
  // a one-day event has the same start and end date, as Google suggests for day-long events.
  return { startDate: localDate(start), endDate: localDate(end - 1) };
}

export function composeEventDescription(event: Pick<HomeEvent, "captionBody" | "description" | "subtitle" | "title">, locale: Locale = "vi"): string {
  const caption = event.captionBody?.trim().replace(/\s+/gu, " ");
  if (caption) return Array.from(caption).slice(0, 200).join("").trimEnd();
  const detail = event.subtitle?.trim() || event.title.trim();
  return event.description?.trim() || (detail ? (locale === "en" ? en.schema.event.description.fallback.replace("{detail}", detail) : `${detail} tại ${site.name}.`) : site.name);
}

function eventNode(event: HomeEvent, dates: { startDate: string; endDate?: string }, locale: Locale): JsonLdNode {
  return {
    "@type": "Event",
    // Each event card's heading has this id on the home page.
    "@id": `${origin}/#event-${event.id}`,
    name: event.title,
    ...dates,
    description: composeEventDescription(event, locale),
    url: locale === "en" ? absolute("/en#events") : "https://thehot.vn/#events",
    inLanguage: locale,
    ...(event.performers?.length ? { performer: event.performers.map((name) => ({ "@type": "Person", name })) } : {}),
    image: [absolute(event.poster)],
    eventStatus: "https://schema.org/EventScheduled",
    eventAttendanceMode: "https://schema.org/OfflineEventAttendanceMode",
    location: { "@type": "Place", name: site.name, address, geo },
    // Name and URL as well as the reference: this graph is in its own script, apart from the restaurant node.
    organizer: { "@id": restaurantId, name: site.name, url: homeUrl },
  };
}

/** JSON for a `<script type="application/ld+json">`, with "<" escaped so no string can close the script (Next.js JSON-LD guide). */
function serialize(nodes: JsonLdNode[]): string {
  return JSON.stringify({ "@context": "https://schema.org", "@graph": nodes }).replace(/</g, "\\u003c");
}

/** The restaurant and the website: rendered on every page by the root layout. */
export function siteJsonLd(locale: Locale = "vi"): string {
  return serialize([restaurantNode(locale), websiteNode(locale)]);
}

export function webPageJsonLd(path: "/" | PagePath, locale: Locale): string {
  const canonical = localizedPath(path, locale);
  return serialize([{
    "@type": "WebPage",
    url: canonical === "/" ? homeUrl : absolute(canonical),
    name: path === "/" ? (locale === "en" ? en.meta.home.title : homeTitle) : pageName(path, locale),
    inLanguage: locale === "en" ? "en" : "vi-VN",
    isPartOf: { "@id": websiteId },
    dateModified: lastModifiedByPath()[canonical],
  }]);
}

export function homeEventsJsonLd(events: readonly HomeEvent[], now = Date.now(), locale: Locale = "vi"): string | null {
  const nodes = events.flatMap((event) => {
    const dates = event.illustrative ? null : eventDates(event);
    return dates && getEventStatus(event, now) !== "past" ? [eventNode(event, dates, locale)] : [];
  });
  return nodes.length > 0 ? serialize(nodes) : null;
}

export function archiveEventsJsonLd(events: readonly HomeEvent[], slug: string, locale: Locale): string {
  const page = absolute(localizedPath(`/events/${slug}`, locale));
  return serialize(events.flatMap((event) => {
    const dates = eventDates(event);
    const url = `${page}#${event.id}`;
    return dates ? [{ ...eventNode(event, dates, locale), "@id": url, url }] : [];
  }));
}

function breadcrumbNode(items: { name: string; item: string }[], locale: Locale = "vi"): JsonLdNode {
  return {
    "@type": "BreadcrumbList",
    inLanguage: locale,
    itemListElement: [{ name: locale === "en" ? en.schema.breadcrumb.home : "Trang chủ", item: locale === "en" ? absolute("/en") : homeUrl }, ...items].map((entry, index) => ({
      "@type": "ListItem",
      position: index + 1,
      ...entry,
    })),
  };
}

function pageName(path: PagePath, locale: Locale): string {
  return locale === "en" && isLocalizedPage(path) ? (path === "/blog" ? en.nav.blog : en.schema.breadcrumb[localizedPages[path]]) : pageMeta[path].title;
}

export function breadcrumbJsonLd(path: PagePath, locale: Locale = "vi"): string {
  const parents = locale === "en" && path === "/menu/list" ? [{ name: pageMeta["/menu"].title, item: absolute(localizedPath("/menu", locale)) }] : [];
  return serialize([breadcrumbNode([...parents, { name: pageName(path, locale), item: absolute(localizedPath(path, locale)) }], locale)]);
}

export function eventMonthBreadcrumbJsonLd(slug: string, label: string, locale: Locale = "vi"): string {
  return serialize([
    breadcrumbNode(
      [
        { name: pageName("/events", locale), item: absolute(localizedPath("/events", locale)) },
        { name: label, item: absolute(localizedPath(`/events/${slug}`, locale)) },
      ],
      locale,
    ),
  ]);
}

export function blogPostJsonLd(post: BlogArticle): string {
  const { locale } = post;
  const url = absolute(post.href);
  const blog = { name: locale === "en" ? en.nav.blog : pageMeta["/blog"].title, item: absolute(localizedPath("/blog", locale)) };
  return serialize([
    breadcrumbNode([blog, { name: post.title, item: url }], locale),
    {
      "@type": "BlogPosting",
      headline: post.title,
      description: post.description,
      image: [absolute(post.image)],
      datePublished: post.published,
      dateModified: post.updated,
      inLanguage: locale === "en" ? "en" : "vi-VN",
      url,
      mainEntityOfPage: url,
      publisher: { "@id": restaurantId },
      author: { "@type": "Organization", name: site.name, url: homeUrl },
    },
  ]);
}

export function faqPageJsonLd(
  items: readonly { question: string; answer: string }[],
  locale: Locale = "vi",
): string {
  const path = localizedPath("/faq", locale);
  const url = absolute(path);
  return serialize([
    {
      "@type": "FAQPage",
      "@id": `${url}#faq`,
      url,
      inLanguage: locale === "en" ? "en" : "vi-VN",
      dateModified: lastModifiedByPath()[path],
      mainEntity: items.map((item) => ({
        "@type": "Question",
        name: item.question,
        acceptedAnswer: {
          "@type": "Answer",
          text: item.answer,
        },
      })),
    },
  ]);
}
