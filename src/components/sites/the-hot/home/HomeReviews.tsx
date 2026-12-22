"use client";

import { useLocale, useTranslations } from "next-intl";
import { ArrowUpRight, Quote } from "lucide-react";
import { motion, useReducedMotion } from "motion/react";
import { trackAttrs } from "@/lib/analytics";
import { site } from "../../nokto/site";
import { Heading, Section, Text, cx } from "../../nokto/ui";
import { revealOnScroll } from "./motion";
import { homeReviews } from "./reviews";
import styles from "./HomeContent.module.css";

export function HomeReviews() {
  const english = useLocale() === "en";
  const t = useTranslations("home.reviews");
  const reduce = useReducedMotion() ?? false;
  const mapLink = { href: site.mapHref, target: "_blank", rel: "noreferrer", ...trackAttrs("social_click", { network: "google_maps" }) };

  return (
    <Section id="reviews" padY="lg-tight" tone="background" relative isolate className={cx(styles.contentSection, styles.reviewsSection)} aria-labelledby="home-reviews-title">
      <motion.header {...revealOnScroll(reduce)} className={styles.sectionHeader}>
        <div className={styles.headerCopy}>
          <Text variant="label" tone="accent" className={styles.sectionLabel}><Quote aria-hidden size={15} /> {t("label")}</Text>
          <Heading as="h2" level="h1" id="home-reviews-title" className={styles.sectionTitle}>
            {english ? t("title") : <>Khách nói gì về <span className={cx(styles.titleSticker, styles.titleStickerCoral)}>The Hot</span></>}
          </Heading>
        </div>
        <a {...mapLink} className={cx(styles.textLink, styles.reviewsHeaderLink)}>
          {t("more")} <ArrowUpRight aria-hidden size={18} />
        </a>
      </motion.header>

      <ul className={styles.reviewsGrid}>
        {homeReviews.map((review, index) => (
          <motion.li key={`${review.author}-${review.month}`} {...revealOnScroll(reduce, index * 0.07, index % 2 === 0 ? -2 : 2)} className={styles.reviewItem}>
            <article className={styles.reviewCard}>
              <blockquote>{english ? review.quoteEn : review.quote}</blockquote>
              <footer className={styles.reviewMeta}>
                <span className={styles.reviewStars} aria-label={t("rating", { rating: review.rating })}>{"★".repeat(review.rating)}{"☆".repeat(5 - review.rating)}</span>
                <strong>{review.author}</strong>
                <span className={styles.reviewSource}>{review.source}</span>
                <time>{t("month", { month: english ? new Intl.DateTimeFormat("en-GB", { month: "short", year: "numeric", timeZone: "UTC" }).format(new Date(review.month.split("/").reverse().join("-") + "-01T00:00:00Z")) : review.month })}</time>
              </footer>
            </article>
          </motion.li>
        ))}
      </ul>

      <motion.a {...revealOnScroll(reduce, 0.18)} {...mapLink} className={cx(styles.textLink, styles.reviewsFooterLink)}>
        {t("more")} <ArrowUpRight aria-hidden size={18} />
      </motion.a>
    </Section>
  );
}
