import { expect, it } from "vitest";
import {
  formatArchiveMonthLabel,
  getArchiveMonth,
  getArchiveMonths,
  getArchiveMonthStatus,
  localizeArchiveMonth,
} from "./archive";

it("provides December 2026 sample archive with all 6 events and no adjacent months", () => {
  const months = getArchiveMonths();
  expect(months.map((month) => month.slug)).toEqual(["2026-12"]);

  const december = getArchiveMonth("2026-12");
  expect(december).toBeDefined();
  expect(december?.previousSlug).toBeNull();
  expect(december?.nextSlug).toBeNull();
  expect(december?.events).toHaveLength(6);
  expect(december?.events.map((event) => event.id)).toEqual([
    "hoties-mua-hoi",
    "biet-doi-sieu-hot",
    "hot-lights-hot-nights",
    "oh-hot-christmas",
    "sax-y-night",
    "the-hot-countdown",
  ]);
  expect(getArchiveMonth("2026-11")).toBeUndefined();
});

it("formats month labels and localizes events for vi and en", () => {
  expect(formatArchiveMonthLabel("2026-12", "vi")).toBe("Tháng 12/2026");
  expect(formatArchiveMonthLabel("2026-12", "en")).toBe("December 2026");

  const month = getArchiveMonth("2026-12")!;
  const enMonth = localizeArchiveMonth(month, "en");
  expect(enMonth.events.find((event) => event.id === "sax-y-night")?.subtitle).toBe(
    "Saxophone performance",
  );
});

it("computes month status from event timings on 2026-12-23", () => {
  const month = getArchiveMonth("2026-12")!;
  const onDec23 = Date.parse("2026-12-23T07:10:00+07:00");
  const afterDec = Date.parse("2027-01-02T00:00:00+07:00");
  expect(getArchiveMonthStatus(month.events, onDec23)).toBe("upcoming");
  expect(getArchiveMonthStatus(month.events, afterDec)).toBe("past");
});
