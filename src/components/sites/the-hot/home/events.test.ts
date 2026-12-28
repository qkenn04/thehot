import { expect, it } from "vitest";
import { homeEvents } from "./content";
import { filterEvents, getEventDate, getEventStatus, getEventTimeRange, pickFeaturedEvent, type HomeEvent } from "./events";

it("contains all six confirmed December 2026 date-only events", () => {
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
    {
      id: "biet-doi-sieu-hot",
      title: "Biệt đội siêu hot",
      subtitle: "Performance Pia House",
      poster: "/sites/the-hot-beer-garden/images/events-2026-12-12.jpg",
      posterAlt: "Poster Biệt đội siêu hot ngày 12/12",
      tags: [],
      description: undefined,
      illustrative: undefined,
      timing: { kind: "scheduled", dateOnly: true, startsAt: "2026-12-12T00:00:00+07:00", endsAt: "2026-12-13T00:00:00+07:00" },
    },
    {
      id: "hoties-mua-hoi",
      title: "Hoties mùa hội",
      subtitle: "Performance Bạch Quệ",
      poster: "/sites/the-hot-beer-garden/images/events-2026-12-05.jpg",
      posterAlt: "Poster Hoties mùa hội ngày 05/12",
      tags: [],
      description: undefined,
      illustrative: undefined,
      timing: { kind: "scheduled", dateOnly: true, startsAt: "2026-12-05T00:00:00+07:00", endsAt: "2026-12-06T00:00:00+07:00" },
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
    { label: "12/12", year: "2026" },
    { label: "05/12", year: "2026" },
  ]);
});

it("sorts active and upcoming nearest-first before past newest-first by real time", () => {
  const onDec16 = Date.parse("2026-12-16T18:00:00+07:00");
  const shuffled = [
    homeEvents[5],
    homeEvents[3],
    homeEvents[0],
    homeEvents[4],
    homeEvents[2],
    homeEvents[1],
  ];
  expect(filterEvents(shuffled, "all", onDec16).map((e) => e.id)).toEqual([
    "hot-lights-hot-nights",
    "oh-hot-christmas",
    "sax-y-night",
    "the-hot-countdown",
    "biet-doi-sieu-hot",
    "hoties-mua-hoi",
  ]);
  expect(filterEvents(shuffled, "upcoming", onDec16).map((e) => e.id)).toEqual([
    "hot-lights-hot-nights",
    "oh-hot-christmas",
    "sax-y-night",
    "the-hot-countdown",
  ]);
  expect(filterEvents(shuffled, "live", onDec16)).toEqual([]);
  expect(filterEvents(shuffled, "past", onDec16).map((e) => e.id)).toEqual([
    "biet-doi-sieu-hot",
    "hoties-mua-hoi",
  ]);

  const onDec19 = Date.parse("2026-12-19T20:00:00+07:00");
  expect(getEventStatus(homeEvents[0], onDec19)).toBeNull();
  expect(filterEvents(shuffled, "all", onDec19).map((e) => e.id)).toEqual([
    "hot-lights-hot-nights",
    "oh-hot-christmas",
    "sax-y-night",
    "the-hot-countdown",
    "biet-doi-sieu-hot",
    "hoties-mua-hoi",
  ]);
  expect(filterEvents(shuffled, "upcoming", onDec19).map((e) => e.id)).toEqual([
    "oh-hot-christmas",
    "sax-y-night",
    "the-hot-countdown",
  ]);
  expect(filterEvents(shuffled, "past", onDec19).map((e) => e.id)).toEqual([
    "biet-doi-sieu-hot",
    "hoties-mua-hoi",
  ]);

  const onDec25 = Date.parse("2026-12-25T12:00:00+07:00");
  expect(filterEvents(shuffled, "all", onDec25).map((e) => e.id)).toEqual([
    "sax-y-night",
    "the-hot-countdown",
    "oh-hot-christmas",
    "hot-lights-hot-nights",
    "biet-doi-sieu-hot",
    "hoties-mua-hoi",
  ]);

  const afterAll = Date.parse("2027-01-01T00:00:00+07:00");
  expect(filterEvents(shuffled, "upcoming", afterAll)).toEqual([]);
  expect(filterEvents(shuffled, "live", afterAll)).toEqual([]);
  expect(filterEvents(shuffled, "past", afterAll).map((e) => e.id)).toEqual([
    "the-hot-countdown",
    "sax-y-night",
    "oh-hot-christmas",
    "hot-lights-hot-nights",
    "biet-doi-sieu-hot",
    "hoties-mua-hoi",
  ]);
});

it("places live timed events with upcoming before past", () => {
  const liveTimed: HomeEvent = {
    id: "live-tonight",
    title: "Live Tonight",
    subtitle: "DJ",
    poster: "/sites/the-hot-beer-garden/images/night.jpg",
    posterAlt: "Live",
    tags: [],
    timing: { kind: "scheduled", startsAt: "2026-12-16T19:00:00+07:00", endsAt: "2026-12-17T00:30:00+07:00" },
  };
  const now = Date.parse("2026-12-16T21:00:00+07:00");
  expect(getEventStatus(liveTimed, now)).toBe("live");
  expect(filterEvents([...homeEvents, liveTimed], "all", now).map((e) => e.id)).toEqual([
    "live-tonight",
    "hot-lights-hot-nights",
    "oh-hot-christmas",
    "sax-y-night",
    "the-hot-countdown",
    "biet-doi-sieu-hot",
    "hoties-mua-hoi",
  ]);
});

it("features the ongoing night, then the next one, and none once the month is over", () => {
  const night = (id: string, day: string): HomeEvent => ({
    id, title: id, poster: "", posterAlt: id, tags: [],
    timing: { kind: "scheduled", startsAt: `2026-12-${day}T19:00:00+07:00`, endsAt: `2026-12-${day}T23:00:00+07:00` },
  });
  const events = [night("c", "24"), night("a", "12"), night("b", "19")];
  const at = (value: string) => pickFeaturedEvent(events, Date.parse(value))?.id;
  expect(at("2026-12-19T20:00:00+07:00")).toBe("b");
  expect(at("2026-12-13T12:00:00+07:00")).toBe("b");
  expect(at("2026-12-30T12:00:00+07:00")).toBeUndefined();
  expect(pickFeaturedEvent([], Date.parse("2026-12-30T12:00:00+07:00"))).toBeUndefined();
});

it("treats a date-only event as ongoing on its day", () => {
  const today: HomeEvent = {
    id: "today", title: "today", poster: "", posterAlt: "today", tags: [],
    timing: { kind: "scheduled", dateOnly: true, startsAt: "2026-12-19T00:00:00+07:00", endsAt: "2026-12-20T00:00:00+07:00" },
  };
  const later: HomeEvent = { ...today, id: "later", timing: { kind: "scheduled", startsAt: "2026-12-25T19:00:00+07:00" } };
  expect(pickFeaturedEvent([later, today], Date.parse("2026-12-19T12:00:00+07:00"))?.id).toBe("today");
});
