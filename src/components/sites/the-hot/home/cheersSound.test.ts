import { afterEach, expect, it, vi } from "vitest";

const key = "thehot:cheers-sound-at";

function browser(saved: string | null = null, blocked = false) {
  const getItem = vi.fn(() => {
    if (blocked) throw new Error("Storage blocked");
    return saved;
  });
  const setItem = vi.fn(() => {
    if (blocked) throw new Error("Storage blocked");
  });
  vi.stubGlobal("localStorage", { getItem, setItem });
  vi.stubGlobal("matchMedia", () => ({ matches: false }));
  return setItem;
}

afterEach(() => {
  vi.resetModules();
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

it("does not warm up audio again within 24 hours", async () => {
  browser(String(Date.now() - 5000));
  const { canPlayCheers } = await import("./cheersSound");
  expect(canPlayCheers()).toBe(false);
});

it("allows playback when storage is blocked, expired or from the future", async () => {
  const { canPlayCheers } = await import("./cheersSound");
  browser(null, true);
  expect(canPlayCheers()).toBe(true);
  browser(String(Date.now() - 86_400_001));
  expect(canPlayCheers()).toBe(true);
  browser(String(Date.now() + 5000));
  expect(canPlayCheers()).toBe(true);
});

it.each([
  { state: "running", introActive: false, plays: true },
  { state: "suspended", introActive: false, plays: false },
  { state: "running", introActive: true, plays: false },
])("plays and saves only when allowed ($state, intro active: $introActive)", async ({ state, introActive, plays }) => {
  vi.useFakeTimers();
  const audio = playbackBrowser(introActive);
  if (state === "running") audio.allowResume();
  const { prepareCheersSound, unlockCheersSound, scheduleCheersSound } = await import("./cheersSound");
  await prepareCheersSound();
  unlockCheersSound();
  const cancel = scheduleCheersSound(299);
  await vi.advanceTimersByTimeAsync(298);
  expect(audio.start).not.toHaveBeenCalled();
  expect(audio.save).not.toHaveBeenCalled();
  await vi.advanceTimersByTimeAsync(1);
  if (plays) {
    expect(audio.start.mock.calls).toEqual([[5], [5.1]]);
    expect(audio.save).toHaveBeenCalledExactlyOnceWith(key, expect.any(String));
    cancel();
    expect(audio.stop).toHaveBeenCalledWith(5);
  } else {
    expect(audio.start).not.toHaveBeenCalled();
    expect(audio.save).not.toHaveBeenCalled();
  }
});

function playbackBrowser(introActive = false) {
  const save = browser();
  vi.stubGlobal("document", { querySelector: () => introActive ? {} : null });
  vi.stubGlobal("fetch", vi.fn(async () => ({ ok: true, arrayBuffer: async () => new ArrayBuffer(2) })));
  vi.stubGlobal("OfflineAudioContext", class { decodeAudioData = async () => ({ duration: 1.55 }); });

  const start = vi.fn();
  const stop = vi.fn();
  const fade = vi.fn();
  const events = new EventTarget();
  let clock = 5;
  let state = "suspended";
  let canResume = false;
  vi.stubGlobal("AudioContext", class {
    get state() { return state; }
    get currentTime() { return clock; }
    addEventListener = events.addEventListener.bind(events);
    removeEventListener = events.removeEventListener.bind(events);
    resume = async () => {
      if (!canResume) return;
      state = "running";
      events.dispatchEvent(new Event("statechange"));
    };
    createBufferSource = () => ({ connect: vi.fn(), start, stop });
    createGain = () => ({ connect: vi.fn(), gain: { setValueAtTime: vi.fn(), linearRampToValueAtTime: fade } });
    destination = {};
  });

  return { save, start, stop, fade, setClock: (time: number) => { clock = time; }, allowResume: () => { canResume = true; } };
}

it("fades playing bubbles without cancelAndHoldAtTime", async () => {
  vi.useFakeTimers();
  const audio = playbackBrowser();
  const { prepareCheersSound, unlockCheersSound, scheduleCheersSound } = await import("./cheersSound");
  await prepareCheersSound();
  audio.allowResume();
  unlockCheersSound();
  const leave = scheduleCheersSound(299);
  await vi.advanceTimersByTimeAsync(299);
  audio.setClock(5.25);
  expect(() => leave()).not.toThrow();
  expect(audio.fade).toHaveBeenLastCalledWith(0, 5.31);
  expect(audio.stop).toHaveBeenCalledWith(5.31);
});

it.each([
  { releaseAfter: 100, plays: true },
  { releaseAfter: 500, plays: false },
])("handles audio unlocking on pointerup $releaseAfter ms after impact", async ({ releaseAfter, plays }) => {
  vi.useFakeTimers();
  const audio = playbackBrowser();
  const { prepareCheersSound, unlockCheersSound, scheduleCheersSound } = await import("./cheersSound");
  await prepareCheersSound();
  const pointer = new EventTarget();
  pointer.addEventListener("pointerup", unlockCheersSound);
  unlockCheersSound();
  scheduleCheersSound(299);
  await vi.advanceTimersByTimeAsync(299 + releaseAfter);
  expect(audio.start).not.toHaveBeenCalled();
  expect(audio.save).not.toHaveBeenCalled();
  audio.allowResume();
  pointer.dispatchEvent(new Event("pointerup"));
  if (plays) {
    expect(audio.start.mock.calls).toEqual([[5], [5.1]]);
    expect(audio.save).toHaveBeenCalledExactlyOnceWith(key, expect.any(String));
  } else {
    expect(audio.start).not.toHaveBeenCalled();
    expect(audio.save).not.toHaveBeenCalled();
  }
});
