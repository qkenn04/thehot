const storageKey = "thehot:cheers-sound-at";
const cooldown = 24 * 60 * 60 * 1000;
const activationGraceMs = 350;
const audioPath = "/sites/the-hot-beer-garden/audio/";

let context: AudioContext | undefined;
let loading: Promise<void> | undefined;
let recordings: { clink: AudioBuffer; fizz: AudioBuffer } | undefined;

export function canPlayCheers() {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return false;
  try {
    const saved = Number(localStorage.getItem(storageKey));
    const elapsed = Date.now() - saved;
    return !Number.isSafeInteger(saved) || saved <= 0 || elapsed < 0 || elapsed >= cooldown;
  } catch {
    return true;
  }
}

export function prepareCheersSound() {
  if (!canPlayCheers()) return;
  loading ??= (async () => {
    const decoder = new OfflineAudioContext(1, 1, 48000);
    const decode = async (filename: string) => {
      const response = await fetch(audioPath + filename);
      if (!response.ok) throw new Error("Could not load cheers audio");
      return decoder.decodeAudioData(await response.arrayBuffer());
    };
    const [clink, fizz] = await Promise.all([decode("cheers-clink.v1.mp3"), decode("cheers-fizz.v1.mp3")]);
    recordings = { clink, fizz };
  })().catch(() => { loading = undefined; });
  return loading;
}

export function unlockCheersSound() {
  if (!canPlayCheers()) return;
  try {
    context ??= new AudioContext();
    if (context.state !== "running") void context.resume().catch(() => {});
  } catch {}
}

function playCheersSound(ctx: AudioContext, clips: NonNullable<typeof recordings>) {
  const impact = ctx.currentTime;
  const start = impact + 0.1;
  const clink = ctx.createBufferSource();
  const fizz = ctx.createBufferSource();
  const envelope = ctx.createGain();
  const fade = ctx.createGain();
  clink.buffer = clips.clink;
  fizz.buffer = clips.fizz;
  clink.connect(ctx.destination);
  fizz.connect(envelope);
  envelope.connect(fade);
  fade.connect(ctx.destination);
  envelope.gain.setValueAtTime(0, start);
  envelope.gain.linearRampToValueAtTime(0.72, start + 0.32);
  envelope.gain.linearRampToValueAtTime(0, start + clips.fizz.duration);
  clink.start(impact);
  fizz.start(start);

  let fizzEnded = false;
  fizz.onended = () => { fizzEnded = true; };
  return () => {
    if (fizzEnded) return;
    const now = ctx.currentTime;
    if (now < start) {
      fizz.stop(now);
      return;
    }
    fade.gain.setValueAtTime(1, now);
    fade.gain.linearRampToValueAtTime(0, now + 0.06);
    fizz.stop(now + 0.06);
  };
}

export function scheduleCheersSound(delay: number) {
  let stopFizz: (() => void) | undefined;
  let cancelWait: (() => void) | undefined;
  const deadline = performance.now() + delay + activationGraceMs;
  const timer = setTimeout(() => {
    const ctx = context;
    const clips = recordings;
    if (!ctx || !clips || ctx.state === "closed" || performance.now() >= deadline) return;

    const playWhenRunning = () => {
      if (ctx.state !== "running") return;
      cancelWait?.();
      if (performance.now() >= deadline || !canPlayCheers()) return;
      if (document.querySelector('[data-splash-root]:not([data-splash="done"])')) return;

      stopFizz = playCheersSound(ctx, clips);
      try {
        localStorage.setItem(storageKey, String(Date.now()));
      } catch {}
    };
    if (ctx.state !== "running") {
      const expiry = setTimeout(() => cancelWait?.(), deadline - performance.now());
      cancelWait = () => {
        ctx.removeEventListener("statechange", playWhenRunning);
        clearTimeout(expiry);
        cancelWait = undefined;
      };
      ctx.addEventListener("statechange", playWhenRunning);
    }
    playWhenRunning();
  }, delay);

  return () => {
    clearTimeout(timer);
    cancelWait?.();
    stopFizz?.();
    stopFizz = undefined;
  };
}
