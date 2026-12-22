import Image from "next/image";
import { useTranslations } from "next-intl";
import { blogPostJsonLd } from "@/seo/structured-data";
import { SiteFooter } from "../../nokto/chrome/SiteFooter";
import { site } from "../../nokto/site";
import { ButtonLink, Heading, Section } from "../../nokto/ui";
import { BlogBreadcrumb, BlogCards, displayDate } from "./BlogCards";
import { getHeadings } from "./headings";
import styles from "./PostBody.module.css";
import { TableOfContents } from "./TableOfContents";
import { PostBody } from "./PostBody";
import type { BlogArticle } from "./posts";

const currencyByLocale = {
  vi: new Intl.NumberFormat("vi-VN"),
  en: new Intl.NumberFormat("en-US"),
} as const;

export function BlogPost({ post }: { post: BlogArticle }) {
  const t = useTranslations("blog");
  const currency = currencyByLocale[post.locale];
  const closes = post.locale === "en" && site.hours.closes === "24:00" ? t("midnight") : site.hours.closes;
  const stats = [
    [t("openingHours"), t("hoursRange", { opens: site.hours.opens, closes })],
    ...(post.people && post.perPerson !== undefined
      ? [
          [t("groupSize"), `${post.people.join(" - ")} ${t("peopleUnit")}`],
          [t("perPerson"), `${post.people.length > 1 ? t("fromPrefix") : ""}${currency.format(post.perPerson)} ₫`],
        ]
      : []),
  ];

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: blogPostJsonLd(post) }} />
      <main id="main-content" className="relative bg-background pb-20">
        <article>
          <Section as="header" padY="none" relative isolate className="pt-[8.5rem] pb-12 sm:pt-[9.5rem] lg:max-xl:pt-44 lg:pb-20">
            <div aria-hidden className={styles.heroBackdrop}>
              <Image src={post.image} alt="" fill sizes="(min-width: 80rem) 1440px, 100vw" fetchPriority="high" loading="eager" quality={55} className="object-cover" style={{ objectPosition: post.heroPosition }} />
            </div>
            <div aria-hidden className="absolute inset-0 -z-10 bg-linear-to-b from-background/60 via-background/75 to-background" />
            <div className="max-w-[68ch] lg:mx-auto">
              <BlogBreadcrumb title={post.title} />
              <Heading as="h1" level="h1" balance={false} className="mb-4 max-w-[18ch] leading-display! tracking-tight!">{post.title}</Heading>
              {post.updated ? (
                <time dateTime={post.updated} className="type-label text-xs! mb-8 block text-muted">{t("updated")} {displayDate(post.updated)}</time>
              ) : null}
              <dl className="grid divide-y divide-border border-y border-border sm:grid-cols-3 sm:divide-x sm:divide-y-0 sm:py-5">
                {stats.map(([label, value]) => (
                  <div key={label} className="flex flex-col gap-1.5 py-5 sm:px-5 sm:py-0 sm:first:pl-0 sm:last:pr-0">
                    <dt className="type-label text-xs! text-muted">{label}</dt>
                    <dd className="font-display text-category-name font-bold leading-tight">{value}</dd>
                  </div>
                ))}
              </dl>
            </div>
          </Section>
          <div className={`section-pad ${styles.content}`}>
            <TableOfContents headings={getHeadings(post.body)} label={t("onThisPage")} />
            <div className={styles.article}>
              <PostBody body={post.body} />
              {post.locale === "en" ? (
                <div className="mt-10 flex flex-wrap gap-3">
                  <ButtonLink href="/menu/list" variant="ghost" className="min-h-11 rounded-full">{t("viewMenu")}</ButtonLink>
                  <ButtonLink href={site.cta.href} className="min-h-11 rounded-full">{t("bookTable")}</ButtonLink>
                </div>
              ) : (
                <ButtonLink href={site.cta.href} className="mt-10 min-h-11 rounded-full">{site.cta.label}</ButtonLink>
              )}
            </div>
          </div>
        </article>
        <Section padY="none" className="mt-[4.5rem]">
          <div className="mx-auto max-w-[80rem] border-t border-border pt-12">
            <Heading className="mb-7">{t("relatedPosts")}</Heading>
            <BlogCards locale={post.locale} except={post.slug} />
          </div>
        </Section>
      </main>
      <SiteFooter />
    </>
  );
}
