"use client";

import { useLocale, useTranslations } from "next-intl";
import { motion, useReducedMotion } from "motion/react";
import { EASE_CINEMA, revealOnView } from "../motion";
import { Heading, Section, Text } from "../ui";
import styles from "./About.module.css";
import { aboutContent } from "./content";

/** The Hot's tagline at h1 size with its accent attribution. */
export function AboutQuote() {
  const locale = useLocale() === "en" ? "en" : "vi";
  const t = useTranslations("about.sections");
  const about = aboutContent[locale];
  const reduce = !!useReducedMotion();

  return (
    <Section aria-label={t("quote")} relative padX={false} padY="lg-tight" className={styles.columnSection}>
      <div className={styles.measure}>
        <blockquote>
          <motion.div {...revealOnView(reduce, 0)}>
            <Heading as="p" level="h1" className={styles.quoteHeading}>
              {about.quote.text}
            </Heading>
          </motion.div>
          <motion.footer
            initial={reduce ? { opacity: 0 } : { opacity: 0, y: 16 }}
            whileInView={reduce ? { opacity: 1 } : { opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-20% 0px" }}
            transition={{ duration: 0.8, delay: 0.15, ease: EASE_CINEMA }}
            className="mt-6 sm:mt-8"
          >
            <Text variant="label" tone="accent-80" className={styles.labelDesktop}>
              {about.quote.attribution}
            </Text>
          </motion.footer>
        </blockquote>
      </div>
    </Section>
  );
}
