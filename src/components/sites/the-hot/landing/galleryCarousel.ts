export function clampIndex(index: number, count: number): number {
  return Math.max(0, Math.min(Math.trunc(index), count - 1));
}

export function snapIndexFromThrow({ scrollIndex, velocityPxPerSec, stepPx, count }: {
  scrollIndex: number;
  velocityPxPerSec: number;
  stepPx: number;
  count: number;
}): number {
  const throwOffset = Math.max(-1.25, Math.min(1.25, -velocityPxPerSec * 0.16 / stepPx));
  return clampIndex(Math.round(scrollIndex + throwOffset), count);
}
