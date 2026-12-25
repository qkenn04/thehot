import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
import { expect, it, vi } from "vitest";

const layout = readFileSync(new URL("./layout.tsx", import.meta.url), "utf8");
const source = layout.match(/const SPLASH_SCRIPT = `([^`]+)`;/)?.[1] ?? "";
if (!source) throw new Error("The inline splash script is missing");

const now = 1_800_000_000_000;
const day = 86_400_000;
const storageKey = "thehot:splash-seen-at";

function openPage(saved: string | null, storageBlocked?: "read" | "write", reducedMotion = false) {
  const attributes = new Map<string, string>();
  const root = {
    setAttribute: (name: string, value: string) => attributes.set(name, value),
    getAttribute: (name: string) => attributes.get(name) ?? null,
  };
  const script: { parentElement: typeof root; nextElementSibling?: object } = { parentElement: root };
  const frames: Array<() => void> = [];
  const localStorage = {
    getItem: vi.fn(() => {
      if (storageBlocked === "read") throw new Error("Storage access denied");
      return saved;
    }),
    setItem: vi.fn(() => {
      if (storageBlocked === "write") throw new Error("Storage quota exceeded");
    }),
  };
  const preloads: Record<string, string>[] = [];
  runInNewContext(source, {
    document: { currentScript: script, createElement: () => ({ addEventListener: () => {} }), head: { append: (link: Record<string, string>) => preloads.push(link) } },
    matchMedia: () => ({ matches: reducedMotion }),
    Date: { now: () => now },
    localStorage,
    requestAnimationFrame: (callback: () => void) => frames.push(callback),
    setTimeout: vi.fn(),
  });
  return {
    state: () => root.getAttribute("data-splash"),
    attachOverlay: () => { script.nextElementSibling = {}; },
    frame: () => frames.shift()?.(),
    frames,
    preloads,
    localStorage,
  };
}

it("skips a recent splash before scheduling any frames or writing storage", () => {
  const page = openPage(String(now - day + 1));
  expect(page.state()).toBe("done");
  expect(page.frames).toHaveLength(0);
  expect(page.preloads).toHaveLength(0);
  expect(page.localStorage.getItem).toHaveBeenCalledWith(storageKey);
  expect(page.localStorage.setItem).not.toHaveBeenCalled();
});

it.each([
  ["first visit", null],
  ["expired", String(now - day)],
  ["damaged", "broken"],
  ["not a decimal timestamp", `0x${now.toString(16)}`],
  ["empty", ""],
  ["future", String(now + 1)],
])("shows the splash when the saved timestamp is %s and writes only at playback", (_, saved) => {
  const page = openPage(saved);
  expect(page.state()).toBe("wait");
  expect(page.preloads).toEqual([expect.objectContaining({ rel: "preload", as: "script", href: "/sites/the-hot-beer-garden/intro/the-hot-v6.v1.js" })]);
  page.frame();
  expect(page.localStorage.setItem).not.toHaveBeenCalled();
  page.attachOverlay();
  page.frame();
  expect(page.state()).toBe("wait");
  expect(page.localStorage.setItem).not.toHaveBeenCalled();
  page.frame();
  expect(page.state()).toBe("play");
  expect(page.localStorage.setItem).toHaveBeenCalledExactlyOnceWith(storageKey, String(now));
});

it.each(["read", "write"] as const)("shows the splash when storage blocks %s", (operation) => {
  const page = openPage(null, operation);
  expect(page.state()).toBe("wait");
  page.attachOverlay();
  page.frame();
  page.frame();
  expect(page.state()).toBe("play");
});

it("skips reduced motion without touching storage or preloading", () => {
  const page = openPage(null, undefined, true);
  expect(page.state()).toBe("done");
  expect(page.frames).toHaveLength(0);
  expect(page.preloads).toHaveLength(0);
  expect(page.localStorage.getItem).not.toHaveBeenCalled();
  expect(page.localStorage.setItem).not.toHaveBeenCalled();
});
