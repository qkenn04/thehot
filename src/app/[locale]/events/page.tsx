import { connection } from "next/server";
import { getArchiveMonths } from "@/lib/events/archive-pages";
import { SiteFooter } from "@/components/sites/nokto/chrome/SiteFooter";
import { EventsIndexView } from "@/components/sites/the-hot/events/EventsIndexView";
import { pageLocale, type LocaleProps } from "@/i18n/page-locale";
import { getArchiveNow, getEventsIndexMonths } from "@/lib/events/archive";
import { BreadcrumbJsonLd } from "@/seo/BreadcrumbJsonLd";
import { pageMetadata } from "@/seo/page-meta";

export async function generateMetadata(props: LocaleProps) {
  return pageMetadata("/events", await pageLocale(props));
}

export default async function EventsPage(props: LocaleProps) {
  const locale = await pageLocale(props);
  await connection();
  const months = getEventsIndexMonths(await getArchiveMonths(), locale);
  const initialNow = getArchiveNow();

  return (
    <>
      <BreadcrumbJsonLd path="/events" locale={locale} />
      <main id="main-content" className="relative w-full">
        <EventsIndexView months={months} locale={locale} initialNow={initialNow} />
      </main>
      <SiteFooter />
    </>
  );
}
