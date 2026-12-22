import { pageLocale, type LocaleProps } from "@/i18n/page-locale";
import { Suspense } from "react";
import { FixedVideo } from "@/components/sites/nokto/chrome/FixedVideo";
import { SiteFooter } from "@/components/sites/nokto/chrome/SiteFooter";
import { ReservationForm } from "@/components/sites/nokto/reservation/ReservationForm";
import { ReservationHero } from "@/components/sites/nokto/reservation/ReservationHero";
import { ReservationLoading } from "@/components/sites/nokto/reservation/ReservationLoading";
import { SplitColumn } from "@/components/sites/nokto/ui";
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
          <SplitColumn>
            <ReservationHero />
            <ReservationForm />
          </SplitColumn>
        </main>
        <SiteFooter />
      </>
    </Suspense>
  );
}
