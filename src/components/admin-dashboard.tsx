import { useEffect, useMemo, useState, type FormEvent } from "react";
import { Link } from "@tanstack/react-router";
import {
  ArrowLeft,
  CalendarCheck2,
  CalendarDays,
  CheckCircle2,
  Clock3,
  Copy,
  Database,
  Download,
  Eye,
  EyeOff,
  KeyRound,
  Lock,
  LogOut,
  MapPin,
  MessageCircle,
  MessageSquare,
  MonitorSmartphone,
  Phone,
  Plus,
  RefreshCw,
  RotateCcw,
  Search,
  ShieldCheck,
  Sparkles,
  Star,
  Trash2,
  TrendingUp,
  Users,
  X,
  XCircle,
} from "lucide-react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  buildCustomerSmsConfirmationUrl,
  buildCustomerWhatsAppConfirmationUrl,
  formatCustomerConfirmationMessage,
  serviceCategories,
} from "@/lib/salon-booking";
import {
  SUPABASE_SCHEMA_SQL,
  type SupabaseConnectionStatus,
} from "@/lib/supabase";
import {
  addAppointmentInSupabase,
  changeAdminPasswordInSupabase,
  computeAdminStats,
  deleteAppointmentInSupabase,
  fetchAdminStateFromSupabase,
  formatAppointmentsCsv,
  getActiveVisitorCount,
  isAdminAuthenticated,
  loadAdminState,
  resetAdminDataInSupabase,
  setAdminAuthenticated,
  syncAdminPasswordFromSupabase,
  updateAppointmentStatusInSupabase,
  verifyAdminPassword,
  type AppointmentSource,
  type AppointmentStatus,
  type SalonAnalyticsState,
  type SalonAppointment,
  type ServiceCategory,
} from "@/lib/salon-admin";

type AdminTab = "overview" | "appointments" | "analytics";

const STATUS_BADGE_CLASSES: Record<AppointmentStatus, string> = {
  Pending: "bg-amber-500/15 text-amber-300 border-amber-500/30",
  Confirmed: "bg-emerald-500/15 text-emerald-300 border-emerald-500/30",
  Completed: "bg-sky-500/15 text-sky-300 border-sky-500/30",
  Cancelled: "bg-rose-500/15 text-rose-300 border-rose-500/30",
};

function formatInr(amount: number): string {
  return `₹${amount.toLocaleString("en-IN")}`;
}

function buildAppointmentConfirmationPayload(appointment: SalonAppointment) {
  return {
    bookingId: appointment.id,
    customerName: appointment.customerName,
    phoneNumber: appointment.phoneNumber,
    serviceCategory: appointment.serviceCategory,
    preferredDate: appointment.preferredDate,
    preferredTime: appointment.preferredTime,
    status: appointment.status,
  };
}

function buildQuickWhatsAppReply(appointment: SalonAppointment): string {
  return buildCustomerWhatsAppConfirmationUrl(buildAppointmentConfirmationPayload(appointment));
}

function buildQuickSmsReply(appointment: SalonAppointment): string {
  return buildCustomerSmsConfirmationUrl(buildAppointmentConfirmationPayload(appointment));
}

function AdminLoginGate({ onUnlock }: { onUnlock: () => void }) {
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    void syncAdminPasswordFromSupabase();
  }, []);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    await syncAdminPasswordFromSupabase();
    if (!verifyAdminPassword(password)) {
      setError("Incorrect password. Please enter the admin passcode.");
      return;
    }
    setError("");
    setAdminAuthenticated(true);
    onUnlock();
  }

  return (
    <div className="min-h-screen bg-[#0C0A0C] text-white flex flex-col justify-center items-center px-4 py-12 relative overflow-hidden">
      <div
        className="pointer-events-none absolute inset-0 opacity-40"
        style={{
          background:
            "radial-gradient(circle at 20% 20%, rgba(227, 30, 73, 0.22), transparent 45%), radial-gradient(circle at 80% 80%, rgba(245, 12, 91, 0.16), transparent 50%)",
        }}
      />

      <div className="relative z-10 w-full max-w-md rounded-2xl border border-white/12 bg-[#161215]/95 p-8 shadow-2xl backdrop-blur-xl">
        <div className="flex items-center justify-between mb-6">
          <div>
            <p className="text-[11px] font-semibold tracking-[0.2em] uppercase text-[#F4A5B8]">
              Beauty Studio · Mohali
            </p>
            <h1 className="mt-1 font-serif text-2xl font-bold tracking-wide text-white">
              Admin <span className="text-[#F50C5B]">Panel</span>
            </h1>
          </div>
          <div className="flex h-11 w-11 items-center justify-center rounded-full bg-[#E31E49]/15 border border-[#E31E49]/35 text-[#F50C5B]">
            <Lock size={20} aria-hidden="true" />
          </div>
        </div>

        <p className="text-sm text-zinc-400 mb-6">
          Enter the administrator password to view website viewers, manage appointments, and track
          salon performance.
        </p>

        <form onSubmit={handleSubmit} className="space-y-4" noValidate>
          <div className="space-y-2">
            <Label htmlFor="admin-password" className="text-xs uppercase tracking-wider text-zinc-300">
              Admin Password
            </Label>
            <div className="relative">
              <Input
                id="admin-password"
                type={showPassword ? "text" : "password"}
                value={password}
                onChange={(event) => {
                  setPassword(event.target.value);
                  if (error) setError("");
                }}
                placeholder="Enter password"
                autoComplete="current-password"
                autoFocus
                className="bg-[#0C0A0C] border-white/15 text-white pr-10 focus-visible:ring-[#E31E49]"
                aria-invalid={Boolean(error)}
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-white cursor-pointer"
                aria-label={showPassword ? "Hide password" : "Show password"}
              >
                {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
            {error ? (
              <p className="text-xs font-medium text-rose-400" role="alert">
                {error}
              </p>
            ) : null}
          </div>

          <Button
            type="submit"
            className="w-full rounded-full bg-[#E31E49] hover:bg-[#D50F4C] text-white font-semibold py-2.5 shadow-lg shadow-[#E31E49]/25"
          >
            <ShieldCheck size={16} aria-hidden="true" />
            Unlock Admin Panel
          </Button>
        </form>

        <div className="mt-6 pt-5 border-t border-white/10 flex items-center justify-between text-xs text-zinc-400">
          <Link to="/" className="inline-flex items-center gap-1.5 hover:text-white transition-colors">
            <ArrowLeft size={14} aria-hidden="true" />
            Back to Beauty Studio
          </Link>
          <span>Phase 7, Sector 61</span>
        </div>
      </div>
    </div>
  );
}

