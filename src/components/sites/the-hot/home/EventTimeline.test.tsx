import { NextIntlClientProvider } from "next-intl";
import type { ComponentProps } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { expect, it, vi } from "vitest";
import messages from "../../../../../messages/vi.json";
import { EventTimeline } from "./EventTimeline";
import type { HomeEvent } from "./events";

vi.mock("@/i18n/navigation", () => ({
  Link: ({ href, ...rest }: ComponentProps<"a">) => <a href={href} {...rest} />,
}));

const now = Date.parse("2026-12-13T12:00:00+07:00");

const night = (day: number): HomeEvent => ({
  id: `night-${day}`, title: `Night ${day}`, poster: `/night-${day}.jpg`, posterAlt: `Night ${day}`, tags: [],
  timing: { kind: "scheduled", startsAt: `2026-12-${day}T19:00:00+07:00`, endsAt: `2026-12-${day}T23:00:00+07:00` },
});

function render(events: HomeEvent[], at = now) {
  const html = renderToStaticMarkup(
    <NextIntlClientProvider locale="vi" messages={messages} timeZone="Asia/Ho_Chi_Minh">
      <EventTimeline events={events} initialNow={at} />
    </NextIntlClientProvider>,
  );
  return {
    html,
    rows: html.match(/<li/g)?.length ?? 0,
    bookings: html.match(/data-track-location="event"[^>]*>Đặt bàn/g)?.length ?? 0,
  };
}

it("shows the empty state without events", () => {
  const empty = render([]);
  expect(empty.rows).toBe(0);
  expect(empty.html).toContain(messages.home.events.empty.all.title);
});

it("lists one event as the night to book", () => {
  expect(render([night(19)])).toMatchObject({ rows: 1, bookings: 1 });
});

it("lists seven events by date with one night to book", () => {
  const seven = render([26, 10, 24, 12, 31, 19, 15].map(night));
  expect(seven).toMatchObject({ rows: 7, bookings: 1 });
  expect([...seven.html.matchAll(/<h3[^>]*>(Night \d+)<\/h3>/g)].map(match => match[1]))
    .toEqual([10, 12, 15, 19, 24, 26, 31].map(day => `Night ${day}`));
});

it("keeps every row small once the month is over", () => {
  const over = render([night(10), night(12)], Date.parse("2026-12-30T12:00:00+07:00"));
  expect(over).toMatchObject({ rows: 2, bookings: 0 });
  expect(over.html.match(/aria-haspopup="dialog"/g)).toHaveLength(2);
});
