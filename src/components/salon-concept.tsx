import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import {
  ArrowDown,
  ArrowRight,
  ArrowUp,
  ArrowUpRight,
  CalendarDays,
  Check,
  Clock3,
  Copy,
  MapPin,
  Menu,
  MessageCircle,
  MessageSquare,
  Phone,
  Scissors,
  Sparkles,
  Star,
  X,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  appointmentEnquirySchema,
  buildCustomerSmsConfirmationUrl,
  buildCustomerWhatsAppConfirmationUrl,
  buildWhatsAppUrl,
  formatCustomerConfirmationMessage,
  getValidationErrors,
  serviceCategories,
  whatsappBookingSchema,
  type AppointmentEnquiryValues,
  type CustomerConfirmationPayload,

  type WhatsAppBookingValues,
} from "@/lib/salon-booking";
import {
  addAppointmentInSupabase,
  recordCategoryClickInSupabase,
  recordSiteVisitInSupabase,
  updateVisitorHeartbeatInSupabase,
} from "@/lib/salon-admin";

const salonAddress =
  "SCF 115, Mohali Bypass, Phase 7, Sector 61, Sahibzada Ajit Singh Nagar, Punjab 160062";
const officialMenuUrl = "https://servicemenu.lakmesalon.in/KOWXWOW/16006201";
const salonPhone = "+91 75279 89807";
const phoneHref = "tel:+917527989807";
const whatsappHref = "https://wa.me/917527989807";
const mapEmbedUrl = `https://www.google.com/maps?q=${encodeURIComponent(salonAddress)}&output=embed`;
const directionsUrl = `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(salonAddress)}`;

const navigationItems = [
  { label: "Home", href: "#home" },
  { label: "Services", href: "#services" },
  { label: "Bridal", href: "#bridal" },
  { label: "About Us", href: "#about" },
  { label: "Gallery", href: "#gallery" },
  { label: "Contact", href: "#contact" },
];

const serviceCards = [
  {
    title: "Hair",
    image: "/images/hair-service.jpg",
    alt: "Illustrative editorial of a client having her hair styled in a salon",
    items: ["Haircuts & styling", "Hair colour", "Hair spa", "Hair treatments"],
  },
  {
    title: "Skin",
    image: "/images/skin-service.jpg",
    alt: "Illustrative photograph of a relaxing facial treatment",
    items: ["Facials", "Skin treatments", "Waxing", "Hydra facial"],
  },
  {
    title: "Makeup",
    image: "/images/makeup-service.jpg",
    alt: "Illustrative editorial portrait of professional occasion makeup",
    items: ["Bridal makeup", "Party makeup", "Occasion makeup"],
  },
  {
    title: "Hands & feet",
    image: "/images/nails-service.jpg",
    alt: "Illustrative photograph of a client receiving a manicure",
    items: ["Manicure", "Pedicure", "Nail art", "Nail extensions"],
  },
];

const benefits = [
  { title: "Professional beauty services", icon: Scissors },
  { title: "Beauty & grooming categories", icon: Sparkles },
  { title: "A customer-focused experience", icon: Check },
  { title: "Convenient Mohali location", icon: MapPin },
];

const galleryImages = [
  {
    src: "/images/gallery-hair.jpg",
    alt: "Illustrative hair styling editorial with a layered brunette finish",
    label: "Hair artistry",
  },
  {
    src: "/images/gallery-skin.jpg",
    alt: "Illustrative skincare editorial during a facial treatment",
    label: "Skin rituals",
  },
  {
    src: "/images/gallery-nails.jpg",
    alt: "Illustrative close-up of a deep berry manicure in progress",
    label: "Nail details",
  },
  {
    src: "/images/gallery-interior.jpg",
    alt: "Illustrative salon reception and waiting area with ivory seating",
    label: "Salon interiors",
  },
];

const initialWhatsAppValues: WhatsAppBookingValues = {
  customerName: "",
  phoneNumber: "",
  serviceCategory: "Hair",
  preferredDate: "",
  preferredTime: "",
  additionalMessage: "",
};

const initialEnquiryValues: AppointmentEnquiryValues = {
  fullName: "",
  phoneNumber: "",
  email: "",
  serviceCategory: "Hair",
  preferredDate: "",
  preferredTime: "",
  additionalNotes: "",
};

function Field({
  id,
  label,
  error,
  children,
}: {
  id: string;
  label: string;
  error?: string | undefined;
  children: ReactNode;
}) {
  return (
    <div className="form-field">
      <Label htmlFor={id}>{label}</Label>
      {children}
      {error ? (
        <span className="form-error" id={`${id}-error`} role="alert">
          {error}
        </span>
      ) : null}
    </div>
  );
}

function ServiceSelect({
  id,
  value,
  onChange,
  error,
}: {
  id: string;
  value: string;
  onChange: (value: string) => void;
  error?: string | undefined;
}) {
  return (
    <Field id={id} label="Service category" error={error}>
      <select
        id={id}
        className="form-control"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? `${id}-error` : undefined}
      >
        {serviceCategories.map((category) => (
          <option key={category} value={category}>
            {category}
          </option>
        ))}
      </select>
    </Field>
  );
}

function Stars({ className = "" }: { className?: string }) {
  return (
    <span className={`hero-rating__stars ${className}`} aria-label="5 stars">
      {Array.from({ length: 5 }, (_, index) => (
        <Star key={index} size={13} fill="currentColor" strokeWidth={1.5} aria-hidden="true" />
      ))}
    </span>
  );
}

