"use client";

import { useLocale, useTranslations } from "next-intl";
import { motion, useReducedMotion } from "motion/react";
import Image from "next/image";
import { Link } from "@/i18n/navigation";
import { revealOnView } from "../motion";
import { Heading, Section, Stack, Text } from "../ui";
import styles from "./About.module.css";
import { aboutContent } from "./content";

/** The Hot atmosphere with a caption and introduction. */
export function AboutChef() {
  const locale = useLocale() === "en" ? "en" : "vi";
  const t = useTranslations("about.sections");
  const about = aboutContent[locale];
  const reduce = !!useReducedMotion();

  return (
    <Section aria-label={t("experience")} relative padY="none">
      <div className="flex flex-col gap-12 py-10 sm:py-12 lg:border-t lg:border-border-subtle lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(0,0.9fr)] lg:items-center lg:gap-18 lg:py-20">
        <motion.figure {...revealOnView(reduce, 0)} className="flex w-full max-w-[720px] flex-col gap-4 lg:order-2 lg:max-w-[34rem] lg:justify-self-end">
          <div className="relative aspect-[4/5] w-full overflow-hidden bg-surface">
            <Image
              src={about.experienceImage.src}
              alt={about.experienceImage.alt}
              fill
              sizes="(min-width: 1440px) 612px, (min-width: 1024px) 40vw, 100vw"
              className="object-cover"
            />
          </div>
          <Text as="figcaption" variant="label" tone="accent-80" className={styles.labelDesktop}>
            {`/ ${about.experience.name} · ${about.experience.role}`}
          </Text>
        </motion.figure>
        <div className="flex flex-col gap-6 sm:gap-8 lg:order-1 lg:max-w-[42rem] lg:gap-6">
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
