import { pageLocale, type LocaleProps } from "@/i18n/page-locale";
import { LegalPage } from "@/components/sites/nokto/legal/LegalPage";
import { legalContent } from "@/components/sites/nokto/legal/content";
import { BreadcrumbJsonLd } from "@/seo/BreadcrumbJsonLd";
import { pageMetadata } from "@/seo/page-meta";

export async function generateMetadata(props: LocaleProps) {
  return pageMetadata("/privacy", await pageLocale(props));
}

export default async function PrivacyPage(props: LocaleProps) {
  const locale = await pageLocale(props);
  return (
    <>
      <BreadcrumbJsonLd path="/privacy" locale={locale} />
      <LegalPage content={legalContent[locale].privacy} />
    </>
  );
}
