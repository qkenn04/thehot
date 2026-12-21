import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { POST } from "../../app/api/reservation/route";

const sendMail = vi.hoisted(() => vi.fn());
vi.mock("nodemailer", () => ({ createTransport: () => ({ sendMail }) }));

const origin = "https://thehot.vn";
const valid = JSON.stringify({
  date: "2099-12-20", time: "19:00", guests: 4, firstName: "Lan", lastName: "Nguyễn", phone: "0901234567",
});

beforeEach(() => {
  vi.stubEnv("NEXT_PUBLIC_SITE_URL", origin);
  vi.stubEnv("SMTP_HOST", "smtp.example.com");
  vi.stubEnv("SMTP_PORT", "587");
  vi.stubEnv("SMTP_USER", "booking@example.com");
  vi.stubEnv("SMTP_PASSWORD", "test");
  vi.stubEnv("BOOKING_TO", "booking@example.com");
  sendMail.mockReset();
});
afterEach(() => { vi.unstubAllEnvs(); });

async function submit(ip: string, body = valid, from = origin) {
  const request = new Request(origin + "/api/reservation", {
    method: "POST", body, headers: { origin: from, "x-real-ip": ip, "content-type": "application/json" },
  });
  return (await POST(request)).status;
}

it("accepts five requests per IP and blocks the next five before sending", async () => {
  const statuses = [];
  for (let i = 0; i < 10; i++) statuses.push(await submit("192.0.2.1"));
  expect(statuses).toEqual([202, 202, 202, 202, 202, 429, 429, 429, 429, 429]);
  expect(sendMail).toHaveBeenCalledTimes(5);
  expect(await submit("192.0.2.2")).toBe(202);
});

it("rejects other origins, malformed JSON, invalid fields and oversized UTF-8 before SMTP", async () => {
  expect(await submit("192.0.2.3", valid, "https://other.example")).toBe(403);
  expect(await submit("192.0.2.3", "{")).toBe(400);
  expect(await submit("192.0.2.3", "{}")).toBe(400);
  expect(await submit("192.0.2.3", "ờ".repeat(1400))).toBe(413);
  expect(sendMail).not.toHaveBeenCalled();
});

it("distinguishes missing configuration from failed delivery", async () => {
  sendMail.mockRejectedValueOnce(new Error("SMTP failed"));
  expect(await submit("192.0.2.4")).toBe(502);
  vi.stubEnv("SMTP_PASSWORD", undefined);
  expect(await submit("192.0.2.4")).toBe(503);
  expect(sendMail).toHaveBeenCalledTimes(1);
});

it("returns the existing 400 for an unsupported booking locale", async () => {
  const body = { ...JSON.parse(valid), locale: "fr" };
  expect(await submit("192.0.2.5", JSON.stringify(body))).toBe(400);
  expect(sendMail).not.toHaveBeenCalled();
});
