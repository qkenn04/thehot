export function wrapIndex(index: number, count: number): number {
  if (count <= 0) return 0;
  const truncated = Math.trunc(index);
  return ((truncated % count) + count) % count;
}

export function wrappedOffset(index: number, reference: number, count: number): number {
  if (count <= 0) return 0;
  const raw = index - reference;
  const half = count / 2;
  const offset = (((raw % count) + count + half) % count) - half;
  return offset === 0 ? 0 : offset;
}

export function snapFromThrow({ scrollIndex, velocityPxPerSec, stepPx, count }: {
  scrollIndex: number;
  velocityPxPerSec: number;
  stepPx: number;
  count: number;
}): { target: number; index: number } {
  if (count <= 1) return { target: 0, index: 0 };
  const throwOffset = Math.max(-1.25, Math.min(1.25, (-velocityPxPerSec * 0.16) / stepPx));
  const target = Math.round(scrollIndex + throwOffset);
  return { target, index: wrapIndex(target, count) };
}
