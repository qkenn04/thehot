import { pageLocale, type LocaleProps } from "@/i18n/page-locale";
import { pageMetadata } from "@/seo/page-meta";
import { FaqPage } from "./FaqPage";

export const dynamic = "error";
export const dynamicParams = false;

export async function generateMetadata(props: LocaleProps) {
  return pageMetadata("/faq", await pageLocale(props));
}

export default async function FaqRoute(props: LocaleProps) {
  return <FaqPage locale={await pageLocale(props)} />;
}
