"use client";

import { useLocale } from "next-intl";
import { motion, useReducedMotion, useScroll, useTransform, type MotionValue } from "motion/react";
import Image from "next/image";
import { useRef } from "react";
import { EASE_CINEMA } from "../motion";
import { siteImage } from "../site";
import { Section, Text, cx } from "../ui";
import styles from "./About.module.css";
import { aboutContent } from "./content";

const PATH_WIDTH = 230;
const PATH_HEIGHT = 565;
const DOTS = [[26, 21], [204, 280], [43, 544]] as const;

function DotGlow({ x, y, progress }: { x: number; y: number; progress: MotionValue<number> }) {
  const opacity = useTransform(progress, (value) => (value >= y / PATH_HEIGHT ? 1 : 0));
  return (
    <motion.span
      className={styles.dotGlow}
      style={{ left: `${(x / PATH_WIDTH) * 100}%`, top: `${(y / PATH_HEIGHT) * 100}%`, opacity }}
    />
  );
}

export function AboutBody() {
  const locale = useLocale() === "en" ? "en" : "vi";
  const about = aboutContent[locale];
  const reduce = !!useReducedMotion();
  const storyRef = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ target: storyRef, offset: ["96px 80%", "end end"] });
  const clipPath = useTransform(scrollYProgress, (value) => `inset(0 0 ${(1 - value) * 100}% 0)`);

  return (
    <Section aria-label="Philosophy" relative padX={false} padY="none" className={styles.columnSection}>
      <div ref={storyRef} className={cx("pt-6 pb-10 sm:pb-12 lg:py-16 lg:pt-24", styles.bodyMeasure)}>
        <div className={cx("relative flex flex-col gap-y-10 lg:gap-y-[64px]", styles.timeline)}>
          <div
            aria-hidden
            className={cx("pointer-events-none absolute hidden lg:block 2xl:left-0 2xl:top-[0.2rem] 2xl:bottom-[5.25rem]", styles.timelinePath)}
          >
            {DOTS.map(([x, y]) => (
              <DotGlow key={y} x={x} y={y} progress={scrollYProgress} />
            ))}
            <motion.div className={styles.pathLine} style={{ clipPath }}>
              <Image src={siteImage("path.svg")} alt="" width={PATH_WIDTH} height={PATH_HEIGHT} unoptimized className="h-full w-auto max-w-none" />
            </motion.div>
          </div>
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
