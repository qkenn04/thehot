import { describe, expect, it } from "vitest";
import { clampIndex, snapIndexFromThrow } from "./galleryCarousel";

describe("clampIndex", () => {
  it("keeps navigation within the available cards", () => {
    expect(clampIndex(-1, 7)).toBe(0);
    expect(clampIndex(3, 7)).toBe(3);
    expect(clampIndex(7, 7)).toBe(6);
    expect(clampIndex(2, 0)).toBe(0);
  });
});

describe("snapIndexFromThrow", () => {
  it("snaps to the nearest card without momentum", () => {
    expect(snapIndexFromThrow({ scrollIndex: 2.3, velocityPxPerSec: 0, stepPx: 286, count: 7 })).toBe(2);
  });

  it("uses the direction and speed of a flick to choose a card", () => {
    expect(snapIndexFromThrow({ scrollIndex: 2.3, velocityPxPerSec: -900, stepPx: 286, count: 7 })).toBe(3);
    expect(snapIndexFromThrow({ scrollIndex: 1.8, velocityPxPerSec: 900, stepPx: 286, count: 7 })).toBe(1);
  });

  it("limits a throw and stops at the endpoints", () => {
    expect(snapIndexFromThrow({ scrollIndex: 2, velocityPxPerSec: -9000, stepPx: 286, count: 7 })).toBe(3);
    expect(snapIndexFromThrow({ scrollIndex: 6, velocityPxPerSec: -900, stepPx: 286, count: 7 })).toBe(6);
    expect(snapIndexFromThrow({ scrollIndex: 0, velocityPxPerSec: 900, stepPx: 286, count: 7 })).toBe(0);
  });
});
