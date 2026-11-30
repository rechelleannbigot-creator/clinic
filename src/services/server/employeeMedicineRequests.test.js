import test from "node:test";
import assert from "node:assert/strict";
import express from "express";
import { registerEmployeeRoutes } from "./employeeRoutes.js";

function createDb() {
  const records = new Map([
    ["employees/EMP-1", { name: "Test Employee" }],
    ["medicines/med-1", {
      name: "Paracetamol", unit: "tablets", quantity: 10, expirationDate: "2099-12-31",
    }],
    ["medicines/expired", {
      name: "Expired medicine", unit: "tablets", quantity: 5, expirationDate: "2000-01-01",
    }],
  ]);
  const requests = new Map([
    ["employees/EMP-1/medicineRequests/older", {
      medicineName: "Medicine A", quantity: 1, requestedAt: "2026-01-01T10:00:00.000Z",
    }],
    ["employees/EMP-1/medicineRequests/newer", {
      medicineName: "Medicine B", quantity: 1, requestedAt: "2026-02-01T10:00:00.000Z",
    }],
  ]);
  let queue = Promise.resolve();

  const snapshot = (key) => {
    const data = requests.get(key) || records.get(key);
    return {
      id: key.split("/").pop(),
      exists: data !== undefined,
      data: () => data,
    };
  };
  const document = (key) => ({
    id: key.split("/").pop(),
    key,
    get: async () => snapshot(key),
    collection: (name) => ({
      doc: (id) => document(`${key}/${name}/${id}`),
      get: async () => ({
        docs: [...requests.keys()]
          .filter((requestKey) => requestKey.startsWith(`${key}/${name}/`))
          .map(snapshot),
      }),
    }),
  });

  return {
    records,
    db: {
      collection: (name) => ({ doc: (id) => document(`${name}/${id}`) }),
      runTransaction(callback) {
        const run = queue.then(async () => {
          const writes = [];
          const result = await callback({
            get: async (ref) => snapshot(ref.key),
            create: (ref, data) => writes.push(() => requests.set(ref.key, data)),
            update: (ref, data) => writes.push(() => records.set(ref.key, {
              ...records.get(ref.key),
              ...data,
            })),
          });
          writes.forEach((write) => write());
          return result;
        });
        queue = run.catch(() => {});
        return run;
      },
    },
  };
}

test("employee medicine requests record quantities and atomically reduce inventory", async () => {
  const { db, records } = createDb();
  const app = express();
  app.use(express.json());
  const requireClinicStaff = (req, _res, next) => {
    req.authUser = { uid: "staff-1", name: "Clinic Staff" };
    req.staffProfile = { firstName: "Clinic", lastName: "Staff" };
    next();
  };
  registerEmployeeRoutes(app, {
    db,
    requireSignedIn: (_req, _res, next) => next(),
    requireClinicStaff,
  });
  const server = await new Promise((resolve) => {
    const listener = app.listen(0, "127.0.0.1", () => resolve(listener));
  });
  const base = `http://127.0.0.1:${server.address().port}/api/employees/EMP-1/medicine-requests`;
  const request = (url, data) => fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
  const firstRequest = {
    requestId: "7b2c8254-314a-4af5-a169-bf5b85966222",
    medicineId: "med-1",
    quantity: 3,
  };

  try {
    const createResponse = await request(base, firstRequest);
    assert.equal(createResponse.status, 201);
    const { medicineRequest } = await createResponse.json();
    assert.equal(medicineRequest.medicineName, "Paracetamol");
    assert.equal(medicineRequest.quantity, 3);
    assert.equal(medicineRequest.unit, "tablets");
    assert.equal(medicineRequest.requestedBy, "staff-1");
    assert.equal(medicineRequest.requestedByName, "Clinic Staff");
    assert.ok(Number.isFinite(Date.parse(medicineRequest.requestedAt)));
    assert.equal(records.get("medicines/med-1").quantity, 7);

    const duplicateResponse = await request(base, firstRequest);
    assert.equal(duplicateResponse.status, 201);
    assert.equal(records.get("medicines/med-1").quantity, 7);
    assert.equal((await request(base, { ...firstRequest, quantity: 2 })).status, 409);

    assert.equal((await request(base, { ...firstRequest, requestId: "7b2c8254-314a-4af5-a169-bf5b85966223", quantity: 0 })).status, 400);
    assert.equal((await request(base, { ...firstRequest, requestId: "7b2c8254-314a-4af5-a169-bf5b85966224", quantity: 1.5 })).status, 400);
    assert.equal((await request(base, { ...firstRequest, requestId: "7b2c8254-314a-4af5-a169-bf5b85966225", quantity: true })).status, 400);
    assert.equal((await request(base, { ...firstRequest, requestId: "7b2c8254-314a-4af5-a169-bf5b85966226", quantity: 8 })).status, 409);
    assert.equal((await request(base, { ...firstRequest, requestId: "7b2c8254-314a-4af5-a169-bf5b85966227", medicineId: "missing" })).status, 409);
    assert.equal((await request(base, { ...firstRequest, requestId: "7b2c8254-314a-4af5-a169-bf5b85966228", medicineId: "expired" })).status, 409);
    assert.equal(records.get("medicines/med-1").quantity, 7);
    assert.equal(records.get("medicines/expired").quantity, 5);

    const concurrentRequests = await Promise.all([
      request(base, { ...firstRequest, requestId: "7b2c8254-314a-4af5-a169-bf5b85966229", quantity: 4 }),
      request(base, { ...firstRequest, requestId: "7b2c8254-314a-4af5-a169-bf5b85966230", quantity: 4 }),
    ]);
    assert.deepEqual(concurrentRequests.map((response) => response.status).sort(), [201, 409]);
    assert.equal(records.get("medicines/med-1").quantity, 3);

    const historyResponse = await fetch(base);
    assert.equal(historyResponse.status, 200);
    const { medicineRequests } = await historyResponse.json();
    assert.equal(medicineRequests.length, 4);
    assert.ok(medicineRequests.some((item) => item.id === medicineRequest.id && item.quantity === 3));

    const missingEmployeeResponse = await request(
      `${base.replace("EMP-1", "EMP-404")}`,
      { ...firstRequest, requestId: "7b2c8254-314a-4af5-a169-bf5b85966231" },
    );
    assert.equal(missingEmployeeResponse.status, 404);
  } finally {
    await new Promise((resolve, reject) => server.close((error) => error ? reject(error) : resolve()));
  }
});
