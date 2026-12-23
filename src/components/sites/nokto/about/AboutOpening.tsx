"use client";

import { useLocale, useTranslations } from "next-intl";
import { motion, useReducedMotion } from "motion/react";
import { Fragment } from "react";
import { usePageTick } from "../chrome/PageTransition";
import { EASE_CINEMA, fadeUp } from "../motion";
import { Heading, Section, Text, cx } from "../ui";
import styles from "./About.module.css";
import { aboutContent } from "./content";

/** Full-height opening: chapter label, two-line display headline, and an editorial line at the bottom. */
export function AboutOpening() {
  const locale = useLocale() === "en" ? "en" : "vi";
  const t = useTranslations("about.sections");
  const about = aboutContent[locale];
  const reduce = !!useReducedMotion();
  const tick = usePageTick();

  return (
    <Section aria-label={t("opening")} relative padX={false} padY="none" minH={{ lg: "100dvh" }} className="isolate">
      <Fragment key={tick}>
        <div
          className={cx(
            styles.columnSection,
            "flex flex-col gap-16 pt-32 pb-8 sm:pt-40 sm:pb-12 md:gap-24 md:pt-44 md:pb-16 lg:min-h-[100dvh] lg:gap-10 lg:pt-48 lg:pb-20 xl:pt-52 xl:pb-24",
          )}
        >
          <motion.div {...fadeUp(reduce, 12, 0.1)} className={styles.measure}>
            <Text variant="label" tone="muted" className={styles.labelDesktop}>
              {about.chapter}
            </Text>
          </motion.div>
          <div className={cx("flex flex-col gap-6 md:gap-7 lg:mt-auto lg:gap-8", styles.measure)}>
            <Heading as="h1" level="display" className={styles.displayHeading}>
              {about.headline.map((line, index) => (
                <motion.span
                  key={line}
                  initial={reduce ? { opacity: 0 } : { opacity: 0, y: 32 }}
                  animate={reduce ? { opacity: 1 } : { opacity: 1, y: 0 }}
                  transition={{ duration: 0.8, delay: 0.25 + 0.12 * index, ease: EASE_CINEMA }}
                  className="block"
                >
                  {index > 0 ? " " : null}
                  {line}
                </motion.span>
              ))}
            </Heading>
            <motion.div {...fadeUp(reduce, 24, 0.7)}>
              <Text variant="body" leading="snug" tone="soft" measure="reading" balance>
                {about.editorial}
              </Text>
            </motion.div>
          </div>
        </div>
      </Fragment>
    </Section>
  );
}
