import test from "node:test";
import assert from "node:assert/strict";
import express from "express";
import { registerStudentProfileRoutes } from "./studentProfileRoutes.js";

test("student profile API isolates accounts and only updates permitted fields", async () => {
  const records = new Map([
    ["users/a", { role: "student", firstName: "A", lastName: "Student", patientId: "p1", course: "Nursing", createdAt: "2025-01-01", secret: "private" }],
    ["users/b", { role: "student", firstName: "B", lastName: "Student", patientId: "p2" }],
    ["users/staff", { role: "staff" }],
    ["patients/p1", { uid: "a", contact: "123", medicalProfile: { diagnosis: "private" } }],
    ["patients/p2", { uid: "b" }],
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
  registerStudentProfileRoutes(app, { db, requireSignedIn: (req, res, next) => {
    if (!req.headers.authorization) return res.status(401).json({ message: "Sign in required." });
    req.authUser = { uid: req.headers.authorization, email: `${req.headers.authorization}@example.test` };
    next();
  } });
  const server = await new Promise((resolve) => {
    const listener = app.listen(0, "127.0.0.1", () => resolve(listener));
  });
  const request = (identity, body) => fetch(`http://127.0.0.1:${server.address().port}/api/student/me/profile`, {
    method: body ? "PUT" : "GET",
    headers: { "Content-Type": "application/json", ...(identity ? { Authorization: identity } : {}) },
    ...(body ? { body: JSON.stringify(body) } : {}),
  });
  const updates = { firstName: "New", middleName: "", lastName: "Student", birthDate: "", phone: "456", address: "" };
  try {
    assert.equal((await request("")).status, 401);
    assert.equal((await request("staff")).status, 403);
    const own = (await (await request("a")).json()).profile;
    assert.equal(own.firstName, "A");
    assert.equal(own.course, "Nursing");
    assert.equal(own.email, "a@example.test");
    assert.equal(own.secret, undefined);
    assert.equal((await (await request("b")).json()).profile.firstName, "B");
    assert.equal((await request("a", { ...updates, role: "admin" })).status, 400);
    assert.equal((await request("a", { ...updates, birthDate: "2026-02-30" })).status, 400);
    assert.equal((await request("a", updates)).status, 200);
    assert.equal(records.get("users/a").contact, "456");
    assert.equal(records.get("patients/p1").contact, "456");
    assert.equal(records.get("patients/p1").medicalProfile.diagnosis, "private");
    assert.equal(records.get("users/b").firstName, "B");
    records.set("patients/p1", { uid: "b" });
    assert.equal((await request("a", updates)).status, 409);
  } finally {
    await new Promise((resolve, reject) => server.close((error) => error ? reject(error) : resolve()));
  }
});
