import { pageLocale, type LocaleProps } from "@/i18n/page-locale";
import { Suspense } from "react";
import { FixedVideo } from "@/components/sites/nokto/chrome/FixedVideo";
import { SiteFooter } from "@/components/sites/nokto/chrome/SiteFooter";
import { ReservationForm } from "@/components/sites/nokto/reservation/ReservationForm";
import { ReservationHero } from "@/components/sites/nokto/reservation/ReservationHero";
import { ReservationLoading } from "@/components/sites/nokto/reservation/ReservationLoading";
import { aboutVideo } from "@/components/sites/the-hot/videos";
import { BreadcrumbJsonLd } from "@/seo/BreadcrumbJsonLd";
import { pageMetadata } from "@/seo/page-meta";

export async function generateMetadata(props: LocaleProps) {
  return pageMetadata("/reservation", await pageLocale(props));
}

export default async function ReservationPage(props: LocaleProps) {
  const locale = await pageLocale(props);
  return (
    <Suspense fallback={<ReservationLoading />}>
      <>
        <main id="main-content" className="relative w-full">
          <BreadcrumbJsonLd path="/reservation" locale={locale} />
          <FixedVideo {...aboutVideo} preloadPoster={false} />
          <div className="relative z-10 lg:w-1/2">
            <ReservationHero />
            <ReservationForm />
          </div>
        </main>
        <SiteFooter />
      </>
    </Suspense>
  );
}
