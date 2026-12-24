import { THE_HOT_ASSET_BASE } from "../site";

const BEER_OPEN_AUDIO = `${THE_HOT_ASSET_BASE}/audio/beer-open.v1.m4a`;

type SplashFizzOptions = {
  gestures: EventTarget;
  reducedMotion: boolean;
  state: () => string | null;
  createContext: () => AudioContext;
};

export function startSplashFizz(options: SplashFizzOptions) {
  const gestureTypes = ["pointerdown", "pointerup", "touchend", "keydown"];
  const isActive = () => {
    const state = options.state();
    return state === "wait" || state === "play";
  };
  const download = new AbortController();
  let context: AudioContext | undefined;
  let buffer: AudioBuffer | undefined;
  let output: GainNode | undefined;
  let closeTimer: ReturnType<typeof setTimeout> | undefined;

  const removeGestures = () => {
    for (const type of gestureTypes) options.gestures.removeEventListener(type, unlock);
  };

  const stop = () => {
    download.abort();
    removeGestures();
    clearTimeout(closeTimer);
    const closing = context;
    context = undefined;
    if (closing) {
      closing.removeEventListener("statechange", update);
      try {
        void closing.close().catch(() => {});
      } catch {}
    }
  };

  const update = () => {
    if (!context) return;
    if (!isActive()) {
      if (options.state() !== "exit" || !output) {
        stop();
      } else if (closeTimer === undefined) {
        removeGestures();
        try {
          const now = context.currentTime;
          output.gain.setValueAtTime(1, now);
          output.gain.linearRampToValueAtTime(0, now + 0.65);
          closeTimer = setTimeout(stop, 650);
        } catch {
          stop();
        }
      }
      return;
    }
    if (context.state !== "running" || output || !buffer) return;
    removeGestures();
    try {
      const source = context.createBufferSource();
      output = context.createGain();
      source.buffer = buffer;
      source.connect(output);
      output.connect(context.destination);
      source.start(0, 0);
    } catch {
      stop();
    }
  };

  async function unlock() {
    if (!context || context.state === "running" || !isActive()) return;
    try {
      await context.resume();
      update();
    } catch {
      stop();
    }
  }

  async function loadAudio() {
    try {
      const response = await fetch(BEER_OPEN_AUDIO, { priority: "low", signal: download.signal });
      if (!context || !isActive()) return;
      if (!response.ok) {
        stop();
        return;
      }
      const bytes = await response.arrayBuffer();
      if (!context || !isActive()) return;
      buffer = await context.decodeAudioData(bytes);
      update();
    } catch {
      stop();
    }
  }

  if (!options.reducedMotion && isActive()) {
    try {
      context = options.createContext();
      context.addEventListener("statechange", update);
      if (context.state !== "running") {
        for (const type of gestureTypes) options.gestures.addEventListener(type, unlock, { passive: true });
      }
      void loadAudio();
    } catch {
      stop();
    }
  }
  return { update, stop };
}
