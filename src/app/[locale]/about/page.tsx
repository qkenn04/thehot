import { pageLocale, type LocaleProps } from "@/i18n/page-locale";
import { AboutBody } from "@/components/sites/nokto/about/AboutBody";
import { AboutChef } from "@/components/sites/nokto/about/AboutChef";
import { AboutClosing } from "@/components/sites/nokto/about/AboutClosing";
import { AboutGallery } from "@/components/sites/nokto/about/AboutGallery";
import { AboutNumbers } from "@/components/sites/nokto/about/AboutNumbers";
import { AboutOpening } from "@/components/sites/nokto/about/AboutOpening";
import { AboutQuote } from "@/components/sites/nokto/about/AboutQuote";
import { FixedVideo } from "@/components/sites/nokto/chrome/FixedVideo";
import { SiteFooter } from "@/components/sites/nokto/chrome/SiteFooter";
import { SplitColumn } from "@/components/sites/nokto/ui";
import { aboutVideo } from "@/components/sites/the-hot/videos";
import { BreadcrumbJsonLd } from "@/seo/BreadcrumbJsonLd";
import { pageMetadata } from "@/seo/page-meta";

export async function generateMetadata(props: LocaleProps) {
  return pageMetadata("/about", await pageLocale(props));
}

export default async function AboutPage(props: LocaleProps) {
  const locale = await pageLocale(props);
  return (
    <>
      <main id="main-content" className="relative w-full">
        <BreadcrumbJsonLd path="/about" locale={locale} />
        <div className="relative w-full">
          <FixedVideo {...aboutVideo} scrollsAway />
          <SplitColumn>
            <AboutOpening />
            <AboutBody />
          </SplitColumn>
        </div>
        <AboutChef />
        <AboutQuote />
        <AboutGallery />
        <AboutNumbers />
        <AboutClosing />
      </main>
      <SiteFooter />
    </>
  );
}
