import { reservation, reservationContent } from "./content";

export type ReservationData = {
  locale?: "vi" | "en";
  date: string;
  time: string;
  guests: number;
  firstName: string;
  lastName: string;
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
  firstName: "",
  lastName: "",
  email: "",
  phone: "",
  notes: "",
};

// Same patterns as the source: Zod's email check and a loose phone format.
const EMAIL_PATTERN = /^(?!\.)(?!.*\.\.)([A-Za-z0-9_'+\-.]*)[A-Za-z0-9_+-]@([A-Za-z0-9][A-Za-z0-9-]*\.)+[A-Za-z]{2,}$/;
const PHONE_PATTERN = /^[+0-9()\-\s.]{6,}$/;

export function minimumReservationDate() {
  return new Intl.DateTimeFormat("sv-SE", { timeZone: "Asia/Ho_Chi_Minh" }).format(new Date());
}

/** Step 1: date (from today), a listed time slot, and 1–8 guests. */
export function validateWhen({ date, time, guests }: ReservationData, locale: "vi" | "en" = "vi"): FieldErrors {
  const { errors } = reservationContent[locale];
  const result: FieldErrors = {};
  if (!date) result.date = errors.required;
  else if (date < minimumReservationDate()) result.date = errors.dateMin;
  if (!(reservation.availableTimes as readonly string[]).includes(time)) result.time = errors.timeRequired;
  if (!Number.isInteger(guests) || guests < reservation.guests.min || guests > reservation.guests.max) {
    result.guests = errors.guestsRange;
  }
  return result;
}

export function validateWho({ firstName, lastName, email, phone, notes }: ReservationData, locale: "vi" | "en" = "vi"): FieldErrors {
  const { errors } = reservationContent[locale];
  const result: FieldErrors = {};
  if (!firstName.trim() || firstName.length > reservation.nameMaxLength) result.firstName = errors.required;
  if (!lastName.trim() || lastName.length > reservation.nameMaxLength) result.lastName = errors.required;
  const trimmedEmail = email.trim();
  if (trimmedEmail && !EMAIL_PATTERN.test(trimmedEmail)) result.email = errors.emailFormat;
  if (!phone.trim()) result.phone = errors.required;
  else if (!PHONE_PATTERN.test(phone.trim())) result.phone = errors.phoneFormat;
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
