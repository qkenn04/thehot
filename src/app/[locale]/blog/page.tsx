import { pageLocale, type LocaleProps } from "@/i18n/page-locale";
import { SiteFooter } from "@/components/sites/nokto/chrome/SiteFooter";
import { Heading } from "@/components/sites/nokto/ui";
import { BlogBreadcrumb, BlogCards } from "@/components/sites/the-hot/blog/BlogCards";
import { BreadcrumbJsonLd } from "@/seo/BreadcrumbJsonLd";
import { pageMetadata } from "@/seo/page-meta";

export const dynamic = "error";
export async function generateMetadata({ params }: LocaleProps) {
  return pageMetadata("/blog", await pageLocale({ params }));
}

export default async function BlogIndexPage({ params }: LocaleProps) {
  const locale = await pageLocale({ params });
  return (
    <>
      <BreadcrumbJsonLd path="/blog" locale={locale} />
      <main id="main-content" className="section-pad relative bg-background pt-[8.5rem] pb-20 sm:pt-[9.5rem] lg:pt-44 xl:pt-48">
        <div className="mx-auto max-w-[80rem]">
          <BlogBreadcrumb />
          <Heading as="h1" level="h1" className="mb-10 leading-display! tracking-tight!">{locale === "en" ? "Blog" : "Bài viết"}</Heading>
          <BlogCards locale={locale} />
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
