import { SiteFooter } from "@/components/sites/nokto/chrome/SiteFooter";
import { LandingContent } from "@/components/sites/the-hot/landing/LandingContent";
import { upcomingEvents } from "@/components/sites/the-hot/landing/events";
import { getEvents } from "@/lib/events/get-events";
import { BreadcrumbJsonLd } from "@/seo/BreadcrumbJsonLd";
import { pageMetadata } from "@/seo/page-meta";

export const metadata = pageMetadata("/beer-garden");
export const revalidate = 300;

async function loadUpcomingEvents() {
  return upcomingEvents(await getEvents(), Date.now());
}

export default async function LandingPage() {
  const events = await loadUpcomingEvents();

  return (
    <>
      <BreadcrumbJsonLd path="/beer-garden" />
      <main id="main-content">
        <LandingContent events={events} />
      </main>
      <SiteFooter />
    </>
  );
}
