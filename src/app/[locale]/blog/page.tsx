import { SiteFooter } from "@/components/sites/nokto/chrome/SiteFooter";
import { Heading } from "@/components/sites/nokto/ui";
import { BlogBreadcrumb, BlogCards } from "@/components/sites/the-hot/blog/BlogCards";
import { BreadcrumbJsonLd } from "@/seo/BreadcrumbJsonLd";
import { pageMetadata } from "@/seo/page-meta";

export const dynamic = "error";
export function generateMetadata() {
  return pageMetadata("/blog");
}

export default function BlogIndexPage() {
  return (
    <>
      <BreadcrumbJsonLd path="/blog" />
      <main id="main-content" className="section-pad relative bg-background pt-[8.5rem] pb-20 sm:pt-[9.5rem] lg:pt-44 xl:pt-48">
        <BlogBreadcrumb />
        <Heading as="h1" level="h1" className="mb-10 leading-display! tracking-tight!">Bài viết</Heading>
        <BlogCards />
      </main>
      <SiteFooter />
    </>
  );
}
