"use client";

import { useEffect, useRef, useState } from "react";
import styles from "./Preloader.module.css";
import { SPLASH_LOGO } from "./splashLogo";

function whenIdle(timeout: number) {
  return new Promise<void>((resolve) => {
    if (typeof window.requestIdleCallback === "function") window.requestIdleCallback(() => resolve(), { timeout });
    else setTimeout(resolve, 50);
  });
}

export function mountIntro(element: HTMLElement, root: HTMLElement, unmount: () => void) {
  const preload = document.getElementById("splash-v6-preload");
  let active = true;
  let ready = false;
  let fading = false;
  let script: HTMLScriptElement | undefined;
  let canvas: HTMLElement | null;
  let revealTimer: ReturnType<typeof setTimeout> | undefined;

  function done() {
    if (!active) return;
    active = false;
    root.setAttribute("data-splash", "done");
    unmount();
  }

  function fade() {
    if (fading) return;
    fading = true;
    root.setAttribute("data-splash", "exit");
    void Promise.allSettled(element.getAnimations().map((animation) => animation.finished)).then(done);
  }

  function update() {
    if (!active) return;
    const state = root.getAttribute("data-splash");
    if (state === "done" || state === null) {
      active = false;
      unmount();
      return;
    }
    if (state === "exit" && !canvas) {
      fade();
      return;
    }
    if (canvas) {
      if (!canvas.isConnected) done();
      return;
    }
    if (!ready || state !== "play" || script) return;
    if (!preload || preload.getAttribute("data-result") === "failed") {
      fade();
      return;
    }
    if (preload.getAttribute("data-result") !== "loaded") return;

    script = document.createElement("script");
    script.src = preload.getAttribute("href") ?? "";
    script.dataset.hero = "[data-splash-hero]";
    script.onerror = fade;
    script.onload = () => {
      canvas = document.getElementById("the-hot-v6");
      if (!canvas) {
        fade();
        return;
      }
      revealTimer = setTimeout(() => {
        if (!active || !canvas?.isConnected) return;
        root.setAttribute("data-splash", "exit");
        element.style.display = "none";
      }, 2100);
    };
    document.body.append(script);
  }

  const observer = new MutationObserver(update);
  observer.observe(root, { attributeFilter: ["data-splash"] });
  observer.observe(document.body, { childList: true });
  if (preload) observer.observe(preload, { attributeFilter: ["data-result"] });
  queueMicrotask(update);
  void document.fonts.ready.then(() => whenIdle(500)).then(() => {
    if (!active) return;
    ready = true;
    update();
  });
  return () => {
    active = false;
    observer.disconnect();
    clearTimeout(revealTimer);
    if (script) {
      script.onload = null;
      script.onerror = null;
      script.remove();
    }
  };
}

export function Preloader() {
  const overlay = useRef<HTMLDivElement>(null);
  const [finished, setFinished] = useState(false);

  useEffect(() => {
    const element = overlay.current;
    const root = element?.closest<HTMLElement>("[data-splash-root]");
    if (!element || !root) return;
    return mountIntro(element, root, () => setFinished(true));
  }, []);

  if (finished) return null;

  return (
    <div ref={overlay} aria-hidden className={styles.overlay}>
      <svg viewBox={SPLASH_LOGO.viewBox} className={styles.logo}>
        <path fillRule="evenodd" d={SPLASH_LOGO.d} />
      </svg>
    </div>
  );
}
