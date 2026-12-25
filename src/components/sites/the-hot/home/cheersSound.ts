const storageKey = "thehot:cheers-sound-at";
const cooldown = 24 * 60 * 60 * 1000;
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

export function scheduleCheersSound(delay: number) {
  let stopFizz: (() => void) | undefined;
  const timer = setTimeout(() => {
    const ctx = context;
    if (!ctx || ctx.state !== "running" || !recordings || !canPlayCheers()) return;
    if (document.querySelector('[data-splash-root]:not([data-splash="done"])')) return;

    const impact = ctx.currentTime;
    const start = impact + 0.1;
    const clink = ctx.createBufferSource();
    const fizz = ctx.createBufferSource();
    const volume = ctx.createGain();
    clink.buffer = recordings.clink;
    fizz.buffer = recordings.fizz;
    clink.connect(ctx.destination);
    fizz.connect(volume);
    volume.connect(ctx.destination);
    volume.gain.setValueAtTime(0, start);
    volume.gain.linearRampToValueAtTime(0.72, start + 0.32);
    volume.gain.linearRampToValueAtTime(0, start + recordings.fizz.duration);
    clink.start(impact);
    fizz.start(start);
    stopFizz = () => {
      const now = ctx.currentTime;
      if (now < start) {
        fizz.stop(now);
        return;
      }
      volume.gain.cancelAndHoldAtTime(now);
      volume.gain.linearRampToValueAtTime(0, now + 0.06);
      fizz.stop(now + 0.06);
    };
    fizz.onended = () => { stopFizz = undefined; };
    try {
      localStorage.setItem(storageKey, String(Date.now()));
    } catch {}
  }, delay);

  return () => {
    clearTimeout(timer);
    stopFizz?.();
    stopFizz = undefined;
  };
}
