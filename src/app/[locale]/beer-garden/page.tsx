import { pageLocale, type LocaleProps } from "@/i18n/page-locale";
import { SiteFooter } from "@/components/sites/nokto/chrome/SiteFooter";
import { LandingContent } from "@/components/sites/the-hot/landing/LandingContent";
import { upcomingEvents } from "@/components/sites/the-hot/landing/events";
import { getEvents } from "@/lib/events/get-events";
import { BreadcrumbJsonLd } from "@/seo/BreadcrumbJsonLd";
import { pageMetadata } from "@/seo/page-meta";

export async function generateMetadata(props: LocaleProps) {
  return pageMetadata("/beer-garden", await pageLocale(props));
}
export const revalidate = 300;

async function loadUpcomingEvents() {
  return upcomingEvents(await getEvents(), Date.now());
}

export default async function LandingPage(props: LocaleProps) {
  const locale = await pageLocale(props);
  const events = await loadUpcomingEvents();

  return (
    <>
      <BreadcrumbJsonLd path="/beer-garden" locale={locale} />
      <main id="main-content">
        <LandingContent events={events} />
      </main>
      <SiteFooter />
    </>
  );
}
