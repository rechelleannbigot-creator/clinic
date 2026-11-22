import test from "node:test";
import assert from "node:assert/strict";
import express from "express";
import { registerStudentMedicalRoutes } from "./studentMedicalRoutes.js";

test("medical profile verifies ownership, validates input and updates the existing patient", async () => {
  const records = new Map([
    ["users/a", { role: "student", patientId: "P-001", firstName: "Ada", lastName: "Student", studentId: "S-1" }],
    ["users/b", { role: "student", patientId: "P-002", firstName: "Other", lastName: "Student" }],
    ["users/staff", { role: "staff", patientId: "P-001" }],
    ["patients/P-001", { uid: "a", medicalProfile: { legacyHistory: "retained", allergies: ["Peanuts"] } }],
    ["patients/P-002", { uid: "b", medicalProfile: { allergies: ["Other"] } }],
  ]);
  const snapshot = (key) => ({ exists: records.has(key), data: () => records.get(key) });
  const db = {
    collection: (name) => ({ doc: (id) => ({ key: `${name}/${id}`, get: async () => snapshot(`${name}/${id}`) }) }),
    runTransaction: async (callback) => {
      const writes = [];
      const result = await callback({ get: async (ref) => snapshot(ref.key), update: (ref, data) => writes.push([ref.key, data]) });
      for (const [key, data] of writes) records.set(key, { ...records.get(key), ...data });
      return result;
    },
  };
  const app = express();
  app.use(express.json());
  registerStudentMedicalRoutes(app, { db, requireSignedIn: (req, res, next) => {
    if (!req.headers.authorization) return res.status(401).json({ message: "Sign in required." });
    req.authUser = { uid: req.headers.authorization, email: `${req.headers.authorization}@example.test` };
    next();
  } });
  const server = await new Promise((resolve) => {
    const listener = app.listen(0, "127.0.0.1", () => resolve(listener));
  });
  const request = (identity, body) => fetch(`http://127.0.0.1:${server.address().port}/api/student/me/medical-profile`, {
    method: body ? "PUT" : "GET",
    headers: { "Content-Type": "application/json", ...(identity ? { Authorization: identity } : {}) },
    ...(body ? { body: JSON.stringify(body) } : {}),
  });
  const body = {
    firstName: "Ada", middleName: "", lastName: "Student", birthDate: "2000-02-29", gender: "Female",
    phone: "09123456789", course: "Nursing", yearLevel: "1", section: "", address: "Address",
    medical: { bloodType: "O+", height: "170", weight: "65", allergies: [" Peanuts ", "Dust"],
      conditions: ["None"], medications: ["None"], surgeries: ["None"], emergencyName: "Contact",
      emergencyPhone: "09123456789", emergencyRelationship: "Parent" },
  };
  try {
    assert.equal((await request("")).status, 401);
    assert.equal((await request("staff")).status, 403);
    const before = (await (await request("a")).json()).profile;
    assert.deepEqual(before.medical.allergies, ["Peanuts"]);
    assert.equal(before.patientId, "P-001");
    assert.equal(before.medical.legacyHistory, undefined);
    assert.equal((await request("a", { ...body, patientId: "P-002" })).status, 400);
    assert.equal((await request("a", { ...body, birthDate: "2026-02-30" })).status, 400);
    assert.equal((await request("a", { ...body, medical: { ...body.medical, emergencyPhone: "bad" } })).status, 400);
    assert.equal((await request("a", body)).status, 200);
    assert.equal(records.get("users/a").course, "Nursing");
    assert.equal(records.get("patients/P-001").contact, body.phone);
    assert.deepEqual(records.get("patients/P-001").medicalProfile.allergies, ["Peanuts", "Dust"]);
    assert.equal(records.get("patients/P-001").medicalProfile.legacyHistory, "retained");
    assert.deepEqual(records.get("patients/P-002").medicalProfile.allergies, ["Other"]);
    assert.deepEqual((await (await request("a")).json()).profile.medical.allergies, ["Peanuts", "Dust"]);
    records.get("patients/P-001").uid = "b";
    assert.equal((await request("a")).status, 409);
    assert.equal((await request("a", body)).status, 409);
  } finally {
    await new Promise((resolve, reject) => server.close((error) => error ? reject(error) : resolve()));
  }
});
