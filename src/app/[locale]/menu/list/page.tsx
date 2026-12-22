import { pageLocale, type LocaleProps } from "@/i18n/page-locale";
import { FixedVideo } from "@/components/sites/nokto/chrome/FixedVideo";
import { SiteFooter } from "@/components/sites/nokto/chrome/SiteFooter";
import { MenuList } from "@/components/sites/nokto/menu/MenuList";
import { SplitColumn } from "@/components/sites/nokto/ui";
import { kitchenVideo } from "@/components/sites/the-hot/videos";
import { BreadcrumbJsonLd } from "@/seo/BreadcrumbJsonLd";
import { pageMetadata } from "@/seo/page-meta";

export async function generateMetadata(props: LocaleProps) {
  return pageMetadata("/menu/list", await pageLocale(props));
}

export default async function MenuListPage(props: LocaleProps) {
  const locale = await pageLocale(props);
  return (
    <>
      <main id="main-content" className="relative w-full">
        <BreadcrumbJsonLd path="/menu/list" locale={locale} />
        <FixedVideo {...kitchenVideo} />
        <SplitColumn>
          <MenuList />
        </SplitColumn>
      </main>
      <SiteFooter />
    </>
  );
}
