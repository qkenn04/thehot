"use client";

import { useLocale, useTranslations } from "next-intl";
import { ArrowDown } from "lucide-react";
import { motion, useReducedMotion } from "motion/react";
import { Fragment, useCallback } from "react";
import { usePageTick } from "../chrome/PageTransition";
import { EASE_CINEMA, fadeUp } from "../motion";
import { Heading, Section, Stack, Text, buttonClass } from "../ui";
import { reservationContent } from "./content";

function PolicyList({ items }: { items: readonly string[] }) {
  return (
    <ul className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center sm:gap-x-6 sm:gap-y-2">
      {items.map((item, index) => (
        <li key={item} className="relative flex items-center gap-3">
          {index > 0 ? <span aria-hidden className="hidden h-px w-4 bg-border sm:-ml-3 sm:block" /> : null}
          <Text as="span" variant="small" tone="muted">
            {item}
          </Text>
        </li>
      ))}
    </ul>
  );
}

/** Full-height opening: label, two-line display heading, intro, scroll cue and booking rules. */
export function ReservationHero() {
  const reduce = useReducedMotion() ?? false;
  const tick = usePageTick();
  const { hero } = reservationContent[useLocale() === "en" ? "en" : "vi"];
  const t = useTranslations("reservation.hero");

  const scrollToForm = useCallback(() => {
    document
      .getElementById("reservation-form")
      ?.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
  }, [reduce]);

  return (
    <Section as="section" aria-label={t("region")} relative padX={false} padY="none" minH="100dvh" className="isolate">
      <Fragment key={tick}>
        <div className="section-pad flex min-h-[100dvh] flex-col justify-between gap-10 pt-32 pb-8 sm:pt-40 sm:pb-12 md:pt-44 md:pb-16 lg:gap-12 lg:pt-48 lg:pb-20 xl:pt-52 xl:pb-24">
          <motion.div {...fadeUp(reduce, 12, 0.1)}>
            <Text variant="label" tone="muted">
              {hero.label}
            </Text>
          </motion.div>

          <Stack gap={10} className="lg:gap-12">
            <Heading as="h1" level="display">
              {hero.headline.map((line, index) => (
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
            <motion.div {...fadeUp(reduce, 24, 0.55)}>
              <Text variant="editorial" leading="snug" tone="low" measure="comfort">
                {hero.intro}
              </Text>
            </motion.div>
            <motion.div {...fadeUp(reduce, 24, 0.75)}>
              <button type="button" onClick={scrollToForm} aria-label={hero.scrollCta} className={buttonClass("link")}>
                <span>{hero.scrollCta}</span>
                <ArrowDown aria-hidden strokeWidth={1.5} className="h-4 w-4" />
              </button>
            </motion.div>
          </Stack>

          <motion.div {...fadeUp(reduce, 24, 0.75)} className="lg:max-w-[42rem]">
            <PolicyList items={hero.policy} />
          </motion.div>
        </div>
      </Fragment>
    </Section>
  );
}
