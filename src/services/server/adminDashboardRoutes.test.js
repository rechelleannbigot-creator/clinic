import test from "node:test";
import assert from "node:assert/strict";
import express from "express";
import { registerAdminDashboardRoutes } from "./adminDashboardRoutes.js";

test("admin dashboard restricts access and summarizes real records without medical details", async () => {
  const now = new Date();
  const today = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Manila", year: "numeric", month: "2-digit", day: "2-digit" }).format(now);
  const lastDay = new Date(`${today}T00:00:00Z`);
  lastDay.setUTCDate(lastDay.getUTCDate() + 30);
  const records = {
    patients: [{ id: "p1", firstName: "Test", lastName: "Student", studentNumber: "S1", createdAt: now.toISOString(), medicalProfile: { diagnosis: "private-profile" } }],
    consultations: [{ id: "c1", patientId: "p1", consultationDate: today, consultationType: "Follow-up", clinicStaff: "Staff", createdAt: now.toISOString(), diagnosis: "private-diagnosis" }],
    medicines: [
      { id: "out", name: "Out", quantity: 0, reorderLevel: 3, expirationDate: "2099-01-01" },
      { id: "soon", name: "Soon", quantity: 10, reorderLevel: 2, expirationDate: lastDay.toISOString().slice(0, 10) },
      { id: "invalid", name: "Invalid", quantity: 5, expirationDate: "" },
      { id: "invalid-zero", name: "Invalid reorder", quantity: 0, expirationDate: "2099-01-01" },
    ],
    users: [{ id: "staff", role: "clinicstaff", status: "ACTIVE" }, { id: "other", role: "student" }],
    announcements: [
      { id: "a1", title: "Notice", message: "Message", recipients: ["All"], status: "Published", publishedAt: now.toISOString() },
      { id: "a2", title: "Staff notice", recipients: ["Clinic Staff Only"], status: "Published", publishedAt: now.toISOString() },
      { id: "draft", status: "Draft" },
    ],
    announcementReadStatus: [{ id: "read", userId: "admin", announcementId: "a1" }],
  };
  const snapshot = (items) => ({ docs: items.map(({ id, ...data }) => ({ id, data: () => data })) });
  const db = { collection: (name) => ({
    get: async () => snapshot(records[name]),
    where: (_field, _op, uid) => ({ get: async () => snapshot(records[name].filter((item) => item.userId === uid)) }),
  }) };
  const auth = { getUser: async (uid) => ({ uid, disabled: true }) };
  const requireAdmin = (req, res, next) => {
    const identity = req.headers.authorization;
    if (!identity) return res.status(401).json({ message: "Sign in required." });
    if (identity !== "admin") return res.status(403).json({ message: "Forbidden." });
    req.authUser = { uid: identity };
    next();
  };
  const app = express();
  registerAdminDashboardRoutes(app, { db, auth, requireAdmin });
  const server = await new Promise((resolve) => { const listener = app.listen(0, "127.0.0.1", () => resolve(listener)); });
  const request = (identity) => fetch(`http://127.0.0.1:${server.address().port}/api/admin/dashboard`, { headers: identity ? { Authorization: identity } : {} });
  try {
    assert.equal((await request()).status, 401);
    assert.equal((await request("staff")).status, 403);
    assert.equal((await request("student")).status, 403);
    const response = await request("admin");
    assert.equal(response.status, 200);
    assert.equal(response.headers.get("cache-control"), "no-store");
    const dashboard = await response.json();
    assert.deepEqual(dashboard.stats, {
      students: 1, newStudents: 1, staff: 1, activeStaff: 0, inactiveStaff: 1,
      consultations: 1, consultationsToday: 1, medicines: 4, lowStock: 1, outOfStock: 2,
      medicalRecords: 1, announcements: 2, recentAnnouncements: 2,
    });
    assert.equal(dashboard.consultations[0].studentId, "S1");
    assert.equal(dashboard.consultations[0].status, "");
    assert.equal(dashboard.medicines.find((item) => item.id === "soon").status, "Near Expiration");
    assert.equal(dashboard.medicines.find((item) => item.id === "invalid").status, "Unknown");
    assert.equal(dashboard.medicines.find((item) => item.id === "invalid-zero").quantity, 0);
    assert.equal(dashboard.notifications.length, 2);
    assert.equal(dashboard.notifications.find((item) => item.id === "a1").unread, false);
    assert.equal(dashboard.notifications.find((item) => item.id === "a2").unread, true);
    assert.equal(JSON.stringify(dashboard).includes("private-"), false);
    records.consultations.push({ id: "c2" });
    assert.equal((await (await request("admin")).json()).stats.consultations, 2);
  } finally {
    await new Promise((resolve, reject) => server.close((error) => error ? reject(error) : resolve()));
  }
});