function WhatsAppIcon({ className = "w-5 h-5" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="currentColor">
      <path d="M.057 24l1.687-6.163c-1.041-1.804-1.588-3.849-1.587-5.946.003-6.556 5.338-11.891 11.893-11.891 3.181.001 6.167 1.24 8.413 3.488 2.245 2.248 3.481 5.236 3.48 8.414-.003 6.557-5.338 11.892-11.893 11.892-1.99-.001-3.951-.5-5.688-1.448l-6.305 1.654zm6.597-3.807c1.676.995 3.276 1.591 5.392 1.592 5.448 0 9.886-4.434 9.889-9.885.002-5.462-4.415-9.89-9.881-9.892-5.452 0-9.887 4.434-9.889 9.884-.001 2.225.651 3.891 1.746 5.634l-.999 3.648 3.742-.981zm11.387-5.464c-.074-.124-.272-.198-.57-.347-.297-.149-1.758-.868-2.031-.967-.272-.099-.47-.149-.669.149-.198.297-.768.967-.941 1.165-.173.198-.347.223-.644.074-.297-.149-1.255-.462-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.297-.347.446-.521.151-.172.2-.296.3-.495.099-.198.05-.372-.025-.521-.075-.148-.669-1.611-.916-2.206-.242-.579-.487-.501-.669-.51l-.57-.01c-.198 0-.52.074-.792.372s-1.04 1.016-1.04 2.479 1.065 2.876 1.213 3.074c.149.198 2.095 3.2 5.076 4.487.709.306 1.263.489 1.694.626.712.226 1.36.194 1.872.118.571-.085 1.758-.719 2.006-1.413.248-.695.248-1.29.173-1.414z" />
    </svg>
  );
}

function RosetteStarIcon({ className = "w-7 h-7" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="9" r="6" />
      <polygon points="12 6.5 13.08 8.69 15.5 9.04 13.75 10.75 14.16 13.16 12 12.02 9.84 13.16 10.25 10.75 8.5 9.04 10.92 8.69 12 6.5" />
      <path d="M8.21 13.89L7 22l5-3 5 3-1.21-8.11" />
    </svg>
  );
}

function LeafIcon({ className = "w-7 h-7" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M11 20A7 7 0 0 1 9.8 6.1C15.5 5 17 4.48 19 2c1 2 2 4.18 2 8 0 5.5-4.78 10-10 10Z" />
      <path d="M2 21c0-3 1.85-5.36 5.08-6C9.5 14.52 12 13 13 12" />
    </svg>
  );
}

function HappyClientsIcon({ className = "w-7 h-7" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
      <circle cx="9" cy="7" r="4" />
      <path d="M22 21v-2a4 4 0 0 0-3-3.87" />
      <path d="M16 3.13a4 4 0 0 1 0 7.75" />
    </svg>
  );
}

function HairCareIcon({ className = "w-7 h-7" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="6" cy="6" r="3" />
      <circle cx="6" cy="18" r="3" />
      <line x1="20" y1="4" x2="8.12" y2="15.88" />
      <line x1="14.47" y1="14.48" x2="20" y2="20" />
      <line x1="8.12" y1="8.12" x2="12" y2="12" />
    </svg>
  );
}

function SkinCareIcon({ className = "w-7 h-7" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="9" />
      <path d="M8 10h.01" strokeWidth="2.5" />
      <path d="M16 10h.01" strokeWidth="2.5" />
      <path d="M9 14.5c1 1 2 1.5 3 1.5s2-.5 3-1.5" />
      <path d="M8 5.5c2-1 6-1 8 0" strokeDasharray="1 2" />
      <circle cx="6.5" cy="13.5" r="0.75" fill="currentColor" />
      <circle cx="17.5" cy="13.5" r="0.75" fill="currentColor" />
    </svg>
  );
}

function MakeupIcon({ className = "w-7 h-7" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M4 20l7-7" />
      <path d="M14 8l-3 3" />
      <path d="M12.5 6.5C13.5 4 16 3 18 3c1.5 0 2.5 1 2.5 2.5 0 2-1 4.5-3.5 5.5l-3-3z" />
      <path d="M3 21l2.5-2.5" strokeWidth="2" />
    </svg>
  );
}

function FacialsIcon({ className = "w-7 h-7" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M12 4c-1.5 3-2 6.5 0 10 2-3.5 1.5-7 0-10z" />
      <path d="M12 14c-3.5-.5-6.5-2.5-8-6 2.5 0 5.5 1.5 8 6z" />
      <path d="M12 14c3.5-.5 6.5-2.5 8-6-2.5 0-5.5 1.5-8 6z" />
      <path d="M4 17c3.5 2 12.5 2 16 0" />
      <path d="M6 14c2.5 3 9.5 3 12 0" />
    </svg>
  );
}

function BridalIcon({ className = "w-7 h-7" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M6 3h12l4 6-10 12L2 9l4-6z" />
      <path d="M2 9h20" />
      <path d="M10 3l-2 6 4 12 4-12-2-6" />
    </svg>
  );
}

function NailCareIcon({ className = "w-7 h-7" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <rect x="7" y="10" width="10" height="11" rx="3" />
      <path d="M10 10V4a1 1 0 0 1 1-1h2a1 1 0 0 1 1 1v6" />
      <path d="M10 15h4" />
      <path d="M10 7h4" />
    </svg>
  );
}

function Navigation({
  isScrolled,
  isOpen,
  onToggle,
  onNavigate,
}: {
  isScrolled: boolean;
  isOpen: boolean;
  onToggle: () => void;
  onNavigate: () => void;
}) {
  return (
    <header
      className={`site-header${isScrolled ? " is-scrolled" : ""}${isOpen ? " menu-is-open" : ""}`}
    >
      <div className="salon-shell site-header__inner">
        <a className="salon-brand salon-focus-visible" href="#home" onClick={onNavigate}>
          <span className="salon-brand__name">BEAUTY STUDIO</span>
          <span className="salon-brand__sub">
            <MapPin size={13} className="salon-brand__pin" aria-hidden="true" />
            Phase 7, Sector 61, Mohali
          </span>
        </a>
        <nav
          id="site-navigation"
          className={`site-navigation${isOpen ? " is-open" : ""}`}
          aria-label="Main navigation"
        >
          {navigationItems.map((item) => (
            <a
              key={item.href + item.label}
              href={item.href}
              className={item.label === "Home" ? "is-active" : ""}
              onClick={onNavigate}
            >
              {item.label}
            </a>
          ))}
        </nav>
        <div className="header-right">
          <a
            href={whatsappHref}
            target="_blank"
            rel="noopener noreferrer"
            className="header-whatsapp-btn"
            aria-label="Contact Beauty Studio on WhatsApp"
          >
            <WhatsAppIcon className="w-4 h-4" />
          </a>
          <a href="#booking" className="header-booking-btn" onClick={onNavigate}>
            Book Appointment
          </a>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="mobile-menu-button"
            aria-label={isOpen ? "Close navigation menu" : "Open navigation menu"}
            aria-expanded={isOpen}
            aria-controls="site-navigation"
            onClick={onToggle}
          >
            {isOpen ? <X aria-hidden="true" /> : <Menu aria-hidden="true" />}
          </Button>
        </div>
      </div>
    </header>
  );
}

