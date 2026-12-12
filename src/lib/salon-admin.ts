import { serviceCategories } from "@/lib/salon-booking";

export type ServiceCategory = (typeof serviceCategories)[number];

export type AppointmentStatus = "Pending" | "Confirmed" | "Completed" | "Cancelled";
export type AppointmentSource = "WhatsApp" | "Web Enquiry" | "Walk-in";

export interface SalonAppointment {
  id: string;
  customerName: string;
  phoneNumber: string;
  email: string;
  serviceCategory: ServiceCategory;
  preferredDate: string;
  preferredTime: string;
  notes: string;
  source: AppointmentSource;
  status: AppointmentStatus;
  estimatedAmount: number;
  createdAt: string;
}

export interface DailyTrafficPoint {
  date: string;
  label: string;
  viewers: number;
  appointments: number;
}

export interface SalonAnalyticsState {
  totalViewers: number;
  todayViewers: number;
  todayDate: string;
  uniqueSessions: number;
  activeNowBaseline: number;
  lastVisitorActiveAt: number;
  dailyTraffic: DailyTrafficPoint[];
  categoryClicks: Record<string, number>;
  trafficSources: {
    googleSearch: number;
    instagram: number;
    direct: number;
    whatsappLinks: number;
  };
  deviceSplit: {
    mobilePct: number;
    desktopPct: number;
  };
  mobileVisits: number;
  desktopVisits: number;
  appointments: SalonAppointment[];
}

export interface AdminComputedStats {
  totalAppointments: number;
  pendingCount: number;
  confirmedCount: number;
  completedCount: number;
  cancelledCount: number;
  whatsappBookings: number;
  webEnquiries: number;
  walkInBookings: number;
  estimatedRevenue: number;
  completedRevenue: number;
  conversionRate: number;
  topCategory: string;
  categoryBreakdown: Array<{
    category: ServiceCategory;
    count: number;
    percentage: number;
    revenue: number;
  }>;
}

const DEFAULT_ADMIN_PASSCODE = "123456";
const ADMIN_PASSWORD_KEY = "beauty_studio_admin_password_v1";
const STORAGE_KEY = "beauty_studio_admin_state_v3";
const LEGACY_STORAGE_KEYS = ["beauty_studio_admin_state_v1", "beauty_studio_admin_state_v2"] as const;
const SESSION_AUTH_KEY = "beauty_studio_admin_unlocked";
const SESSION_VISIT_KEY = "beauty_studio_session_counted";

export const CATEGORY_ESTIMATED_PRICE: Record<ServiceCategory, number> = {
  Hair: 1800,
  Skin: 2400,
  Makeup: 5500,
  "Hands & feet": 1400,
  Bridal: 18500,
  Other: 1500,
};

function getIsoDateOffset(offsetDays: number): string {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  return d.toISOString().slice(0, 10);
}

function getShortDayLabel(isoDate: string): string {
  const parsed = new Date(`${isoDate}T00:00:00`);
  return parsed.toLocaleDateString("en-IN", { weekday: "short" });
}

function createInitialDailyTraffic(todayDate: string): DailyTrafficPoint[] {
  return Array.from({ length: 7 }, (_, idx) => {
    const offset = idx - 6;
    const date = offset === 0 ? todayDate : getIsoDateOffset(offset);
    return {
      date,
      label: getShortDayLabel(date),
      viewers: 0,
      appointments: 0,
    };
  });
}

export function createSeedState(): SalonAnalyticsState {
  const today = getIsoDateOffset(0);

  return {
    totalViewers: 0,
    todayViewers: 0,
    todayDate: today,
    uniqueSessions: 0,
    activeNowBaseline: 0,
    lastVisitorActiveAt: 0,
    dailyTraffic: createInitialDailyTraffic(today),
    categoryClicks: {
      "Hair Care": 0,
      "Skin Care": 0,
      Makeup: 0,
      Facials: 0,
      "Bridal Services": 0,
      "Nail Care": 0,
    },
    trafficSources: {
      googleSearch: 0,
      instagram: 0,
      direct: 0,
      whatsappLinks: 0,
    },
    deviceSplit: {
      mobilePct: 0,
      desktopPct: 0,
    },
    mobileVisits: 0,
    desktopVisits: 0,
    appointments: [],
  };
}

