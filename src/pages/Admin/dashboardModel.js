const formatDay = (date) => date.toISOString().slice(0, 10);
const parseDay = (value) => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value || "")) return null;
  const date = new Date(`${value}T00:00:00Z`);
  return Number.isNaN(date.getTime()) || formatDay(date) !== value ? null : date;
};

export function consultationChart(records, today, period) {
  const end = parseDay(today);
  if (!end) return { trend: [], types: [] };
  const start = new Date(end);
  if (period === "daily") start.setUTCDate(end.getUTCDate() - 6);
  if (period === "weekly") {
    start.setUTCDate(end.getUTCDate() - ((end.getUTCDay() + 6) % 7) - 49);
  }
  if (period === "monthly") start.setUTCMonth(end.getUTCMonth() - 11, 1);
  if (period === "yearly") start.setUTCFullYear(end.getUTCFullYear() - 4, 0, 1);
  const trend = [];
  const cursor = new Date(start);
  while (cursor <= end) {
    const key = formatDay(cursor);
    trend.push({ key, label: period === "yearly" ? key.slice(0, 4) : period === "monthly" ? key.slice(0, 7) : key.slice(5), count: 0 });
    if (period === "daily") cursor.setUTCDate(cursor.getUTCDate() + 1);
    if (period === "weekly") cursor.setUTCDate(cursor.getUTCDate() + 7);
    if (period === "monthly") cursor.setUTCMonth(cursor.getUTCMonth() + 1);
    if (period === "yearly") cursor.setUTCFullYear(cursor.getUTCFullYear() + 1);
  }
  const types = new Map();
  for (const record of records) {
    const date = parseDay(record.date);
    if (!date || date < start || date > end) continue;
    let bucket = new Date(date);
    if (period === "weekly") bucket.setUTCDate(bucket.getUTCDate() - ((bucket.getUTCDay() + 6) % 7));
    if (period === "monthly") bucket.setUTCDate(1);
    if (period === "yearly") bucket.setUTCMonth(0, 1);
    const row = trend.find((item) => item.key === formatDay(bucket));
    if (row) row.count += 1;
    const type = record.type || "Not recorded";
    types.set(type, (types.get(type) || 0) + 1);
  }
  return { trend, types: [...types].map(([name, count]) => ({ name, count })).sort((a, b) => b.count - a.count || a.name.localeCompare(b.name)) };
}
