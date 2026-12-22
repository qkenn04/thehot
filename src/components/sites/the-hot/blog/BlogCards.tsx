import Image from "next/image";
import NextLink from "next/link";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import type { Locale } from "@/i18n/routing";
import { Heading } from "../../nokto/ui";
import { getPosts, type PostSlug } from "./posts";

export function displayDate(date: string) {
  return date.split("-").reverse().join("/");
}

export function BlogBreadcrumb({ title }: { title?: string }) {
  const t = useTranslations("blog");
  return (
    <nav className="type-label text-xs! mb-5 flex flex-wrap items-baseline gap-x-2 text-muted">
      <Link href="/" className="inline-flex items-center py-3.5 -my-3.5 hover:text-foreground">{t("home")}</Link>
      <span aria-hidden>/</span>
      {title ? (
        <>
          <Link href="/blog" className="inline-flex items-center py-3.5 -my-3.5 hover:text-foreground">{t("blog")}</Link>
          <span aria-hidden>/</span>
          <span aria-current="page" className="text-foreground">{title}</span>
        </>
      ) : <span aria-current="page" className="text-foreground">{t("blog")}</span>}
    </nav>
  );
}

export function BlogCards({ locale, except }: { locale: Locale; except?: PostSlug }) {
  return (
    <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
      {getPosts(locale).filter((post) => post.slug !== except).map(({ slug, href, image, published, title, description }) => (
        <NextLink key={slug} href={href} className="group flex min-w-0 max-w-[27rem] flex-col gap-3">
          <div className="relative aspect-4/3 overflow-hidden rounded-xl bg-surface">
            <Image src={image} alt="" fill sizes="(min-width: 1280px) 480px, (min-width: 1024px) calc((100vw - 11.5rem) / 3), (min-width: 768px) calc((100vw - 9.5rem) / 2), (min-width: 640px) calc(100vw - 6rem), calc(100vw - 4rem)" className="object-cover object-[center_24%] motion-safe:transition-transform motion-safe:group-hover:scale-105" />
          </div>
          <time dateTime={published} className="type-label text-xs! text-muted">{displayDate(published)}</time>
          <Heading as={except ? "h3" : "h2"} level="h3" balance={false} className="group-hover:text-accent">{title}</Heading>
          <p className="line-clamp-2 text-small text-muted">{description}</p>
        </NextLink>
      ))}
    </div>
  );
}
