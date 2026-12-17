export type LenticularDefaults = {
  readonly cardWidth: number;
  readonly aspectRatio: number;
  readonly gap: number;
  readonly borderRadius: number;
  readonly strips: number;
  readonly sweep: number;
  readonly refraction: number;
  readonly ridge: number;
  readonly foil: number;
  readonly foilScale: number;
  readonly tilt: number;
  readonly travel: number;
  readonly lift: number;
  readonly shadow: number;
  readonly inactiveScale: number;
  readonly inactiveDim: number;
  readonly perspective: number;
  readonly speed: number;
  readonly initialIndex: number;
  readonly maxDpr: number;
};

export const LENTICULAR_DEFAULTS = {
  cardWidth: 260,
  aspectRatio: 3 / 4,
  gap: 26,
  borderRadius: 14,
  strips: 56,
  sweep: 0.6,
  refraction: 0.32,
  ridge: 0.5,
  foil: 0.5,
  foilScale: 8,
  tilt: 14,
  travel: 0.64,
  lift: 40,
  shadow: 0.6,
  inactiveScale: 0.9,
  inactiveDim: 0.55,
  perspective: 1200,
  speed: 1,
  initialIndex: 2,
  maxDpr: 2,
} as const satisfies LenticularDefaults;

export function clamp(value: number, min: number, max: number): number {
  if (value <= min) return min;
  if (value >= max) return max;
  return value;
}

export function clampIndex(index: number, count: number): number {
  if (count <= 0) return 0;
  return clamp(Math.trunc(index), 0, count - 1);
}

export function stepIndex(params: {
  current: number;
  delta: number;
  count: number;
  loop?: boolean;
}): number {
  const { current, delta, count, loop = false } = params;
  if (count <= 0) return 0;
  const next = Math.trunc(current) + Math.trunc(delta);
  if (loop) {
    return ((next % count) + count) % count;
  }
  return clampIndex(next, count);
}

export function pointerToTurnProgress(params: {
  localX: number;
  cardWidth: number;
  travel: number;
}): number {
  const { localX, cardWidth, travel } = params;
  if (cardWidth <= 0) return 0;
  const safeTravel = Math.max(0.01, travel);
  const normalizedX = localX / cardWidth;
  return clamp(normalizedX / safeTravel + 0.5, 0, 1);
}

export function dragDeltaToTurnProgress(params: {
  deltaX: number;
  cardWidth: number;
  travel: number;
}): number {
  const { deltaX, cardWidth, travel } = params;
  if (cardWidth <= 0) return 0.5;
  const safeTravel = Math.max(0.01, travel);
  const normalized = -deltaX / (cardWidth * safeTravel);
  return clamp(0.5 + normalized * 0.5, 0, 1);
}

export function stripTurnProgress(params: {
  turn: number;
  stripIndex: number;
  stripCount: number;
  sweep: number;
}): number {
  const { turn, stripIndex, stripCount, sweep } = params;
  const clampedTurn = clamp(turn, 0, 1);
  if (stripCount <= 0) return clampedTurn;
  const clampedSweep = Math.max(0, sweep);
  if (clampedSweep === 0) return clampedTurn;
  const u = clamp((stripIndex + 0.5) / stripCount, 0, 1);
  const span = Math.max(0.2, 1 - Math.min(clampedSweep, 1.2) * 0.65);
  const lag = (1 - u) * clampedSweep;
  return clamp((clampedTurn * (span + clampedSweep) - lag) / span, 0, 1);
}

export function snapIndexFromThrow(params: {
  scrollIndex: number;
  velocityPxPerSec: number;
  stepPx: number;
  count: number;
}): number {
  const { scrollIndex, velocityPxPerSec, stepPx, count } = params;
  if (count <= 0) return 0;
  const safeStep = Math.max(1, stepPx);
  const throwOffset = clamp((-velocityPxPerSec * 0.16) / safeStep, -1.25, 1.25);
  return clampIndex(Math.round(scrollIndex + throwOffset), count);
}

export function hitTestCardSlot(params: {
  pointerX: number;
  viewportWidth: number;
  scrollIndex: number;
  cardWidth: number;
  gap: number;
  count: number;
}): number | null {
  const { pointerX, viewportWidth, scrollIndex, cardWidth, gap, count } = params;
  if (count <= 0) return null;
  const stepPx = cardWidth + gap;
  const centerX = viewportWidth * 0.5;
  for (let i = 0; i < count; i += 1) {
    const cardCenter = centerX + (i - scrollIndex) * stepPx;
    const scale = i === Math.round(scrollIndex) ? 1 : LENTICULAR_DEFAULTS.inactiveScale;
    const halfWidth = cardWidth * 0.5 * scale;
    if (pointerX >= cardCenter - halfWidth && pointerX <= cardCenter + halfWidth) {
      return i;
    }
  }
  return null;
}
