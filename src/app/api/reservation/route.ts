import { RateLimiterMemory } from "rate-limiter-flexible";
import { bookingSchema } from "../../../lib/booking/schema";
import { sendBooking } from "../../../lib/booking/send";

const limiter = new RateLimiterMemory({ points: 5, duration: 3600 });
const maxBytes = 4096;

async function readBooking(request: Request) {
  if (Number(request.headers.get("content-length")) > maxBytes) return 413;
  if (!request.body || request.headers.get("content-type")?.split(";")[0].trim().toLowerCase() !== "application/json") return 400;
  const reader = request.body.getReader();
  const body = Buffer.alloc(maxBytes);
  let size = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      if (size + value.length > maxBytes) {
        await reader.cancel();
        return 413;
      }
      body.set(value, size);
      size += value.length;
    }
    const booking = bookingSchema.safeParse(JSON.parse(body.toString("utf8", 0, size)));
    return booking.success ? booking.data : 400;
  } catch {
    return 400;
  }
}

export async function POST(request: Request) {
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";
  if (request.headers.get("origin") !== new URL(siteUrl).origin) return new Response(null, { status: 403 });

  const ip = request.headers.get("x-real-ip") ?? "unknown";
  try {
    await limiter.consume(ip);
  } catch {
    return new Response(null, { status: 429 });
  }

  const booking = await readBooking(request);
  if (typeof booking === "number") return new Response(null, { status: booking });
  try {
    return new Response(null, { status: await sendBooking(booking) });
  } catch (error) {
    const code = error instanceof Error && "code" in error ? String(error.code) : "";
    console.error("booking mail failed", /^E[A-Z_]+$/.test(code) ? code : "SMTP");
    return new Response(null, { status: 502 });
  }
}
