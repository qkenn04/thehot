import { connection } from "next/server";
import { getArchiveMonth } from "@/lib/events/archive-pages";
import { notFound } from "next/navigation";
import { SiteFooter } from "@/components/sites/nokto/chrome/SiteFooter";
import { EventsMonthView } from "@/components/sites/the-hot/events/EventsMonthView";
import { pageLocale } from "@/i18n/page-locale";
import {
  formatArchiveMonthLabel,
  getArchiveNow,
  localizeArchiveMonth,
} from "@/lib/events/archive";
import { eventMonthMetadata } from "@/seo/page-meta";
import { archiveEventsJsonLd, eventMonthBreadcrumbJsonLd } from "@/seo/structured-data";

type MonthProps = { params: Promise<{ locale: string; month: string }> };

export async function generateMetadata({ params }: MonthProps) {
  const locale = await pageLocale({ params });
  const { month: slug } = await params;
  const month = await getArchiveMonth(slug, true);
  const titles = month ? localizeArchiveMonth(month, locale).events.map(({ title }) => title) : [];
  return eventMonthMetadata(slug, formatArchiveMonthLabel(slug, locale), titles, locale);
}

export default async function EventsMonthPage({ params }: MonthProps) {
  const locale = await pageLocale({ params });
  const { month: slug } = await params;
  await connection();
  const rawMonth = await getArchiveMonth(slug, true);
  if (!rawMonth) notFound();
  const month = localizeArchiveMonth(rawMonth, locale);
  const monthLabel = formatArchiveMonthLabel(slug, locale);
  const initialNow = getArchiveNow();

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: eventMonthBreadcrumbJsonLd(slug, monthLabel, locale),
        }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: archiveEventsJsonLd(month.events, slug, locale) }}
      />
      <main id="main-content" className="relative w-full">
        <EventsMonthView month={month} events={month.events} locale={locale} initialNow={initialNow} />
      </main>
      <SiteFooter />
    </>
  );
}
