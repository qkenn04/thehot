"use client";

import { useLocale } from "next-intl";
import { motion, useReducedMotion } from "motion/react";
import { EASE_CINEMA } from "../motion";
import { Section, Text, cx } from "../ui";
import styles from "./About.module.css";
import { aboutContent } from "./content";

/** The story in three numbered paragraphs. */
export function AboutBody() {
  const locale = useLocale() === "en" ? "en" : "vi";
  const about = aboutContent[locale];
  const reduce = !!useReducedMotion();

  return (
    <Section aria-label="Philosophy" relative padX={false} padY="none" className={styles.columnSection}>
      <div className={cx("py-16 sm:py-20 md:py-24 lg:py-24", styles.measure)}>
        <div className="flex flex-col gap-y-12 sm:gap-y-14 lg:gap-y-16">
          {about.body.map((paragraph, index) => (
            <motion.div
              key={paragraph}
              initial={reduce ? { opacity: 0 } : { opacity: 0, y: 24 }}
              whileInView={reduce ? { opacity: 1 } : { opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-15% 0px" }}
              transition={{ duration: 0.6, delay: 0.08 * index, ease: EASE_CINEMA }}
              className="relative flex flex-col gap-2 lg:block"
            >
              <span
                aria-hidden
                className={cx(
                  "type-label text-accent lg:absolute lg:-left-12 lg:top-[0.35em]",
                  styles.labelDesktop,
                )}
              >
                {String(index + 1).padStart(2, "0")}
              </span>
              <Text variant="editorial" leading="snug" tone="soft">
                {paragraph}
              </Text>
            </motion.div>
          ))}
        </div>
      </div>
    </Section>
  );
}