function CustomerConfirmationBox({
  confirmation,
  onCopy,
  copied,
  dark = false,
}: {
  confirmation: CustomerConfirmationPayload;
  onCopy: () => void;
  copied: boolean;
  dark?: boolean;
}) {
  const whatsappConfirmUrl = buildCustomerWhatsAppConfirmationUrl(confirmation);
  const smsConfirmUrl = buildCustomerSmsConfirmationUrl(confirmation);
  const previewText = formatCustomerConfirmationMessage(confirmation);

  return (
    <div
      className={`mt-4 rounded-xl border p-4 text-xs space-y-3 ${dark
          ? "border-emerald-400/35 bg-emerald-950/30 text-zinc-100"
          : "border-emerald-600/30 bg-emerald-50 text-zinc-900"
        }`}
      role="status"
    >
      <div className="flex items-center justify-between gap-2">
        <span className="font-semibold text-sm">
          Booking Confirmation Ready {confirmation.bookingId ? `(${confirmation.bookingId})` : ""}
        </span>
        <span className="opacity-75">{confirmation.phoneNumber}</span>
      </div>
      <pre
        className={`whitespace-pre-wrap font-sans text-[11px] leading-relaxed rounded-lg p-2.5 border ${dark ? "border-white/10 bg-black/35 text-zinc-200" : "border-black/10 bg-white/80 text-zinc-700"
          }`}
      >
        {previewText}
      </pre>
      <div className="flex flex-wrap gap-2">
        <a
          href={whatsappConfirmUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 rounded-full bg-emerald-600 hover:bg-emerald-500 text-white px-3 py-1.5 font-medium transition-colors"
        >
          <MessageCircle size={13} aria-hidden="true" />
          Send to WhatsApp
        </a>
        <a
          href={smsConfirmUrl}
          className="inline-flex items-center gap-1.5 rounded-full bg-[#E31E49] hover:bg-[#D50F4C] text-white px-3 py-1.5 font-medium transition-colors"
        >
          <MessageSquare size={13} aria-hidden="true" />
          Send Text Message (SMS)
        </a>
        <button
          type="button"
          onClick={onCopy}
          className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 font-medium transition-colors cursor-pointer ${dark
              ? "border-white/20 bg-white/10 text-white hover:bg-white/20"
              : "border-black/15 bg-white text-zinc-800 hover:bg-zinc-100"
            }`}
        >
          <Copy size={13} aria-hidden="true" />
          {copied ? "Copied ✓" : "Copy Info"}
        </button>
      </div>
    </div>
  );
}

function BookingForms({ today }: { today: string }) {
  const [whatsAppValues, setWhatsAppValues] = useState(initialWhatsAppValues);
  const [whatsAppErrors, setWhatsAppErrors] = useState<
    Partial<Record<keyof WhatsAppBookingValues, string>>
  >({});
  const [whatsAppMessageOpened, setWhatsAppMessageOpened] = useState(false);
  const [whatsAppConfirmation, setWhatsAppConfirmation] =
    useState<CustomerConfirmationPayload | null>(null);
  const [waCopied, setWaCopied] = useState(false);

  const [enquiryValues, setEnquiryValues] = useState(initialEnquiryValues);
  const [enquiryErrors, setEnquiryErrors] = useState<
    Partial<Record<keyof AppointmentEnquiryValues, string>>
  >({});
  const [enquiryReady, setEnquiryReady] = useState(false);
  const [enquiryDeliveryChannel, setEnquiryDeliveryChannel] = useState<"whatsapp" | "sms" | "none">(
    "whatsapp",
  );
  const [enquiryConfirmation, setEnquiryConfirmation] =
    useState<CustomerConfirmationPayload | null>(null);
  const [enquiryCopied, setEnquiryCopied] = useState(false);

  function copyConfirmation(payload: CustomerConfirmationPayload, target: "wa" | "enquiry") {
    const text = formatCustomerConfirmationMessage(payload);
    if (typeof navigator !== "undefined" && navigator.clipboard) {
      void navigator.clipboard.writeText(text);
    }
    if (target === "wa") {
      setWaCopied(true);
      window.setTimeout(() => setWaCopied(false), 2000);
    } else {
      setEnquiryCopied(true);
      window.setTimeout(() => setEnquiryCopied(false), 2000);
    }
  }

  function submitWhatsApp(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const result = whatsappBookingSchema.safeParse(whatsAppValues);
    if (!result.success) {
      setWhatsAppErrors(getValidationErrors(result.error));
      setWhatsAppMessageOpened(false);
      setWhatsAppConfirmation(null);
      return;
    }
    setWhatsAppErrors({});
    setWhatsAppMessageOpened(true);
    const bookingId = `APT-${String(Date.now()).slice(-6)}`;
    void addAppointmentInSupabase({
      id: bookingId,
      customerName: result.data.customerName,
      phoneNumber: result.data.phoneNumber,
      serviceCategory: result.data.serviceCategory,
      preferredDate: result.data.preferredDate,
      preferredTime: result.data.preferredTime,
      notes: result.data.additionalMessage ?? "",
      source: "WhatsApp",
    });
    setWhatsAppConfirmation({
      bookingId,
      customerName: result.data.customerName,
      phoneNumber: result.data.phoneNumber,
      serviceCategory: result.data.serviceCategory,
      preferredDate: result.data.preferredDate,
      preferredTime: result.data.preferredTime,
      status: "Pending",
    });
    window.open(buildWhatsAppUrl(result.data), "_blank", "noopener,noreferrer");
  }

  function submitEnquiry(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const result = appointmentEnquirySchema.safeParse(enquiryValues);
    if (!result.success) {
      setEnquiryErrors(getValidationErrors(result.error));
      setEnquiryReady(false);
      setEnquiryConfirmation(null);
      return;
    }
    setEnquiryErrors({});
    setEnquiryReady(true);
    const bookingId = `APT-${String(Date.now()).slice(-6)}`;
    void addAppointmentInSupabase({
      id: bookingId,
      customerName: result.data.fullName,
      phoneNumber: result.data.phoneNumber,
      email: result.data.email ?? "",
      serviceCategory: result.data.serviceCategory,
      preferredDate: result.data.preferredDate,
      preferredTime: result.data.preferredTime,
      notes: result.data.additionalNotes ?? "",
      source: "Web Enquiry",
    });
    const payload: CustomerConfirmationPayload = {
      bookingId,
      customerName: result.data.fullName,
      phoneNumber: result.data.phoneNumber,
      serviceCategory: result.data.serviceCategory,
      preferredDate: result.data.preferredDate,
      preferredTime: result.data.preferredTime,
      status: "Pending",
    };
    setEnquiryConfirmation(payload);

    if (enquiryDeliveryChannel === "whatsapp") {
      window.open(buildCustomerWhatsAppConfirmationUrl(payload), "_blank", "noopener,noreferrer");
    } else if (enquiryDeliveryChannel === "sms") {
      window.location.href = buildCustomerSmsConfirmationUrl(payload);
    }
  }

  return (
    <div className="booking-grid">
      <div className="booking-panel" data-reveal>
        <div className="booking-panel__topline">
          <span className="booking-panel__eyebrow">Method 01 · WhatsApp</span>
          <MessageCircle size={18} className="text-primary" aria-hidden="true" />
        </div>
        <h3 className="booking-panel__title">Start a conversation</h3>
        <p className="booking-panel__copy">Share your preferred details and continue in WhatsApp.</p>
        <form className="booking-form" noValidate onSubmit={submitWhatsApp}>
          <Field id="wa-name" label="Your name" error={whatsAppErrors.customerName}>
            <Input
              id="wa-name"
              className="form-control"
              autoComplete="name"
              maxLength={80}
              value={whatsAppValues.customerName}
              onChange={(event) =>
                setWhatsAppValues({ ...whatsAppValues, customerName: event.target.value })
              }
              aria-invalid={Boolean(whatsAppErrors.customerName)}
              aria-describedby={whatsAppErrors.customerName ? "wa-name-error" : undefined}
            />
          </Field>
          <Field id="wa-phone" label="Phone number" error={whatsAppErrors.phoneNumber}>
            <Input
              id="wa-phone"
              className="form-control"
              type="tel"
              autoComplete="tel"
              maxLength={24}
              value={whatsAppValues.phoneNumber}
              onChange={(event) =>
                setWhatsAppValues({ ...whatsAppValues, phoneNumber: event.target.value })
              }
              aria-invalid={Boolean(whatsAppErrors.phoneNumber)}
              aria-describedby={whatsAppErrors.phoneNumber ? "wa-phone-error" : undefined}
            />
          </Field>
          <ServiceSelect
            id="wa-service"
            value={whatsAppValues.serviceCategory}
            onChange={(value) => setWhatsAppValues({ ...whatsAppValues, serviceCategory: value as WhatsAppBookingValues["serviceCategory"] })}
            error={whatsAppErrors.serviceCategory}
          />
          <Field id="wa-date" label="Preferred date" error={whatsAppErrors.preferredDate}>
            <Input
              id="wa-date"
              className="form-control"
              type="date"
              min={today}
              value={whatsAppValues.preferredDate}
              onChange={(event) =>
                setWhatsAppValues({ ...whatsAppValues, preferredDate: event.target.value })
              }
              aria-invalid={Boolean(whatsAppErrors.preferredDate)}
              aria-describedby={whatsAppErrors.preferredDate ? "wa-date-error" : undefined}
            />
          </Field>
          <Field id="wa-time" label="Preferred time" error={whatsAppErrors.preferredTime}>
            <Input
              id="wa-time"
              className="form-control"
              type="time"
              value={whatsAppValues.preferredTime}
              onChange={(event) =>
                setWhatsAppValues({ ...whatsAppValues, preferredTime: event.target.value })
              }
              aria-invalid={Boolean(whatsAppErrors.preferredTime)}
              aria-describedby={whatsAppErrors.preferredTime ? "wa-time-error" : undefined}
            />
          </Field>
          <Field id="wa-message" label="Additional message" error={whatsAppErrors.additionalMessage}>
            <Textarea
              id="wa-message"
              className="form-control"
              maxLength={500}
              rows={3}
              value={whatsAppValues.additionalMessage}
              onChange={(event) =>
                setWhatsAppValues({ ...whatsAppValues, additionalMessage: event.target.value })
              }
              aria-invalid={Boolean(whatsAppErrors.additionalMessage)}
              aria-describedby={
                whatsAppErrors.additionalMessage ? "wa-message-error" : undefined
              }
            />
          </Field>
          <Button className="booking-submit" type="submit">
            Book through WhatsApp <ArrowUpRight aria-hidden="true" />
          </Button>
          {whatsAppMessageOpened ? (
            <p className="booking-success" role="status">
              WhatsApp opened with your enquiry. You can also save or send your confirmation copy
              to your number below:
            </p>
          ) : null}
          {whatsAppConfirmation ? (
            <CustomerConfirmationBox
              confirmation={whatsAppConfirmation}
              copied={waCopied}
              onCopy={() => copyConfirmation(whatsAppConfirmation, "wa")}
            />
          ) : null}
        </form>
      </div>

      <div className="booking-panel booking-panel--dark" data-reveal>
        <div className="booking-panel__topline">
          <span className="booking-panel__eyebrow">Method 02 · Appointment enquiry</span>
          <CalendarDays size={18} className="text-primary" aria-hidden="true" />
        </div>
        <h3 className="booking-panel__title">Plan your visit</h3>
        <p className="booking-panel__copy">Add your details and preferred appointment time.</p>
        <form className="booking-form" noValidate onSubmit={submitEnquiry}>
          <Field id="enquiry-name" label="Full name" error={enquiryErrors.fullName}>
            <Input
              id="enquiry-name"
              className="form-control"
              autoComplete="name"
              maxLength={80}
              value={enquiryValues.fullName}
              onChange={(event) =>
                setEnquiryValues({ ...enquiryValues, fullName: event.target.value })
              }
              aria-invalid={Boolean(enquiryErrors.fullName)}
              aria-describedby={enquiryErrors.fullName ? "enquiry-name-error" : undefined}
            />
          </Field>
          <Field id="enquiry-phone" label="Phone number" error={enquiryErrors.phoneNumber}>
            <Input
              id="enquiry-phone"
              className="form-control"
              type="tel"
              autoComplete="tel"
              maxLength={24}
              value={enquiryValues.phoneNumber}
              onChange={(event) =>
                setEnquiryValues({ ...enquiryValues, phoneNumber: event.target.value })
              }
              aria-invalid={Boolean(enquiryErrors.phoneNumber)}
              aria-describedby={enquiryErrors.phoneNumber ? "enquiry-phone-error" : undefined}
            />
          </Field>
          <Field id="enquiry-email" label="Email (optional)" error={enquiryErrors.email}>
            <Input
              id="enquiry-email"
              className="form-control"
              type="email"
              autoComplete="email"
              maxLength={255}
              value={enquiryValues.email}
              onChange={(event) =>
                setEnquiryValues({ ...enquiryValues, email: event.target.value })
              }
              aria-invalid={Boolean(enquiryErrors.email)}
              aria-describedby={enquiryErrors.email ? "enquiry-email-error" : undefined}
            />
          </Field>
          <ServiceSelect
            id="enquiry-service"
            value={enquiryValues.serviceCategory}
            onChange={(value) => setEnquiryValues({ ...enquiryValues, serviceCategory: value as AppointmentEnquiryValues["serviceCategory"] })}
            error={enquiryErrors.serviceCategory}
          />
          <Field id="enquiry-date" label="Preferred date" error={enquiryErrors.preferredDate}>
            <Input
              id="enquiry-date"
              className="form-control"
              type="date"
              min={today}
              value={enquiryValues.preferredDate}
              onChange={(event) =>
                setEnquiryValues({ ...enquiryValues, preferredDate: event.target.value })
              }
              aria-invalid={Boolean(enquiryErrors.preferredDate)}
              aria-describedby={enquiryErrors.preferredDate ? "enquiry-date-error" : undefined}
            />
          </Field>
          <Field id="enquiry-time" label="Preferred time" error={enquiryErrors.preferredTime}>
            <Input
              id="enquiry-time"
              className="form-control"
              type="time"
              value={enquiryValues.preferredTime}
              onChange={(event) =>
                setEnquiryValues({ ...enquiryValues, preferredTime: event.target.value })
              }
              aria-invalid={Boolean(enquiryErrors.preferredTime)}
              aria-describedby={enquiryErrors.preferredTime ? "enquiry-time-error" : undefined}
            />
          </Field>
          <Field id="enquiry-notes" label="Additional notes" error={enquiryErrors.additionalNotes}>
            <Textarea
              id="enquiry-notes"
              className="form-control"
              maxLength={500}
              rows={3}
              value={enquiryValues.additionalNotes}
              onChange={(event) =>
                setEnquiryValues({ ...enquiryValues, additionalNotes: event.target.value })
              }
              aria-invalid={Boolean(enquiryErrors.additionalNotes)}
              aria-describedby={
                enquiryErrors.additionalNotes ? "enquiry-notes-error" : undefined
              }
            />
          </Field>
          <div className="form-field">
            <Label>Send confirmation to your number via</Label>
            <div className="flex flex-wrap gap-2 mt-1">
              {(
                [
                  { id: "whatsapp", label: "WhatsApp" },
                  { id: "sms", label: "Text Message (SMS)" },
                  { id: "none", label: "Show Here Only" },
                ] as const
              ).map((option) => (
                <button
                  key={option.id}
                  type="button"
                  onClick={() => setEnquiryDeliveryChannel(option.id)}
                  className={`px-3 py-1.5 rounded-full text-xs font-medium border transition-colors cursor-pointer ${enquiryDeliveryChannel === option.id
                      ? "bg-[#E31E49] border-[#E31E49] text-white"
                      : "bg-white/5 border-white/20 text-zinc-200 hover:bg-white/10"
                    }`}
                >
                  {option.label}
                </button>
              ))}
            </div>
          </div>
          <Button className="booking-submit" type="submit" variant="outline">
            Book &amp; Send Confirmation <ArrowUpRight aria-hidden="true" />
          </Button>
          {enquiryReady ? (
            <p className="booking-success" role="status">
              Appointment request saved! Your confirmation message is ready for{" "}
              {enquiryConfirmation?.phoneNumber}.
            </p>
          ) : null}
          {enquiryConfirmation ? (
            <CustomerConfirmationBox
              confirmation={enquiryConfirmation}
              copied={enquiryCopied}
              onCopy={() => copyConfirmation(enquiryConfirmation, "enquiry")}
              dark
            />
          ) : null}
          <p className="booking-form-note">
            Final slot confirmation is issued once our salon team verifies availability.
          </p>
        </form>
      </div>
    </div>
  );
}

export function SalonConceptPage() {
  const [isScrolled, setIsScrolled] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [backToTopVisible, setBackToTopVisible] = useState(false);
  const [today, setToday] = useState("");
  const [activeImage, setActiveImage] = useState<(typeof galleryImages)[number] | null>(null);
  const visitRecordedRef = useRef(false);

  useEffect(() => {
    setToday(new Date().toISOString().slice(0, 10));
    document.documentElement.dataset["motionReady"] = "true";
    if (!visitRecordedRef.current) {
      visitRecordedRef.current = true;
      void recordSiteVisitInSupabase();
    } else {
      void updateVisitorHeartbeatInSupabase(true);
    }

    const heartbeatId = window.setInterval(() => {
      void updateVisitorHeartbeatInSupabase(true);
    }, 15_000);

    const handleBeforeUnload = () => {
      void updateVisitorHeartbeatInSupabase(false);
    };
    window.addEventListener("beforeunload", handleBeforeUnload);

    const updateScrollState = () => {
      setIsScrolled(window.scrollY > 40);
      setBackToTopVisible(window.scrollY > 700);
    };
    updateScrollState();
    window.addEventListener("scroll", updateScrollState, { passive: true });

    const revealTargets = document.querySelectorAll<HTMLElement>("[data-reveal]");
    let observer: IntersectionObserver | null = null;
    if (!("IntersectionObserver" in window)) {
      revealTargets.forEach((target) => target.classList.add("is-visible"));
    } else {
      observer = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              entry.target.classList.add("is-visible");
              observer?.unobserve(entry.target);
            }
          });
        },
        { threshold: 0.12, rootMargin: "0px 0px -28px 0px" },
      );
      revealTargets.forEach((target) => observer?.observe(target));
    }

    return () => {
      observer?.disconnect();
      window.clearInterval(heartbeatId);
      window.removeEventListener("beforeunload", handleBeforeUnload);
      window.removeEventListener("scroll", updateScrollState);
      void updateVisitorHeartbeatInSupabase(false);
    };
  }, []);

  useEffect(() => {
    if (!activeImage) return;
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setActiveImage(null);
    };
    window.addEventListener("keydown", closeOnEscape);
    return () => window.removeEventListener("keydown", closeOnEscape);
  }, [activeImage]);

  return (
    <main className="bg-background text-foreground">
      <Navigation
        isScrolled={isScrolled}
        isOpen={mobileMenuOpen}
        onToggle={() => setMobileMenuOpen((open) => !open)}
        onNavigate={() => setMobileMenuOpen(false)}
      />

      <section className="hero-section" id="home" aria-labelledby="hero-title">
        <img
          className="hero-image"
          src="/images/lakme-hero.jpg"
          alt="Beauty Studio editorial portrait in a luxury salon atmosphere"
          fetchPriority="high"
        />
        <div className="hero-shade" aria-hidden="true" />
        <div className="hero-shell">
          <div className="hero-content" data-reveal>
            <span className="hero-kicker">EXPERT BEAUTY CARE AT</span>
            <h1 className="hero-title" id="hero-title">
              BEAUTY <span className="hero-title__salon">STUDIO</span>
            </h1>
            <p className="hero-subtitle">
              Advanced Salon Services for Hair, Skin, Makeup &amp; More
            </p>

            <div className="hero-trust-row" aria-label="Key highlights">
              <div className="hero-trust-item">
                <RosetteStarIcon className="hero-trust-icon" />
                <div className="hero-trust-text">
                  <strong>Certified</strong>
                  Experts
                </div>
              </div>
              <div className="hero-trust-item">
                <LeafIcon className="hero-trust-icon" />
                <div className="hero-trust-text">
                  <strong>Premium</strong>
                  Products
                </div>
              </div>
              <div className="hero-trust-item">
                <HappyClientsIcon className="hero-trust-icon" />
                <div className="hero-trust-text">
                  <strong>2,000+</strong>
                  Happy Clients
                </div>
              </div>
            </div>

            <div className="hero-actions">
              <a href="#booking" className="hero-primary-btn">
                Book Appointment <ArrowRight size={16} aria-hidden="true" />
              </a>
              <a href="#services" className="hero-secondary-btn">
                Explore Services
              </a>
            </div>
          </div>
        </div>

        {/* Floating Category Dock at bottom */}
        <div className="hero-category-dock" aria-label="Service categories quick access">
          <div className="hero-category-grid">
            <a
              href="#services"
              className="hero-category-item"
              onClick={() => void recordCategoryClickInSupabase("Hair Care")}
            >
              <HairCareIcon className="hero-category-icon" />
              <span className="hero-category-label">Hair Care</span>
            </a>
            <a
              href="#services"
              className="hero-category-item"
              onClick={() => void recordCategoryClickInSupabase("Skin Care")}
            >
              <SkinCareIcon className="hero-category-icon" />
              <span className="hero-category-label">Skin Care</span>
            </a>
            <a
              href="#services"
              className="hero-category-item"
              onClick={() => void recordCategoryClickInSupabase("Makeup")}
            >
              <MakeupIcon className="hero-category-icon" />
              <span className="hero-category-label">Makeup</span>
            </a>
            <a
              href="#services"
              className="hero-category-item"
              onClick={() => void recordCategoryClickInSupabase("Facials")}
            >
              <FacialsIcon className="hero-category-icon" />
              <span className="hero-category-label">Facials</span>
            </a>
            <a
              href="#bridal"
              className="hero-category-item"
              onClick={() => void recordCategoryClickInSupabase("Bridal Services")}
            >
              <BridalIcon className="hero-category-icon" />
              <span className="hero-category-label">Bridal Services</span>
            </a>
            <a
              href="#services"
              className="hero-category-item"
              onClick={() => void recordCategoryClickInSupabase("Nail Care")}
            >
              <NailCareIcon className="hero-category-icon" />
              <span className="hero-category-label">Nail Care</span>
            </a>
          </div>
        </div>
      </section>

      <section className="about-section" id="about" aria-labelledby="about-title">
        <div className="salon-shell about-grid">
          <div className="about-image-wrap" data-reveal>
            <img
              className="about-image"
              src="/images/salon-interior.jpg"
              alt="Illustrative view of an elegant contemporary salon styling area"
              loading="lazy"
            />
          </div>
          <div className="about-copy-block" data-reveal>
            <span className="section-kicker">A place for your style</span>
            <h2 className="section-title" id="about-title">
              Where beauty meets expertise
            </h2>
            <p className="section-copy">
              Experience professional beauty and grooming services in a welcoming salon
              environment. From hair transformations to skincare and bridal beauty, explore services
              designed around your personal style.
            </p>
            <div className="about-note">
              <Sparkles size={17} aria-hidden="true" />
              <span>Independent website concept · Illustrative photography</span>
            </div>
            <Button asChild className="mt-8">
              <a href="#services">
                Explore services <ArrowRight aria-hidden="true" />
              </a>
            </Button>
          </div>
        </div>
      </section>

      <section className="services-section" id="services" aria-labelledby="services-title">
        <div className="salon-shell">
          <div className="services-heading" data-reveal>
            <div>
              <span className="section-kicker section-kicker-light">A considered ritual</span>
              <h2 className="section-title" id="services-title">
                Discover your beauty experience
              </h2>
            </div>
            <p className="section-copy section-copy-light">
              Explore professional salon categories designed to complement your style and
              personality.
            </p>
          </div>
          <div className="service-grid">
            {serviceCards.map((card, index) => (
              <article className="service-card" key={card.title} data-reveal>
                <div className="service-card__image-wrap">
                  <img className="service-card__image" src={card.image} alt={card.alt} loading="lazy" />
                </div>
                <div className="service-card__body">
                  <span className="service-card__number">0{index + 1}</span>
                  <h3 className="service-card__title">{card.title}</h3>
                  <ul className="service-card__list">
                    {card.items.map((item) => (
                      <li key={item}>{item}</li>
                    ))}
                  </ul>
                  <a className="service-card__link" href="#booking">
                    Enquire about this category <ArrowUpRight size={14} aria-hidden="true" />
                  </a>
                </div>
              </article>
            ))}
          </div>
          <p className="service-disclaimer">
            Service categories are illustrative. Please confirm availability with the salon or its
            official menu.
          </p>
          <Button asChild variant="darkOutline" className="mt-8">
            <a href={officialMenuUrl} target="_blank" rel="noreferrer">
              View official service menu <ArrowUpRight aria-hidden="true" />
            </a>
          </Button>
        </div>
      </section>

      <section className="bridal-section" id="bridal" aria-labelledby="bridal-title">
        <div className="salon-shell bridal-grid">
          <div className="bridal-image-frame" data-reveal>
            <img
              className="bridal-image"
              src="/images/bridal-editorial.jpg"
              alt="Illustrative bridal beauty portrait with traditional jewelry and rich red details"
              loading="lazy"
            />
          </div>
          <div className="bridal-copy" data-reveal>
            <span className="section-kicker">For the moments that matter</span>
            <h2 className="section-title" id="bridal-title">
              Your special day deserves extraordinary beauty
            </h2>
            <p className="section-copy">
              Explore bridal beauty inspiration for moments that deserve to be unforgettable.
              Discover a look that feels unmistakably yours.
            </p>
            <p className="bridal-caption">A little more you, for a day you will always remember.</p>
            <Button asChild className="mt-8">
              <a href="#booking">
                Enquire about bridal beauty <ArrowUpRight aria-hidden="true" />
              </a>
            </Button>
          </div>
        </div>
      </section>

      <section className="benefits-section" aria-labelledby="benefits-title">
        <div className="salon-shell">
          <div className="benefits-heading" data-reveal>
            <span className="section-kicker section-kicker-light">The beauty experience</span>
            <h2 className="section-title" id="benefits-title">
              Thoughtful beauty, close to home
            </h2>
          </div>
          <div className="benefit-grid">
            {benefits.map(({ title, icon: Icon }) => (
              <div className="benefit-item" key={title} data-reveal>
                <Icon className="benefit-item__icon" size={21} strokeWidth={1.5} aria-hidden="true" />
                <h3>{title}</h3>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="gallery-section" id="gallery" aria-labelledby="gallery-title">
        <div className="salon-shell">
          <div className="gallery-heading" data-reveal>
            <div>
              <span className="section-kicker">A glimpse of beauty</span>
              <h2 className="section-title" id="gallery-title">
                The art of feeling like you
              </h2>
            </div>
            <p className="section-copy">
              A visual moodboard of hair, skin, nail artistry and salon spaces. These images are
              illustrative, not photographs of the Mohali branch.
            </p>
          </div>
          <div className="gallery-grid">
            {galleryImages.map((image) => (
              <figure className="gallery-item" key={image.src} data-reveal>
                <button
                  type="button"
                  className="gallery-image-button salon-focus-visible"
                  onClick={() => setActiveImage(image)}
                  aria-label={`Open larger image: ${image.label}`}
                >
                  <img className="gallery-image" src={image.src} alt={image.alt} loading="lazy" />
                  <span className="gallery-label">
                    {image.label} <ArrowUpRight size={14} aria-hidden="true" />
                  </span>
                </button>
              </figure>
            ))}
          </div>
        </div>
      </section>

      <section className="reviews-section" id="reviews" aria-labelledby="reviews-title">
        <div className="salon-shell reviews-layout">
          <div data-reveal>
            <span className="section-kicker section-kicker-light">Experiences that speak</span>
            <h2 className="section-title" id="reviews-title">
              A little love from Mohali
            </h2>
          </div>
          <div data-reveal>
            <div className="reviews-score">
              <span className="reviews-score__value">4.8</span>
              <div>
                <Stars className="reviews-score__stars" />
                <div className="reviews-score__meta">out of 5 · 2,045 Google reviews</div>
              </div>
            </div>
            <p className="reviews-note">
              Rating and review count supplied in the project brief; please verify before launch.
            </p>
            <Button asChild variant="darkOutline" className="mt-5">
              <a href="#contact">
                Visit our studio <ArrowRight aria-hidden="true" />
              </a>
            </Button>
          </div>
        </div>
      </section>

      <section className="booking-section" id="booking" aria-labelledby="booking-title">
        <div className="salon-shell">
          <div className="booking-heading" data-reveal>
            <span className="section-kicker">Make time for yourself</span>
            <h2 className="section-title" id="booking-title">
              Let’s plan your next visit
            </h2>
            <p className="section-copy">
              Choose how you would like to enquire. Availability and appointments are confirmed by
              the salon, not by this website concept.
            </p>
          </div>
          <BookingForms today={today} />
        </div>
      </section>

      <section className="location-section" id="contact" aria-labelledby="contact-title">
        <div className="salon-shell location-grid">
          <div data-reveal>
            <span className="section-kicker">Come by</span>
            <h2 className="section-title" id="contact-title">
              Visit us in Mohali
            </h2>
            <div className="location-details">
              <div className="location-detail">
                <MapPin size={18} aria-hidden="true" />
                <p>
                  Beauty Studio
                  <br />
                  SCF 115, Mohali Bypass,
                  <br />
                  Phase 7, Sector 61,
                  <br />
                  Sahibzada Ajit Singh Nagar,
                  <br />
                  Punjab 160062
                </p>
              </div>
              <div className="location-detail">
                <Phone size={17} aria-hidden="true" />
                <a href={phoneHref}>{salonPhone}</a>
              </div>
              <div className="location-detail">
                <Clock3 size={17} aria-hidden="true" />
                <div>
                  <p>10:00 AM – 8:00 PM</p>
                  <span className="location-hours-note">Hours supplied in the brief; confirm before launch.</span>
                </div>
              </div>
            </div>
            <div className="location-actions">
              <Button asChild>
                <a href={directionsUrl} target="_blank" rel="noreferrer">
                  Get directions <ArrowUpRight aria-hidden="true" />
                </a>
              </Button>
              <Button asChild variant="outline">
                <a href={phoneHref}>
                  Call now <Phone aria-hidden="true" />
                </a>
              </Button>
            </div>
          </div>
          <iframe
            className="location-map"
            src={mapEmbedUrl}
            title="Google Maps location for Beauty Studio, Phase 7, Mohali"
            loading="lazy"
            referrerPolicy="no-referrer-when-downgrade"
          />
        </div>
      </section>

      <section className="closing-section" aria-labelledby="closing-title">
        <img
          className="closing-image"
          src="/images/closing-editorial.jpg"
          alt="Illustrative salon portrait of a woman enjoying a quiet beauty moment"
          loading="lazy"
        />
        <div className="closing-shade" aria-hidden="true" />
        <div className="salon-shell closing-content" data-reveal>
          <span className="section-kicker section-kicker-light">A moment for you</span>
          <h2 className="section-title" id="closing-title">
            Your next beauty experience starts here.
          </h2>
          <p className="section-copy">
            Discover professional beauty services and make time for yourself.
          </p>
          <Button asChild size="lg" className="mt-7">
            <a href="#booking">
              Book your appointment <ArrowUpRight aria-hidden="true" />
            </a>
          </Button>
        </div>
      </section>

      <footer className="site-footer">
        <div className="salon-shell">
          <div className="footer-main">
            <div>
              <a className="salon-brand salon-focus-visible" href="#home">
                <span className="salon-brand__name">Beauty Studio</span>
                <span className="salon-brand__sub">Mohali</span>
              </a>
              <p className="footer-brand-copy">
                Professional beauty and grooming categories in Phase 7, Sector 61, Mohali.
              </p>
            </div>
            <div>
              <h2 className="footer-heading">Explore</h2>
              <div className="footer-links">
                {navigationItems.slice(1).map((item) => (
                  <a href={item.href} key={item.label + item.href}>
                    {item.label}
                  </a>
                ))}
                <a href={officialMenuUrl} target="_blank" rel="noreferrer">
                  Official menu
                </a>
              </div>
            </div>
            <div className="footer-contact">
              <h2 className="footer-heading">Find the salon</h2>
              <p>SCF 115, Mohali Bypass, Phase 7, Sector 61, Mohali 160062</p>
              <a href={phoneHref}>{salonPhone}</a>
            </div>
          </div>
          <div className="footer-bottom">
            <p>Website concept by NK Webworks</p>
            <p className="footer-disclaimer">Independent portfolio concept for Beauty Studio.</p>
            <p>© {new Date().getFullYear()} · Mohali, Punjab</p>
          </div>
        </div>
      </footer>

      <a className="floating-whatsapp salon-focus-visible" href={whatsappHref} aria-label="Chat with Beauty Studio on WhatsApp" title="Chat on WhatsApp">
        <MessageCircle size={21} aria-hidden="true" />
      </a>
      {backToTopVisible ? (
        <button
          className="back-to-top salon-focus-visible"
          type="button"
          aria-label="Back to top"
          title="Back to top"
          onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
        >
          <ArrowUp size={19} aria-hidden="true" />
        </button>
      ) : null}

      {activeImage ? (
        <div
          className="gallery-modal"
          role="dialog"
          aria-modal="true"
          aria-label={`${activeImage.label} image preview`}
          onClick={() => setActiveImage(null)}
        >
          <div className="gallery-modal__content" onClick={(event) => event.stopPropagation()}>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="gallery-modal__close"
              aria-label="Close image preview"
              onClick={() => setActiveImage(null)}
              autoFocus
            >
              <X aria-hidden="true" />
            </Button>
            <img className="gallery-modal__image" src={activeImage.src} alt={activeImage.alt} />
            <p className="gallery-modal__caption">{activeImage.label}</p>
          </div>
        </div>
      ) : null}
    </main>
  );
}