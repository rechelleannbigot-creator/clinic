import crypto from "node:crypto";
import { FieldValue } from "firebase-admin/firestore";

const text = (value) => typeof value === "string" ? value.trim() : "";
const validId = (id) => /^[A-Za-z0-9_-]{1,100}$/.test(id);
const validEmail = (email) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
const validPhone = (phone) => /^[\d\s\-\+\(\)]{10,}$/.test(phone.replace(/\s/g, ""));
const createdAtMillis = (value) => {
  const date = typeof value?.toDate === "function" ? value.toDate() : value;
  const millis = date == null ? NaN : new Date(date).getTime();
  return Number.isFinite(millis) ? millis : -Infinity;
};
const validDate = (value) => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
};
const requestIdPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const manilaToday = () => new Intl.DateTimeFormat("en-CA", {
  timeZone: "Asia/Manila", year: "numeric", month: "2-digit", day: "2-digit",
}).format(new Date());

function problem(message, status = 400) {
  return Object.assign(new Error(message), { status });
}

function handleError(res, error, operation) {
  console.error(`${operation}:`, error.message);
  return res.status(error.status || 500).json({
    message: error.status ? error.message : `Unable to ${operation.toLowerCase()}. Check the backend logs and try again.`,
  });
}

function normalizeEmployee(body) {
  if (!body || typeof body !== "object" || Array.isArray(body)) throw problem("An employee object is required.");
  const data = {
    name: text(body.name),
    email: text(body.email),
    phone: text(body.phone),
    department: text(body.department),
    role: text(body.role),
    hireDate: text(body.hireDate),
  };
  if (!data.name || data.name.length < 2) throw problem("Employee name is required and must be at least 2 characters.");
  if (data.email && !validEmail(data.email)) throw problem("Enter a valid email address.");
  if (!validPhone(data.phone)) throw problem("Enter a valid phone number.");
  if (!data.department) throw problem("Department is required.");
  if (!data.role) throw problem("Role is required.");
  if (!validDate(data.hireDate)) throw problem("Enter a valid hire date (YYYY-MM-DD).");
  if (Object.values(data).some((value) => typeof value === "string" && value.length > 500)) {
    throw problem("An employee field exceeds the maximum length.");
  }
  return data;
}

function normalizeMedicineRequest(body) {
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    throw problem("A medicine request object is required.");
  }
  if ((typeof body.quantity !== "number" && typeof body.quantity !== "string") ||
      (typeof body.quantity === "string" && !/^\d+$/.test(body.quantity.trim()))) {
    throw problem("Quantity must be a positive whole number.");
  }
  const data = {
    requestId: text(body.requestId),
    medicineId: text(body.medicineId),
    quantity: body.quantity === "" || body.quantity == null ? NaN : Number(body.quantity),
  };
  if (!requestIdPattern.test(data.requestId)) throw problem("A valid unique request ID is required.");
  if (!validId(data.medicineId)) throw problem("Select a valid medicine.");
  if (!Number.isSafeInteger(data.quantity) || data.quantity < 1) {
    throw problem("Quantity must be a positive whole number.");
  }
  return data;
}

