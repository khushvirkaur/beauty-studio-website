import { serviceCategories } from "@/lib/salon-booking";
import {
  isMissingTableError,
  supabase,
  type SupabaseConnectionStatus,
} from "@/lib/supabase";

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
  id?: string;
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
    id: input.id ?? `APT-${nextNumber}`,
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

// ---------------------------------------------------------------------------
// Supabase Synchronization Layer
// ---------------------------------------------------------------------------

const VISITOR_SID_KEY = "beauty_studio_visitor_sid";
const CURRENT_VISIT_ROW_KEY = "beauty_studio_visit_row_id";

interface SupabaseAppointmentRow {
  id: string;
  customer_name: string;
  phone_number: string;
  email: string;
  service_category: string;
  preferred_date: string;
  preferred_time: string;
  notes: string;
  source: string;
  status: string;
  estimated_amount: number;
  created_at: string;
}

interface SupabaseSiteVisitRow {
  id: number;
  session_id: string;
  referrer_source: string;
  device_type: string;
  last_active_at: string;
  created_at: string;
}

interface SupabaseCategoryClickRow {
  id: number;
  category_label: string;
  created_at: string;
}

function getOrCreateVisitorSessionId(): string {
  const session = getSessionStorage();
  if (!session) return `srv-${Date.now()}`;
  const existing = session.getItem(VISITOR_SID_KEY);
  if (existing) return existing;
  const generated =
    typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
      ? crypto.randomUUID()
      : `sid-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  session.setItem(VISITOR_SID_KEY, generated);
  return generated;
}

function mapSupabaseAppointment(row: SupabaseAppointmentRow): SalonAppointment {
  const validCategory = serviceCategories.includes(row.service_category as ServiceCategory)
    ? (row.service_category as ServiceCategory)
    : "Other";
  const validSource: AppointmentSource =
    row.source === "WhatsApp" || row.source === "Web Enquiry" || row.source === "Walk-in"
      ? row.source
      : "Web Enquiry";
  const validStatus: AppointmentStatus =
    row.status === "Pending" ||
    row.status === "Confirmed" ||
    row.status === "Completed" ||
    row.status === "Cancelled"
      ? row.status
      : "Pending";

  return {
    id: row.id,
    customerName: row.customer_name,
    phoneNumber: row.phone_number,
    email: row.email ?? "",
    serviceCategory: validCategory,
    preferredDate: row.preferred_date,
    preferredTime: row.preferred_time,
    notes: row.notes ?? "",
    source: validSource,
    status: validStatus,
    estimatedAmount:
      typeof row.estimated_amount === "number"
        ? row.estimated_amount
        : (CATEGORY_ESTIMATED_PRICE[validCategory] ?? 1500),
    createdAt: row.created_at,
  };
}

export async function fetchAdminStateFromSupabase(): Promise<{
  state: SalonAnalyticsState;
  status: SupabaseConnectionStatus;
}> {
  const localFallback = loadAdminState();
  if (!supabase) {
    return { state: localFallback, status: "not_configured" };
  }

  try {
    const [aptsRes, visitsRes, clicksRes, settingsRes] = await Promise.all([
      supabase
        .from("appointments")
        .select("*")
        .order("created_at", { ascending: false }),
      supabase
        .from("site_visits")
        .select("id, session_id, referrer_source, device_type, last_active_at, created_at")
        .order("created_at", { ascending: true }),
      supabase
        .from("category_clicks")
        .select("id, category_label, created_at"),
      supabase
        .from("admin_settings")
        .select("key, value")
        .eq("key", "admin_password")
        .maybeSingle(),
    ]);

    const firstError = aptsRes.error ?? visitsRes.error ?? clicksRes.error;
    if (firstError) {
      if (isMissingTableError(firstError)) {
        return { state: localFallback, status: "tables_missing" };
      }
      return { state: localFallback, status: "error" };
    }

    if (!settingsRes.error && settingsRes.data && typeof settingsRes.data.value === "string") {
      const storage = getLocalStorage();
      if (storage && settingsRes.data.value.length >= 4) {
        storage.setItem(ADMIN_PASSWORD_KEY, settingsRes.data.value);
      }
    }

    const appointments = ((aptsRes.data ?? []) as SupabaseAppointmentRow[]).map(
      mapSupabaseAppointment,
    );
    const visits = (visitsRes.data ?? []) as SupabaseSiteVisitRow[];
    const clicks = (clicksRes.data ?? []) as SupabaseCategoryClickRow[];

    const today = getIsoDateOffset(0);
    const dailyTraffic = createInitialDailyTraffic(today);
    const dailyMap = new Map<string, DailyTrafficPoint>();
    for (const point of dailyTraffic) {
      dailyMap.set(point.date, { ...point });
    }

    let todayViewers = 0;
    let mobileVisits = 0;
    let desktopVisits = 0;
    let lastVisitorActiveAt = 0;
    const uniqueSessionIds = new Set<string>();
    const activeSessionIds = new Set<string>();
    const trafficSources = {
      googleSearch: 0,
      instagram: 0,
      direct: 0,
      whatsappLinks: 0,
    };

    const now = Date.now();
    for (const v of visits) {
      uniqueSessionIds.add(v.session_id);
      const visitDay = v.created_at.slice(0, 10);
      if (visitDay === today) todayViewers++;

      if (v.device_type === "mobile") mobileVisits++;
      else desktopVisits++;

      if (v.referrer_source === "googleSearch") trafficSources.googleSearch++;
      else if (v.referrer_source === "instagram") trafficSources.instagram++;
      else if (v.referrer_source === "whatsappLinks") trafficSources.whatsappLinks++;
      else trafficSources.direct++;

      const activeMs = Date.parse(v.last_active_at);
      if (!Number.isNaN(activeMs)) {
        if (activeMs > lastVisitorActiveAt) lastVisitorActiveAt = activeMs;
        if (now - activeMs < 35_000) activeSessionIds.add(v.session_id);
      }

      const dayBucket = dailyMap.get(visitDay);
      if (dayBucket) {
        dayBucket.viewers += 1;
      }
    }

    for (const apt of appointments) {
      const aptDay = apt.createdAt.slice(0, 10);
      const dayBucket = dailyMap.get(aptDay);
      if (dayBucket) {
        dayBucket.appointments += 1;
      }
      if (apt.source === "WhatsApp") {
        trafficSources.whatsappLinks += 1;
      }
    }

    const totalDeviceVisits = mobileVisits + desktopVisits;
    const mobilePct =
      totalDeviceVisits > 0 ? Math.round((mobileVisits / totalDeviceVisits) * 100) : 0;
    const desktopPct = totalDeviceVisits > 0 ? 100 - mobilePct : 0;

    const categoryClicks: Record<string, number> = {
      "Hair Care": 0,
      "Skin Care": 0,
      Makeup: 0,
      Facials: 0,
      "Bridal Services": 0,
      "Nail Care": 0,
    };
    for (const click of clicks) {
      categoryClicks[click.category_label] = (categoryClicks[click.category_label] ?? 0) + 1;
    }

    const syncedState: SalonAnalyticsState = {
      totalViewers: visits.length,
      todayViewers,
      todayDate: today,
      uniqueSessions: uniqueSessionIds.size,
      activeNowBaseline: activeSessionIds.size,
      lastVisitorActiveAt,
      dailyTraffic: Array.from(dailyMap.values()),
      categoryClicks,
      trafficSources,
      deviceSplit: {
        mobilePct,
        desktopPct,
      },
      mobileVisits,
      desktopVisits,
      appointments,
    };

    saveAdminState(syncedState);
    return { state: syncedState, status: "connected" };
  } catch {
    return { state: localFallback, status: "error" };
  }
}

export async function recordSiteVisitInSupabase(): Promise<void> {
  recordSiteVisit();
  if (!supabase) return;

  try {
    const sessionId = getOrCreateVisitorSessionId();
    const isMobile = typeof window !== "undefined" && window.innerWidth < 768;
    const referrer =
      typeof document !== "undefined" ? document.referrer.toLowerCase() : "";
    const referrerSource = referrer.includes("google.")
      ? "googleSearch"
      : referrer.includes("instagram.")
        ? "instagram"
        : "direct";

    const { data, error } = await supabase
      .from("site_visits")
      .insert({
        session_id: sessionId,
        referrer_source: referrerSource,
        device_type: isMobile ? "mobile" : "desktop",
        last_active_at: new Date().toISOString(),
      })
      .select("id")
      .single();

    if (!error && data && typeof data.id === "number") {
      const session = getSessionStorage();
      session?.setItem(CURRENT_VISIT_ROW_KEY, String(data.id));
    }
  } catch {
    // Fallback to localStorage already recorded above.
  }
}

export async function updateVisitorHeartbeatInSupabase(active: boolean): Promise<void> {
  updateVisitorHeartbeat(active);
  if (!supabase) return;

  try {
    const session = getSessionStorage();
    const rowIdRaw = session?.getItem(CURRENT_VISIT_ROW_KEY);
    if (!rowIdRaw) return;
    const rowId = Number(rowIdRaw);
    if (Number.isNaN(rowId)) return;

    await supabase
      .from("site_visits")
      .update({
        last_active_at: active ? new Date().toISOString() : "1970-01-01T00:00:00.000Z",
      })
      .eq("id", rowId);
  } catch {
    // Ignore transient network errors on heartbeat.
  }
}

export async function recordCategoryClickInSupabase(categoryLabel: string): Promise<void> {
  recordCategoryClick(categoryLabel);
  if (!supabase) return;

  try {
    await supabase.from("category_clicks").insert({
      category_label: categoryLabel,
    });
  } catch {
    // Ignore transient errors; local click recorded.
  }
}

export async function addAppointmentInSupabase(
  input: NewAppointmentInput,
): Promise<{ state: SalonAnalyticsState; appointment: SalonAppointment }> {
  const uniqueId = input.id ?? `APT-${String(Date.now()).slice(-6)}`;
  const localState = addAppointment({ ...input, id: uniqueId });
  const created = localState.appointments[0]!;

  if (!supabase) {
    return { state: localState, appointment: created };
  }

  try {
    const { error } = await supabase.from("appointments").insert({
      id: created.id,
      customer_name: created.customerName,
      phone_number: created.phoneNumber,
      email: created.email,
      service_category: created.serviceCategory,
      preferred_date: created.preferredDate,
      preferred_time: created.preferredTime,
      notes: created.notes,
      source: created.source,
      status: created.status,
      estimated_amount: created.estimatedAmount,
      created_at: created.createdAt,
    });

    if (!error) {
      return { state: localState, appointment: created };
    }
  } catch {
    // Fall back to local state.
  }

  return { state: localState, appointment: created };
}

export async function updateAppointmentStatusInSupabase(
  appointmentId: string,
  status: AppointmentStatus,
): Promise<SalonAnalyticsState> {
  const localState = updateAppointmentStatus(appointmentId, status);
  if (!supabase) return localState;

  try {
    await supabase
      .from("appointments")
      .update({ status })
      .eq("id", appointmentId);
  } catch {
    // Local cache already updated.
  }
  return localState;
}

export async function deleteAppointmentInSupabase(
  appointmentId: string,
): Promise<SalonAnalyticsState> {
  const localState = deleteAppointment(appointmentId);
  if (!supabase) return localState;

  try {
    await supabase.from("appointments").delete().eq("id", appointmentId);
  } catch {
    // Local cache already updated.
  }
  return localState;
}

export async function resetAdminDataInSupabase(): Promise<SalonAnalyticsState> {
  const localReset = resetAdminDemoData();
  if (!supabase) return localReset;

  try {
    await Promise.all([
      supabase.from("appointments").delete().neq("id", "__never__"),
      supabase.from("site_visits").delete().gt("id", 0),
      supabase.from("category_clicks").delete().gt("id", 0),
    ]);
  } catch {
    // Local cache already reset.
  }
  return localReset;
}

export async function syncAdminPasswordFromSupabase(): Promise<void> {
  if (!supabase) return;
  try {
    const { data, error } = await supabase
      .from("admin_settings")
      .select("value")
      .eq("key", "admin_password")
      .maybeSingle();
    if (!error && data && typeof data.value === "string" && data.value.length >= 4) {
      const storage = getLocalStorage();
      storage?.setItem(ADMIN_PASSWORD_KEY, data.value);
    }
  } catch {
    // Keep local password if Supabase table isn't created yet.
  }
}

export async function changeAdminPasswordInSupabase(
  currentPassword: string,
  newPassword: string,
  confirmPassword: string,
): Promise<{ ok: true } | { ok: false; error: string }> {
  await syncAdminPasswordFromSupabase();
  const localResult = changeAdminPassword(currentPassword, newPassword, confirmPassword);
  if (!localResult.ok || !supabase) return localResult;

  try {
    await supabase.from("admin_settings").upsert(
      {
        key: "admin_password",
        value: newPassword.trim(),
        updated_at: new Date().toISOString(),
      },
      { onConflict: "key" },
    );
  } catch {
    // Password is saved locally even if Supabase table isn't created yet.
  }
  return { ok: true };
}
