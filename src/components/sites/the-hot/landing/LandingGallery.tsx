"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { useReducedMotion } from "motion/react";
import Image from "next/image";
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type KeyboardEvent,
  type MouseEvent,
  type PointerEvent,
} from "react";
import { cx } from "@/components/sites/nokto/ui";
import { ImageLightbox, type LightboxImage } from "@/components/sites/the-hot/home/ImageLightbox";
import type { LandingPhoto } from "./content";
import {
  clamp,
  clampIndex,
  dragDeltaToTurnProgress,
  hitTestCardSlot,
  LENTICULAR_DEFAULTS,
  pointerToTurnProgress,
  snapIndexFromThrow,
  stepIndex,
} from "./lenticularMath";
import { LenticularRenderer, supportsWebGL2 } from "./lenticularWebgl";

type GalleryMode = "pending" | "webgl" | "fallback";

const emptySubscribe = () => () => {};
const getServerWebGLSupport = () => null;

function subscribeReducedMotion(onStoreChange: () => void): () => void {
  if (typeof window === "undefined") return () => {};
  const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
  mq.addEventListener("change", onStoreChange);
  return () => mq.removeEventListener("change", onStoreChange);
}

function getReducedMotionSnapshot(): boolean {
  if (typeof window === "undefined") return false;
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function getReducedMotionServerSnapshot(): boolean {
  return false;
}

type DragState = {
  pointerId: number;
  startX: number;
  startY: number;
  startScrollIndex: number;
  lastX: number;
  lastTime: number;
  velocityX: number;
  isDragging: boolean;
};

export function LandingGallery({ photos }: { photos: readonly LandingPhoto[] }) {
  const motionReduced = useReducedMotion() ?? false;
  const mediaReduced = useSyncExternalStore(
    subscribeReducedMotion,
    getReducedMotionSnapshot,
    getReducedMotionServerSnapshot,
  );
  const prefersReducedMotion = motionReduced || mediaReduced;
  const webglSupported = useSyncExternalStore(
    emptySubscribe,
    supportsWebGL2,
    getServerWebGLSupport,
  );
  const count = photos.length;
  const initialIndex = clampIndex(LENTICULAR_DEFAULTS.initialIndex, count);

  const [contextFailed, setContextFailed] = useState(false);
  const [activeIndex, setActiveIndex] = useState<number>(initialIndex);
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);

  const mode: GalleryMode =
    webglSupported === null
      ? "pending"
      : prefersReducedMotion || !webglSupported || contextFailed
        ? "fallback"
        : "webgl";

  const sectionRef = useRef<HTMLElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const fallbackTrackRef = useRef<HTMLDivElement>(null);
  const cardButtonRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const fallbackCardRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const rendererRef = useRef<LenticularRenderer | null>(null);
  const texturesLoadedRef = useRef(false);

  const animRef = useRef({
    scrollIndex: initialIndex,
    activeIndex: initialIndex,
    hoveredCard: null as number | null,
    hoverAmount: 0,
    targetHover: 0,
    turn: 0,
    targetTurn: 0,
    pointerY: 0,
    targetPointerY: 0,
    isDragging: false,
    needsRender: true,
  });

  const dragRef = useRef<DragState | null>(null);

  const lightboxImages: LightboxImage[] = photos.flatMap((photo) => [
    { src: photo.src, alt: photo.alt, title: photo.alt },
    { src: photo.flipSrc, alt: photo.flipAlt, title: photo.flipAlt },
  ]);

  const openCardLightbox = useCallback((cardIndex: number, flipped: boolean) => {
    const safeIndex = clampIndex(cardIndex, count);
    setLightboxIndex(safeIndex * 2 + (flipped ? 1 : 0));
  }, [count]);

  useEffect(() => {
    animRef.current.activeIndex = activeIndex;
    animRef.current.needsRender = true;
  }, [activeIndex]);

  useEffect(() => {
    if (mode !== "fallback") return;
    const track = fallbackTrackRef.current;
    const card = fallbackCardRefs.current[activeIndex];
    if (!track || !card) return;
    const targetLeft = card.offsetLeft - (track.clientWidth - card.clientWidth) * 0.5;
    track.scrollTo({ left: Math.max(0, targetLeft), behavior: "auto" });
  }, [mode, activeIndex]);

  useEffect(() => {
    if (mode !== "webgl") {
      if (rendererRef.current) {
        rendererRef.current.destroy();
        rendererRef.current = null;
      }
      texturesLoadedRef.current = false;
      return;
    }

    const canvas = canvasRef.current;
    const stage = stageRef.current;
    const section = sectionRef.current;
    if (!canvas || !stage || !section) return;

    const renderer = LenticularRenderer.create({
      canvas,
      cards: photos,
      onTextureReady: () => {
        animRef.current.needsRender = true;
      },
    });
    if (!renderer) {
      const id = window.requestAnimationFrame(() => setContextFailed(true));
      return () => window.cancelAnimationFrame(id);
    }
    rendererRef.current = renderer;
    texturesLoadedRef.current = false;

    const syncSize = () => {
      const rect = stage.getBoundingClientRect();
      renderer.resize(rect.width, rect.height, window.devicePixelRatio || 1);
      animRef.current.needsRender = true;
    };
    syncSize();

    const resizeObserver = new ResizeObserver(syncSize);
    resizeObserver.observe(stage);

    const startTextureLoad = () => {
      if (texturesLoadedRef.current) return;
      texturesLoadedRef.current = true;
      renderer.loadTextures(photos, animRef.current.activeIndex);
    };

    const intersectionObserver = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          startTextureLoad();
          intersectionObserver.disconnect();
        }
      },
      { rootMargin: "320px" },
    );
    intersectionObserver.observe(section);

    let loadFallbackTimer = 0;
    const onWindowLoad = () => {
      startTextureLoad();
    };
    if (document.readyState === "complete") {
      loadFallbackTimer = window.setTimeout(startTextureLoad, 80);
    } else {
      window.addEventListener("load", onWindowLoad, { once: true });
      loadFallbackTimer = window.setTimeout(startTextureLoad, 1500);
    }

    let rafId = 0;
    let lastTime = performance.now();

    const tick = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;
      const state = animRef.current;
      const rate = 1 - Math.exp(-dt * 12 * LENTICULAR_DEFAULTS.speed);

      if (!state.isDragging) {
        const scrollDiff = state.activeIndex - state.scrollIndex;
        if (Math.abs(scrollDiff) > 0.0005) {
          state.scrollIndex += scrollDiff * rate;
          state.needsRender = true;
        } else if (state.scrollIndex !== state.activeIndex) {
          state.scrollIndex = state.activeIndex;
          state.needsRender = true;
        }
      }

      const hoverDiff = state.targetHover - state.hoverAmount;
      if (Math.abs(hoverDiff) > 0.001) {
        state.hoverAmount += hoverDiff * rate;
        state.needsRender = true;
      } else if (state.hoverAmount !== state.targetHover) {
        state.hoverAmount = state.targetHover;
        state.needsRender = true;
      }

      const turnDiff = state.targetTurn - state.turn;
      if (Math.abs(turnDiff) > 0.001) {
        state.turn += turnDiff * rate;
        state.needsRender = true;
      } else if (state.turn !== state.targetTurn) {
        state.turn = state.targetTurn;
        state.needsRender = true;
      }

      const pyDiff = state.targetPointerY - state.pointerY;
      if (Math.abs(pyDiff) > 0.001) {
        state.pointerY += pyDiff * rate;
        state.needsRender = true;
      } else if (state.pointerY !== state.targetPointerY) {
        state.pointerY = state.targetPointerY;
        state.needsRender = true;
      }

      if (state.needsRender) {
        state.needsRender = false;
        renderer.render({
          scrollIndex: state.scrollIndex,
          activeIndex: state.hoveredCard ?? state.activeIndex,
          hoverAmount: state.hoverAmount,
          turn: state.turn,
          pointerY: state.pointerY,
          cardWidth: LENTICULAR_DEFAULTS.cardWidth,
          gap: LENTICULAR_DEFAULTS.gap,
        });
      }

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.clearTimeout(loadFallbackTimer);
      window.removeEventListener("load", onWindowLoad);
      intersectionObserver.disconnect();
      resizeObserver.disconnect();
      renderer.destroy();
      rendererRef.current = null;
    };
  }, [mode, photos]);

  const selectIndex = useCallback((nextIndex: number) => {
    const clamped = clampIndex(nextIndex, count);
    setActiveIndex(clamped);
    animRef.current.needsRender = true;
  }, [count]);

  const handlePointerDown = (event: PointerEvent<HTMLCanvasElement>) => {
    if (!event.isPrimary || event.button > 0) return;
    dragRef.current = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      startScrollIndex: animRef.current.scrollIndex,
      lastX: event.clientX,
      lastTime: performance.now(),
      velocityX: 0,
      isDragging: false,
    };
  };

  const handlePointerMove = (event: PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const pointerX = event.clientX - rect.left;
    const pointerYNorm = clamp((event.clientY - rect.top) / Math.max(1, rect.height) - 0.5, -0.5, 0.5);
    const drag = dragRef.current;

    if (drag && drag.pointerId === event.pointerId) {
      const dx = event.clientX - drag.startX;
      const dy = event.clientY - drag.startY;
      if (!drag.isDragging && Math.abs(dx) > 6 && Math.abs(dx) > Math.abs(dy) * 0.9) {
        drag.isDragging = true;
        animRef.current.isDragging = true;
        canvas.setPointerCapture(event.pointerId);
      }

      if (drag.isDragging) {
        const now = performance.now();
        const dt = Math.max(4, now - drag.lastTime);
        drag.velocityX = ((event.clientX - drag.lastX) / dt) * 1000;
        drag.lastX = event.clientX;
        drag.lastTime = now;

        const stepPx = LENTICULAR_DEFAULTS.cardWidth + LENTICULAR_DEFAULTS.gap;
        const rawScroll = drag.startScrollIndex - dx / stepPx;
        animRef.current.scrollIndex = clamp(rawScroll, -0.35, count - 1 + 0.35);
        animRef.current.hoveredCard = clampIndex(Math.round(animRef.current.scrollIndex), count);
        animRef.current.targetHover = 0.85;
        animRef.current.targetTurn = dragDeltaToTurnProgress({
          deltaX: dx,
          cardWidth: LENTICULAR_DEFAULTS.cardWidth,
          travel: LENTICULAR_DEFAULTS.travel,
        });
        animRef.current.targetPointerY = pointerYNorm * 0.4;
        animRef.current.needsRender = true;
        return;
      }
    }

    if (event.pointerType === "touch") return;

    const hit = hitTestCardSlot({
      pointerX,
      viewportWidth: rect.width,
      scrollIndex: animRef.current.scrollIndex,
      cardWidth: LENTICULAR_DEFAULTS.cardWidth,
      gap: LENTICULAR_DEFAULTS.gap,
      count,
    });

    if (hit !== null) {
      const stepPx = LENTICULAR_DEFAULTS.cardWidth + LENTICULAR_DEFAULTS.gap;
      const cardCenterX = rect.width * 0.5 + (hit - animRef.current.scrollIndex) * stepPx;
      const localX = pointerX - cardCenterX;
      animRef.current.hoveredCard = hit;
      animRef.current.targetHover = 1;
      animRef.current.targetTurn = pointerToTurnProgress({
        localX,
        cardWidth: LENTICULAR_DEFAULTS.cardWidth,
        travel: LENTICULAR_DEFAULTS.travel,
      });
      animRef.current.targetPointerY = pointerYNorm;
    } else {
      animRef.current.hoveredCard = null;
      animRef.current.targetHover = 0;
      animRef.current.targetTurn = 0;
      animRef.current.targetPointerY = 0;
    }
    animRef.current.needsRender = true;
  };

  const finishDragOrTap = (event: PointerEvent<HTMLCanvasElement>, cancelled: boolean) => {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== event.pointerId) return;
    dragRef.current = null;

    const canvas = canvasRef.current;
    if (canvas && canvas.hasPointerCapture(event.pointerId)) {
      canvas.releasePointerCapture(event.pointerId);
    }

    if (drag.isDragging) {
      animRef.current.isDragging = false;
      const stepPx = LENTICULAR_DEFAULTS.cardWidth + LENTICULAR_DEFAULTS.gap;
      const next = snapIndexFromThrow({
        scrollIndex: animRef.current.scrollIndex,
        velocityPxPerSec: drag.velocityX,
        stepPx,
        count,
      });
      selectIndex(next);
      if (event.pointerType === "touch" || cancelled) {
        animRef.current.hoveredCard = null;
        animRef.current.targetHover = 0;
        animRef.current.targetTurn = 0;
        animRef.current.targetPointerY = 0;
      }
      animRef.current.needsRender = true;
      return;
    }

    if (cancelled || !canvas) return;
    const rect = canvas.getBoundingClientRect();
    const pointerX = event.clientX - rect.left;
    const hit = hitTestCardSlot({
      pointerX,
      viewportWidth: rect.width,
      scrollIndex: animRef.current.scrollIndex,
      cardWidth: LENTICULAR_DEFAULTS.cardWidth,
      gap: LENTICULAR_DEFAULTS.gap,
      count,
    });

    if (hit !== null) {
      if (hit === activeIndex) {
        openCardLightbox(hit, animRef.current.turn > 0.5);
      } else {
        selectIndex(hit);
      }
    }
  };

  const handlePointerLeave = () => {
    if (animRef.current.isDragging) return;
    animRef.current.hoveredCard = null;
    animRef.current.targetHover = 0;
    animRef.current.targetTurn = 0;
    animRef.current.targetPointerY = 0;
    animRef.current.needsRender = true;
  };

  const handleCarouselKeyDown = (event: KeyboardEvent<HTMLElement>) => {
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    let next: number | null = null;
    if (event.key === "ArrowLeft") next = stepIndex({ current: activeIndex, delta: -1, count, loop: false });
    else if (event.key === "ArrowRight") next = stepIndex({ current: activeIndex, delta: 1, count, loop: false });
    else if (event.key === "Home") next = 0;
    else if (event.key === "End") next = count - 1;

    if (next === null) return;
    event.preventDefault();
    selectIndex(next);
    const targetButton = mode === "fallback" ? fallbackCardRefs.current[next] : cardButtonRefs.current[next];
    targetButton?.focus();
  };

  const handleCardButtonClick = (index: number, event: MouseEvent<HTMLButtonElement>) => {
    if (event.detail === 0 || index === activeIndex) {
      openCardLightbox(index, index === activeIndex && animRef.current.turn > 0.5);
      return;
    }
    selectIndex(index);
  };

  return (
    <>
      <section
        ref={sectionRef}
        aria-roledescription="carousel"
        aria-label="Ảnh The Hot Beer Garden"
        onKeyDown={handleCarouselKeyDown}
        className="w-full overflow-hidden select-none"
      >
        {mode === "fallback" ? (
          <div
            ref={fallbackTrackRef}
            role="list"
            className="flex snap-x snap-mandatory gap-[26px] overflow-x-auto px-4 py-10 sm:px-6 min-[1200px]:justify-center [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
          >
            {photos.map((photo, index) => {
              const isActive = index === activeIndex;
              return (
                <div key={photo.src} role="listitem" className="shrink-0 snap-center">
                  <button
                    ref={(el) => {
                      fallbackCardRefs.current[index] = el;
                    }}
                    type="button"
                    aria-label={photo.alt}
                    aria-current={isActive ? "true" : undefined}
                    aria-haspopup="dialog"
                    onFocus={() => selectIndex(index)}
                    onClick={() => openCardLightbox(index, false)}
                    className={cx(
                      "relative block h-[347px] w-[260px] overflow-hidden rounded-[14px] border border-border bg-surface text-left transition-opacity focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent",
                      isActive ? "opacity-100" : "opacity-65 hover:opacity-90",
                    )}
                  >
                    <Image
                      src={photo.src}
                      alt=""
                      fill
                      sizes="260px"
                      className="object-cover"
                    />
                  </button>
                </div>
              );
            })}
          </div>
        ) : (
          <div ref={stageRef} className="relative h-[430px] w-full">
            {mode === "webgl" && (
              <canvas
                ref={canvasRef}
                aria-hidden="true"
                onPointerDown={handlePointerDown}
                onPointerMove={handlePointerMove}
                onPointerUp={(event) => finishDragOrTap(event, false)}
                onPointerCancel={(event) => finishDragOrTap(event, true)}
                onPointerLeave={handlePointerLeave}
                className="block h-full w-full touch-pan-y"
              />
            )}
          </div>
        )}

        <div className="mx-auto flex w-fit items-center gap-2 px-4 pt-1">
          <button
            type="button"
            aria-label="Ảnh trước"
            disabled={activeIndex <= 0}
            onClick={() => {
              const next = stepIndex({ current: activeIndex, delta: -1, count, loop: false });
              selectIndex(next);
              if (next === 0) {
                const target = mode === "fallback" ? fallbackCardRefs.current[0] : cardButtonRefs.current[0];
                target?.focus();
              }
            }}
            className="flex h-11 w-11 items-center justify-center rounded-full text-muted transition-colors hover:text-foreground focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent disabled:pointer-events-none disabled:opacity-35"
          >
            <ChevronLeft aria-hidden size={20} strokeWidth={1.5} />
          </button>

          {mode === "fallback" ? (
            <div aria-hidden="true" className="flex items-center gap-1.5">
              {photos.map((photo, index) => (
                <span
                  key={photo.src}
                  className={cx(
                    "block h-[3px] w-7 rounded-full transition-colors duration-300",
                    index === activeIndex ? "bg-foreground" : "bg-zinc-700",
                  )}
                />
              ))}
            </div>
          ) : (
            <ul className="flex items-center gap-1">
              {photos.map((photo, index) => {
                const isActive = index === activeIndex;
                return (
                  <li key={photo.src}>
                    <button
                      ref={(el) => {
                        cardButtonRefs.current[index] = el;
                      }}
                      type="button"
                      aria-label={photo.alt}
                      aria-current={isActive ? "true" : undefined}
                      aria-haspopup="dialog"
                      onFocus={() => selectIndex(index)}
                      onClick={(event) => handleCardButtonClick(index, event)}
                      className="group flex h-11 w-9 items-center justify-center rounded-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent sm:w-11"
                    >
                      <span
                        aria-hidden="true"
                        className={cx(
                          "block h-[3px] w-7 rounded-full transition-colors duration-300",
                          isActive ? "bg-foreground" : "bg-zinc-700 group-hover:bg-zinc-500",
                        )}
                      />
                    </button>
                  </li>
                );
              })}
            </ul>
          )}

          <button
            type="button"
            aria-label="Ảnh sau"
            disabled={activeIndex >= count - 1}
            onClick={() => {
              const next = stepIndex({ current: activeIndex, delta: 1, count, loop: false });
              selectIndex(next);
              if (next === count - 1) {
                const target = mode === "fallback" ? fallbackCardRefs.current[count - 1] : cardButtonRefs.current[count - 1];
                target?.focus();
              }
            }}
            className="flex h-11 w-11 items-center justify-center rounded-full text-muted transition-colors hover:text-foreground focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent disabled:pointer-events-none disabled:opacity-35"
          >
            <ChevronRight aria-hidden size={20} strokeWidth={1.5} />
          </button>
        </div>
      </section>

      <ImageLightbox
        images={lightboxImages}
        index={lightboxIndex}
        onIndexChange={setLightboxIndex}
        onClose={() => setLightboxIndex(null)}
      />
    </>
  );
}
