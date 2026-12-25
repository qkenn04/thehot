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
  const save = browser();
  vi.stubGlobal("document", { querySelector: () => introActive ? {} : null });
  const start = vi.fn();
  const stop = vi.fn();
  const gain = { setValueAtTime: vi.fn(), linearRampToValueAtTime: vi.fn(), cancelAndHoldAtTime: vi.fn() };
  const clip = { duration: 1.55 };
  vi.stubGlobal("fetch", vi.fn(async () => ({ ok: true, arrayBuffer: async () => new ArrayBuffer(2) })));
  vi.stubGlobal("OfflineAudioContext", class { decodeAudioData = async () => clip; });
  vi.stubGlobal("AudioContext", class {
    state = state;
    currentTime = 5;
    resume = async () => {};
    createBufferSource = () => ({ connect: vi.fn(), start, stop });
    createGain = () => ({ connect: vi.fn(), gain });
  });
  const { prepareCheersSound, unlockCheersSound, scheduleCheersSound } = await import("./cheersSound");
  await prepareCheersSound();
  unlockCheersSound();
  const cancel = scheduleCheersSound(299);
  await vi.advanceTimersByTimeAsync(298);
  expect(start).not.toHaveBeenCalled();
  expect(save).not.toHaveBeenCalled();
  await vi.advanceTimersByTimeAsync(1);
  if (plays) {
    expect(start.mock.calls).toEqual([[5], [5.1]]);
    expect(save).toHaveBeenCalledExactlyOnceWith(key, expect.any(String));
    cancel();
    expect(stop).toHaveBeenCalledWith(5);
  } else {
    expect(start).not.toHaveBeenCalled();
    expect(save).not.toHaveBeenCalled();
  }
});
