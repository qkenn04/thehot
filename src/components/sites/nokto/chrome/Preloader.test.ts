import { afterEach, expect, it, vi } from "vitest";
import { mountIntro } from "./Preloader";

function openIntro(initial = "play", preloadResult = "loaded") {
  const element = { style: { display: "" }, getAnimations: () => [] };
  let state = initial;
  const root = {
    getAttribute: () => state,
    setAttribute: (_name: string, value: string) => { state = value; },
  };
  const script = documentScript();
  const canvas = { isConnected: true };
  let runningCanvas: typeof canvas | null = null;
  const preload = { getAttribute: (name: string) => name === "href" ? "/intro.js" : preloadResult };
  const append = vi.fn();
  const unmount = vi.fn();
  let notify = () => {};
  vi.stubGlobal("document", {
    body: { append },
    fonts: { ready: Promise.resolve() },
    createElement: () => script,
    getElementById: (id: string) => id === "the-hot-v6" ? runningCanvas : preload,
  });
  vi.stubGlobal("window", { requestIdleCallback: (fn: () => void) => fn() });
  vi.stubGlobal("MutationObserver", class {
    constructor(callback: () => void) { notify = callback; }
    observe() {}
    disconnect() {}
  });
  const dispose = Reflect.apply(mountIntro, undefined, [element, root, unmount]);
  return {
    element, root, script, append, unmount, dispose,
    notify: () => notify(),
    runCanvas: () => { runningCanvas = canvas; },
    removeCanvas: () => { canvas.isConnected = false; notify(); },
  };
}

function documentScript() {
  const handlers: Record<"onload" | "onerror", (() => void) | null> = { onload: null, onerror: null };
  return {
    ...handlers,
    src: "",
    dataset: { hero: "" },
    remove: vi.fn(),
  };
}

afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

it("inserts V6 once, uncovers the hero at 2.1 seconds and finishes when the canvas leaves", async () => {
  vi.useFakeTimers();
  const page = openIntro();
  await vi.advanceTimersByTimeAsync(0);
  page.notify();
  expect(page.append).toHaveBeenCalledExactlyOnceWith(page.script);
  expect(page.script.dataset.hero).toBe("[data-splash-hero]");
  page.runCanvas();
  page.script.onload?.();
  await vi.advanceTimersByTimeAsync(2099);
  expect(page.root.getAttribute()).toBe("play");
  expect(page.element.style.display).toBe("");
  await vi.advanceTimersByTimeAsync(1);
  expect(page.root.getAttribute()).toBe("exit");
  expect(page.element.style.display).toBe("none");
  page.removeCanvas();
  expect(page.root.getAttribute()).toBe("done");
  expect(page.unmount).toHaveBeenCalledOnce();
  page.dispose();
});

it.each(["onload", "onerror"] as const)("falls back when %s leaves no canvas", async (event) => {
  vi.useFakeTimers();
  const page = openIntro();
  await vi.advanceTimersByTimeAsync(0);
  page.script[event]?.();
  expect(page.root.getAttribute()).toBe("exit");
  await vi.advanceTimersByTimeAsync(0);
  expect(page.root.getAttribute()).toBe("done");
  page.dispose();
});

it("does not execute V6 after the cap when preload is stalled", async () => {
  vi.useFakeTimers();
  const page = openIntro("play", "");
  await vi.advanceTimersByTimeAsync(0);
  expect(page.append).not.toHaveBeenCalled();
  page.root.setAttribute("data-splash", "exit");
  page.notify();
  await vi.advanceTimersByTimeAsync(0);
  expect(page.root.getAttribute()).toBe("done");
  expect(page.append).not.toHaveBeenCalled();
  page.dispose();
});

it("finishes if V6 removes its canvas before the reveal", async () => {
  vi.useFakeTimers();
  const page = openIntro();
  await vi.advanceTimersByTimeAsync(0);
  page.runCanvas();
  page.script.onload?.();
  page.removeCanvas();
  expect(page.root.getAttribute()).toBe("done");
  page.dispose();
});
