import { describe, expect, it } from "vitest";
import {
  clampIndex,
  dragDeltaToTurnProgress,
  hitTestCardSlot,
  LENTICULAR_DEFAULTS,
  pointerToTurnProgress,
  snapIndexFromThrow,
  stepIndex,
  stripTurnProgress,
} from "./lenticularMath";

describe("clampIndex", () => {
  it("clamps below zero and above count - 1", () => {
    expect(clampIndex(-3, 4)).toBe(0);
    expect(clampIndex(0, 4)).toBe(0);
    expect(clampIndex(2, 4)).toBe(2);
    expect(clampIndex(9, 4)).toBe(3);
  });

  it("returns zero when count is empty", () => {
    expect(clampIndex(2, 0)).toBe(0);
    expect(clampIndex(-1, -2)).toBe(0);
  });
});

describe("stepIndex", () => {
  it("clamps at boundaries when loop is off", () => {
    expect(stepIndex({ current: 0, delta: -1, count: 4, loop: false })).toBe(0);
    expect(stepIndex({ current: 3, delta: 1, count: 4, loop: false })).toBe(3);
    expect(stepIndex({ current: 1, delta: 1, count: 4, loop: false })).toBe(2);
    expect(stepIndex({ current: 2, delta: -1, count: 4, loop: false })).toBe(1);
  });

  it("wraps around when loop is enabled", () => {
    expect(stepIndex({ current: 0, delta: -1, count: 4, loop: true })).toBe(3);
    expect(stepIndex({ current: 3, delta: 1, count: 4, loop: true })).toBe(0);
  });
});

describe("pointerToTurnProgress", () => {
  it("maps center to 0.5 and travel bounds to 0 and 1", () => {
    const cardWidth = LENTICULAR_DEFAULTS.cardWidth;
    const travel = LENTICULAR_DEFAULTS.travel;
    const edge = (cardWidth * travel) / 2;

    expect(pointerToTurnProgress({ localX: 0, cardWidth, travel })).toBeCloseTo(0.5, 5);
    expect(pointerToTurnProgress({ localX: -edge, cardWidth, travel })).toBeCloseTo(0, 5);
    expect(pointerToTurnProgress({ localX: edge, cardWidth, travel })).toBeCloseTo(1, 5);
    expect(pointerToTurnProgress({ localX: -cardWidth / 2, cardWidth, travel })).toBe(0);
    expect(pointerToTurnProgress({ localX: cardWidth / 2, cardWidth, travel })).toBe(1);
  });
});

describe("dragDeltaToTurnProgress", () => {
  it("turns toward flip face on leftward drag and clamps within [0, 1]", () => {
    expect(dragDeltaToTurnProgress({ deltaX: 0, cardWidth: 260, travel: 0.64 })).toBeCloseTo(0.5, 5);
    expect(dragDeltaToTurnProgress({ deltaX: -200, cardWidth: 260, travel: 0.64 })).toBe(1);
    expect(dragDeltaToTurnProgress({ deltaX: 200, cardWidth: 260, travel: 0.64 })).toBe(0);
  });
});

describe("stripTurnProgress", () => {
  it("returns 0 for every strip at turn 0 and 1 for every strip at turn 1", () => {
    const strips = LENTICULAR_DEFAULTS.strips;
    for (let i = 0; i < strips; i += 1) {
      expect(stripTurnProgress({ turn: 0, stripIndex: i, stripCount: strips, sweep: 0.6 })).toBe(0);
      expect(stripTurnProgress({ turn: 1, stripIndex: i, stripCount: strips, sweep: 0.6 })).toBe(1);
    }
  });

  it("rakes progressively across strips during mid-turn when sweep > 0", () => {
    const strips = 56;
    const left = stripTurnProgress({ turn: 0.5, stripIndex: 0, stripCount: strips, sweep: 0.6 });
    const mid = stripTurnProgress({ turn: 0.5, stripIndex: 28, stripCount: strips, sweep: 0.6 });
    const right = stripTurnProgress({ turn: 0.5, stripIndex: 55, stripCount: strips, sweep: 0.6 });
    expect(left).toBeLessThan(mid);
    expect(mid).toBeLessThan(right);
    expect(left).toBeLessThan(0.05);
    expect(right).toBeGreaterThan(0.95);
  });

  it("turns all strips uniformly when sweep is zero", () => {
    expect(stripTurnProgress({ turn: 0.42, stripIndex: 0, stripCount: 56, sweep: 0 })).toBeCloseTo(0.42, 5);
    expect(stripTurnProgress({ turn: 0.42, stripIndex: 55, stripCount: 56, sweep: 0 })).toBeCloseTo(0.42, 5);
  });
});

describe("snapIndexFromThrow and hitTestCardSlot", () => {
  it("snaps cleanly with velocity throw and clamps to bounds", () => {
    expect(snapIndexFromThrow({ scrollIndex: 1.2, velocityPxPerSec: -900, stepPx: 286, count: 4 })).toBe(2);
    expect(snapIndexFromThrow({ scrollIndex: 3, velocityPxPerSec: -1200, stepPx: 286, count: 4 })).toBe(3);
    expect(snapIndexFromThrow({ scrollIndex: 0, velocityPxPerSec: 1200, stepPx: 286, count: 4 })).toBe(0);
  });

  it("identifies centered and neighbor cards at pointerX", () => {
    expect(
      hitTestCardSlot({
        pointerX: 640,
        viewportWidth: 1280,
        scrollIndex: 2,
        cardWidth: 260,
        gap: 26,
        count: 4,
      }),
    ).toBe(2);
    expect(
      hitTestCardSlot({
        pointerX: 640 - 286,
        viewportWidth: 1280,
        scrollIndex: 2,
        cardWidth: 260,
        gap: 26,
        count: 4,
      }),
    ).toBe(1);
  });
});
