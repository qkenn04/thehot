import { reservation, reservationContent } from "./content";

export type ReservationData = {
  locale?: "vi" | "en";
  date: string;
  time: string;
  guests: number;
  name: string;
  email: string;
  phone: string;
  notes: string;
};

export type ReservationField = Exclude<keyof ReservationData, "locale">;
export type FieldErrors = Partial<Record<ReservationField, string>>;

export const initialReservation: ReservationData = {
  date: "",
  time: "",
  guests: reservation.guests.initial,
  name: "",
  email: "",
  phone: "",
  notes: "",
};

const EMAIL_PATTERN = /^(?!\.)(?!.*\.\.)([A-Za-z0-9_'+\-.]*)[A-Za-z0-9_+-]@([A-Za-z0-9][A-Za-z0-9-]*\.)+[A-Za-z]{2,}$/;
const PHONE_PATTERN = /^(?:0[1-9]\d{8,9}|(?:\+|00)?[1-9]\d{7,14})$/;

export function minimumReservationDate() {
  return new Intl.DateTimeFormat("sv-SE", { timeZone: "Asia/Ho_Chi_Minh" }).format(new Date());
}

export function isPastSlot(date: string, time: string): boolean {
  const [year, month, day] = date.split("-").map(Number);
  const [hour, minute] = time.split(":").map(Number);
  const nowParts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Ho_Chi_Minh",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(new Date());
  const current = Object.fromEntries(nowParts.map(({ type, value }) => [type, Number(value)]));
  return Date.UTC(year, month - 1, day, hour, minute) <= Date.UTC(current.year, current.month - 1, current.day, current.hour, current.minute);
}

/** Step 1: date (from today), a listed time slot, and 1–8 guests. */
export function validateWhen({ date, time, guests }: ReservationData, locale: "vi" | "en" = "vi"): FieldErrors {
  const { errors } = reservationContent[locale];
  const result: FieldErrors = {};
  if (!date) result.date = errors.required;
  else if (date < minimumReservationDate()) result.date = errors.dateMin;
  if (!(reservation.availableTimes as readonly string[]).includes(time) || isPastSlot(date, time)) result.time = errors.timeRequired;
  if (!Number.isInteger(guests) || guests < reservation.guests.min || guests > reservation.guests.max) {
    result.guests = errors.guestsRange;
  }
  return result;
}

export function validateWho({ name, email, phone, notes }: ReservationData, locale: "vi" | "en" = "vi"): FieldErrors {
  const { errors } = reservationContent[locale];
  const result: FieldErrors = {};
  if (!name.trim() || name.length > reservation.nameMaxLength) result.name = errors.required;
  const trimmedEmail = email.trim();
  if (trimmedEmail && !EMAIL_PATTERN.test(trimmedEmail)) result.email = errors.emailFormat;
  if (!phone.trim()) result.phone = errors.required;
  else if (!PHONE_PATTERN.test(phone.replace(/[\s.()\-]/g, ""))) result.phone = errors.phoneFormat;
  if (notes.length > reservation.notesMaxLength) result.notes = errors.notesLength;
  return result;
}

export function hasErrors(fieldErrors: FieldErrors) {
  return Object.values(fieldErrors).some((message) => Boolean(message));
}

/** Vietnamese date for the summary. */
export function formatReservationDate(value: string) {
  if (!value) return "—";
  const day = new Intl.DateTimeFormat("vi-VN", { weekday: "long", timeZone: "UTC" }).format(new Date(value));
  return `${day}, ${value.split("-").reverse().join("/")}`;
}
