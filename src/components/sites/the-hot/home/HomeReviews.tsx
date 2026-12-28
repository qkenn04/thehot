"use client";

import { useLocale, useTranslations } from "next-intl";
import { ArrowUpRight, Quote } from "lucide-react";
import { motion, useReducedMotion } from "motion/react";
import { trackAttrs } from "@/lib/analytics";
import { useEffect, useState } from "react";
import { site } from "../../nokto/site";
import { Heading, Section, Text, cx } from "../../nokto/ui";
import { revealOnScroll } from "./motion";
import { homeReviews } from "./reviews";
import reviewStyles from "./HomeReviews.module.css";
import { useRevealOnce } from "./useRevealOnce";
import styles from "./HomeContent.module.css";

export function HomeReviews() {
  const english = useLocale() === "en";
  const t = useTranslations("home.reviews");
  const reduce = useReducedMotion() ?? false;
  const mapLink = { href: site.mapHref, target: "_blank", rel: "noreferrer", ...trackAttrs("social_click", { network: "google_maps" }) };
  const [active, setActive] = useState(0);
  const wall = useRevealOnce<HTMLUListElement>(2000);

  useEffect(() => {
    const items = [...(wall.current?.children ?? [])];
    const observer = new IntersectionObserver(
      (entries) => {
        if (window.matchMedia("(min-width: 64rem)").matches) return;
        for (const entry of entries) if (entry.isIntersecting) setActive(items.indexOf(entry.target));
      },
      { rootMargin: "-50% 0px -50% 0px" },
    );
    for (const item of items) observer.observe(item);
    return () => observer.disconnect();
  }, [wall]);

  return (
    <Section id="reviews" padY="lg" tone="background" relative isolate className={cx(styles.contentSection, styles.reviewsSection)} aria-labelledby="home-reviews-title">
      <motion.header {...revealOnScroll(reduce)} className={styles.sectionHeader}>
        <div className={styles.headerCopy}>
          <Text variant="label" tone="accent" className={styles.sectionLabel}><Quote aria-hidden size={15} /> {t("label")}</Text>
          <Heading as="h2" level="h1" id="home-reviews-title" className={styles.sectionTitle}>
            {english ? t("title") : <>Khách nói gì về <span className={styles.titleLine}>The Hot</span></>}
          </Heading>
        </div>
        <a {...mapLink} className={cx(styles.textLink, styles.reviewsHeaderLink)}>
          {t("more")} <ArrowUpRight aria-hidden size={18} />
        </a>
      </motion.header>

      <ul ref={wall} className={reviewStyles.wall}>
        {homeReviews.map((review, index) => (
          <li
            key={`${review.author}-${review.month}`}
            className={reviewStyles.item}
            data-active={index === active}
            onPointerEnter={() => setActive(index)}
            onClick={() => setActive(index)}
          >
            <article className={reviewStyles.panel}>
              <span className={reviewStyles.mark} aria-hidden="true">“</span>
              <blockquote className={reviewStyles.quote}>{english ? review.quoteEn : review.quote}</blockquote>
              <footer className={reviewStyles.meta}>
                <span className={reviewStyles.stars} aria-label={t("rating", { rating: review.rating })}>{"★".repeat(review.rating)}{"☆".repeat(5 - review.rating)}</span>
                <strong>{review.author}</strong>
                <time>{t("month", { month: english ? new Intl.DateTimeFormat("en-GB", { month: "short", year: "numeric", timeZone: "UTC" }).format(new Date(review.month.split("/").reverse().join("-") + "-01T00:00:00Z")) : review.month })}</time>
              </footer>
            </article>
          </li>
        ))}
      </ul>

      <motion.a {...revealOnScroll(reduce, 0.18)} {...mapLink} className={cx(styles.textLink, styles.reviewsFooterLink)}>
        {t("more")} <ArrowUpRight aria-hidden size={18} />
      </motion.a>
    </Section>
  );
}
