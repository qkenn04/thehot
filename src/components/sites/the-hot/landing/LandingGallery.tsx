"use client";

import { useTranslations } from "next-intl";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { animate, motion, useMotionValue, useTransform, type MotionValue } from "motion/react";
import Image from "next/image";
import { useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import { cx } from "@/components/sites/nokto/ui";
import { ImageLightbox } from "@/components/sites/the-hot/home/ImageLightbox";
import type { LandingPhoto } from "./content";
import { snapFromThrow, wrapIndex, wrappedOffset } from "./galleryCarousel";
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

function GalleryCard({
  photo,
  index,
  count,
  virtualIndex,
  isActive,
  buttonRef,
  onSelect,
}: {
  photo: LandingPhoto;
  index: number;
  count: number;
  virtualIndex: MotionValue<number>;
  isActive: boolean;
  buttonRef: (element: HTMLButtonElement | null) => void;
  onSelect: (button: HTMLButtonElement) => void;
}) {
  const x = useTransform(virtualIndex, (current) => wrappedOffset(index, current, count) * stepPx);

  return (
    <motion.div className={styles.slot} style={{ x }}>
      <button
        ref={buttonRef}
        type="button"
        tabIndex={isActive ? 0 : -1}
        aria-current={isActive ? "true" : undefined}
        aria-haspopup="dialog"
        className={styles.card}
        onPointerMove={tiltCard}
        onPointerDown={(event) => { delete event.currentTarget.dataset.tilt; }}
        onPointerLeave={(event) => { delete event.currentTarget.dataset.tilt; }}
        onClick={(event) => onSelect(event.currentTarget)}
      >
        <span className={styles.face}>
          <Image src={photo.src} alt={photo.alt} fill sizes={`${cardWidth}px`} draggable={false} className="object-cover" />
        </span>
      </button>
    </motion.div>
  );
}

export function LandingGallery({ photos }: { photos: readonly LandingPhoto[] }) {
  const t = useTranslations();
  const count = photos.length;
  const initialIndex = count <= 1 ? 0 : Math.min(2, count - 1);
  const [activeIndex, setActiveIndex] = useState(initialIndex);
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);
  const cards = useRef<Array<HTMLButtonElement | null>>([]);
  const panOrigin = useRef<number | null>(null);
  const suppressClick = useRef(false);
  const targetRef = useRef(initialIndex);
  const animRef = useRef<ReturnType<typeof animate> | null>(null);
  const virtualIndex = useMotionValue(initialIndex);

  const animateTo = (nextTarget: number) => {
    targetRef.current = nextTarget;
    setActiveIndex(wrapIndex(nextTarget, count));
    animRef.current?.stop();
    if (prefersReducedMotion()) {
      virtualIndex.jump(nextTarget);
      animRef.current = null;
    } else {
      animRef.current = animate(virtualIndex, nextTarget, { type: "spring", stiffness: 320, damping: 34 });
    }
  };

  const selectIndex = (index: number) => {
    if (count <= 1) return;
    const delta = wrappedOffset(index, targetRef.current, count);
    animateTo(targetRef.current + delta);
  };

  const step = (delta: number) => {
    if (count <= 1) return;
    animateTo(targetRef.current + delta);
  };

  const focusIndex = (index: number) => {
    cards.current[index]?.focus({ preventScroll: true });
  };

  const handleKey = (event: KeyboardEvent<HTMLElement>) => {
    if (event.altKey || event.ctrlKey || event.metaKey || count <= 1) return;
    let nextWrapped: number;
    switch (event.key) {
      case "ArrowLeft":
        step(-1);
        nextWrapped = wrapIndex(targetRef.current, count);
        break;
      case "ArrowRight":
        step(1);
        nextWrapped = wrapIndex(targetRef.current, count);
        break;
      case "Home":
        selectIndex(0);
        nextWrapped = 0;
        break;
      case "End":
        selectIndex(count - 1);
        nextWrapped = count - 1;
        break;
      default:
        return;
    }
    event.preventDefault();
    focusIndex(nextWrapped);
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
            if (count <= 1) return;
            if (panOrigin.current === null) {
              if (Math.abs(offset.x) < 6 || Math.abs(offset.x) <= Math.abs(offset.y)) return;
              suppressClick.current = true;
              animRef.current?.stop();
              virtualIndex.stop();
              panOrigin.current = virtualIndex.get();
            }
            const nextVirtual = panOrigin.current - offset.x / stepPx;
            virtualIndex.set(nextVirtual);
            const nextWrapped = wrapIndex(Math.round(nextVirtual), count);
            if (nextWrapped !== activeIndex) setActiveIndex(nextWrapped);
          }}
          onPanEnd={(event, { velocity }) => {
            if (panOrigin.current === null) return;
            panOrigin.current = null;
            const { target } = snapFromThrow({
              scrollIndex: virtualIndex.get(),
              velocityPxPerSec: event.type === "pointercancel" || prefersReducedMotion() ? 0 : velocity.x,
              stepPx,
              count,
            });
            animateTo(target);
          }}
        >
          <div
            className={cx(
              styles.viewport,
              count >= 3 && styles.viewportMasked,
              count === 2 && styles.viewportMaskedPair,
            )}
            style={{ width: count * stepPx }}
          >
            <div className={styles.track}>
              {photos.map((photo, index) => (
                <GalleryCard
                  key={photo.src}
                  photo={photo}
                  index={index}
                  count={count}
                  virtualIndex={virtualIndex}
                  isActive={index === activeIndex}
                  buttonRef={(element) => { cards.current[index] = element; }}
                  onSelect={(button) => {
                    selectIndex(index);
                    button.focus({ preventScroll: true });
                    setLightboxIndex(index);
                  }}
                />
              ))}
            </div>
          </div>
        </motion.div>

        <div className="mx-auto flex w-fit max-w-full items-center gap-1 px-1 pt-1">
          <button type="button" aria-label={t("gallery.previous")} className={arrowClass} disabled={count <= 1} onClick={() => step(-1)}>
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

          <button type="button" aria-label={t("gallery.next")} className={arrowClass} disabled={count <= 1} onClick={() => step(1)}>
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
