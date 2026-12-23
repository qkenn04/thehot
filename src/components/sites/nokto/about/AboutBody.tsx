"use client";

import { useLocale } from "next-intl";
import { motion, useReducedMotion } from "motion/react";
import Image from "next/image";
import { EASE_CINEMA } from "../motion";
import { siteImage } from "../site";
import { Section, Text, cx } from "../ui";
import styles from "./About.module.css";
import { aboutContent } from "./content";

type TimelinePath = { file: string; width: number; height: number; className: string };

const timelinePaths: TimelinePath[] = [
  {
    file: "path2.svg",
    width: 20,
    height: 565,
    className: "pointer-events-none absolute hidden lg:left-0 lg:top-[0.35rem] lg:bottom-[4.5rem] lg:block 2xl:hidden",
  },
  {
    file: "path.svg",
    width: 230,
    height: 565,
    className: "pointer-events-none absolute hidden 2xl:left-0 2xl:top-[0.2rem] 2xl:bottom-[5.25rem] 2xl:block 2xl:origin-left 2xl:scale-x-90",
  },
];

export function AboutBody() {
  const locale = useLocale() === "en" ? "en" : "vi";
  const about = aboutContent[locale];
  const reduce = !!useReducedMotion();
  const pathReveal = {
    initial: reduce ? { opacity: 0 } : { opacity: 0, clipPath: "inset(0 0 100% 0)" },
    whileInView: reduce ? { opacity: 0.95 } : { opacity: 0.95, clipPath: "inset(0 0 0% 0)" },
    viewport: { once: true, margin: "-10% 0px" },
    transition: {
      opacity: { duration: 0.6, ease: EASE_CINEMA },
      clipPath: { duration: 2.4, ease: EASE_CINEMA },
    },
  };

  return (
    <Section aria-label="Philosophy" relative padX={false} padY="none" className={styles.columnSection}>
      <div className={cx("py-16 sm:py-20 md:py-24 lg:py-24", styles.bodyMeasure)}>
        <div className="relative flex flex-col gap-y-[64px]">
          {timelinePaths.map((path) => (
            <motion.div key={path.file} aria-hidden {...pathReveal} className={path.className}>
              <Image
                src={siteImage(path.file)}
                alt=""
                width={path.width}
                height={path.height}
                unoptimized
                className="h-full w-auto max-w-none"
              />
            </motion.div>
          ))}
          {about.body.map((paragraph, index) => (
            <motion.div
              key={paragraph}
              initial={reduce ? { opacity: 0 } : { opacity: 0, y: 24 }}
              whileInView={reduce ? { opacity: 1 } : { opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-15% 0px" }}
              transition={{ duration: 0.6, delay: 0.08 * index, ease: EASE_CINEMA }}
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
