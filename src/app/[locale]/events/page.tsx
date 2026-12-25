import { connection } from "next/server";
import { getArchiveMonths } from "@/lib/events/archive-pages";
import { SiteFooter } from "@/components/sites/nokto/chrome/SiteFooter";
import { EventsIndexView } from "@/components/sites/the-hot/events/EventsIndexView";
import { pageLocale, type LocaleProps } from "@/i18n/page-locale";
import { getArchiveNow, getEventsIndexMonths, isEventUpcomingOrLive, localizeArchiveMonth } from "@/lib/events/archive";
import { BreadcrumbJsonLd } from "@/seo/BreadcrumbJsonLd";
import { homeEventsJsonLd } from "@/seo/structured-data";
import { pageMetadata } from "@/seo/page-meta";

export async function generateMetadata(props: LocaleProps) {
  return pageMetadata("/events", await pageLocale(props));
}

export default async function EventsPage(props: LocaleProps) {
  const locale = await pageLocale(props);
  await connection();
  const archive = await getArchiveMonths();
  const months = getEventsIndexMonths(archive, locale);
  const initialNow = getArchiveNow();
  const events = archive.flatMap(month => localizeArchiveMonth(month, locale).events)
    .filter(event => isEventUpcomingOrLive(event, initialNow));
  const eventsJsonLd = homeEventsJsonLd(events, initialNow, locale);

  return (
    <>
      <BreadcrumbJsonLd path="/events" locale={locale} />
      {eventsJsonLd && <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: eventsJsonLd }} />}
      <main id="main-content" className="relative w-full">
        <EventsIndexView months={months} locale={locale} initialNow={initialNow} />
      </main>
      <SiteFooter />
    </>
  );
}
