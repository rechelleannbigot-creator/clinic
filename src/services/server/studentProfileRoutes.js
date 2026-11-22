import { FieldValue } from "firebase-admin/firestore";

const editable = ["firstName", "middleName", "lastName", "birthDate", "phone", "address"];
const visible = [
  "firstName", "middleName", "lastName", "name", "fullName", "studentId", "studentNumber",
  "patientId", "email", "contact", "phone", "cellphone", "gender", "sex", "age", "birthDate",
  "dateOfBirth", "address", "course", "yearLevel", "yearSection", "section", "status", "photoURL",
];

function profileOf(data) {
  const profile = Object.fromEntries(visible.map((key) => [key, data[key] ?? ""]));
  const created = data.createdAt?.toDate ? data.createdAt.toDate() : new Date(data.createdAt || NaN);
  profile.createdAt = Number.isNaN(created.getTime()) ? "" : created.toISOString();
  return profile;
}

export function registerStudentProfileRoutes(app, { db, requireSignedIn }) {
  const userRef = (req) => db.collection("users").doc(req.authUser.uid);
  const isStudent = (data) => String(data?.role || "").toLowerCase().replace(/[\s_-]/g, "") === "student";

  app.get("/api/student/me/profile", requireSignedIn, async (req, res) => {
    try {
      const snapshot = await userRef(req).get();
      if (!snapshot.exists || !isStudent(snapshot.data())) return res.status(403).json({ message: "Only students can access this profile." });
      return res.json({ profile: profileOf({ ...snapshot.data(), email: req.authUser.email || snapshot.data().email }) });
    } catch (error) {
      console.error("Load student profile error:", error.message);
      return res.status(500).json({ message: "Unable to load your profile. Please try again." });
    }
  });

  app.put("/api/student/me/profile", requireSignedIn, async (req, res) => {
    const body = req.body;
    if (!body || typeof body !== "object" || Array.isArray(body) ||
        Object.keys(body).some((key) => !editable.includes(key)) ||
        editable.some((key) => typeof body[key] !== "string" || body[key].length > (key === "address" ? 300 : 100)) ||
        !body.firstName.trim() || !body.lastName.trim() ||
        (body.phone && !/^[0-9+\-()\s]+$/.test(body.phone))) {
      return res.status(400).json({ message: "Please provide valid personal details and contact number." });
    }
    if (body.birthDate && (!/^\d{4}-\d{2}-\d{2}$/.test(body.birthDate) ||
        Number.isNaN(new Date(`${body.birthDate}T00:00:00Z`).getTime()) ||
        new Date(`${body.birthDate}T00:00:00Z`).toISOString().slice(0, 10) !== body.birthDate)) {
      return res.status(400).json({ message: "Please provide a valid birth date." });
    }
    try {
      const ref = userRef(req);
      const result = await db.runTransaction(async (tx) => {
        const snapshot = await tx.get(ref);
        if (!snapshot.exists || !isStudent(snapshot.data())) return { status: 403, message: "Only students can update this profile." };
        const data = snapshot.data();
        const updates = Object.fromEntries(editable.map((key) => [key, body[key].trim()]));
        updates.contact = updates.phone;
        if (data.patientId) {
          const patientRef = db.collection("patients").doc(data.patientId);
          const patient = await tx.get(patientRef);
          if (!patient.exists || patient.data().uid !== req.authUser.uid) {
            return { status: 409, message: "Your linked patient record could not be verified. Please contact the clinic." };
          }
          tx.update(patientRef, { ...updates, updatedAt: FieldValue.serverTimestamp() });
        }
        tx.update(ref, { ...updates, updatedAt: FieldValue.serverTimestamp() });
        return { profile: profileOf({ ...data, ...updates, email: req.authUser.email || data.email }) };
      });
      if (result.status) return res.status(result.status).json({ message: result.message });
      return res.json(result);
    } catch (error) {
      console.error("Save student profile error:", error.message);
      return res.status(500).json({ message: "Unable to save your profile. Please try again." });
    }
  });
}
