import { expect, it } from "vitest";
import { site } from "../site";
import { about } from "./content";

it("shows the same opening time in the About numbers as in the site data", () => {
  const opening = about.numbers[1];
  expect(`${opening.value}${opening.suffix}`).toBe(site.hours.opens);
});
