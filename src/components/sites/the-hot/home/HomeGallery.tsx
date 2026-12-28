"use client";

import { useLocale, useTranslations } from "next-intl";
import { ArrowUpRight, Camera } from "lucide-react";
import { motion, useReducedMotion } from "motion/react";
import Image from "next/image";
import { useState, type PointerEvent } from "react";
import { Heading, Section, Text, cx } from "../../nokto/ui";
import { galleryContent } from "./content";
import galleryStyles from "./HomeGallery.module.css";
import { ImageLightbox } from "./ImageLightbox";
import { MoodStamp } from "./MoodStamp";
import { revealOnScroll } from "./motion";
import { useRevealOnce } from "./useRevealOnce";
import styles from "./HomeContent.module.css";

export function HomeGallery() {
  const english = useLocale() === "en";
  const t = useTranslations("home.gallery");
  const reduce = useReducedMotion() ?? false;
  const row = useRevealOnce<HTMLDivElement>(1800);
  const [expanded, setExpanded] = useState(0);
  const [openIndex, setOpenIndex] = useState<number | null>(null);
  const photos = galleryContent[english ? "en" : "vi"];

  const expandOnHover = (event: PointerEvent, index: number) => {
    if (event.pointerType === "mouse") setExpanded(index);
  };
  const select = (index: number) => {
    if (window.matchMedia("(min-width: 64rem)").matches && index !== expanded) setExpanded(index);
    else setOpenIndex(index);
  };

  return (
    <Section id="gallery" padY="lg-tight" tone="background" relative isolate className={cx(styles.contentSection, styles.gallerySection)} aria-labelledby="home-gallery-title">
      <motion.header {...revealOnScroll(reduce)} className={styles.sectionHeader}>
        <div className={styles.headerCopy}>
          <Text variant="label" tone="accent" className={styles.sectionLabel}><Camera aria-hidden size={14} /> {t("label")}</Text>
          <Heading as="h2" level="h1" id="home-gallery-title" className={styles.sectionTitle}>
            {english ? t("title") : <>Không gian <span className={styles.titleLine}>quán</span></>}
          </Heading>
          <Text tone="muted" measure="comfort" className={styles.headerDescription}>{t("description")}</Text>
        </div>
        <div className={styles.headerAside}>
          <MoodStamp />
          <a href="#events" className={styles.textLink}>{t("eventsLink")} <ArrowUpRight aria-hidden size={18} /></a>
        </div>
      </motion.header>

      <div ref={row} className={galleryStyles.row}>
        {photos.map((photo, index) => {
          const categoryLabel = t(photo.category);

          return (
            <button
              key={photo.id}
              type="button"
              className={galleryStyles.panel}
              data-open={index === expanded}
              aria-label={`${categoryLabel} ${photo.title}`}
              aria-haspopup="dialog"
              onPointerMove={(event) => expandOnHover(event, index)}
              onFocus={(event) => { if (event.currentTarget.matches(":focus-visible")) setExpanded(index); }}
              onClick={() => select(index)}
            >
              <span className={galleryStyles.frame}>
                <Image
                  src={photo.src}
                  alt={photo.alt}
                  fill
                  sizes="(max-width: 1023px) min(90vw, 28rem), (min-width: 110rem) 56rem, 52vw"
                  className={galleryStyles.image}
                />
                <span className={galleryStyles.shade} />
                <span className={galleryStyles.number}>{String(index + 1).padStart(2, "0")}</span>
                <span className={galleryStyles.vertical}>{photo.title}</span>
                <span className={galleryStyles.caption}>
                  <span className={galleryStyles.category}>{categoryLabel}</span>
                  <span className={galleryStyles.mask}><span className={galleryStyles.title}>{photo.title}</span></span>
                  <span className={galleryStyles.text}>{photo.caption}</span>
                </span>
                <span className={galleryStyles.ring} />
              </span>
              {index === 0 && <span className={galleryStyles.sticker}>{english ? t("sticker") : <>Đêm nay<br />phải vui!</>}</span>}
            </button>
          );
        })}
      </div>
      <ImageLightbox images={photos} index={openIndex} onIndexChange={setOpenIndex} onClose={() => setOpenIndex(null)} />
    </Section>
  );
}
