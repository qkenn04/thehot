"use client";

import { useLocale, useTranslations } from "next-intl";
import { motion, useReducedMotion } from "motion/react";
import Image from "next/image";
import { revealOnView } from "../motion";
import { Heading, Section, Stack, Text } from "../ui";
import { aboutContent } from "./content";

/** The Hot atmosphere with a caption and introduction. */
export function AboutChef() {
  const locale = useLocale() === "en" ? "en" : "vi";
  const t = useTranslations("about.sections");
  const about = aboutContent[locale];
  const reduce = !!useReducedMotion();

  return (
    <Section aria-label={t("experience")} relative padY="lg" className="2xl:min-h-[110dvh]">
      <div className="grid grid-cols-1 gap-y-12 2xl:grid-cols-2 2xl:items-end 2xl:gap-x-12 2xl:gap-y-0">
        <motion.figure {...revealOnView(reduce, 0)} className="flex flex-col gap-4">
          <div className="relative aspect-[4/5] w-full overflow-hidden bg-surface 2xl:h-[75dvh] 2xl:aspect-auto">
            <Image
              src={about.experienceImage.src}
              alt={about.experienceImage.alt}
              fill
              sizes="(min-width: 2400px) 25rem, (min-width: 1536px) 23vw, (min-width: 1024px) 42vw, 100vw"
              className="object-cover"
            />
          </div>
          <Text as="figcaption" variant="label" tone="accent-60">
            {`/ ${about.experience.name} · ${about.experience.role}`}
          </Text>
        </motion.figure>
        <div className="flex flex-col gap-8">
          <motion.div {...revealOnView(reduce, 0.1)}>
            <Text variant="label" tone="muted">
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
          </Stack>
        </div>
      </div>
    </Section>
  );
}
