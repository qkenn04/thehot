import { notFound } from "next/navigation";
import { SiteFooter } from "@/components/sites/nokto/chrome/SiteFooter";
import { EventsMonthView } from "@/components/sites/the-hot/events/EventsMonthView";
import { pageLocale } from "@/i18n/page-locale";
import {
  formatArchiveMonthLabel,
  getArchiveMonth,
  getArchiveMonths,
  getArchiveNow,
  localizeArchiveMonth,
} from "@/lib/events/archive";
import { eventMonthMetadata } from "@/seo/page-meta";
import { eventMonthBreadcrumbJsonLd } from "@/seo/structured-data";

export const dynamic = "error";
export const dynamicParams = false;

type MonthProps = { params: Promise<{ locale: string; month: string }> };

export function generateStaticParams() {
  return getArchiveMonths().map((month) => ({ month: month.slug }));
}

export async function generateMetadata({ params }: MonthProps) {
  const locale = await pageLocale({ params });
  const { month: slug } = await params;
  const month = getArchiveMonth(slug);
  if (!month) notFound();
  return eventMonthMetadata(slug, formatArchiveMonthLabel(slug, locale), locale);
}

export default async function EventsMonthPage({ params }: MonthProps) {
  const locale = await pageLocale({ params });
  const { month: slug } = await params;
  const rawMonth = getArchiveMonth(slug);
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
      <main id="main-content" className="relative w-full">
        <EventsMonthView month={month} events={month.events} locale={locale} initialNow={initialNow} />
      </main>
      <SiteFooter />
    </>
  );
}
