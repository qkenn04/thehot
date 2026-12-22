import { pageLocale, type LocaleProps } from "@/i18n/page-locale";
import { pageMetadata } from "@/seo/page-meta";
import { FaqPage } from "../hoi-dap/FaqPage";

export const dynamic = "error";
export const dynamicParams = false;

export function generateStaticParams() {
  return [{ locale: "en" }];
}

export async function generateMetadata(props: LocaleProps) {
  return pageMetadata("/hoi-dap", await pageLocale(props));
}

export default async function EnFaqPage(props: LocaleProps) {
  return <FaqPage locale={await pageLocale(props)} />;
}
