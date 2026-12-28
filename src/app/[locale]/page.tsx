import { homeEvents, localizeHomeEvent } from "@/components/sites/the-hot/home/content";
import { currentEventMinute } from "@/components/sites/the-hot/home/events";
import { getTranslations } from "next-intl/server";
import { connection } from "next/server";
import { Suspense } from "react";
import { homeMetadata } from "@/seo/page-meta";
import { pageLocale, type LocaleProps } from "@/i18n/page-locale";
import type { Locale } from "@/i18n/routing";
import { ArrowDown } from "lucide-react";
import { SiteFooter } from "@/components/sites/nokto/chrome/SiteFooter";
import { HeroIntro } from "@/components/sites/nokto/home/HeroIntro";
import { HeroVideo } from "@/components/sites/the-hot/HeroVideo";
import { HomeGallery } from "@/components/sites/the-hot/home/HomeGallery";
import { HomeIntro } from "@/components/sites/the-hot/home/HomeIntro";
import { EventTimeline } from "@/components/sites/the-hot/home/EventTimeline";
import { HomeReviews } from "@/components/sites/the-hot/home/HomeReviews";
import { heroVideo } from "@/components/sites/the-hot/videos";
import { getEvents } from "@/lib/events/get-events";
import { homeEventsJsonLd, webPageJsonLd } from "@/seo/structured-data";

export async function generateMetadata(props: LocaleProps) {
  return homeMetadata(await pageLocale(props));
}

async function HomeEvents({ locale }: { locale: Locale }) {
  await connection();
  const now = currentEventMinute();
  const events = (await getEvents()).map((event) => localizeHomeEvent(event, locale));
  const eventsJsonLd = homeEventsJsonLd(events, now, locale);

  return (
    <>
      <EventTimeline events={events} initialNow={now} />
      {eventsJsonLd && <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: eventsJsonLd }} />}
    </>
  );
}

// Video fills the mobile hero; desktop uses the intro and video side by side.
export default async function HomePage(props: LocaleProps) {
  const locale = await pageLocale(props);
  const t = await getTranslations({ locale, namespace: "home.explore" });
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: webPageJsonLd("/", locale) }} />
      <main id="main-content" className="relative w-full">
        <div className="relative isolate flex min-h-svh flex-col lg:min-h-dvh lg:flex-row min-[110rem]:mx-auto min-[110rem]:max-w-[116rem]">
          <section className="pointer-events-none relative z-10 flex w-full flex-1 flex-col lg:pointer-events-auto lg:min-h-0 lg:w-[45%] lg:flex-none">
            <HeroIntro />
          </section>
          <aside className="absolute inset-0 z-0 overflow-hidden lg:relative lg:inset-auto lg:min-h-0 lg:w-[55%] lg:flex-none">
            <HeroVideo sources={heroVideo.sources} poster={heroVideo.poster} />
          </aside>
          <div className="section-pad pointer-events-none absolute inset-x-0 bottom-[calc(var(--floating-contact-clearance)+0.5rem)] z-20 hidden sm:block lg:bottom-6">
            <a href="#gallery" className="pointer-events-auto inline-flex min-h-11 items-center gap-3 text-small font-semibold text-accent transition-colors hover:text-foreground focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent">
              <ArrowDown aria-hidden size={18} strokeWidth={1.5} />
              <span className="sm:hidden">{t("mobile")}</span>
              <span className="hidden sm:inline">{t("desktop")}</span>
            </a>
          </div>
        </div>
        <HomeIntro />
        <HomeGallery />
        <Suspense fallback={
          <div data-events-fallback className="invisible">
            <noscript><style>{"[data-events-fallback]{visibility:visible}"}</style></noscript>
            <EventTimeline events={homeEvents.map((event) => localizeHomeEvent(event, locale))} />
          </div>
        }>
          <HomeEvents locale={locale} />
        </Suspense>
        <HomeReviews />
      </main>
      <SiteFooter />
    </>
  );
}
