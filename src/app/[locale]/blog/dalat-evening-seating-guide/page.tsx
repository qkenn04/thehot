import { pageLocale, type LocaleProps } from "@/i18n/page-locale";
import { BlogPost } from "@/components/sites/the-hot/blog/BlogPost";
import { getPost, postLocale } from "@/components/sites/the-hot/blog/posts";
import { blogPostMetadata } from "@/seo/page-meta";

export const dynamic = "error";
export const dynamicParams = false;

const slug = "dalat-evening-seating-guide";

export function generateStaticParams() {
  return [{ locale: postLocale(slug) }];
}

export function generateMetadata() {
  return blogPostMetadata(getPost(slug));
}

export default async function Page({ params }: LocaleProps) {
  await pageLocale({ params });
  return <BlogPost post={getPost(slug)} />;
}
