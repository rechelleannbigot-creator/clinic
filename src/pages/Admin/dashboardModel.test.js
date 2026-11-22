import test from "node:test";
import assert from "node:assert/strict";
import { consultationChart } from "./dashboardModel.js";

test("consultation charts use valid visit dates and group periods across year boundaries", () => {
  const records = [
    { date: "2025-12-29", type: "Follow-up" },
    { date: "2026-01-01", type: "Follow-up" },
    { date: "2026-01-04", type: "Checkup" },
    { date: "2026-01-05", type: "Future" },
    { date: "2026-02-31", type: "Invalid" },
    { date: "", type: "Missing" },
  ];
  const weekly = consultationChart(records, "2026-01-04", "weekly");
  assert.equal(weekly.trend.length, 8);
  assert.equal(weekly.trend.at(-1).key, "2025-12-29");
  assert.equal(weekly.trend.at(-1).count, 3);
  assert.deepEqual(weekly.types, [{ name: "Follow-up", count: 2 }, { name: "Checkup", count: 1 }]);
  const monthly = consultationChart(records, "2026-01-04", "monthly");
  assert.equal(monthly.trend.at(-2).count, 1);
  assert.equal(monthly.trend.at(-1).count, 2);
  assert.equal(consultationChart(records, "2026-01-04", "daily").trend.reduce((sum, item) => sum + item.count, 0), 3);
  assert.equal(consultationChart(records, "2026-01-04", "yearly").trend.at(-2).count, 1);
  assert.deepEqual(consultationChart(records, "", "daily"), { trend: [], types: [] });
});
