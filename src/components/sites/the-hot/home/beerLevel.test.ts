import { expect, it } from "vitest";
import { beerLevel, buttonCenter } from "./beerLevel";

it("fills the glass as the block scrolls up and drains it on the way back", () => {
  expect(beerLevel(900, 220, 900)).toBe(0);
  expect(beerLevel(563, 220, 900)).toBeCloseTo(1);
  expect(beerLevel(0, 220, 900)).toBe(1);
  expect(beerLevel(700, 220, 900)).toBeLessThan(beerLevel(600, 220, 900));
});

it("floats the button on the beer without leaving the glass", () => {
  const wide = { height: 220, buttonHeight: 92, small: false };
  expect(buttonCenter({ ...wide, level: 1 })).toBeCloseTo(121);
  expect(buttonCenter({ ...wide, level: 0.4 })).toBeCloseTo(159.6, 0);
  expect(buttonCenter({ ...wide, level: 0 })).toBe(160);
});

it("keeps the button at the bottom of the narrow glass", () => {
  const narrow = { height: 290, buttonHeight: 66, small: true };
  expect(buttonCenter({ ...narrow, level: 0 })).toBe(237);
  expect(buttonCenter({ ...narrow, level: 1 })).toBe(237);
});
