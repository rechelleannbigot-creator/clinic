import { FieldValue } from "firebase-admin/firestore";

const personalFields = ["firstName", "middleName", "lastName", "birthDate", "gender", "phone", "course", "yearLevel", "section", "address"];
const medicalFields = ["bloodType", "height", "weight", "allergies", "conditions", "medications", "surgeries", "emergencyName", "emergencyPhone", "emergencyRelationship"];
const listFields = ["allergies", "conditions", "medications", "surgeries"];

function dateString(value) {
  const date = value?.toDate ? value.toDate() : new Date(value || NaN);
  return Number.isNaN(date.getTime()) ? "" : date.toISOString();
}

function responseProfile(user, patient, email) {
  const medical = patient.medicalProfile || {};
  return {
    firstName: user.firstName || patient.firstName || "",
    middleName: user.middleName || patient.middleName || "",
    lastName: user.lastName || patient.lastName || "",
    birthDate: user.birthDate ?? user.dateOfBirth ?? patient.birthDate ?? patient.dateOfBirth ?? "",
    gender: user.gender ?? user.sex ?? patient.gender ?? "",
    phone: user.phone ?? user.contact ?? user.cellphone ?? patient.contact ?? "",
    course: user.course || patient.course || "",
    yearLevel: user.yearLevel || patient.yearLevel || "",
    section: user.section || patient.section || "",
    address: user.address ?? patient.address ?? "",
    studentId: user.studentId || user.studentNumber || patient.studentId || patient.studentNumber || "",
    patientId: user.patientId,
    email: email || user.email || "",
    photoURL: user.photoURL || "",
    medical: Object.fromEntries(medicalFields.map((key) => [key, medical[key] ?? (listFields.includes(key) ? [] : "")])),
    updatedAt: dateString(medical.studentUpdatedAt),
  };
}

function validate(body) {
  if (!body || typeof body !== "object" || Array.isArray(body) ||
      Object.keys(body).some((key) => ![...personalFields, "medical"].includes(key)) ||
      personalFields.some((key) => typeof body[key] !== "string" || body[key].length > (key === "address" ? 300 : 100)) ||
      !body.firstName.trim() || !body.lastName.trim()) return "Please provide a first and last name and valid personal details.";
  if (body.phone.trim() && (!/^[0-9+\-()\s]{7,25}$/.test(body.phone.trim()) || body.phone.replace(/\D/g, "").length < 7)) return "Please provide a valid contact number.";
  if (body.birthDate) {
    const date = new Date(`${body.birthDate}T00:00:00Z`);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(body.birthDate) || Number.isNaN(date.getTime()) ||
        date.toISOString().slice(0, 10) !== body.birthDate || body.birthDate > new Date().toISOString().slice(0, 10)) return "Please provide a valid date of birth.";
  }
  const medical = body.medical;
  if (!medical || typeof medical !== "object" || Array.isArray(medical) ||
      Object.keys(medical).some((key) => !medicalFields.includes(key)) ||
      medicalFields.some((key) => listFields.includes(key)
        ? !Array.isArray(medical[key]) || medical[key].length > 30 || medical[key].some((item) => typeof item !== "string" || item.length > 200)
        : typeof medical[key] !== "string" || medical[key].length > 100)) return "Please provide valid medical details.";
  if (medical.bloodType && !["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-", "Unknown"].includes(medical.bloodType)) return "Please select a valid blood type.";
  if (["height", "weight"].some((key) => medical[key] && (!/^\d{1,3}(\.\d{1,2})?$/.test(medical[key]) || Number(medical[key]) <= 0))) return "Height and weight must be positive numbers.";
  if (medical.emergencyPhone.trim() && (!/^[0-9+\-()\s]{7,25}$/.test(medical.emergencyPhone.trim()) || medical.emergencyPhone.replace(/\D/g, "").length < 7)) return "Please provide a valid emergency contact number.";
  return "";
}

export function registerStudentMedicalRoutes(app, { db, requireSignedIn }) {
  async function linkedProfile(req, reader) {
    const userRef = db.collection("users").doc(req.authUser.uid);
    const userSnap = await reader(userRef);
    if (!userSnap.exists || String(userSnap.data().role || "").toLowerCase().replace(/[\s_-]/g, "") !== "student") {
      return { status: 403, message: "Only students can access this profile." };
    }
    const user = userSnap.data();
    if (typeof user.patientId !== "string" || !/^P-\d{3,}$/.test(user.patientId)) {
      return { status: 409, message: "No patient record is linked to your account. Please contact the clinic." };
    }
    const patientRef = db.collection("patients").doc(user.patientId);
    const patientSnap = await reader(patientRef);
    if (!patientSnap.exists || patientSnap.data().uid !== req.authUser.uid) {
      return { status: 409, message: "Your linked patient record could not be verified. Please contact the clinic." };
    }
    return { userRef, patientRef, user, patient: patientSnap.data() };
  }

  app.get("/api/student/me/medical-profile", requireSignedIn, async (req, res) => {
    res.set("Cache-Control", "no-store");
    try {
      const linked = await linkedProfile(req, (ref) => ref.get());
      if (linked.status) return res.status(linked.status).json({ message: linked.message });
      return res.json({ profile: responseProfile(linked.user, linked.patient, req.authUser.email) });
    } catch (error) {
      console.error("Load student medical profile error:", error.message);
      return res.status(500).json({ message: "Unable to load your medical profile. Please try again." });
    }
  });

  app.put("/api/student/me/medical-profile", requireSignedIn, async (req, res) => {
    const message = validate(req.body);
    if (message) return res.status(400).json({ message });
    try {
      const result = await db.runTransaction(async (tx) => {
        const linked = await linkedProfile(req, (ref) => tx.get(ref));
        if (linked.status) return linked;
        const personal = Object.fromEntries(personalFields.map((key) => [key, req.body[key].trim()]));
        personal.contact = personal.phone;
        personal.cellphone = personal.phone;
        personal.sex = personal.gender;
        personal.dateOfBirth = personal.birthDate;
        if (personal.birthDate) {
          const today = new Date();
          const [year, month, day] = personal.birthDate.split("-").map(Number);
          personal.age = today.getUTCFullYear() - year - (today.getUTCMonth() + 1 < month || (today.getUTCMonth() + 1 === month && today.getUTCDate() < day) ? 1 : 0);
        } else if (linked.user.birthDate || linked.user.dateOfBirth || linked.patient.birthDate || linked.patient.dateOfBirth) {
          personal.age = null;
        }
        const medical = Object.fromEntries(medicalFields.map((key) => [key, listFields.includes(key)
          ? req.body.medical[key].map((item) => item.trim()).filter(Boolean)
          : req.body.medical[key].trim()]));
        const medicalProfile = { ...linked.patient.medicalProfile, ...medical, studentUpdatedAt: FieldValue.serverTimestamp() };
        tx.update(linked.userRef, { ...personal, updatedAt: FieldValue.serverTimestamp() });
        tx.update(linked.patientRef, { ...personal, medicalProfile, updatedAt: FieldValue.serverTimestamp() });
        return {};
      });
      if (result.status) return res.status(result.status).json({ message: result.message });
      return res.json({ message: "Medical profile saved." });
    } catch (error) {
      console.error("Save student medical profile error:", error.message);
      return res.status(500).json({ message: "Unable to save your medical profile. Please try again." });
    }
  });
}
