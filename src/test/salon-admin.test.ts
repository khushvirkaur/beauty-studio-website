import { beforeEach, describe, expect, it } from "vitest";

import {
  addAppointment,
  changeAdminPassword,
  computeAdminStats,
  deleteAppointment,
  formatAppointmentsCsv,
  getActiveVisitorCount,
  getAdminPassword,
  isAdminAuthenticated,
  loadAdminState,
  recordSiteVisit,
  resetAdminDemoData,
  setAdminAuthenticated,
  updateAppointmentStatus,
  updateVisitorHeartbeat,
  verifyAdminPassword,
} from "@/lib/salon-admin";

describe("Salon admin module", () => {
  beforeEach(() => {
    window.localStorage.clear();
    window.sessionStorage.clear();
  });

  it("verifies the admin password 123456 and rejects incorrect passwords", () => {
    expect(verifyAdminPassword("123456")).toBe(true);
    expect(verifyAdminPassword(" 123456 ")).toBe(true);
    expect(verifyAdminPassword("000000")).toBe(false);
    expect(verifyAdminPassword("")).toBe(false);
  });

  it("allows changing the admin password with proper validation", () => {
    expect(getAdminPassword()).toBe("123456");

    const wrongCurrent = changeAdminPassword("000000", "654321", "654321");
    expect(wrongCurrent.ok).toBe(false);

    const tooShort = changeAdminPassword("123456", "12", "12");
    expect(tooShort.ok).toBe(false);

    const mismatch = changeAdminPassword("123456", "654321", "111111");
    expect(mismatch.ok).toBe(false);

    const samePass = changeAdminPassword("123456", "123456", "123456");
    expect(samePass.ok).toBe(false);

    const updated = changeAdminPassword("123456", "987654", "987654");
    expect(updated.ok).toBe(true);
    expect(verifyAdminPassword("123456")).toBe(false);
    expect(verifyAdminPassword("987654")).toBe(true);
  });

  it("persists session unlock state cleanly", () => {
    expect(isAdminAuthenticated()).toBe(false);
    setAdminAuthenticated(true);
    expect(isAdminAuthenticated()).toBe(true);
    setAdminAuthenticated(false);
    expect(isAdminAuthenticated()).toBe(false);
  });

  it("starts all counters and appointments at zero until real activity occurs", () => {
    const initial = loadAdminState();
    expect(initial.totalViewers).toBe(0);
    expect(initial.todayViewers).toBe(0);
    expect(initial.uniqueSessions).toBe(0);
    expect(initial.activeNowBaseline).toBe(0);
    expect(getActiveVisitorCount(initial)).toBe(0);
    expect(initial.appointments.length).toBe(0);
    expect(initial.trafficSources.direct).toBe(0);
    expect(initial.dailyTraffic.every((p) => p.viewers === 0 && p.appointments === 0)).toBe(true);
    const stats = computeAdminStats(initial);
    expect(stats.totalAppointments).toBe(0);
    expect(stats.whatsappBookings).toBe(0);
    expect(stats.webEnquiries).toBe(0);
    expect(stats.walkInBookings).toBe(0);
    expect(stats.conversionRate).toBe(0);
    expect(stats.estimatedRevenue).toBe(0);

    updateVisitorHeartbeat(true);
    expect(getActiveVisitorCount(loadAdminState())).toBe(1);
    updateVisitorHeartbeat(false);
    expect(getActiveVisitorCount(loadAdminState())).toBe(0);
  });

  it("increments website viewers and unique sessions when recording visits", () => {
    const initial = loadAdminState();
    const afterFirst = recordSiteVisit();
    expect(afterFirst.totalViewers).toBe(initial.totalViewers + 1);
    expect(afterFirst.todayViewers).toBe(initial.todayViewers + 1);
    expect(afterFirst.uniqueSessions).toBe(initial.uniqueSessions + 1);

    const afterSecondSameSession = recordSiteVisit();
    expect(afterSecondSameSession.totalViewers).toBe(initial.totalViewers + 2);
    expect(afterSecondSameSession.uniqueSessions).toBe(initial.uniqueSessions + 1);
  });

  it("adds, updates, deletes appointments and computes stats accurately", () => {
    resetAdminDemoData();
    const initial = loadAdminState();
    const initialCount = initial.appointments.length;

    const afterAdd = addAppointment({
      customerName: "Priya Verma",
      phoneNumber: "+91 98765 00112",
      serviceCategory: "Bridal",
      preferredDate: "2026-12-15",
      preferredTime: "10:30",
      notes: "Bridal trial",
      source: "Web Enquiry",
    });

    expect(afterAdd.appointments.length).toBe(initialCount + 1);
    const created = afterAdd.appointments[0];
    expect(created?.customerName).toBe("Priya Verma");
    expect(created?.status).toBe("Pending");

    const afterConfirm = updateAppointmentStatus(created!.id, "Confirmed");
    expect(afterConfirm.appointments[0]?.status).toBe("Confirmed");

    const stats = computeAdminStats(afterConfirm);
    expect(stats.totalAppointments).toBe(initialCount + 1);
    expect(stats.estimatedRevenue).toBeGreaterThan(0);

    const csv = formatAppointmentsCsv(afterConfirm.appointments);
    expect(csv).toContain("Priya Verma");
    expect(csv).toContain("Bridal");

    const afterDelete = deleteAppointment(created!.id);
    expect(afterDelete.appointments.length).toBe(initialCount);
  });
});
