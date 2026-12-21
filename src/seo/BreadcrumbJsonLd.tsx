import type { Locale } from "@/i18n/routing";
import type { PagePath } from "./page-meta";
import { breadcrumbJsonLd } from "./structured-data";

export function BreadcrumbJsonLd({ path, locale = "vi" }: { path: PagePath; locale?: Locale }) {
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: breadcrumbJsonLd(path, locale) }} />;
}
