import { z } from "zod";
import { hasErrors, validateWhen, validateWho } from "../../components/sites/nokto/reservation/validation";

const singleLine = z.string().regex(/^[^\r\n\u2028\u2029]*$/).trim();

export const bookingSchema = z.strictObject({
  locale: z.enum(["vi", "en"]).default("vi"),
  date: z.iso.date(),
  time: z.string(),
  guests: z.number(),
  firstName: singleLine,
  lastName: singleLine,
  phone: singleLine,
  email: singleLine.default(""),
  notes: z.string().default(""),
}).refine((data) => !hasErrors(validateWhen(data)) && !hasErrors(validateWho(data)));
