"use client";

import { cancelFrame, frame, type FrameData } from "motion/react";
import { useEffect } from "react";

/** Lenis smooth wheel scrolling with the source's options, driven by Motion's frame loop. */
export function SmoothScroll() {
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let active = true;
    let destroy: (() => void) | undefined;
    const start = async () => {
      const { default: Lenis } = await import("lenis");
      if (!active) return;
      const lenis = new Lenis({
        duration: 1.2,
        easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
        smoothWheel: true,
        syncTouch: false,
        anchors: true,
        autoToggle: true,
      });
      const update = ({ timestamp }: FrameData) => lenis.raf(timestamp);
      frame.update(update, true);
      destroy = () => {
        cancelFrame(update);
        lenis.destroy();
      };
    };
    if (document.readyState === "complete") void start();
    else window.addEventListener("load", start, { once: true });

    return () => {
      active = false;
      window.removeEventListener("load", start);
      destroy?.();
    };
  }, []);

  return null;
}
