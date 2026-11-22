import { staffForResponse } from "./adminStaffRoutes.js";

const nameOf = (item = {}) => [item.firstName, item.middleName, item.lastName].filter(Boolean).join(" ");
const iso = (value) => {
  if (!value) return "";
  const date = typeof value.toDate === "function" ? value.toDate() : new Date(value);
  return Number.isNaN(date.getTime()) ? "" : date.toISOString();
};
const dayInManila = (date) => new Intl.DateTimeFormat("en-CA", {
  timeZone: "Asia/Manila", year: "numeric", month: "2-digit", day: "2-digit",
}).format(date);
const validDay = (value) => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value || "")) return false;
  const date = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
};

export function registerAdminDashboardRoutes(app, { db, auth, requireAdmin }) {
  app.get("/api/admin/dashboard", requireAdmin, async (req, res) => {
    try {
      const collections = ["patients", "consultations", "medicines", "users", "announcements"];
      const [snapshots, reads] = await Promise.all([
        Promise.all(collections.map((name) => db.collection(name).get())),
        db.collection("announcementReadStatus").where("userId", "==", req.authUser.uid).get(),
      ]);
      const [patients, visits, medicines, users, announcements] = snapshots.map((snapshot) =>
        snapshot.docs.map((doc) => ({ ...doc.data(), id: doc.id })));
      const now = new Date();
      const today = dayInManila(now);
      const limit = new Date(`${today}T00:00:00Z`);
      limit.setUTCDate(limit.getUTCDate() + 30);
      const expiryLimit = limit.toISOString().slice(0, 10);
      const recent = (date) => {
        const time = new Date(iso(date)).getTime();
        return Number.isFinite(time) && time <= now.getTime() && now.getTime() - time <= 30 * 86400000;
      };
      const patientMap = new Map(patients.map((item) => [item.id, item]));
      const userMap = new Map(users.map((item) => [item.id, item]));
      const actor = (uid) => nameOf(userMap.get(uid)) || userMap.get(uid)?.name || "";
      const staffDocs = users.filter((item) => ["staff", "clinicstaff"].includes(String(item.role || "").toLowerCase().replace(/[\s_-]/g, "")));
      const staff = await Promise.all(staffDocs.map(async (item) =>
        staffForResponse(item.id, item, await auth.getUser(item.id))));
      const consultations = visits.map((item) => {
        const patient = patientMap.get(item.patientId) || {};
        return {
          id: item.consultationId || item.id, patientId: item.patientId || "",
          patientName: item.patientName || nameOf(patient), studentId: patient.studentId || patient.studentNumber || "",
          date: validDay(item.consultationDate) ? item.consultationDate : "", type: item.consultationType || "",
          staff: item.clinicStaff || "", status: item.status || "", createdAt: iso(item.createdAt),
        };
      }).sort((a, b) => (b.date || b.createdAt).localeCompare(a.date || a.createdAt));
      const stock = medicines.map((item) => {
        const expiry = item.expirationDate || item.expiry || "";
        const validQuantity = Number.isSafeInteger(item.quantity) && item.quantity >= 0;
        const validStock = validQuantity && Number.isSafeInteger(item.reorderLevel) && item.reorderLevel >= 0;
        const lowStock = validStock && item.quantity <= item.reorderLevel;
        const expiring = validDay(expiry) && expiry >= today && expiry <= expiryLimit;
        const expired = validDay(expiry) && expiry < today;
        const status = !validStock || !validDay(expiry) ? "Unknown" : expired ? "Expired" :
          item.quantity === 0 ? "Out of Stock" : lowStock ? "Low Stock" : expiring ? "Near Expiration" : "Available";
        return { id: item.id, name: item.name || "", quantity: validQuantity ? item.quantity : null,
          unit: item.unit || "", expiry, status, lowStock, expiring, expired };
      }).sort((a, b) => {
        const rank = { "Out of Stock": 0, "Expired": 1, "Low Stock": 2, "Near Expiration": 3, "Unknown": 4, "Available": 5 };
        return Number(b.quantity === 0) - Number(a.quantity === 0) || rank[a.status] - rank[b.status] || a.name.localeCompare(b.name);
      });
      const published = announcements.filter((item) => item.status === "Published").map((item) => ({
        id: item.id, title: item.title || "", message: item.message || "",
        recipients: Array.isArray(item.recipients) ? item.recipients : [], status: item.status,
        publishedAt: iso(item.publishedAt), createdBy: actor(item.publishedBy),
      })).sort((a, b) => b.publishedAt.localeCompare(a.publishedAt));
      const readIds = new Set(reads.docs.map((doc) => doc.data().announcementId));
      const notifications = published.map((item) => ({ ...item, unread: !readIds.has(item.id) }));
      const activities = [
        ...patients.map((item) => ({ id: `patient-${item.id}`, description: `Student registered: ${nameOf(item) || item.id}`, date: iso(item.createdAt), user: item.createdByName || actor(item.createdBy) })),
        ...staffDocs.map((item) => ({ id: `staff-${item.id}`, description: `Clinic staff account created: ${nameOf(item) || item.id}`, date: iso(item.createdAt), user: actor(item.createdBy) })),
        ...consultations.map((item) => ({ id: `visit-${item.id}`, description: `Consultation recorded: ${item.id}`, date: item.createdAt, user: item.staff })),
        ...medicines.map((item) => ({ id: `medicine-${item.id}`, description: `Medicine inventory updated: ${item.name || item.id}`, date: iso(item.updatedAt), user: actor(item.updatedBy) })),
        ...published.map((item) => ({ id: `announcement-${item.id}`, description: `Announcement published: ${item.title}`, date: item.publishedAt, user: item.createdBy })),
      ].filter((item) => item.date).sort((a, b) => b.date.localeCompare(a.date)).slice(0, 10);
      res.set("Cache-Control", "no-store");
      return res.json({
        today,
        stats: {
          students: patients.length, newStudents: patients.filter((item) => recent(item.createdAt)).length,
          staff: staff.length, activeStaff: staff.filter((item) => item.status === "Active").length,
          inactiveStaff: staff.filter((item) => item.status === "Inactive").length,
          consultations: consultations.length, consultationsToday: consultations.filter((item) => item.date === today).length,
          medicines: stock.length, lowStock: stock.filter((item) => item.lowStock).length,
          outOfStock: stock.filter((item) => item.quantity === 0).length,
          medicalRecords: patients.filter((item) => item.medicalProfile && typeof item.medicalProfile === "object" && !Array.isArray(item.medicalProfile) && Object.keys(item.medicalProfile).length).length,
          announcements: published.length, recentAnnouncements: published.filter((item) => recent(item.publishedAt)).length,
        },
        consultations, medicines: stock, announcements: published.slice(0, 5), activities, notifications,
      });
    } catch (error) {
      console.error("Load admin dashboard:", error.message);
      return res.status(500).json({ message: "Unable to load the administrator dashboard. Please try again." });
    }
  });
}
