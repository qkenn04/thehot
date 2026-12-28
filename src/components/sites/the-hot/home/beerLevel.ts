const FILL_LINE = 0.97;
const FILL_EXTRA = 90;

export function beerLevel(top: number, height: number, viewportHeight: number) {
  return Math.max(0, Math.min(1, (viewportHeight * FILL_LINE - top) / (height + FILL_EXTRA)));
}

export function buttonCenter({ height, buttonHeight, level, small }: { height: number; buttonHeight: number; level: number; small: boolean }) {
  const lowest = height - buttonHeight / 2 - (small ? 20 : 14);
  const rest = small ? lowest : height * 0.55;
  const surface = height * (1 - level);
  return Math.min(lowest, Math.max(rest, surface + buttonHeight * 0.3));
}
