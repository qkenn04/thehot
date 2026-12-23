"use client";

import { useLocale, useTranslations } from "next-intl";
import { motion, useReducedMotion } from "motion/react";
import { trackAttrs } from "@/lib/analytics";
import { revealOnView } from "../motion";
import { ButtonLink, Heading, Section, Text, cx } from "../ui";
import styles from "./About.module.css";
import { aboutContent } from "./content";

/** Closing statement, reservation note, and the link to reserve. */
export function AboutClosing() {
  const locale = useLocale() === "en" ? "en" : "vi";
  const t = useTranslations("about.sections");
  const about = aboutContent[locale];
  const reduce = !!useReducedMotion();

  return (
    <Section aria-label={t("closing")} relative padX={false} padY="none" className={styles.columnSection}>
      <div className={cx("py-16 sm:py-20 lg:py-24", styles.measure)}>
        <div className="flex flex-col">
          <motion.div {...revealOnView(reduce, 0)}>
            <Heading as="h2" level="closing" className={styles.closingHeading}>
              {about.closing.headline}
            </Heading>
          </motion.div>
          <motion.div {...revealOnView(reduce, 0.15)} className="mt-8 sm:mt-10">
            <Text variant="small" leading="body" tone="muted" className={styles.labelDesktop}>
              {about.closing.note}
            </Text>
          </motion.div>
          <motion.div {...revealOnView(reduce, 0.3)} className="mt-10 sm:mt-12">
            <ButtonLink
              href={about.closing.cta.href}
              variant="link"
              className={cx("min-h-11", styles.labelDesktop)}
              {...trackAttrs("booking_cta_click", { location: "about" })}
            >
              {about.closing.cta.label}
            </ButtonLink>
          </motion.div>
        </div>
      </div>
    </Section>
  );
}
