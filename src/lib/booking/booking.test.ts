import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { isPastSlot, validateWhen, validateWho } from "../../components/sites/nokto/reservation/validation";
import { bookingSchema } from "./schema";
import { buildBookingEmail } from "./BookingEmail";

const booking = {
  date: "2099-12-20", time: "19:00", guests: 4, name: "Nguyễn Lan",
  phone: "0901 234 567", email: "lan@example.com", notes: "Ngồi gần cửa sổ",
};

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date("2026-12-22T13:02:00.000Z"));
});
afterEach(() => vi.useRealTimers());

it.each([["16:30", true], ["20:00", true], ["20:30", false]])("checks today's slot %s", (time, expected) => {
  expect(isPastSlot("2026-12-22", time)).toBe(expected);
  expect(Boolean(validateWhen({ ...booking, date: "2026-12-22", time }).time)).toBe(expected);
});

it("rejects a slot at the exact current time and handles an empty date", () => {
  expect(isPastSlot("", "19:00")).toBe(false);
  expect(isPastSlot("2026-12-22", "20:02")).toBe(true);
});

it("accepts a future date and rejects past slots through bookingSchema", () => {
  expect(validateWhen({ ...booking, date: "2026-12-23", time: "16:30" }).time).toBeUndefined();
  expect(bookingSchema.safeParse({ ...booking, date: "2026-12-22", time: "16:30" }).success).toBe(false);
});

it("requires a callback number even with an email", () => {
  expect(validateWho({ ...booking, phone: "" }).phone).toBeTruthy();
});

it.each(["0901 234 567", "0901.234.567", "(0263) 3822 123", "+84 901 234 567", "84901234567", "+1 415 555 2671", "0044 20 7946 0958"])("accepts callable phone %s", (phone) => {
  expect(validateWho({ ...booking, phone }).phone).toBeUndefined();
});

it.each(["------", "......", "123456", "0901 234 56", "abc0901234567", "+"])("rejects uncallable phone %s", (phone) => {
  expect(validateWho({ ...booking, phone }).phone).toBeTruthy();
});

it.each([
  { date: "2000-01-01" }, { date: "2099-02-29" }, { time: "21:30" }, { guests: 9 },
  { guests: 1.5 }, { phone: "" }, { email: "invalid" }, { notes: "a".repeat(501) },
  { name: "a".repeat(101) }, { name: "Lan\r\nBcc: test@example.com" },
])("rejects invalid fields %o", (fields) => {
  expect(bookingSchema.safeParse({ ...booking, ...fields }).success).toBe(false);
});

it("accepts a booking without email or notes", () => {
  expect(bookingSchema.parse({ ...booking, email: undefined, notes: undefined })).toEqual({
    ...booking, email: "", notes: "", locale: "vi",
  });
});

it("renders the approved subject, contact links and escaped notes", async () => {
  const { subject, html } = await buildBookingEmail({ ...booking, date: "2026-12-20", notes: "<b>Lan</b>" });
  expect(subject).toBe("Đặt bàn: Nguyễn Lan, 4 khách, Chủ Nhật, 20/12/2026 19:00");
  for (const value of ["Chủ Nhật, 20/12/2026", "tel:0901234567", "mailto:lan@example.com", "&lt;b&gt;Lan&lt;/b&gt;"]) {
    expect(html).toContain(value);
  }
});

it("omits empty rows", async () => {
  const { html } = await buildBookingEmail({ ...booking, email: "", notes: "" });
  expect(html).not.toMatch(/Email|Ghi chú/);
});

it("defaults older booking requests to Vietnamese", () => {
  expect(bookingSchema.parse(booking).locale).toBe("vi");
});

it.each(["vi", "en"] as const)("marks only English bookings in the email (%s)", async (locale) => {
  const data = bookingSchema.parse({ ...booking, locale });
  expect(data.locale).toBe(locale);
  const { html, text } = await buildBookingEmail(data);
  for (const body of [html, text]) {
    expect(body.includes("Khách đặt từ bản tiếng Anh")).toBe(locale === "en");
  }
});
