import * as zModule from "zod";

const z = (zModule as any).z || (zModule as any).default || zModule;

const serviceCategories = ["Hair", "Skin", "Makeup", "Hands & feet", "Bridal", "Other"] as const;

const nameSchema = z
  .string()
  .trim()
  .min(2, "Please enter your name.")
  .max(80, "Name must be 80 characters or fewer.")
  .regex(/^[\p{L}\p{M}][\p{L}\p{M}\s.'’\-]*$/u, "Please use letters in your name.");

const phoneSchema = z
  .string()
  .trim()
  .min(1, "Please enter a phone number.")
  .max(24, "Phone number is too long.")
  .refine((value) => /^[+\d\s().-]+$/.test(value), "Please enter a valid phone number.")
  .refine((value) => {
    const digits = value.replace(/\D/g, "");
    return digits.length >= 10 && digits.length <= 15;
  }, "Enter 10–15 digits, including the country code if needed.");

const serviceSchema = z.enum(serviceCategories, {
  errorMap: () => ({ message: "Please choose a service category." }),
});

const dateSchema = z
  .string()
  .min(1, "Please choose a preferred date.")
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Please choose a valid date.")
  .refine((value) => {
    const parsed = new Date(`${value}T00:00:00.000Z`);
    return Number.isFinite(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
  }, "Please choose a valid date.");

const timeSchema = z
  .string()
  .min(1, "Please choose a preferred time.")
  .regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Please choose a valid time.");

export const whatsappBookingSchema = z.object({
  customerName: nameSchema,
  phoneNumber: phoneSchema,
  serviceCategory: serviceSchema,
  preferredDate: dateSchema,
  preferredTime: timeSchema,
  additionalMessage: z.string().trim().max(500, "Message must be 500 characters or fewer."),
});

export const appointmentEnquirySchema = z.object({
  fullName: nameSchema,
  phoneNumber: phoneSchema,
  email: z.union([z.literal(""), z.string().trim().email("Please enter a valid email address.").max(255)]),
  serviceCategory: serviceSchema,
  preferredDate: dateSchema,
  preferredTime: timeSchema,
  additionalNotes: z.string().trim().max(500, "Notes must be 500 characters or fewer."),
});

export type WhatsAppBookingValues = z.infer<typeof whatsappBookingSchema>;
export type AppointmentEnquiryValues = z.infer<typeof appointmentEnquirySchema>;

export function getValidationErrors(error: z.ZodError): Record<string, string> {
  const errors: Record<string, string> = {};
  for (const issue of error.issues) {
    const field = issue.path[0];
    if (typeof field === "string" && errors[field] === undefined) {
      errors[field] = issue.message;
    }
  }
  return errors;
}

export function formatWhatsAppMessage(values: WhatsAppBookingValues): string {
  const optionalMessage = values.additionalMessage
    ? `\nAdditional message: ${values.additionalMessage}`
    : "";

  return [
    "Hello Beauty Studio,",
    "",
    "I would like to enquire about an appointment.",
    "",
    `Name: ${values.customerName}`,
    `Phone: ${values.phoneNumber}`,
    `Service: ${values.serviceCategory}`,
    `Preferred Date: ${values.preferredDate}`,
    `Preferred Time: ${values.preferredTime}${optionalMessage}`,
    "",
    "Please let me know the availability.",
    "",
    "Thank you.",
  ].join("\n");
}

export function buildWhatsAppUrl(values: WhatsAppBookingValues): string {
  const message = formatWhatsAppMessage(values);
  return `https://wa.me/917527989807?text=${encodeURIComponent(message)}`;
}

export interface CustomerConfirmationPayload {
  bookingId?: string;
  customerName: string;
  phoneNumber: string;
  serviceCategory: string;
  preferredDate: string;
  preferredTime: string;
  status?: "Pending" | "Confirmed" | "Completed" | "Cancelled";
}

export function normalizeCustomerPhone(phoneNumber: string): string {
  const digits = phoneNumber.replace(/\D/g, "");
  if (digits.length === 10) {
    return `91${digits}`;
  }
  return digits;
}

export function formatCustomerConfirmationMessage(payload: CustomerConfirmationPayload): string {
  const statusLabel =
    payload.status === "Confirmed"
      ? "confirmed"
      : payload.status === "Completed"
        ? "marked as completed"
        : payload.status === "Cancelled"
          ? "cancelled"
          : "received";

  const refLine = payload.bookingId ? `Booking Ref: ${payload.bookingId}\n` : "";

  return [
    `Hello ${payload.customerName},`,
    "",
    `Your appointment at Beauty Studio (Phase 7, Sector 61, Mohali) has been ${statusLabel}.`,
    "",
    `${refLine}Service: ${payload.serviceCategory}`,
    `Date: ${payload.preferredDate}`,
    `Time: ${payload.preferredTime}`,
    "Address: SCF 115, Mohali Bypass, Phase 7, Sector 61, Mohali",
    "Studio Phone: +91 75279 89807",
    "",
    "Thank you for choosing Beauty Studio!",
  ].join("\n");
}

export function buildCustomerWhatsAppConfirmationUrl(payload: CustomerConfirmationPayload): string {
  const phone = normalizeCustomerPhone(payload.phoneNumber);
  const message = formatCustomerConfirmationMessage(payload);
  return `https://wa.me/${phone}?text=${encodeURIComponent(message)}`;
}

export function buildCustomerSmsConfirmationUrl(payload: CustomerConfirmationPayload): string {
  const phone = normalizeCustomerPhone(payload.phoneNumber);
  const message = formatCustomerConfirmationMessage(payload);
  return `sms:+${phone}?body=${encodeURIComponent(message)}`;
}

export { serviceCategories };