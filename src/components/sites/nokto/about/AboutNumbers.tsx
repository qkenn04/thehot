"use client";

import { useLocale, useTranslations } from "next-intl";
import { animate, motion, useInView, useMotionValue, useReducedMotion, useTransform } from "motion/react";
import { useEffect, useRef } from "react";
import { EASE_CINEMA } from "../motion";
import { Heading, Section, Text, cx } from "../ui";
import styles from "./About.module.css";
import { aboutContent } from "./content";

/** Counts from 0 up to `target` once the number scrolls into view. */
function CountUp({ target, delay = 0 }: { target: number; delay?: number }) {
  const reduce = useReducedMotion();
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true, margin: "-15% 0px" });
  const value = useMotionValue(target);
  const rounded = useTransform(value, (latest) => Math.round(latest));

  useEffect(() => {
    if (reduce || target === 0) {
      value.set(target);
      return;
    }
    if (!inView) {
      value.set(0);
      return;
    }
    const controls = animate(value, target, { duration: 1.6, delay, ease: EASE_CINEMA });
    return () => controls.stop();
  }, [inView, value, target, delay, reduce]);

  return <motion.span ref={ref}>{rounded}</motion.span>;
}

/** Three details about The Hot. */
export function AboutNumbers() {
  const locale = useLocale() === "en" ? "en" : "vi";
  const t = useTranslations("about.sections");
  const about = aboutContent[locale];
  const reduce = !!useReducedMotion();

  return (
    <Section aria-label={t("numbers")} relative padX={false} padY="none" className={styles.columnSection}>
      <div className={cx("py-16 sm:py-20 lg:py-24", styles.measure)}>
        <dl className={cx("@container w-full", styles.numbersGrid)}>
          {about.numbers.map((stat, index) => (
            <motion.div
              key={stat.label}
              initial={reduce ? { opacity: 0 } : { opacity: 0, y: 24 }}
              whileInView={reduce ? { opacity: 1 } : { opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-15% 0px" }}
              transition={{ duration: 0.6, delay: 0.08 * index, ease: EASE_CINEMA }}
              className="flex flex-col gap-3"
            >
              <Heading as="dt" level="stat" family="display" className={styles.statValue}>
                <CountUp target={stat.value} delay={0.12 * index} />{stat.suffix}
              </Heading>
              <Text as="dd" variant="label" tone="muted" className={styles.labelDesktop}>
                {stat.label}
              </Text>
            </motion.div>
          ))}
        </dl>
      </div>
    </Section>
  );
}