function getLocalStorage(): Storage | null {
  if (typeof window === "undefined") return null;
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

function getSessionStorage(): Storage | null {
  if (typeof window === "undefined") return null;
  try {
    return window.sessionStorage;
  } catch {
    return null;
  }
}

export function getAdminPassword(): string {
  const storage = getLocalStorage();
  if (!storage) return DEFAULT_ADMIN_PASSCODE;
  try {
    const saved = storage.getItem(ADMIN_PASSWORD_KEY);
    return saved && saved.length > 0 ? saved : DEFAULT_ADMIN_PASSCODE;
  } catch {
    return DEFAULT_ADMIN_PASSCODE;
  }
}

export function verifyAdminPassword(password: string): boolean {
  return password.trim() === getAdminPassword();
}

export function changeAdminPassword(
  currentPassword: string,
  newPassword: string,
  confirmPassword: string,
): { ok: true } | { ok: false; error: string } {
  const activePassword = getAdminPassword();
  if (currentPassword.trim() !== activePassword) {
    return { ok: false, error: "Current password is incorrect." };
  }

  const trimmedNew = newPassword.trim();
  if (trimmedNew.length < 4) {
    return { ok: false, error: "New password must be at least 4 characters." };
  }
  if (trimmedNew.length > 64) {
    return { ok: false, error: "New password must be 64 characters or fewer." };
  }
  if (trimmedNew !== confirmPassword.trim()) {
    return { ok: false, error: "New password and confirmation do not match." };
  }
  if (trimmedNew === activePassword) {
    return { ok: false, error: "New password must be different from the current password." };
  }

  const storage = getLocalStorage();
  if (storage) {
    try {
      storage.setItem(ADMIN_PASSWORD_KEY, trimmedNew);
    } catch {
      return { ok: false, error: "Unable to save new password in browser storage." };
    }
  }
  return { ok: true };
}

export function isAdminAuthenticated(): boolean {
  const session = getSessionStorage();
  if (!session) return false;
  return session.getItem(SESSION_AUTH_KEY) === "true";
}

export function setAdminAuthenticated(authenticated: boolean): void {
  const session = getSessionStorage();
  if (!session) return;
  if (authenticated) {
    session.setItem(SESSION_AUTH_KEY, "true");
  } else {
    session.removeItem(SESSION_AUTH_KEY);
  }
}

function saveAdminState(state: SalonAnalyticsState): void {
  const storage = getLocalStorage();
  if (!storage) return;
  try {
    storage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors in private browsing modes.
  }
}

export function loadAdminState(): SalonAnalyticsState {
  const storage = getLocalStorage();
  if (!storage) return createSeedState();

  try {
    for (const legacyKey of LEGACY_STORAGE_KEYS) {
      if (storage.getItem(legacyKey) !== null) {
        storage.removeItem(legacyKey);
      }
    }
    const raw = storage.getItem(STORAGE_KEY);
    if (!raw) {
      const seed = createSeedState();
      saveAdminState(seed);
      return seed;
    }
    const parsed = JSON.parse(raw) as Partial<SalonAnalyticsState>;
    const seed = createSeedState();
    const today = getIsoDateOffset(0);
    const sameDay = parsed.todayDate === today;

    const merged: SalonAnalyticsState = {
      totalViewers: typeof parsed.totalViewers === "number" ? parsed.totalViewers : seed.totalViewers,
      todayViewers: sameDay && typeof parsed.todayViewers === "number" ? parsed.todayViewers : 0,
      todayDate: today,
      uniqueSessions:
        typeof parsed.uniqueSessions === "number" ? parsed.uniqueSessions : seed.uniqueSessions,
      activeNowBaseline:
        typeof parsed.activeNowBaseline === "number"
          ? parsed.activeNowBaseline
          : seed.activeNowBaseline,
      lastVisitorActiveAt:
        typeof parsed.lastVisitorActiveAt === "number" ? parsed.lastVisitorActiveAt : 0,
      dailyTraffic: Array.isArray(parsed.dailyTraffic) && parsed.dailyTraffic.length > 0
        ? parsed.dailyTraffic
        : seed.dailyTraffic,
      categoryClicks:
        parsed.categoryClicks && typeof parsed.categoryClicks === "object"
          ? parsed.categoryClicks
          : seed.categoryClicks,
      trafficSources: parsed.trafficSources ?? seed.trafficSources,
      deviceSplit: parsed.deviceSplit ?? seed.deviceSplit,
      mobileVisits: typeof parsed.mobileVisits === "number" ? parsed.mobileVisits : 0,
      desktopVisits: typeof parsed.desktopVisits === "number" ? parsed.desktopVisits : 0,
      appointments: Array.isArray(parsed.appointments) ? parsed.appointments : seed.appointments,
    };

    return merged;
  } catch {
    return createSeedState();
  }
}

export function getActiveVisitorCount(state: SalonAnalyticsState, now = Date.now()): number {
  if (state.lastVisitorActiveAt <= 0) return 0;
  return now - state.lastVisitorActiveAt < 35_000 ? 1 : 0;
}

export function updateVisitorHeartbeat(active: boolean): void {
  const state = loadAdminState();
  const nextState: SalonAnalyticsState = {
    ...state,
    lastVisitorActiveAt: active ? Date.now() : 0,
    activeNowBaseline: active ? 1 : 0,
  };
  saveAdminState(nextState);
}

export function recordSiteVisit(): SalonAnalyticsState {
  const state = loadAdminState();
  const today = getIsoDateOffset(0);
  const session = getSessionStorage();
  const isNewSession = session ? session.getItem(SESSION_VISIT_KEY) !== "1" : false;

  if (session && isNewSession) {
    session.setItem(SESSION_VISIT_KEY, "1");
  }

  const isMobile = typeof window !== "undefined" && window.innerWidth < 768;
  const mobileVisits = state.mobileVisits + (isMobile ? 1 : 0);
  const desktopVisits = state.desktopVisits + (isMobile ? 0 : 1);
  const totalDeviceVisits = mobileVisits + desktopVisits;
  const mobilePct =
    totalDeviceVisits > 0 ? Math.round((mobileVisits / totalDeviceVisits) * 100) : 0;
  const desktopPct = totalDeviceVisits > 0 ? 100 - mobilePct : 0;

  const referrer =
    typeof document !== "undefined" ? document.referrer.toLowerCase() : "";
  const sourceKey = referrer.includes("google.")
    ? "googleSearch"
    : referrer.includes("instagram.")
      ? "instagram"
      : "direct";

  const nextDailyTraffic = state.dailyTraffic.map((point, index) => {
    if (point.date === today || index === state.dailyTraffic.length - 1) {
      return {
        ...point,
        date: today,
        label: getShortDayLabel(today),
        viewers: point.viewers + 1,
      };
    }
    return point;
  });

  const nextState: SalonAnalyticsState = {
    ...state,
    totalViewers: state.totalViewers + 1,
    todayViewers: state.todayDate === today ? state.todayViewers + 1 : 1,
    todayDate: today,
    uniqueSessions: isNewSession ? state.uniqueSessions + 1 : state.uniqueSessions,
    activeNowBaseline: 1,
    lastVisitorActiveAt: Date.now(),
    mobileVisits,
    desktopVisits,
    deviceSplit: {
      mobilePct,
      desktopPct,
    },
    trafficSources: {
      ...state.trafficSources,
      [sourceKey]: state.trafficSources[sourceKey] + 1,
    },
    dailyTraffic: nextDailyTraffic,
  };

  saveAdminState(nextState);
  return nextState;
}

export function recordCategoryClick(categoryLabel: string): void {
  const state = loadAdminState();
  const current = state.categoryClicks[categoryLabel] ?? 0;
  const nextState: SalonAnalyticsState = {
    ...state,
    categoryClicks: {
      ...state.categoryClicks,
      [categoryLabel]: current + 1,
    },
  };
  saveAdminState(nextState);
}

export interface NewAppointmentInput {
  customerName: string;
  phoneNumber: string;
  email?: string;
  serviceCategory: ServiceCategory;
  preferredDate: string;
  preferredTime: string;
  notes?: string;
  source: AppointmentSource;
  status?: AppointmentStatus;
}

export function addAppointment(input: NewAppointmentInput): SalonAnalyticsState {
  const state = loadAdminState();
  const today = getIsoDateOffset(0);
  const nextNumber = 1001 + state.appointments.length;

  const newAppointment: SalonAppointment = {
    id: `APT-${nextNumber}`,
    customerName: input.customerName.trim(),
    phoneNumber: input.phoneNumber.trim(),
    email: (input.email ?? "").trim(),
    serviceCategory: input.serviceCategory,
    preferredDate: input.preferredDate,
    preferredTime: input.preferredTime,
    notes: (input.notes ?? "").trim(),
    source: input.source,
    status: input.status ?? "Pending",
    estimatedAmount: CATEGORY_ESTIMATED_PRICE[input.serviceCategory] ?? 1500,
    createdAt: new Date().toISOString(),
  };

  const nextDailyTraffic = state.dailyTraffic.map((point, index) => {
    if (point.date === today || index === state.dailyTraffic.length - 1) {
      return {
        ...point,
        appointments: point.appointments + 1,
      };
    }
    return point;
  });

  const nextState: SalonAnalyticsState = {
    ...state,
    appointments: [newAppointment, ...state.appointments],
    dailyTraffic: nextDailyTraffic,
    trafficSources:
      input.source === "WhatsApp"
        ? {
            ...state.trafficSources,
            whatsappLinks: state.trafficSources.whatsappLinks + 1,
          }
        : state.trafficSources,
  };

  saveAdminState(nextState);
  return nextState;
}

export function updateAppointmentStatus(
  appointmentId: string,
  status: AppointmentStatus,
): SalonAnalyticsState {
  const state = loadAdminState();
  const nextState: SalonAnalyticsState = {
    ...state,
    appointments: state.appointments.map((apt) =>
      apt.id === appointmentId ? { ...apt, status } : apt,
    ),
  };
  saveAdminState(nextState);
  return nextState;
}

export function deleteAppointment(appointmentId: string): SalonAnalyticsState {
  const state = loadAdminState();
  const nextState: SalonAnalyticsState = {
    ...state,
    appointments: state.appointments.filter((apt) => apt.id !== appointmentId),
  };
  saveAdminState(nextState);
  return nextState;
}

export function resetAdminDemoData(): SalonAnalyticsState {
  const seed = createSeedState();
  saveAdminState(seed);
  return seed;
}

export function computeAdminStats(state: SalonAnalyticsState): AdminComputedStats {
  const totalAppointments = state.appointments.length;
  let pendingCount = 0;
  let confirmedCount = 0;
  let completedCount = 0;
  let cancelledCount = 0;
  let whatsappBookings = 0;
  let webEnquiries = 0;
  let walkInBookings = 0;
  let estimatedRevenue = 0;
  let completedRevenue = 0;

  const categoryMap = new Map<ServiceCategory, { count: number; revenue: number }>();

  for (const apt of state.appointments) {
    if (apt.status === "Pending") pendingCount++;
    if (apt.status === "Confirmed") confirmedCount++;
    if (apt.status === "Completed") completedCount++;
    if (apt.status === "Cancelled") cancelledCount++;

    if (apt.source === "WhatsApp") whatsappBookings++;
    if (apt.source === "Web Enquiry") webEnquiries++;
    if (apt.source === "Walk-in") walkInBookings++;

    if (apt.status !== "Cancelled") {
      estimatedRevenue += apt.estimatedAmount;
    }
    if (apt.status === "Completed") {
      completedRevenue += apt.estimatedAmount;
    }

    const existing = categoryMap.get(apt.serviceCategory) ?? { count: 0, revenue: 0 };
    categoryMap.set(apt.serviceCategory, {
      count: existing.count + 1,
      revenue: existing.revenue + (apt.status !== "Cancelled" ? apt.estimatedAmount : 0),
    });
  }

  const categoryBreakdown = Array.from(categoryMap.entries())
    .map(([category, info]) => ({
      category,
      count: info.count,
      percentage: totalAppointments > 0 ? Math.round((info.count / totalAppointments) * 100) : 0,
      revenue: info.revenue,
    }))
    .sort((a, b) => b.count - a.count);

  const topCategory = categoryBreakdown[0]?.category ?? "—";
  const conversionRate =
    state.totalViewers > 0
      ? Number(((totalAppointments / state.totalViewers) * 100).toFixed(1))
      : 0;

  return {
    totalAppointments,
    pendingCount,
    confirmedCount,
    completedCount,
    cancelledCount,
    whatsappBookings,
    webEnquiries,
    walkInBookings,
    estimatedRevenue,
    completedRevenue,
    conversionRate,
    topCategory,
    categoryBreakdown,
  };
}

export function formatAppointmentsCsv(appointments: SalonAppointment[]): string {
  const header = [
    "ID",
    "Customer Name",
    "Phone Number",
    "Email",
    "Service Category",
    "Preferred Date",
    "Preferred Time",
    "Source",
    "Status",
    "Estimated INR",
    "Notes",
  ];

  const escapeCell = (value: string | number) => {
    const str = String(value);
    if (/[",\n]/.test(str)) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };

  const rows = appointments.map((apt) =>
    [
      apt.id,
      apt.customerName,
      apt.phoneNumber,
      apt.email,
      apt.serviceCategory,
      apt.preferredDate,
      apt.preferredTime,
      apt.source,
      apt.status,
      apt.estimatedAmount,
      apt.notes,
    ]
      .map(escapeCell)
      .join(","),
  );

  return [header.join(","), ...rows].join("\n");
}
