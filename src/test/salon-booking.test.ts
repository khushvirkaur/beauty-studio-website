import { describe, expect, it } from "vitest";

import {
  appointmentEnquirySchema,
  buildCustomerSmsConfirmationUrl,
  buildCustomerWhatsAppConfirmationUrl,
  buildWhatsAppUrl,
  formatCustomerConfirmationMessage,
  formatWhatsAppMessage,
  normalizeCustomerPhone,
  whatsappBookingSchema,
} from "@/lib/salon-booking";

const validWhatsAppBooking = {
  customerName: "Aditi Kaur",
  phoneNumber: "+91 98765 43210",
  serviceCategory: "Hair" as const,
  preferredDate: "2027-01-15",
  preferredTime: "11:30",
  additionalMessage: "Please let me know the availability.",
};

describe("salon booking details", () => {
  it("requires the name, phone, category, date, and time for a WhatsApp enquiry", () => {
    const result = whatsappBookingSchema.safeParse({
      ...validWhatsAppBooking,
      customerName: "",
      phoneNumber: "not a phone",
      serviceCategory: "",
      preferredDate: "",
      preferredTime: "",
    });

    expect(result.success).toBe(false);
  });

  it("builds an encoded WhatsApp link for the supplied salon number", () => {
    const booking = whatsappBookingSchema.parse(validWhatsAppBooking);
    const url = new URL(buildWhatsAppUrl(booking));

    expect(url.hostname).toBe("wa.me");
    expect(url.pathname).toBe("/917527989807");
    expect(url.searchParams.get("text")).toContain("Name: Aditi Kaur");
    expect(url.searchParams.get("text")).toContain("Preferred Time: 11:30");
  });

  it("allows an optional email but rejects a malformed supplied email", () => {
    const base = {
      fullName: "Aditi Kaur",
      phoneNumber: "9876543210",
      email: "",
      serviceCategory: "Hair",
      preferredDate: "2027-01-15",
      preferredTime: "11:30",
      additionalNotes: "",
    };

    expect(appointmentEnquirySchema.safeParse(base).success).toBe(true);
    expect(appointmentEnquirySchema.safeParse({ ...base, email: "not-an-email" }).success).toBe(
      false,
    );
  });

  it("includes an optional note in the prepared WhatsApp message", () => {
    const booking = whatsappBookingSchema.parse(validWhatsAppBooking);
    const message = formatWhatsAppMessage(booking);

    expect(message).toContain("Additional message: Please let me know the availability.");
  });

  it("builds customer confirmation URLs for WhatsApp and SMS using the customer's number", () => {
    expect(normalizeCustomerPhone("98765 43210")).toBe("919876543210");
    expect(normalizeCustomerPhone("+91 98765 43210")).toBe("919876543210");

    const payload = {
      bookingId: "APT-1001",
      customerName: "Simran Kaur",
      phoneNumber: "9876543210",
      serviceCategory: "Bridal",
      preferredDate: "2027-02-10",
      preferredTime: "11:00",
      status: "Confirmed" as const,
    };

    const msg = formatCustomerConfirmationMessage(payload);
    expect(msg).toContain("Hello Simran Kaur");
    expect(msg).toContain("Booking Ref: APT-1001");
    expect(msg).toContain("confirmed");

    const waUrl = new URL(buildCustomerWhatsAppConfirmationUrl(payload));
    expect(waUrl.hostname).toBe("wa.me");
    expect(waUrl.pathname).toBe("/919876543210");
    expect(waUrl.searchParams.get("text")).toContain("APT-1001");

    const smsUrl = buildCustomerSmsConfirmationUrl(payload);
    expect(smsUrl.startsWith("sms:+919876543210?body=")).toBe(true);
    expect(decodeURIComponent(smsUrl)).toContain("Beauty Studio");
  });
});