function ChangePasswordModal({
  isOpen,
  onClose,
}: {
  isOpen: boolean;
  onClose: () => void;
}) {
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPasswords, setShowPasswords] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  function handleClose() {
    setCurrentPassword("");
    setNewPassword("");
    setConfirmPassword("");
    setError("");
    setSuccess(false);
    onClose();
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const result = await changeAdminPasswordInSupabase(
      currentPassword,
      newPassword,
      confirmPassword,
    );
    if (!result.ok) {
      setError(result.error);
      setSuccess(false);
      return;
    }
    setError("");
    setSuccess(true);
    setCurrentPassword("");
    setNewPassword("");
    setConfirmPassword("");
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 px-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="change-password-title"
      onClick={handleClose}
    >
      <div
        className="w-full max-w-md rounded-2xl border border-white/15 bg-[#161215] p-6 shadow-2xl text-zinc-100"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#E31E49]/15 text-[#F50C5B]">
              <KeyRound size={18} aria-hidden="true" />
            </span>
            <div>
              <h2 id="change-password-title" className="text-base font-semibold text-white">
                Change Admin Password
              </h2>
              <p className="text-xs text-zinc-400">Update your Beauty Studio admin passcode</p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleClose}
            className="p-1.5 rounded-lg text-zinc-400 hover:text-white hover:bg-white/10 cursor-pointer"
            aria-label="Close change password dialog"
          >
            <X size={16} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4" noValidate>
          <div className="space-y-1.5">
            <Label htmlFor="cp-current" className="text-xs text-zinc-300">
              Current Password
            </Label>
            <Input
              id="cp-current"
              type={showPasswords ? "text" : "password"}
              value={currentPassword}
              onChange={(e) => {
                setCurrentPassword(e.target.value);
                if (error) setError("");
                if (success) setSuccess(false);
              }}
              placeholder="Enter current password"
              autoComplete="current-password"
              autoFocus
              className="bg-[#0C0A0C] border-white/15 text-white focus-visible:ring-[#E31E49]"
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="cp-new" className="text-xs text-zinc-300">
              New Password
            </Label>
            <Input
              id="cp-new"
              type={showPasswords ? "text" : "password"}
              value={newPassword}
              onChange={(e) => {
                setNewPassword(e.target.value);
                if (error) setError("");
                if (success) setSuccess(false);
              }}
              placeholder="Minimum 4 characters"
              autoComplete="new-password"
              className="bg-[#0C0A0C] border-white/15 text-white focus-visible:ring-[#E31E49]"
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="cp-confirm" className="text-xs text-zinc-300">
              Confirm New Password
            </Label>
            <Input
              id="cp-confirm"
              type={showPasswords ? "text" : "password"}
              value={confirmPassword}
              onChange={(e) => {
                setConfirmPassword(e.target.value);
                if (error) setError("");
                if (success) setSuccess(false);
              }}
              placeholder="Re-enter new password"
              autoComplete="new-password"
              className="bg-[#0C0A0C] border-white/15 text-white focus-visible:ring-[#E31E49]"
            />
          </div>

          <label className="inline-flex items-center gap-2 text-xs text-zinc-400 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={showPasswords}
              onChange={(e) => setShowPasswords(e.target.checked)}
              className="accent-[#E31E49]"
            />
            Show passwords
          </label>

          {error ? (
            <p className="text-xs font-medium text-rose-400" role="alert">
              {error}
            </p>
          ) : null}

          {success ? (
            <p
              className="text-xs font-medium text-emerald-300 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 py-2"
              role="status"
            >
              Password updated successfully! Your new password will be required next time you unlock.
            </p>
          ) : null}

          <div className="flex items-center justify-end gap-2 pt-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleClose}
              className="border-white/15 bg-white/5 text-zinc-200 hover:bg-white/15"
            >
              Close
            </Button>
            <Button
              type="submit"
              size="sm"
              className="rounded-full bg-[#E31E49] hover:bg-[#D50F4C] text-white px-5"
            >
              Update Password
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}

