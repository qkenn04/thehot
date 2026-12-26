"use client";

import { useLocale, useTranslations } from "next-intl";
import { motion, useReducedMotion } from "motion/react";
import Image from "next/image";
import { EASE_CINEMA } from "../motion";
import { Section, Text } from "../ui";
import styles from "./About.module.css";
import { aboutContent } from "./content";

/** Three captioned photographs from the counter. */
export function AboutGallery() {
  const locale = useLocale() === "en" ? "en" : "vi";
  const t = useTranslations("about.sections");
  const about = aboutContent[locale];
  const reduce = !!useReducedMotion();

  return (
    <Section aria-label={locale === "en" ? t("atmosphere") : "Fragments from the counter"} relative padY="none">
      <div className="py-10 sm:py-12 lg:border-t lg:border-border-subtle lg:py-20">
        <ul className="flex flex-col gap-y-14 lg:grid lg:grid-cols-3 lg:gap-8 xl:gap-10">
          {about.gallery.map((item, index) => (
            <motion.li
              key={item.src}
              initial={reduce ? { opacity: 0 } : { opacity: 0, y: 24 }}
              whileInView={reduce ? { opacity: 1 } : { opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-10% 0px" }}
              transition={{ duration: 0.6, delay: 0.08 * index, ease: EASE_CINEMA }}
              className="relative"
            >
              <figure className="flex w-full max-w-[720px] flex-col gap-4 lg:max-w-none">
                <div className="relative aspect-[4/5] w-full overflow-hidden bg-surface">
                  <Image
                    src={item.src}
                    alt={item.alt}
                    fill
                    sizes="(min-width: 2400px) 600px, (min-width: 1024px) 30vw, 100vw"
                    className="object-cover"
                  />
                </div>
                <Text as="figcaption" variant="label" tone="accent-80" className={styles.labelDesktop}>
                  {item.caption}
                </Text>
              </figure>
            </motion.li>
          ))}
        </ul>
      </div>
    </Section>
  );
}
