import type { PagePath } from "./page-meta";
import { breadcrumbJsonLd } from "./structured-data";

export function BreadcrumbJsonLd({ path }: { path: PagePath }) {
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: breadcrumbJsonLd(path) }} />;
}
