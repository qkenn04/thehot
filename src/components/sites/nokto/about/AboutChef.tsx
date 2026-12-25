"use client";

import { useLocale, useTranslations } from "next-intl";
import { motion, useReducedMotion } from "motion/react";
import Image from "next/image";
import { Link } from "@/i18n/navigation";
import { revealOnView } from "../motion";
import { Heading, Section, Stack, Text, cx } from "../ui";
import styles from "./About.module.css";
import { aboutContent } from "./content";

/** The Hot atmosphere with a caption and introduction. */
export function AboutChef() {
  const locale = useLocale() === "en" ? "en" : "vi";
  const t = useTranslations("about.sections");
  const about = aboutContent[locale];
  const reduce = !!useReducedMotion();

  return (
    <Section aria-label={t("experience")} relative padX={false} padY="lg-tight" className={styles.columnSection}>
      <div className={cx("flex flex-col gap-12", styles.measure)}>
        <motion.figure {...revealOnView(reduce, 0)} className={cx("flex flex-col gap-4", styles.mediaFrame)}>
          <div className="relative aspect-[4/5] w-full overflow-hidden bg-surface">
            <Image
              src={about.experienceImage.src}
              alt={about.experienceImage.alt}
              fill
              sizes="(min-width: 1280px) 720px, (min-width: 1024px) 50vw, 100vw"
              className="object-cover"
            />
          </div>
          <Text as="figcaption" variant="label" tone="accent-80" className={styles.labelDesktop}>
            {`/ ${about.experience.name} · ${about.experience.role}`}
          </Text>
        </motion.figure>
        <div className="flex flex-col gap-6 sm:gap-8">
          <motion.div {...revealOnView(reduce, 0.1)}>
            <Text variant="label" tone="muted" className={styles.labelDesktop}>
              {t("atmosphere")}
            </Text>
          </motion.div>
          <motion.div {...revealOnView(reduce, 0.2)}>
            <Heading as="h2" level="h2">
              {about.experience.name}
            </Heading>
          </motion.div>
          <Stack gap={5}>
            {about.experienceBody.map((line, index) => (
              <motion.div key={line} {...revealOnView(reduce, 0.3 + 0.08 * index)}>
                <Text variant="editorial" leading="normal" tone="faded">
                  {line}
                </Text>
              </motion.div>
            ))}
            <motion.div {...revealOnView(reduce, 0.3 + 0.08 * about.experienceBody.length)}>
              <Text variant="editorial" leading="normal" tone="faded">
                {about.experienceEvents.before}
                <Link href="/events" className="text-accent underline underline-offset-4 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent">
                  {about.experienceEvents.link}
                </Link>
                {about.experienceEvents.after}
              </Text>
            </motion.div>
          </Stack>
        </div>
      </div>
    </Section>
  );
}
