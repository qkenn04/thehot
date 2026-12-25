import { pageLocale, type LocaleProps } from "@/i18n/page-locale";
import { MenuBook } from "@/components/sites/the-hot/MenuBook";
import { SiteFooter } from "@/components/sites/nokto/chrome/SiteFooter";
import { BreadcrumbJsonLd } from "@/seo/BreadcrumbJsonLd";
import { pageMetadata } from "@/seo/page-meta";

export async function generateMetadata(props: LocaleProps) {
  return pageMetadata("/menu", await pageLocale(props));
}

export default async function MenuPage(props: LocaleProps) {
  const locale = await pageLocale(props);
  return (
    <>
      <main id="main-content" data-full-bleed="" className="relative w-full">
        <BreadcrumbJsonLd path="/menu" locale={locale} />
        <MenuBook />
      </main>
      <SiteFooter />
    </>
  );
}
