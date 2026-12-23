"use client";

import { useLocale, useTranslations } from "next-intl";
import { motion, useReducedMotion } from "motion/react";
import { Fragment } from "react";
import { usePageTick } from "../chrome/PageTransition";
import { EASE_CINEMA, fadeUp } from "../motion";
import { Heading, Section, Stack, Text } from "../ui";
import { reservationContent } from "./content";
import styles from "./ReservationHero.module.css";

/** Compact opening: headline and short intro so the booking form begins above the fold. */
export function ReservationHero() {
  const reduce = useReducedMotion() ?? false;
  const tick = usePageTick();
  const { hero } = reservationContent[useLocale() === "en" ? "en" : "vi"];
  const t = useTranslations("reservation.hero");

  return (
    <Section as="section" aria-label={t("region")} relative padX={false} padY="none" className="isolate">
      <Fragment key={tick}>
        <div className="section-pad flex flex-col pt-28 pb-6 sm:pt-36 sm:pb-8 md:pt-48 md:pb-12 lg:pt-48 lg:pb-10 xl:pt-52 xl:pb-10">
          <Stack gap={3} className="sm:gap-4">
            <Heading
              as="h1"
              level="display"
              balance={false}
              className={styles.headline}
            >
              {hero.headline.map((line, index) => (
                <motion.span
                  key={line}
                  initial={reduce ? { opacity: 0 } : { opacity: 0, y: 24 }}
                  animate={reduce ? { opacity: 1 } : { opacity: 1, y: 0 }}
                  transition={{ duration: 0.7, delay: 0.15 + 0.1 * index, ease: EASE_CINEMA }}
                  className="block sm:inline"
                >
                  {index > 0 ? " " : null}
                  {line}
                </motion.span>
              ))}
            </Heading>
            <motion.div {...fadeUp(reduce, 16, 0.35)}>
              <Text variant="body" leading="snug" tone="low" measure="comfort">
                {hero.intro}
              </Text>
            </motion.div>
          </Stack>
        </div>
      </Fragment>
    </Section>
  );
}
