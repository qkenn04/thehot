import { expect, it } from "vitest";
import { validateWho } from "../../components/sites/nokto/reservation/validation";
import { bookingSchema } from "./schema";
import { buildBookingEmail } from "./BookingEmail";

const booking = {
  date: "2099-12-20", time: "19:00", guests: 4, firstName: "Lan", lastName: "Nguyễn",
  phone: "0901 234 567", email: "lan@example.com", notes: "Ngồi gần cửa sổ",
};

it("requires a callback number even with an email", () => {
  expect(validateWho({ ...booking, phone: "" }).phone).toBeTruthy();
});

it.each([
  { date: "2000-01-01" }, { date: "2099-02-29" }, { time: "21:30" }, { guests: 9 },
  { guests: 1.5 }, { phone: "" }, { email: "invalid" }, { notes: "a".repeat(501) },
  { firstName: "a".repeat(51) }, { lastName: "Lan\r\nBcc: test@example.com" },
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
