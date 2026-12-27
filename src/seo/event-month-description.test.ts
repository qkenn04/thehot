import { expect, it } from "vitest";
import { eventMonthDescription } from "./event-month-description";

const describe = (titles: string[], locale: "vi" | "en" = "vi") =>
  eventMonthDescription(locale === "en" ? "December 2026" : "Tháng 12/2026", titles, locale);

it("names the nights in an event month description", () => {
  expect(describe(["A", "B", "C", "D", "D", "E"])).toBe("A, B, C và 2 đêm khác tại The Hot Beer Garden Đà Lạt trong tháng 12/2026.");
  expect(describe(["A", "B"])).toBe("A và B tại The Hot Beer Garden Đà Lạt trong tháng 12/2026.");
  expect(describe(["A", "B", "C", "D"], "en")).toBe("A, B, C and 1 more night at The Hot Beer Garden Da Lat in December 2026.");
});

it("falls back to a general description when a month has no events", () => {
  expect(describe([])).toBe("Các sự kiện tại The Hot Beer Garden Đà Lạt trong tháng 12/2026.");
});
