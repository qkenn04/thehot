import { BlogPost } from "@/components/sites/the-hot/blog/BlogPost";
import { getPost } from "@/components/sites/the-hot/blog/posts";
import { blogPostMetadata } from "@/seo/page-meta";

export const dynamic = "error";

const slug = "dalat-beer-guide";

export function generateMetadata() {
  return blogPostMetadata(getPost(slug));
}

export default function Page() {
  return <BlogPost slug={slug} />;
}