export function AdminDashboard() {
  const [isUnlocked, setIsUnlocked] = useState(false);
  const [isMounted, setIsMounted] = useState(false);
  const [activeTab, setActiveTab] = useState<AdminTab>("overview");
  const [data, setData] = useState<SalonAnalyticsState>(() => loadAdminState());
  const [refreshState, setRefreshState] = useState<"idle" | "syncing" | "synced">("idle");
  const [lastSyncedAt, setLastSyncedAt] = useState<string>("");
  const [showChangePassword, setShowChangePassword] = useState(false);
  const [notifyAppointment, setNotifyAppointment] = useState<SalonAppointment | null>(null);
  const [notifyCopied, setNotifyCopied] = useState(false);
  const [supabaseStatus, setSupabaseStatus] = useState<SupabaseConnectionStatus>("not_configured");
  const [sqlCopied, setSqlCopied] = useState(false);
  const [showSchemaSql, setShowSchemaSql] = useState(false);

  // Appointments filters & add-booking modal state
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<"All" | AppointmentStatus>("All");
  const [showAddForm, setShowAddForm] = useState(false);
  const [newBooking, setNewBooking] = useState<{
    customerName: string;
    phoneNumber: string;
    email: string;
    serviceCategory: ServiceCategory;
    preferredDate: string;
    preferredTime: string;
    source: AppointmentSource;
    notes: string;
  }>({
    customerName: "",
    phoneNumber: "",
    email: "",
    serviceCategory: "Hair",
    preferredDate: new Date().toISOString().slice(0, 10),
    preferredTime: "12:00",
    source: "Walk-in",
    notes: "",
  });
  const [addFormError, setAddFormError] = useState("");

  useEffect(() => {
    setIsMounted(true);
    setIsUnlocked(isAdminAuthenticated());
    setData(loadAdminState());
    setLastSyncedAt(
      new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" }),
    );

    let cancelled = false;
    const syncAll = async () => {
      const result = await fetchAdminStateFromSupabase();
      if (cancelled) return;
      setData(result.state);
      setSupabaseStatus(result.status);
      setLastSyncedAt(
        new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" }),
      );
    };

    void syncAll();

    const syncFromEvents = () => {
      void syncAll();
    };

    window.addEventListener("focus", syncFromEvents);
    window.addEventListener("storage", syncFromEvents);
    const intervalId = window.setInterval(syncFromEvents, 5000);
    return () => {
      cancelled = true;
      window.removeEventListener("focus", syncFromEvents);
      window.removeEventListener("storage", syncFromEvents);
      window.clearInterval(intervalId);
    };
  }, []);

  const stats = useMemo(() => computeAdminStats(data), [data]);

  const filteredAppointments = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return data.appointments.filter((apt) => {
      const matchesStatus = statusFilter === "All" || apt.status === statusFilter;
      if (!matchesStatus) return false;
      if (!q) return true;
      return (
        apt.customerName.toLowerCase().includes(q) ||
        apt.phoneNumber.toLowerCase().includes(q) ||
        apt.serviceCategory.toLowerCase().includes(q) ||
        apt.id.toLowerCase().includes(q) ||
        apt.notes.toLowerCase().includes(q)
      );
    });
  }, [data.appointments, searchQuery, statusFilter]);

  const categoryClickRows = useMemo(() => {
    const entries = Object.entries(data.categoryClicks).sort((a, b) => b[1] - a[1]);
    const maxClicks = Math.max(1, entries[0]?.[1] ?? 0);
    return entries.map(([label, clicks]) => ({
      label,
      clicks,
      pct: clicks === 0 ? 0 : Math.max(8, Math.round((clicks / maxClicks) * 100)),
    }));
  }, [data.categoryClicks]);

  if (!isMounted) {
    return (
      <div className="min-h-screen bg-[#0C0A0C] text-white flex items-center justify-center">
        <p className="text-sm text-zinc-400">Loading Beauty Studio Admin...</p>
      </div>
    );
  }

  if (!isUnlocked) {
    return <AdminLoginGate onUnlock={() => setIsUnlocked(true)} />;
  }

  async function handleRefresh() {
    if (refreshState === "syncing") return;
    setRefreshState("syncing");
    const result = await fetchAdminStateFromSupabase();
    setData(result.state);
    setSupabaseStatus(result.status);
    setLastSyncedAt(
      new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" }),
    );
    setRefreshState("synced");
    window.setTimeout(() => {
      setRefreshState("idle");
    }, 2000);
  }

  function handleLogout() {
    setAdminAuthenticated(false);
    setIsUnlocked(false);
  }

  async function handleStatusChange(id: string, status: AppointmentStatus) {
    const updated = await updateAppointmentStatusInSupabase(id, status);
    setData(updated);
    if (status === "Confirmed") {
      const confirmedApt = updated.appointments.find((apt) => apt.id === id) ?? null;
      setNotifyAppointment(confirmedApt);
      setNotifyCopied(false);
    }
  }

  async function handleDelete(id: string) {
    const updated = await deleteAppointmentInSupabase(id);
    setData(updated);
    if (notifyAppointment?.id === id) {
      setNotifyAppointment(null);
    }
  }

  async function handleResetDemo() {
    const reset = await resetAdminDataInSupabase();
    setData(reset);
    setNotifyAppointment(null);
  }

  function handleExportCsv() {
    const csv = formatAppointmentsCsv(filteredAppointments);
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.setAttribute("download", `beauty-studio-appointments-${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  }

  async function handleAddBookingSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (newBooking.customerName.trim().length < 2) {
      setAddFormError("Please enter the client's name.");
      return;
    }
    if (newBooking.phoneNumber.replace(/\D/g, "").length < 10) {
      setAddFormError("Please enter a valid 10-digit phone number.");
      return;
    }
    setAddFormError("");
    const { state: updated, appointment: createdApt } = await addAppointmentInSupabase({
      customerName: newBooking.customerName,
      phoneNumber: newBooking.phoneNumber,
      email: newBooking.email,
      serviceCategory: newBooking.serviceCategory,
      preferredDate: newBooking.preferredDate,
      preferredTime: newBooking.preferredTime,
      notes: newBooking.notes,
      source: newBooking.source,
      status: "Confirmed",
    });
    setData(updated);
    setNotifyAppointment(createdApt);
    setNotifyCopied(false);
    setNewBooking({
      ...newBooking,
      customerName: "",
      phoneNumber: "",
      email: "",
      notes: "",
    });
    setShowAddForm(false);
  }

  const totalTrafficSourceHits =
    data.trafficSources.googleSearch +
    data.trafficSources.instagram +
    data.trafficSources.direct +
    data.trafficSources.whatsappLinks;

  const activeNowCount = getActiveVisitorCount(data);

  return (
    <div className="min-h-screen bg-[#0C0A0C] text-zinc-100">
      {/* Top Admin Bar */}
      <header className="sticky top-0 z-40 border-b border-white/10 bg-[#0C0A0C]/95 backdrop-blur-md">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Link to="/" className="flex flex-col text-left">
              <span className="font-serif text-lg font-bold tracking-wider text-white leading-none">
                BEAUTY <span className="text-[#F50C5B]">STUDIO</span>
              </span>
              <span className="text-[10px] tracking-[0.18em] uppercase text-zinc-400 mt-1">
                Admin Dashboard · Mohali
              </span>
            </Link>
            <span
              className={`hidden sm:inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${
                activeNowCount > 0
                  ? "bg-emerald-500/10 border-emerald-500/25 text-emerald-300"
                  : "bg-white/5 border-white/10 text-zinc-400"
              }`}
            >
              <span
                className={`h-1.5 w-1.5 rounded-full ${
                  activeNowCount > 0 ? "bg-emerald-400 animate-pulse" : "bg-zinc-500"
                }`}
              />
              {activeNowCount} active now
            </span>
            <span
              className={`hidden md:inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${
                supabaseStatus === "connected"
                  ? "bg-emerald-500/10 border-emerald-500/25 text-emerald-300"
                  : supabaseStatus === "tables_missing"
                    ? "bg-amber-500/10 border-amber-500/25 text-amber-300"
                    : "bg-white/5 border-white/10 text-zinc-400"
              }`}
            >
              <Database size={12} aria-hidden="true" />
              {supabaseStatus === "connected"
                ? "Supabase Live"
                : supabaseStatus === "tables_missing"
                  ? "Supabase: Run SQL"
                  : "Local Mode"}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={handleRefresh}
              disabled={refreshState === "syncing"}
              className="text-zinc-300 hover:text-white hover:bg-white/10 min-w-[96px]"
              title="Sync latest website visits and bookings"
            >
              <RefreshCw
                size={15}
                className={refreshState === "syncing" ? "animate-spin text-[#F50C5B]" : ""}
                aria-hidden="true"
              />
              <span className="hidden sm:inline">
                {refreshState === "syncing"
                  ? "Syncing..."
                  : refreshState === "synced"
                    ? "Synced ✓"
                    : "Refresh"}
              </span>
            </Button>
            <Button asChild size="sm" variant="outline" className="border-white/15 bg-white/5 text-white hover:bg-white/15">
              <Link to="/">
                <ArrowLeft size={15} aria-hidden="true" />
                <span className="hidden sm:inline">View Website</span>
              </Link>
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setShowChangePassword(true)}
              className="border-white/15 bg-white/5 text-zinc-200 hover:bg-white/15"
              title="Change admin password"
            >
              <KeyRound size={15} aria-hidden="true" />
              <span className="hidden md:inline">Password</span>
            </Button>
            <Button
              type="button"
              size="sm"
              onClick={handleLogout}
              className="rounded-full bg-[#E31E49] hover:bg-[#D50F4C] text-white"
            >
              <LogOut size={15} aria-hidden="true" />
              <span className="hidden sm:inline">Lock</span>
            </Button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-8 space-y-8">
        {supabaseStatus === "tables_missing" ? (
          <div className="rounded-2xl border border-amber-500/35 bg-amber-950/25 p-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="space-y-1">
                <p className="text-sm font-semibold text-amber-200 flex items-center gap-2">
                  <Database size={16} aria-hidden="true" />
                  Supabase Connected — Database Tables Not Created Yet
                </p>
                <p className="text-xs text-zinc-300">
                  Your Supabase URL &amp; key are linked. Copy the SQL below and run it once in{" "}
                  <strong>Supabase Dashboard → SQL Editor</strong>, then click{" "}
                  <strong>Verify Connection</strong>.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    if (typeof navigator !== "undefined" && navigator.clipboard) {
                      void navigator.clipboard.writeText(SUPABASE_SCHEMA_SQL);
                    }
                    setSqlCopied(true);
                    window.setTimeout(() => setSqlCopied(false), 2000);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-full bg-amber-500 hover:bg-amber-400 text-black text-xs font-semibold px-3.5 py-2 transition-colors cursor-pointer"
                >
                  <Copy size={14} aria-hidden="true" />
                  {sqlCopied ? "SQL Copied ✓" : "Copy Setup SQL"}
                </button>
                <button
                  type="button"
                  onClick={() => setShowSchemaSql((prev) => !prev)}
                  className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-white/10 hover:bg-white/20 text-white text-xs font-medium px-3 py-2 transition-colors cursor-pointer"
                >
                  {showSchemaSql ? "Hide SQL" : "View SQL"}
                </button>
                <button
                  type="button"
                  onClick={() => void handleRefresh()}
                  className="inline-flex items-center gap-1.5 rounded-full bg-[#E31E49] hover:bg-[#D50F4C] text-white text-xs font-medium px-3.5 py-2 transition-colors cursor-pointer"
                >
                  <RefreshCw size={14} aria-hidden="true" />
                  Verify Connection
                </button>
              </div>
            </div>
            {showSchemaSql ? (
              <pre className="max-h-64 overflow-auto rounded-xl border border-white/10 bg-[#0C0A0C] p-3 text-[11px] text-zinc-300 font-mono">
                {SUPABASE_SCHEMA_SQL}
              </pre>
            ) : null}
          </div>
        ) : null}

        {notifyAppointment ? (
          <div
            className="rounded-2xl border border-emerald-500/35 bg-emerald-950/35 p-4 flex flex-wrap items-center justify-between gap-4"
            role="status"
          >
            <div className="space-y-1">
              <p className="text-sm font-semibold text-emerald-200">
                Confirmation ready for {notifyAppointment.customerName} ({notifyAppointment.id})
              </p>
              <p className="text-xs text-zinc-300">
                Send appointment confirmation ({notifyAppointment.serviceCategory} ·{" "}
                {notifyAppointment.preferredDate} at {notifyAppointment.preferredTime}) to{" "}
                <strong>{notifyAppointment.phoneNumber}</strong>:
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <a
                href={buildQuickWhatsAppReply(notifyAppointment)}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-full bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-medium px-3.5 py-2 transition-colors"
              >
                <MessageCircle size={14} aria-hidden="true" />
                Send on WhatsApp
              </a>
              <a
                href={buildQuickSmsReply(notifyAppointment)}
                className="inline-flex items-center gap-1.5 rounded-full bg-[#E31E49] hover:bg-[#D50F4C] text-white text-xs font-medium px-3.5 py-2 transition-colors"
              >
                <MessageSquare size={14} aria-hidden="true" />
                Send Text Message (SMS)
              </a>
              <button
                type="button"
                onClick={() => {
                  const msg = formatCustomerConfirmationMessage(
                    buildAppointmentConfirmationPayload(notifyAppointment),
                  );
                  if (typeof navigator !== "undefined" && navigator.clipboard) {
                    void navigator.clipboard.writeText(msg);
                  }
                  setNotifyCopied(true);
                  window.setTimeout(() => setNotifyCopied(false), 2000);
                }}
                className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-white/10 hover:bg-white/20 text-white text-xs font-medium px-3 py-2 transition-colors cursor-pointer"
              >
                <Copy size={14} aria-hidden="true" />
                {notifyCopied ? "Copied ✓" : "Copy Info"}
              </button>
              <button
                type="button"
                onClick={() => setNotifyAppointment(null)}
                className="p-1.5 rounded-lg text-zinc-400 hover:text-white hover:bg-white/10 cursor-pointer"
                aria-label="Dismiss confirmation banner"
              >
                <X size={16} />
              </button>
            </div>
          </div>
        ) : null}

        {/* Tab Switcher */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="inline-flex rounded-xl bg-[#161215] p-1 border border-white/10">
            <button
              type="button"
              onClick={() => setActiveTab("overview")}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition-all cursor-pointer ${
                activeTab === "overview"
                  ? "bg-[#E31E49] text-white shadow"
                  : "text-zinc-400 hover:text-white"
              }`}
            >
              Overview
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("appointments")}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition-all cursor-pointer ${
                activeTab === "appointments"
                  ? "bg-[#E31E49] text-white shadow"
                  : "text-zinc-400 hover:text-white"
              }`}
            >
              Appointments ({stats.totalAppointments})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("analytics")}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition-all cursor-pointer ${
                activeTab === "analytics"
                  ? "bg-[#E31E49] text-white shadow"
                  : "text-zinc-400 hover:text-white"
              }`}
            >
              Traffic &amp; Studio Info
            </button>
          </div>

          <div className="flex items-center gap-2 text-xs text-zinc-400">
            <Clock3 size={14} className="text-[#F4A5B8]" aria-hidden="true" />
            <span>
              Studio Hours: 10:00 AM – 8:00 PM · Today: {data.todayDate}
              {lastSyncedAt ? ` · Last synced: ${lastSyncedAt}` : ""}
            </span>
          </div>
        </div>

        {/* KPI Cards Row (Always visible on Overview & Analytics, compact summary) */}
        <section aria-label="Key performance metrics" className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="rounded-2xl border border-white/10 bg-[#161215] p-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium uppercase tracking-wider text-zinc-400">
                Website Viewers
              </span>
              <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#E31E49]/15 text-[#F50C5B]">
                <Eye size={18} aria-hidden="true" />
              </span>
            </div>
            <p className="mt-3 text-3xl font-bold text-white">
              {data.totalViewers.toLocaleString("en-IN")}
            </p>
            <div className="mt-2 flex items-center justify-between text-xs text-zinc-400">
              <span className="text-emerald-400 font-medium">+{data.todayViewers} today</span>
              <span>{data.uniqueSessions.toLocaleString("en-IN")} unique</span>
            </div>
          </div>

          <div className="rounded-2xl border border-white/10 bg-[#161215] p-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium uppercase tracking-wider text-zinc-400">
                Appointments
              </span>
              <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-emerald-500/15 text-emerald-400">
                <CalendarCheck2 size={18} aria-hidden="true" />
              </span>
            </div>
            <p className="mt-3 text-3xl font-bold text-white">{stats.totalAppointments}</p>
            <div className="mt-2 flex items-center gap-3 text-xs text-zinc-400">
              <span className="text-amber-300">{stats.pendingCount} pending</span>
              <span className="text-emerald-300">{stats.confirmedCount} confirmed</span>
              <span className="text-sky-300">{stats.completedCount} done</span>
            </div>
          </div>

          <div className="rounded-2xl border border-white/10 bg-[#161215] p-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium uppercase tracking-wider text-zinc-400">
                Enquiry Channels
              </span>
              <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-sky-500/15 text-sky-400">
                <TrendingUp size={18} aria-hidden="true" />
              </span>
            </div>
            <p className="mt-3 text-3xl font-bold text-white">{stats.conversionRate}%</p>
            <div className="mt-2 flex items-center justify-between text-xs text-zinc-400">
              <span>{stats.whatsappBookings} WhatsApp</span>
              <span>{stats.webEnquiries} Web Form</span>
              <span>{stats.walkInBookings} Walk-in</span>
            </div>
          </div>

          <div className="rounded-2xl border border-white/10 bg-[#161215] p-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium uppercase tracking-wider text-zinc-400">
                Estimated Revenue
              </span>
              <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-amber-500/15 text-amber-400">
                <Star size={18} aria-hidden="true" />
              </span>
            </div>
            <p className="mt-3 text-3xl font-bold text-white">{formatInr(stats.estimatedRevenue)}</p>
            <div className="mt-2 flex items-center justify-between text-xs text-zinc-400">
              <span className="text-emerald-300 font-medium">
                {formatInr(stats.completedRevenue)} completed
              </span>
              <span>Top: {stats.topCategory}</span>
            </div>
          </div>
        </section>

        {activeTab === "overview" && (
          <>
            {/* Charts Grid */}
            <section className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <div className="lg:col-span-2 rounded-2xl border border-white/10 bg-[#161215] p-6">
                <div className="flex items-center justify-between mb-6">
                  <div>
                    <h2 className="text-base font-semibold text-white">
                      7-Day Website Viewers &amp; Appointments
                    </h2>
                    <p className="text-xs text-zinc-400">
                      Daily page traffic synced with homepage visits
                    </p>
                  </div>
                  <span className="text-xs px-2.5 py-1 rounded-full bg-white/5 border border-white/10 text-zinc-300">
                    Last 7 Days
                  </span>
                </div>

                <div className="h-72 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={data.dailyTraffic} margin={{ top: 10, right: 12, left: -16, bottom: 0 }}>
                      <defs>
                        <linearGradient id="viewerPinkGradient" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#E31E49" stopOpacity={0.45} />
                          <stop offset="95%" stopColor="#E31E49" stopOpacity={0.02} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.08)" />
                      <XAxis dataKey="label" stroke="#9CA3AF" fontSize={12} />
                      <YAxis stroke="#9CA3AF" fontSize={12} />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: "#0C0A0C",
                          border: "1px solid rgba(255,255,255,0.15)",
                          borderRadius: "10px",
                          color: "#fff",
                          fontSize: "12px",
                        }}
                      />
                      <Area
                        type="monotone"
                        dataKey="viewers"
                        name="Website Viewers"
                        stroke="#F50C5B"
                        strokeWidth={2.5}
                        fill="url(#viewerPinkGradient)"
                      />
                      <Area
                        type="monotone"
                        dataKey="appointments"
                        name="Appointments"
                        stroke="#F4A5B8"
                        strokeWidth={2}
                        fill="transparent"
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              </div>

              <div className="rounded-2xl border border-white/10 bg-[#161215] p-6 flex flex-col justify-between">
                <div>
                  <h2 className="text-base font-semibold text-white">Service Demand</h2>
                  <p className="text-xs text-zinc-400 mb-5">Bookings distribution by category</p>

                  <div className="space-y-4">
                    {stats.categoryBreakdown.length === 0 ? (
                      <p className="text-xs text-zinc-400 py-6 text-center rounded-xl border border-white/8 bg-[#0C0A0C]/50">
                        No bookings yet. Service demand will update automatically when visitors book.
                      </p>
                    ) : (
                      stats.categoryBreakdown.map((item) => (
                        <div key={item.category} className="space-y-1.5">
                          <div className="flex items-center justify-between text-xs">
                            <span className="font-medium text-zinc-200">{item.category}</span>
                            <span className="text-zinc-400">
                              {item.count} ({item.percentage}%) · {formatInr(item.revenue)}
                            </span>
                          </div>
                          <div className="h-2 w-full rounded-full bg-white/8 overflow-hidden">
                            <div
                              className="h-full rounded-full bg-gradient-to-r from-[#D50F4C] to-[#F50C5B]"
                              style={{ width: `${Math.max(item.percentage, 8)}%` }}
                            />
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>

                <div className="mt-6 pt-4 border-t border-white/10 flex items-center justify-between text-xs text-zinc-400">
                  <span>Completed revenue</span>
                  <span className="font-semibold text-emerald-400">
                    {formatInr(stats.completedRevenue)}
                  </span>
                </div>
              </div>
            </section>

            {/* Recent Appointments Preview & Staff On Duty */}
            <section className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <div className="lg:col-span-2 rounded-2xl border border-white/10 bg-[#161215] p-6">
                <div className="flex items-center justify-between mb-4">
                  <div>
                    <h2 className="text-base font-semibold text-white">Recent Appointments</h2>
                    <p className="text-xs text-zinc-400">
                      Latest enquiries from WhatsApp, Website Form, and Walk-ins
                    </p>
                  </div>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => setActiveTab("appointments")}
                    className="border-white/15 bg-white/5 text-white hover:bg-white/15"
                  >
                    Manage All
                  </Button>
                </div>

                <div className="space-y-3">
                  {data.appointments.length === 0 ? (
                    <p className="text-xs text-zinc-400 py-8 text-center rounded-xl border border-white/8 bg-[#0C0A0C]/50">
                      No appointments yet. Bookings from the website will appear here in real time.
                    </p>
                  ) : (
                    data.appointments.slice(0, 5).map((apt) => (
                      <div
                        key={apt.id}
                        className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/8 bg-[#0C0A0C]/70 px-4 py-3"
                      >
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="font-medium text-sm text-white">{apt.customerName}</span>
                            <span className="text-[11px] text-zinc-500">{apt.id}</span>
                          </div>
                          <p className="text-xs text-zinc-400 mt-0.5">
                            {apt.serviceCategory} · {apt.preferredDate} at {apt.preferredTime} ·{" "}
                            {apt.source}
                          </p>
                        </div>

                        <div className="flex items-center gap-2">
                          <span
                            className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${STATUS_BADGE_CLASSES[apt.status]}`}
                          >
                            {apt.status}
                          </span>
                          {apt.status === "Pending" && (
                            <button
                              type="button"
                              onClick={() => handleStatusChange(apt.id, "Confirmed")}
                              className="text-xs px-2.5 py-1 rounded-md bg-emerald-500/15 text-emerald-300 hover:bg-emerald-500/25 cursor-pointer"
                            >
                              Confirm
                            </button>
                          )}
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>

              <div className="rounded-2xl border border-white/10 bg-[#161215] p-6">
                <h2 className="text-base font-semibold text-white">Live Booking Breakdown</h2>
                <p className="text-xs text-zinc-400 mb-4">Real-time status &amp; enquiry channels</p>

                <div className="space-y-3">
                  {[
                    { label: "Pending Requests", value: stats.pendingCount, tone: "text-amber-300" },
                    { label: "Confirmed Slots", value: stats.confirmedCount, tone: "text-emerald-300" },
                    { label: "Completed Visits", value: stats.completedCount, tone: "text-sky-300" },
                    { label: "Cancelled", value: stats.cancelledCount, tone: "text-rose-300" },
                    { label: "WhatsApp Enquiries", value: stats.whatsappBookings, tone: "text-zinc-200" },
                    { label: "Website Form Enquiries", value: stats.webEnquiries, tone: "text-zinc-200" },
                    { label: "Walk-in / Manual", value: stats.walkInBookings, tone: "text-zinc-200" },
                  ].map((row) => (
                    <div
                      key={row.label}
                      className="flex items-center justify-between rounded-xl border border-white/8 bg-[#0C0A0C]/70 px-3.5 py-2.5"
                    >
                      <span className="text-xs text-zinc-300">{row.label}</span>
                      <span className={`text-sm font-semibold ${row.tone}`}>{row.value}</span>
                    </div>
                  ))}
                </div>
              </div>
            </section>
          </>
        )}

        {activeTab === "appointments" && (
          <section className="rounded-2xl border border-white/10 bg-[#161215] p-6 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <h2 className="text-lg font-semibold text-white">Appointments &amp; Enquiries</h2>
                <p className="text-xs text-zinc-400">
                  Real bookings submitted on the website appear here automatically.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={handleExportCsv}
                  className="border-white/15 bg-white/5 text-white hover:bg-white/15"
                >
                  <Download size={15} aria-hidden="true" />
                  Export CSV
                </Button>
                <Button
                  type="button"
                  size="sm"
                  onClick={() => setShowAddForm((prev) => !prev)}
                  className="rounded-full bg-[#E31E49] hover:bg-[#D50F4C] text-white"
                >
                  <Plus size={15} aria-hidden="true" />
                  Add Booking
                </Button>
              </div>
            </div>

            {showAddForm && (
              <form
                onSubmit={handleAddBookingSubmit}
                className="rounded-xl border border-[#E31E49]/35 bg-[#0C0A0C] p-5 space-y-4"
              >
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-semibold text-white">Log Walk-in or Phone Booking</h3>
                  <button
                    type="button"
                    onClick={() => setShowAddForm(false)}
                    className="text-xs text-zinc-400 hover:text-white cursor-pointer"
                  >
                    Cancel
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                  <div className="space-y-1.5">
                    <Label htmlFor="admin-client-name" className="text-xs text-zinc-300">
                      Client Name
                    </Label>
                    <Input
                      id="admin-client-name"
                      value={newBooking.customerName}
                      onChange={(e) => setNewBooking({ ...newBooking, customerName: e.target.value })}
                      placeholder="Full name"
                      className="bg-[#161215] border-white/15 text-white"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="admin-client-phone" className="text-xs text-zinc-300">
                      Phone Number
                    </Label>
                    <Input
                      id="admin-client-phone"
                      value={newBooking.phoneNumber}
                      onChange={(e) => setNewBooking({ ...newBooking, phoneNumber: e.target.value })}
                      placeholder="+91 98765 43210"
                      className="bg-[#161215] border-white/15 text-white"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="admin-client-service" className="text-xs text-zinc-300">
                      Service Category
                    </Label>
                    <select
                      id="admin-client-service"
                      value={newBooking.serviceCategory}
                      onChange={(e) =>
                        setNewBooking({
                          ...newBooking,
                          serviceCategory: e.target.value as ServiceCategory,
                        })
                      }
                      className="w-full h-9 rounded-md border border-white/15 bg-[#161215] px-3 text-sm text-white"
                    >
                      {serviceCategories.map((cat) => (
                        <option key={cat} value={cat}>
                          {cat}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="admin-client-source" className="text-xs text-zinc-300">
                      Booking Source
                    </Label>
                    <select
                      id="admin-client-source"
                      value={newBooking.source}
                      onChange={(e) =>
                        setNewBooking({
                          ...newBooking,
                          source: e.target.value as AppointmentSource,
                        })
                      }
                      className="w-full h-9 rounded-md border border-white/15 bg-[#161215] px-3 text-sm text-white"
                    >
                      <option value="Walk-in">Walk-in</option>
                      <option value="WhatsApp">WhatsApp</option>
                      <option value="Web Enquiry">Web Enquiry</option>
                    </select>
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="admin-client-date" className="text-xs text-zinc-300">
                      Date
                    </Label>
                    <Input
                      id="admin-client-date"
                      type="date"
                      value={newBooking.preferredDate}
                      onChange={(e) =>
                        setNewBooking({ ...newBooking, preferredDate: e.target.value })
                      }
                      className="bg-[#161215] border-white/15 text-white"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="admin-client-time" className="text-xs text-zinc-300">
                      Time
                    </Label>
                    <Input
                      id="admin-client-time"
                      type="time"
                      value={newBooking.preferredTime}
                      onChange={(e) =>
                        setNewBooking({ ...newBooking, preferredTime: e.target.value })
                      }
                      className="bg-[#161215] border-white/15 text-white"
                    />
                  </div>
                  <div className="sm:col-span-2 space-y-1.5">
                    <Label htmlFor="admin-client-notes" className="text-xs text-zinc-300">
                      Notes (optional)
                    </Label>
                    <Textarea
                      id="admin-client-notes"
                      rows={1}
                      value={newBooking.notes}
                      onChange={(e) => setNewBooking({ ...newBooking, notes: e.target.value })}
                      placeholder="Service specifics or stylist preference"
                      className="bg-[#161215] border-white/15 text-white min-h-9"
                    />
                  </div>
                </div>

                {addFormError ? <p className="text-xs text-rose-400">{addFormError}</p> : null}

                <div className="flex justify-end">
                  <Button type="submit" size="sm" className="bg-[#E31E49] hover:bg-[#D50F4C] text-white">
                    Save Appointment
                  </Button>
                </div>
              </form>
            )}

            {/* Filter & Search Bar */}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="relative flex-1 min-w-[220px] max-w-sm">
                <Search
                  size={15}
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400"
                  aria-hidden="true"
                />
                <Input
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search client, phone, ID, service..."
                  className="pl-9 bg-[#0C0A0C] border-white/15 text-white"
                />
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                {(["All", "Pending", "Confirmed", "Completed", "Cancelled"] as const).map(
                  (status) => (
                    <button
                      key={status}
                      type="button"
                      onClick={() => setStatusFilter(status)}
                      className={`px-3 py-1.5 rounded-full text-xs font-medium border transition-colors cursor-pointer ${
                        statusFilter === status
                          ? "bg-[#E31E49] border-[#E31E49] text-white"
                          : "bg-[#0C0A0C] border-white/10 text-zinc-400 hover:text-white"
                      }`}
                    >
                      {status}
                    </button>
                  ),
                )}
              </div>
            </div>

            {/* Appointments List / Table */}
            <div className="overflow-x-auto rounded-xl border border-white/10">
              <table className="w-full text-left text-sm">
                <thead className="bg-[#0C0A0C] text-xs uppercase tracking-wider text-zinc-400 border-b border-white/10">
                  <tr>
                    <th className="px-4 py-3">Client</th>
                    <th className="px-4 py-3">Service</th>
                    <th className="px-4 py-3">Date &amp; Time</th>
                    <th className="px-4 py-3">Source</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/8">
                  {filteredAppointments.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="px-4 py-8 text-center text-zinc-400">
                        No appointments match the current filter.
                      </td>
                    </tr>
                  ) : (
                    filteredAppointments.map((apt) => (
                      <tr key={apt.id} className="hover:bg-white/[0.02]">
                        <td className="px-4 py-3.5 align-top">
                          <div className="font-medium text-white">
                            {apt.customerName}{" "}
                            <span className="text-[11px] font-normal text-zinc-500">{apt.id}</span>
                          </div>
                          <div className="text-xs text-zinc-400">{apt.phoneNumber}</div>
                          {apt.email ? <div className="text-xs text-zinc-500">{apt.email}</div> : null}
                          {apt.notes ? (
                            <div className="mt-1 text-xs text-zinc-400 max-w-xs">{apt.notes}</div>
                          ) : null}
                        </td>
                        <td className="px-4 py-3.5 align-top">
                          <span className="font-medium text-zinc-200">{apt.serviceCategory}</span>
                          <div className="text-xs text-zinc-400">{formatInr(apt.estimatedAmount)}</div>
                        </td>
                        <td className="px-4 py-3.5 align-top text-zinc-300">
                          <div className="flex items-center gap-1.5">
                            <CalendarDays size={13} className="text-[#F4A5B8]" aria-hidden="true" />
                            <span>{apt.preferredDate}</span>
                          </div>
                          <div className="text-xs text-zinc-400 mt-0.5">{apt.preferredTime}</div>
                        </td>
                        <td className="px-4 py-3.5 align-top">
                          <span className="inline-flex rounded-md bg-white/5 border border-white/10 px-2 py-0.5 text-xs text-zinc-300">
                            {apt.source}
                          </span>
                        </td>
                        <td className="px-4 py-3.5 align-top">
                          <span
                            className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium ${STATUS_BADGE_CLASSES[apt.status]}`}
                          >
                            {apt.status}
                          </span>
                        </td>
                        <td className="px-4 py-3.5 align-top">
                          <div className="flex items-center justify-end gap-1.5">
                            {apt.status !== "Confirmed" && apt.status !== "Completed" && (
                              <button
                                type="button"
                                onClick={() => handleStatusChange(apt.id, "Confirmed")}
                                className="p-1.5 rounded-md bg-emerald-500/15 text-emerald-300 hover:bg-emerald-500/25 cursor-pointer"
                                title="Confirm appointment"
                                aria-label={`Confirm ${apt.customerName}`}
                              >
                                <CheckCircle2 size={15} />
                              </button>
                            )}
                            {apt.status !== "Completed" && (
                              <button
                                type="button"
                                onClick={() => handleStatusChange(apt.id, "Completed")}
                                className="p-1.5 rounded-md bg-sky-500/15 text-sky-300 hover:bg-sky-500/25 cursor-pointer"
                                title="Mark completed"
                                aria-label={`Complete ${apt.customerName}`}
                              >
                                <Sparkles size={15} />
                              </button>
                            )}
                            {apt.status !== "Cancelled" && (
                              <button
                                type="button"
                                onClick={() => handleStatusChange(apt.id, "Cancelled")}
                                className="p-1.5 rounded-md bg-amber-500/15 text-amber-300 hover:bg-amber-500/25 cursor-pointer"
                                title="Cancel appointment"
                                aria-label={`Cancel ${apt.customerName}`}
                              >
                                <XCircle size={15} />
                              </button>
                            )}
                            <a
                              href={buildQuickWhatsAppReply(apt)}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="p-1.5 rounded-md bg-emerald-600/20 text-emerald-300 hover:bg-emerald-600/35"
                              title="Send confirmation via WhatsApp"
                              aria-label={`Send WhatsApp confirmation to ${apt.customerName}`}
                            >
                              <MessageCircle size={15} />
                            </a>
                            <a
                              href={buildQuickSmsReply(apt)}
                              className="p-1.5 rounded-md bg-[#E31E49]/20 text-[#F4A5B8] hover:bg-[#E31E49]/35"
                              title="Send confirmation via Text Message (SMS)"
                              aria-label={`Send SMS confirmation to ${apt.customerName}`}
                            >
                              <MessageSquare size={15} />
                            </a>
                            <button
                              type="button"
                              onClick={() => handleDelete(apt.id)}
                              className="p-1.5 rounded-md bg-rose-500/15 text-rose-300 hover:bg-rose-500/25 cursor-pointer"
                              title="Delete appointment"
                              aria-label={`Delete ${apt.customerName}`}
                            >
                              <Trash2 size={15} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </section>
        )}

        {activeTab === "analytics" && (
          <section className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Hero Category Dock Interest */}
            <div className="rounded-2xl border border-white/10 bg-[#161215] p-6">
              <h2 className="text-base font-semibold text-white">Category Dock Clicks</h2>
              <p className="text-xs text-zinc-400 mb-5">
                Live clicks on the hero service dock icons
              </p>
              <div className="space-y-3.5">
                {categoryClickRows.map((row) => (
                  <div key={row.label} className="space-y-1">
                    <div className="flex justify-between text-xs">
                      <span className="text-zinc-200 font-medium">{row.label}</span>
                      <span className="text-zinc-400">{row.clicks} clicks</span>
                    </div>
                    <div className="h-2 rounded-full bg-white/8 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-[#F4A5B8]"
                        style={{ width: `${row.pct}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Traffic Sources & Devices */}
            <div className="rounded-2xl border border-white/10 bg-[#161215] p-6 space-y-6">
              <div>
                <h2 className="text-base font-semibold text-white">Traffic Acquisition</h2>
                <p className="text-xs text-zinc-400 mb-4">Where website viewers come from</p>

                <div className="h-44 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      data={[
                        { name: "Google", visits: data.trafficSources.googleSearch },
                        { name: "Instagram", visits: data.trafficSources.instagram },
                        { name: "Direct", visits: data.trafficSources.direct },
                        { name: "WhatsApp", visits: data.trafficSources.whatsappLinks },
                      ]}
                      margin={{ top: 5, right: 8, left: -18, bottom: 0 }}
                    >
                      <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.08)" />
                      <XAxis dataKey="name" stroke="#9CA3AF" fontSize={11} />
                      <YAxis stroke="#9CA3AF" fontSize={11} />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: "#0C0A0C",
                          border: "1px solid rgba(255,255,255,0.15)",
                          borderRadius: "10px",
                          color: "#fff",
                          fontSize: "12px",
                        }}
                      />
                      <Bar dataKey="visits" name="Viewers" fill="#E31E49" radius={[6, 6, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              <div className="pt-4 border-t border-white/10 flex items-center justify-between text-xs">
                <div className="flex items-center gap-2 text-zinc-300">
                  <MonitorSmartphone size={16} className="text-[#F50C5B]" aria-hidden="true" />
                  <span>
                    Mobile: <strong>{data.deviceSplit.mobilePct}%</strong> · Desktop:{" "}
                    <strong>{data.deviceSplit.desktopPct}%</strong>
                  </span>
                </div>
                <span className="text-zinc-500">
                  {totalTrafficSourceHits.toLocaleString("en-IN")} total
                </span>
              </div>
            </div>

            {/* Studio Profile & Controls */}
            <div className="rounded-2xl border border-white/10 bg-[#161215] p-6 flex flex-col justify-between space-y-6">
              <div className="space-y-4">
                <div>
                  <h2 className="text-base font-semibold text-white">Studio Profile</h2>
                  <p className="text-xs text-zinc-400">Active listing details on website</p>
                </div>

                <div className="space-y-3 text-xs text-zinc-300">
                  <div className="flex items-start gap-2.5">
                    <Users size={15} className="text-[#F50C5B] mt-0.5 shrink-0" aria-hidden="true" />
                    <div>
                      <strong className="text-white block">Beauty Studio</strong>
                      <span>Phase 7, Sector 61, Mohali</span>
                    </div>
                  </div>
                  <div className="flex items-start gap-2.5">
                    <MapPin size={15} className="text-[#F50C5B] mt-0.5 shrink-0" aria-hidden="true" />
                    <span>SCF 115, Mohali Bypass, Phase 7, Sector 61, Punjab 160062</span>
                  </div>
                  <div className="flex items-center gap-2.5">
                    <Phone size={15} className="text-[#F50C5B] shrink-0" aria-hidden="true" />
                    <span>+91 75279 89807</span>
                  </div>
                  <div className="flex items-center gap-2.5">
                    <Clock3 size={15} className="text-[#F50C5B] shrink-0" aria-hidden="true" />
                    <span>10:00 AM – 8:00 PM (Daily)</span>
                  </div>
                </div>
              </div>

              <div className="pt-4 border-t border-white/10 space-y-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setShowChangePassword(true)}
                  className="w-full border-white/15 bg-white/5 text-zinc-200 hover:bg-white/15"
                >
                  <KeyRound size={14} aria-hidden="true" />
                  Change Admin Password
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={handleResetDemo}
                  className="w-full border-white/15 bg-white/5 text-zinc-200 hover:bg-white/15"
                >
                  <RotateCcw size={14} aria-hidden="true" />
                  Reset All Counters &amp; Bookings to Zero
                </Button>
                <p className="text-[11px] text-zinc-500 text-center">
                  Admin access is protected by password.
                </p>
              </div>
            </div>
          </section>
        )}
      </main>

      <ChangePasswordModal
        isOpen={showChangePassword}
        onClose={() => setShowChangePassword(false)}
      />
    </div>
  );
}
