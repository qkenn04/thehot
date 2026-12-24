type PlaybackContext = Pick<AudioContext, "state" | "resume" | "close">;

type SplashFizzOptions<Context extends PlaybackContext> = {
  gestures: EventTarget;
  reducedMotion: boolean;
  state: () => string | null;
  elapsed: () => number;
  createContext: () => Context;
  play: (context: Context, elapsed: number) => (seconds: number) => void;
};

export function startSplashFizz<Context extends PlaybackContext>(options: SplashFizzOptions<Context>) {
  const gestureTypes = ["pointerdown", "pointerup", "touchend", "keydown"];
  const isActive = () => {
    const state = options.state();
    return state === "wait" || state === "play";
  };
  let context: Context | undefined;
  let fade: ((seconds: number) => void) | undefined;
  let closeTimer: ReturnType<typeof setTimeout> | undefined;

  const removeGestures = () => {
    for (const type of gestureTypes) options.gestures.removeEventListener(type, unlock);
  };

  const stop = () => {
    removeGestures();
    clearTimeout(closeTimer);
    const closing = context;
    context = undefined;
    if (closing) {
      try {
        void closing.close().catch(() => {});
      } catch {}
    }
  };

  const update = () => {
    if (!context) return;
    if (!isActive()) {
      if (options.state() !== "exit" || !fade) {
        stop();
      } else if (closeTimer === undefined) {
        removeGestures();
        try {
          fade(0.65);
          closeTimer = setTimeout(stop, 650);
        } catch {
          stop();
        }
      }
      return;
    }
    if (context.state !== "running" || fade) return;
    removeGestures();
    if (options.state() === "wait") return;
    try {
      fade = options.play(context, options.elapsed());
    } catch {
      stop();
    }
  };

  async function unlock() {
    if (!context || !isActive()) return;
    try {
      await context.resume();
      update();
    } catch {
      stop();
    }
  }

  if (!options.reducedMotion && isActive()) {
    try {
      context = options.createContext();
      if (context.state !== "running") {
        for (const type of gestureTypes) options.gestures.addEventListener(type, unlock, { passive: true });
      }
      update();
    } catch {
      stop();
    }
  }
  return { update, stop };
}

const RISE_START = 0.15;
const RISE_END = 2.4;
const FIZZ_END = 3.4;

function fizzLevel(time: number) {
  if (time < RISE_END) return Math.max(0, (time - RISE_START) / (RISE_END - RISE_START));
  return Math.max(0, (FIZZ_END - time) / (FIZZ_END - RISE_END));
}

export function playSplashFizz(context: BaseAudioContext, elapsed: number) {
  const start = context.currentTime;
  const offset = Math.max(0, elapsed);
  if (offset >= FIZZ_END) return () => {};

  const end = start + FIZZ_END - offset;
  const output = context.createGain();
  output.connect(context.destination);

  const buffer = context.createBuffer(1, Math.ceil(context.sampleRate * 0.24), context.sampleRate);
  const samples = buffer.getChannelData(0);
  for (let index = 0; index < samples.length; index++) samples[index] = Math.random() * 2 - 1;
  const noise = context.createBufferSource();
  noise.buffer = buffer;
  noise.loop = true;

  const highpass = context.createBiquadFilter();
  highpass.type = "highpass";
  highpass.frequency.value = 2000;
  const bandpass = context.createBiquadFilter();
  bandpass.type = "bandpass";
  bandpass.frequency.value = 5400;
  bandpass.Q.value = 0.8;
  const bed = context.createGain();
  noise.connect(highpass).connect(bandpass).connect(bed).connect(output);

  bed.gain.setValueAtTime(0, start);
  for (let time = Math.max(RISE_START, offset + 0.018); time < FIZZ_END; time += 0.09) {
    bed.gain.linearRampToValueAtTime(fizzLevel(time) * (0.18 + Math.random() * 0.07), start + time - offset);
  }
  bed.gain.linearRampToValueAtTime(0, end);
  noise.start(start, offset % buffer.duration);
  noise.stop(end);

  const bubbles = context.createBufferSource();
  bubbles.buffer = context.createBuffer(1, Math.ceil((FIZZ_END - offset) * context.sampleRate), context.sampleRate);
  const pops = bubbles.buffer.getChannelData(0);
  for (let time = Math.max(RISE_START, offset); time < FIZZ_END - 0.015;) {
    const spacing = 0.022 + (1 - fizzLevel(time)) * 0.12;
    time += Math.max(0.015, spacing * (0.55 + Math.random()));
    if (time >= FIZZ_END - 0.015) break;

    const first = Math.floor((time - offset) * context.sampleRate);
    const length = Math.floor((0.003 + Math.random() * 0.012) * context.sampleRate);
    const amplitude = fizzLevel(time) * (0.09 + Math.random() * 0.07);
    const cyclesPerSample = (2400 + Math.random() * 6200) / context.sampleRate;

    for (let index = 0; index < length; index++) {
      const progress = index / length;
      const phase = 2 * Math.PI * cyclesPerSample * index * (1 - 0.175 * progress);
      const envelope = Math.min(1, progress * 10) * (1 - progress) ** 3;
      pops[first + index] = Math.sin(phase) * envelope * amplitude;
    }
  }
  bubbles.connect(output);
  bubbles.start(start);

  return (seconds: number) => {
    const now = context.currentTime;
    output.gain.setValueAtTime(1, now);
    output.gain.linearRampToValueAtTime(0, now + seconds);
  };
}
