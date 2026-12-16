import { expect, it } from "vitest";
import { homeEvents } from "./content";
import { filterEvents, getEventDate, getEventStatus, getEventTimeRange } from "./events";

it("contains the four confirmed December 2026 date-only events", () => {
  expect(homeEvents.map((event) => ({
    id: event.id,
    title: event.title,
    subtitle: event.subtitle,
    poster: event.poster,
    posterAlt: event.posterAlt,
    tags: event.tags,
    description: event.description,
    illustrative: event.illustrative,
    timing: event.timing,
  }))).toEqual([
    {
      id: "hot-lights-hot-nights",
      title: "Hot Lights, Hot Nights",
      subtitle: "Special game",
      poster: "/sites/the-hot-beer-garden/images/events-2026-12.jpg",
      posterAlt: "Lịch sự kiện tháng 12 tại The Hot Beer Garden",
      tags: [],
      description: undefined,
      illustrative: undefined,
      timing: { kind: "scheduled", dateOnly: true, startsAt: "2026-12-19T00:00:00+07:00", endsAt: "2026-12-20T00:00:00+07:00" },
    },
    {
      id: "oh-hot-christmas",
      title: "Oh Hot! It's Christmas It's Time",
      subtitle: "Performance Pia House",
      poster: "/sites/the-hot-beer-garden/images/events-2026-12.jpg",
      posterAlt: "Lịch sự kiện tháng 12 tại The Hot Beer Garden",
      tags: [],
      description: undefined,
      illustrative: undefined,
      timing: { kind: "scheduled", dateOnly: true, startsAt: "2026-12-24T00:00:00+07:00", endsAt: "2026-12-25T00:00:00+07:00" },
    },
    {
      id: "sax-y-night",
      title: "Sax-y Night",
      subtitle: "Biểu diễn Saxophone",
      poster: "/sites/the-hot-beer-garden/images/events-2026-12.jpg",
      posterAlt: "Lịch sự kiện tháng 12 tại The Hot Beer Garden",
      tags: [],
      description: undefined,
      illustrative: undefined,
      timing: { kind: "scheduled", dateOnly: true, startsAt: "2026-12-26T00:00:00+07:00", endsAt: "2026-12-27T00:00:00+07:00" },
    },
    {
      id: "the-hot-countdown",
      title: "The Hot Countdown",
      subtitle: "Performance Pia House",
      poster: "/sites/the-hot-beer-garden/images/events-2026-12.jpg",
      posterAlt: "Lịch sự kiện tháng 12 tại The Hot Beer Garden",
      tags: [],
      description: undefined,
      illustrative: undefined,
      timing: { kind: "scheduled", dateOnly: true, startsAt: "2026-12-31T00:00:00+07:00", endsAt: "2027-01-01T00:00:00+07:00" },
    },
  ]);

  for (const event of homeEvents) {
    expect(getEventTimeRange(event)).toBeNull();
  }
  expect(homeEvents.map((event) => getEventDate(event))).toEqual([
    { label: "19/12", year: "2026" },
    { label: "24/12", year: "2026" },
    { label: "26/12", year: "2026" },
    { label: "31/12", year: "2026" },
  ]);
});

it("filters upcoming, live, and past states accurately across December", () => {
  const before = Date.parse("2026-12-16T18:00:00+07:00");
  expect(filterEvents(homeEvents, "all", before).map((e) => e.id)).toEqual([
    "the-hot-countdown",
    "sax-y-night",
    "oh-hot-christmas",
    "hot-lights-hot-nights",
  ]);
  expect(filterEvents(homeEvents, "upcoming", before).map((e) => e.id)).toEqual([
    "hot-lights-hot-nights",
    "oh-hot-christmas",
    "sax-y-night",
    "the-hot-countdown",
  ]);
  expect(filterEvents(homeEvents, "live", before)).toEqual([]);
  expect(filterEvents(homeEvents, "past", before)).toEqual([]);

  const onDec19 = Date.parse("2026-12-19T20:00:00+07:00");
  expect(getEventStatus(homeEvents[0], onDec19)).toBeNull();
  expect(filterEvents(homeEvents, "upcoming", onDec19).map((e) => e.id)).toEqual([
    "oh-hot-christmas",
    "sax-y-night",
    "the-hot-countdown",
  ]);
  expect(filterEvents(homeEvents, "live", onDec19)).toEqual([]);
  expect(filterEvents(homeEvents, "past", onDec19)).toEqual([]);

  const onDec20 = Date.parse("2026-12-20T00:00:00+07:00");
  expect(filterEvents(homeEvents, "upcoming", onDec20)).toHaveLength(3);
  expect(filterEvents(homeEvents, "past", onDec20).map((e) => e.id)).toEqual([
    "hot-lights-hot-nights",
  ]);

  const afterAll = Date.parse("2027-01-01T00:00:00+07:00");
  expect(filterEvents(homeEvents, "upcoming", afterAll)).toEqual([]);
  expect(filterEvents(homeEvents, "live", afterAll)).toEqual([]);
  expect(filterEvents(homeEvents, "past", afterAll).map((e) => e.id)).toEqual([
    "the-hot-countdown",
    "sax-y-night",
    "oh-hot-christmas",
    "hot-lights-hot-nights",
  ]);
});
