import { createTransport } from "nodemailer";
import type { ReservationData } from "../../components/sites/nokto/reservation/validation";
import { buildBookingEmail } from "./BookingEmail";

export async function sendBooking(data: ReservationData) {
  const { SMTP_HOST: host, SMTP_PORT, SMTP_USER: user, SMTP_PASSWORD: pass, BOOKING_TO: to } = process.env;
  const port = Number(SMTP_PORT);
  const local = process.env.NODE_ENV === "development" && host === "127.0.0.1";
  if (!host || !Number.isInteger(port) || port < 1 || port > 65535 || !user || !to || (!pass && !local)) {
    return 503;
  }

  const transport = createTransport({
    host, port, secure: false, requireTLS: !local,
    auth: pass ? { user, pass } : undefined,
  });
  const signal = AbortSignal.timeout(10_000);
  await transport.sendMail({ from: user, to, signal, ...await buildBookingEmail(data) });
  return 202;
}
