import { describe, expect, it } from "vitest";
import { snapFromThrow, wrapIndex, wrappedOffset } from "./galleryCarousel";

describe("wrapIndex", () => {
  it("wraps positive and negative indices around count", () => {
    expect(wrapIndex(-1, 7)).toBe(6);
    expect(wrapIndex(-8, 7)).toBe(6);
    expect(wrapIndex(0, 7)).toBe(0);
    expect(wrapIndex(3, 7)).toBe(3);
    expect(wrapIndex(7, 7)).toBe(0);
    expect(wrapIndex(10, 7)).toBe(3);
  });

  it("handles count of 0, 1, 2, and even counts", () => {
    expect(wrapIndex(2, 0)).toBe(0);
    expect(wrapIndex(-1, 1)).toBe(0);
    expect(wrapIndex(3, 1)).toBe(0);
    expect(wrapIndex(-1, 2)).toBe(1);
    expect(wrapIndex(2, 2)).toBe(0);
    expect(wrapIndex(-1, 6)).toBe(5);
    expect(wrapIndex(6, 6)).toBe(0);
  });
});

describe("wrappedOffset", () => {
  it("centers 7 cards symmetrically around any active card", () => {
    const offsetsFrom2 = Array.from({ length: 7 }, (_, i) => wrappedOffset(i, 2, 7));
    expect(offsetsFrom2).toEqual([-2, -1, 0, 1, 2, 3, -3]);

    const offsetsFrom6 = Array.from({ length: 7 }, (_, i) => wrappedOffset(i, 6, 7));
    expect(offsetsFrom6).toEqual([1, 2, 3, -3, -2, -1, 0]);

    const offsetsFrom7 = Array.from({ length: 7 }, (_, i) => wrappedOffset(i, 7, 7));
    expect(offsetsFrom7).toEqual([0, 1, 2, 3, -3, -2, -1]);
  });

  it("computes the shortest path across the seam", () => {
    expect(wrappedOffset(0, 6, 7)).toBe(1);
    expect(wrappedOffset(6, 0, 7)).toBe(-1);
    expect(wrappedOffset(1, 5, 7)).toBe(3);
    expect(wrappedOffset(5, 1, 7)).toBe(-3);
  });

  it("wraps fractional references smoothly across -count/2 and +count/2", () => {
    expect(wrappedOffset(6, 2.49, 7)).toBeCloseTo(-3.49, 5);
    expect(wrappedOffset(6, 2.51, 7)).toBeCloseTo(3.49, 5);
  });

  it("handles count of 1, 2, and even counts", () => {
    expect(wrappedOffset(0, 0, 1)).toBe(0);
    expect(wrappedOffset(1, 0, 2)).toBe(-1);
    expect(wrappedOffset(0, 1, 2)).toBe(-1);
    const offsetsEven = Array.from({ length: 6 }, (_, i) => wrappedOffset(i, 0, 6));
    expect(offsetsEven).toEqual([0, 1, 2, -3, -2, -1]);
  });
});

describe("snapFromThrow", () => {
  it("snaps to the nearest card without momentum", () => {
    expect(snapFromThrow({ scrollIndex: 2.3, velocityPxPerSec: 0, stepPx: 286, count: 7 })).toEqual({ target: 2, index: 2 });
  });

  it("uses the direction and speed of a flick to choose a card", () => {
    expect(snapFromThrow({ scrollIndex: 2.3, velocityPxPerSec: -900, stepPx: 286, count: 7 })).toEqual({ target: 3, index: 3 });
    expect(snapFromThrow({ scrollIndex: 1.8, velocityPxPerSec: 900, stepPx: 286, count: 7 })).toEqual({ target: 1, index: 1 });
  });

  it("continues across the seam when thrown past the endpoints", () => {
    expect(snapFromThrow({ scrollIndex: 6.3, velocityPxPerSec: -900, stepPx: 286, count: 7 })).toEqual({ target: 7, index: 0 });
    expect(snapFromThrow({ scrollIndex: -0.3, velocityPxPerSec: 900, stepPx: 286, count: 7 })).toEqual({ target: -1, index: 6 });
    expect(snapFromThrow({ scrollIndex: 2, velocityPxPerSec: -9000, stepPx: 286, count: 7 })).toEqual({ target: 3, index: 3 });
  });

  it("handles count of 1, 2, and even counts", () => {
    expect(snapFromThrow({ scrollIndex: 0.4, velocityPxPerSec: -900, stepPx: 286, count: 1 })).toEqual({ target: 0, index: 0 });
    expect(snapFromThrow({ scrollIndex: 1.4, velocityPxPerSec: -900, stepPx: 286, count: 2 })).toEqual({ target: 2, index: 0 });
    expect(snapFromThrow({ scrollIndex: 5.4, velocityPxPerSec: -900, stepPx: 286, count: 6 })).toEqual({ target: 6, index: 0 });
  });
});
