import { notFound } from "next/navigation";
import { pageLocale, type LocaleProps } from "@/i18n/page-locale";
import { BlogPost } from "@/components/sites/the-hot/blog/BlogPost";
import { getPost } from "@/components/sites/the-hot/blog/posts";
import { blogPostMetadata } from "@/seo/page-meta";

export const dynamic = "error";

const slug = "dalat-group-dining-combos";

export async function generateMetadata(props: LocaleProps) {
  if (await pageLocale(props) !== "vi") notFound();
  return blogPostMetadata(getPost(slug));
}

export default async function Page(props: LocaleProps) {
  if (await pageLocale(props) !== "vi") notFound();
  return <BlogPost slug={slug} />;
}
