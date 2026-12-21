"use client";

import { useTranslations } from "next-intl";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { animate, motion, useMotionValue } from "motion/react";
import Image from "next/image";
import { useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import { cx } from "@/components/sites/nokto/ui";
import { ImageLightbox } from "@/components/sites/the-hot/home/ImageLightbox";
import type { LandingPhoto } from "./content";
import { clampIndex, snapIndexFromThrow } from "./galleryCarousel";
import styles from "./LandingGallery.module.css";

const cardWidth = 260;
const cardGap = 26;
const stepPx = cardWidth + cardGap;
const arrowClass = "flex size-11 shrink-0 items-center justify-center rounded-full text-muted hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent disabled:opacity-35";

function prefersReducedMotion() {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function tiltCard(event: PointerEvent<HTMLButtonElement>) {
  if (event.pointerType !== "mouse" || event.buttons !== 0 || prefersReducedMotion()) return;
  const card = event.currentTarget;
  const rect = card.getBoundingClientRect();
  const x = Math.max(0, Math.min(1, (event.clientX - rect.left) / rect.width));
  const y = Math.max(0, Math.min(1, (event.clientY - rect.top) / rect.height));

  card.style.setProperty("--tilt-x", `${(0.5 - y) * 28}deg`);
  card.style.setProperty("--tilt-y", `${(x - 0.5) * 28}deg`);
  card.style.setProperty("--foil-x", `${x * 100}%`);
  card.style.setProperty("--foil-y", `${y * 100}%`);
  card.dataset.tilt = "";
}

export function LandingGallery({ photos }: { photos: readonly LandingPhoto[] }) {
  const t = useTranslations();
  const count = photos.length;
  const initialIndex = clampIndex(2, count);
  const [activeIndex, setActiveIndex] = useState(initialIndex);
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);
  const cards = useRef<Array<HTMLButtonElement | null>>([]);
  const panOrigin = useRef<number | null>(null);
  const suppressClick = useRef(false);
  const x = useMotionValue(-initialIndex * stepPx);

  const selectIndex = (index: number) => {
    setActiveIndex(index);
    const target = -index * stepPx;
    if (prefersReducedMotion()) {
      x.jump(target);
    } else {
      void animate(x, target, { type: "spring", stiffness: 320, damping: 34 });
    }
  };

  const selectAndFocus = (index: number) => {
    selectIndex(index);
    cards.current[index]?.focus({ preventScroll: true });
  };

  const step = (delta: number) => {
    const index = clampIndex(activeIndex + delta, count);
    if (index === 0 || index === count - 1) selectAndFocus(index);
    else selectIndex(index);
  };

  const handleKey = (event: KeyboardEvent<HTMLElement>) => {
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    let index: number;
    switch (event.key) {
      case "ArrowLeft": index = clampIndex(activeIndex - 1, count); break;
      case "ArrowRight": index = clampIndex(activeIndex + 1, count); break;
      case "Home": index = 0; break;
      case "End": index = count - 1; break;
      default: return;
    }
    event.preventDefault();
    selectAndFocus(index);
  };

  if (count === 0) return null;

  return (
    <>
      <section
        aria-roledescription="carousel"
        aria-label={t("landing.gallery.label")}
        onKeyDown={handleKey}
        className="w-full select-none"
      >
        <motion.div
          className={styles.stage}
          onPointerDownCapture={() => { suppressClick.current = false; }}
          onClickCapture={(event) => {
            if (suppressClick.current && event.detail > 0) event.stopPropagation();
          }}
          onPan={(_, { offset }) => {
            if (panOrigin.current === null) {
              if (Math.abs(offset.x) < 6 || Math.abs(offset.x) <= Math.abs(offset.y)) return;
              suppressClick.current = true;
              x.stop();
              panOrigin.current = x.get();
            }
            const position = Math.min(0, Math.max(-(count - 1) * stepPx, panOrigin.current + offset.x));
            x.set(position);
            const index = clampIndex(Math.round(-position / stepPx), count);
            if (index !== activeIndex) setActiveIndex(index);
          }}
          onPanEnd={(event, { velocity }) => {
            if (panOrigin.current === null) return;
            panOrigin.current = null;
            selectIndex(snapIndexFromThrow({
              scrollIndex: -x.get() / stepPx,
              velocityPxPerSec: event.type === "pointercancel" || prefersReducedMotion() ? 0 : velocity.x,
              stepPx,
              count,
            }));
          }}
        >
          <motion.div
            className={styles.track}
            style={{ x, gap: cardGap, left: `calc(50% - ${cardWidth / 2}px)` }}
          >
            {photos.map((photo, index) => (
              <button
                key={photo.src}
                ref={(element) => { cards.current[index] = element; }}
                type="button"
                tabIndex={index === activeIndex ? 0 : -1}
                aria-current={index === activeIndex ? "true" : undefined}
                aria-haspopup="dialog"
                className={styles.card}
                style={{ width: cardWidth }}
                onPointerMove={tiltCard}
                onPointerDown={(event) => { delete event.currentTarget.dataset.tilt; }}
                onPointerLeave={(event) => { delete event.currentTarget.dataset.tilt; }}
                onClick={(event) => {
                  selectIndex(index);
                  event.currentTarget.focus({ preventScroll: true });
                  setLightboxIndex(index);
                }}
              >
                <span className={styles.face}>
                  <Image src={photo.src} alt={photo.alt} fill sizes={`${cardWidth}px`} draggable={false} className="object-cover" />
                </span>
              </button>
            ))}
          </motion.div>
        </motion.div>

        <div className="mx-auto flex w-fit max-w-full items-center gap-1 px-1 pt-1">
          <button type="button" aria-label={t("gallery.previous")} className={arrowClass} disabled={activeIndex === 0} onClick={() => step(-1)}>
            <ChevronLeft aria-hidden size={20} strokeWidth={1.5} />
          </button>

          <ul className="flex min-w-0 items-center">
            {photos.map((photo, index) => (
              <li key={photo.src} className="min-w-0">
                <button
                  type="button"
                  aria-label={photo.alt}
                  aria-current={index === activeIndex ? "true" : undefined}
                  onClick={() => selectIndex(index)}
                  className="group flex h-11 w-10 max-w-full items-center justify-center rounded-sm px-1 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent sm:w-11"
                >
                  <span aria-hidden="true" className={cx(
                    "h-[3px] w-7 rounded-full",
                    index === activeIndex ? "bg-foreground" : "bg-zinc-700 group-hover:bg-zinc-500",
                  )} />
                </button>
              </li>
            ))}
          </ul>

          <button type="button" aria-label={t("gallery.next")} className={arrowClass} disabled={activeIndex === count - 1} onClick={() => step(1)}>
            <ChevronRight aria-hidden size={20} strokeWidth={1.5} />
          </button>
        </div>
      </section>

      <ImageLightbox
        images={photos.map((photo) => ({ ...photo, title: photo.alt }))}
        index={lightboxIndex}
        onIndexChange={setLightboxIndex}
        onClose={() => setLightboxIndex(null)}
      />
    </>
  );
}