export function registerEmployeeRoutes(app, { db, requireSignedIn, requireClinicStaff }) {
  const employees = db.collection("employees");
  const medicines = db.collection("medicines");

  app.get("/api/employees/:id/medicine-requests", requireClinicStaff, async (req, res) => {
    try {
      if (!validId(req.params.id)) throw problem("Invalid employee ID.");
      const employeeRef = employees.doc(req.params.id);
      const employeeSnapshot = await employeeRef.get();
      if (!employeeSnapshot.exists) throw problem("Employee not found.", 404);

      const snapshot = await employeeRef.collection("medicineRequests").get();
      const medicineRequests = snapshot.docs
        .map((doc) => ({ id: doc.id, ...doc.data() }))
        .sort((a, b) => createdAtMillis(b.requestedAt) - createdAtMillis(a.requestedAt));
      res.json({ medicineRequests });
    } catch (error) { handleError(res, error, "Load employee medicine requests"); }
  });

  app.post("/api/employees/:id/medicine-requests", requireClinicStaff, async (req, res) => {
    try {
      if (!validId(req.params.id)) throw problem("Invalid employee ID.");
      const data = normalizeMedicineRequest(req.body);
      const employeeRef = employees.doc(req.params.id);
      const medicineRef = medicines.doc(data.medicineId);
      const requestRef = employeeRef.collection("medicineRequests").doc(data.requestId);
      const fingerprint = crypto.createHash("sha256").update(JSON.stringify({
        medicineId: data.medicineId,
        quantity: data.quantity,
      })).digest("hex");
      const medicineRequest = await db.runTransaction(async (tx) => {
        const existing = await tx.get(requestRef);
        if (existing.exists) {
          const previous = existing.data();
          if (previous.staffUid !== req.authUser.uid || previous.requestFingerprint !== fingerprint) {
            throw problem("This request ID was already used for a different medicine request.", 409);
          }
          return previous;
        }

        const employeeSnapshot = await tx.get(employeeRef);
        if (!employeeSnapshot.exists) throw problem("Employee not found.", 404);
        const medicineSnapshot = await tx.get(medicineRef);
        if (!medicineSnapshot.exists) throw problem("The selected medicine no longer exists.", 409);

        const stock = medicineSnapshot.data();
        if (!Number.isSafeInteger(stock.quantity) || stock.quantity < data.quantity) {
          throw problem("Insufficient medicine stock. Reload inventory and try again.", 409);
        }
        const expiry = stock.expirationDate || stock.expiry || "";
        if (!validDate(expiry) || expiry < manilaToday()) {
          throw problem("This medicine has expired or has an invalid expiry date.", 409);
        }

        const profile = req.staffProfile || {};
        const requestedByName = [profile.firstName, profile.middleName, profile.lastName].filter(Boolean).join(" ") ||
          text(profile.name) || text(req.authUser.name) || text(req.authUser.email);
        const record = {
          ...data,
          medicineName: text(stock.name),
          unit: text(stock.unit),
          requestedAt: new Date().toISOString(),
          requestedBy: req.authUser.uid,
          requestedByName,
          staffUid: req.authUser.uid,
          requestFingerprint: fingerprint,
        };
        tx.update(medicineRef, {
          quantity: stock.quantity - data.quantity,
          updatedAt: FieldValue.serverTimestamp(),
        });
        tx.create(requestRef, record);
        return record;
      });
      res.status(201).json({ medicineRequest: { id: requestRef.id, ...medicineRequest } });
    } catch (error) { handleError(res, error, "Record employee medicine request"); }
  });

  app.get("/api/employees/me/profile", requireSignedIn, async (req, res) => {
    try {
      const userDoc = await db.collection("users").doc(req.authUser.uid).get();
      if (!userDoc.exists) throw problem("Employee profile not found.", 404);
      
      const userData = userDoc.data();
      const employeeId = userData.employeeId || userData.id;
      
      if (!employeeId) throw problem("No employee ID associated with this account.", 404);
      
      const snapshot = await employees.doc(employeeId).get();
      if (!snapshot.exists) throw problem("Employee record not found.", 404);
      
      res.json({ employee: { id: snapshot.id, ...snapshot.data() } });
    } catch (error) { handleError(res, error, "Load employee profile"); }
  });

  app.get("/api/employees", requireSignedIn, async (req, res) => {
    try {
      const department = text(req.query.department);
      const role = text(req.query.role);
      
      let query = employees;
      if (department) query = query.where("department", "==", department);
      if (role) query = query.where("role", "==", role);
      
      const snapshot = await query.get();
      const records = snapshot.docs
        .map((doc) => ({ id: doc.id, ...doc.data() }))
        .sort((a, b) => createdAtMillis(b.createdAt) - createdAtMillis(a.createdAt));
      res.json({ employees: records });
    } catch (error) { handleError(res, error, "Load employees"); }
  });

  app.get("/api/employees/:id", requireSignedIn, async (req, res) => {
    try {
      if (!validId(req.params.id)) throw problem("Invalid employee ID.");
      const snapshot = await employees.doc(req.params.id).get();
      if (!snapshot.exists) throw problem("Employee not found.", 404);
      res.json({ employee: { id: snapshot.id, ...snapshot.data() } });
    } catch (error) { handleError(res, error, "Load employee"); }
  });

  app.post("/api/employees", requireSignedIn, async (req, res) => {
    try {
      const employee = normalizeEmployee(req.body);
      const docRef = employees.doc();
      await docRef.set({
        ...employee,
        createdAt: FieldValue.serverTimestamp(),
        updatedAt: FieldValue.serverTimestamp(),
      });
      res.json({ employee: { id: docRef.id, ...employee } });
    } catch (error) { handleError(res, error, "Create employee"); }
  });

  app.put("/api/employees/:id", requireSignedIn, async (req, res) => {
    try {
      if (!validId(req.params.id)) throw problem("Invalid employee ID.");
      const employee = normalizeEmployee(req.body);
      const ref = employees.doc(req.params.id);
      await db.runTransaction(async (tx) => {
        const snapshot = await tx.get(ref);
        if (!snapshot.exists) throw problem("Employee not found.", 404);
        tx.update(ref, { ...employee, updatedAt: FieldValue.serverTimestamp() });
      });
      res.json({ employee: { id: ref.id, ...employee } });
    } catch (error) { handleError(res, error, "Update employee"); }
  });

  app.delete("/api/employees/:id", requireSignedIn, async (req, res) => {
    try {
      if (!validId(req.params.id)) throw problem("Invalid employee ID.");
      await employees.doc(req.params.id).delete();
      res.json({ message: "Employee record deleted." });
    } catch (error) { handleError(res, error, "Delete employee"); }
  });

  app.get("/api/employees-by-department", requireSignedIn, async (req, res) => {
    try {
      const snapshot = await employees.get();
      const records = snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() }));
      const groupedByDept = records.reduce((acc, emp) => {
        const dept = emp.department || "Other";
        if (!acc[dept]) acc[dept] = [];
        acc[dept].push(emp);
        return acc;
      }, {});
      res.json({ byDepartment: groupedByDept });
    } catch (error) { handleError(res, error, "Load employees by department"); }
  });
}
