"use client";

import { useLocale } from "next-intl";
import { motion, useReducedMotion } from "motion/react";
import Image from "next/image";
import { EASE_CINEMA } from "../motion";
import { siteImage } from "../site";
import { Section, Text, cx } from "../ui";
import styles from "./About.module.css";
import { aboutContent } from "./content";

export function AboutBody() {
  const locale = useLocale() === "en" ? "en" : "vi";
  const about = aboutContent[locale];
  const reduce = !!useReducedMotion();
  const pathReveal = {
    initial: { opacity: 0, clipPath: "inset(0 0 100% 0)" },
    whileInView: { opacity: 0.95, clipPath: "inset(0 0 0% 0)" },
    viewport: { once: true, margin: "-10% 0px" },
    transition: {
      opacity: { duration: 0.6, ease: EASE_CINEMA },
      clipPath: { duration: reduce ? 0 : 2.4, ease: EASE_CINEMA },
    },
  };

  return (
    <Section aria-label="Philosophy" relative padX={false} padY="none" className={styles.columnSection}>
      <div className={cx("pt-6 pb-10 sm:pb-12 lg:py-16 lg:pt-24", styles.bodyMeasure)}>
        <div className={cx("relative flex flex-col gap-y-10 lg:gap-y-[64px]", styles.timeline)}>
          <motion.div
            aria-hidden
            {...pathReveal}
            className={cx("pointer-events-none absolute hidden lg:block 2xl:left-0 2xl:top-[0.2rem] 2xl:bottom-[5.25rem]", styles.timelinePath)}
          >
            <Image src={siteImage("path.svg")} alt="" width={230} height={565} unoptimized className="h-full w-auto max-w-none" />
          </motion.div>
          {about.body.map((paragraph, index) => (
            <motion.div
              key={paragraph}
              initial={{ opacity: 0, y: 24 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-15% 0px" }}
              transition={{ duration: 0.6, delay: 0.08 * index, ease: EASE_CINEMA, ...(reduce && { y: { duration: 0 } }) }}
              className={cx("relative flex flex-col gap-2 lg:block", styles.bodyItem, index === 1 && styles.bodyMiddleItem)}
            >
              <span
                aria-hidden
                className={cx(
                  "type-label text-accent lg:absolute lg:top-[0.35em]",
                  styles.labelDesktop,
                  styles.bodyNumber,
                )}
              >
                {String(index + 1).padStart(2, "0")}
              </span>
              <Text variant="editorial" leading="snug" tone="soft" className={styles.bodyParagraph}>
                {paragraph}
              </Text>
            </motion.div>
          ))}
        </div>
      </div>
    </Section>
  );
}
