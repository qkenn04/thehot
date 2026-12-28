"use client";

import { useEffect, useRef } from "react";

export function useRevealOnce<T extends HTMLElement>(durationMs: number, prepare?: (element: T) => void) {
  const ref = useRef<T>(null);

  useEffect(() => {
    const element = ref.current;
    if (!element || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    if (element.getBoundingClientRect().top < window.innerHeight) return;
    prepare?.(element);
    element.dataset.reveal = "wait";
    let timer = 0;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        observer.disconnect();
        element.dataset.reveal = "play";
        timer = window.setTimeout(() => delete element.dataset.reveal, durationMs);
      },
      { rootMargin: "0px 0px -15% 0px" },
    );
    observer.observe(element);
    return () => {
      observer.disconnect();
      window.clearTimeout(timer);
      delete element.dataset.reveal;
    };
  }, [durationMs, prepare]);

  return ref;
}
