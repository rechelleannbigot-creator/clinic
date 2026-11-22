import { useMemo, useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { Activity, Bell, ClipboardList, FileText, Megaphone, Pill, RefreshCw, Stethoscope, UserRound, Users } from "lucide-react";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { useAuth } from "../../context/AuthContext";
import { markAnnouncementAsRead } from "../../services/announcementService";
import ConsultationOverview from "./ConsultationOverview";
import { consultationChart } from "./dashboardModel";
import { useAdminDashboard } from "./useAdminDashboard";
import "./AdminDashboard.css";

const dateTime = (value) => {
  const date = new Date(value);
  return value && !Number.isNaN(date.getTime()) ? date.toLocaleString("en-PH", { timeZone: "Asia/Manila", dateStyle: "medium", timeStyle: "short" }) : "Not recorded";
};
const actions = [
  ["Add Student", "/admin/patients-management?create=1", Users],
  ["Add Clinic Staff", "/admin/manage-users?create=1", UserRound],
  ["View Medical Records", "/admin/medical-records", FileText],
  ["View Consultations", "/admin/consultations", Stethoscope],
  ["Manage Medicines", "/admin/medicine-inventory", Pill],
  ["Create Announcement", "/admin/notifications?create=1", Megaphone],
  ["Generate Reports", "/admin/reports", ClipboardList],
];

export default function AdminDashboard() {
  const { user } = useAuth();
  const { data, setData, error, loading, updated, refresh } = useAdminDashboard();
  const [period, setPeriod] = useState("daily");
  const [clock, setClock] = useState(new Date());
  const [showNotifications, setShowNotifications] = useState(false);
  const [notificationError, setNotificationError] = useState("");
  const [marking, setMarking] = useState("");
  useEffect(() => {
    const timer = window.setInterval(() => setClock(new Date()), 60000);
    return () => window.clearInterval(timer);
  }, []);
  const chart = useMemo(() => data ? consultationChart(data.consultations, data.today, period) : { trend: [], types: [] }, [data, period]);
  const name = [user?.firstName, user?.middleName, user?.lastName].filter(Boolean).join(" ") || user?.name || "Administrator";
  const unread = data?.notifications.filter((item) => item.unread).length;
  const markRead = async (item) => {
    if (marking) return;
    setMarking(item.id); setNotificationError("");
    try {
      if (!await markAnnouncementAsRead(item.id)) throw new Error("The announcement could not be marked as read.");
      setData((current) => current && ({ ...current, notifications: current.notifications.map((notification) => notification.id === item.id ? { ...notification, unread: false } : notification) }));
    } catch (markError) { setNotificationError(markError.message); }
    finally { setMarking(""); }
  };
  const stats = data && [
    ["Total Students", data.stats.students, `${data.stats.newStudents} registered in the last 30 days`, Users],
    ["Total Clinic Staff", data.stats.staff, `${data.stats.activeStaff} active · ${data.stats.inactiveStaff} inactive`, UserRound],
    ["Total Consultations", data.stats.consultations, `${data.stats.consultationsToday} today`, Stethoscope],
    ["Total Medicines", data.stats.medicines, `${data.stats.lowStock} low or out of stock · ${data.stats.outOfStock} out`, Pill],
    ["Total Medical Records", data.stats.medicalRecords, "Saved medical profiles; creation dates not tracked", FileText],
    ["Published Announcements", data.stats.announcements, `${data.stats.recentAnnouncements} published in the last 30 days`, Megaphone],
  ];
  return <main className="ad-dashboard">
    <header className="ad-header"><div><p className="ad-eyebrow">CLINIC ADMINISTRATION</p><h1>Welcome back, Administrator!</h1><p>Here's an overview of your clinic management system.</p><span className="ad-date">{dateTime(clock)} · Philippine time</span></div>
      <div className="ad-header-actions"><button type="button" className="ad-icon-button" onClick={refresh} title="Refresh dashboard" aria-label="Refresh dashboard"><RefreshCw size={19} /></button><div className="ad-notification-wrap"><button type="button" className="ad-icon-button" onClick={() => setShowNotifications(!showNotifications)} aria-label={`Announcements, ${unread ?? "unavailable"} unread`} aria-expanded={showNotifications}><Bell size={20} />{unread > 0 && <span className="ad-count">{unread}</span>}</button>
        {showNotifications && <div className="ad-notifications"><h2>Published announcements</h2><p>Unread published announcements, for all audiences</p>{notificationError && <p role="alert" className="ad-error">{notificationError}</p>}{!data ? <p>Notifications unavailable.</p> : !data.notifications.length ? <p>No published announcements.</p> : data.notifications.map((item) => <div className="ad-notification" key={item.id}><strong>{item.title || "Untitled announcement"}</strong><p>{item.message}</p><small>{dateTime(item.publishedAt)}</small>{item.unread && <button type="button" disabled={!!marking} onClick={() => markRead(item)}>Mark as read</button>}</div>)}<Link to="/admin/notifications">Manage announcements</Link></div>}</div>
        <details className="ad-account"><summary>{user?.photoURL ? <img src={user.photoURL} alt="" /> : <span>{name.charAt(0).toUpperCase()}</span>}<strong>{name}</strong></summary><div><Link to="/admin/my-profile">My profile</Link></div></details>
      </div>
    </header>
    {loading && <p role="status" className="ad-message">Loading dashboard...</p>}
    {error && <p role="alert" className="ad-error">Dashboard refresh failed: {error} {data && "Displayed data may be out of date."} <button type="button" onClick={refresh}>Try again</button></p>}
    {data && <>
      <p className="ad-updated">Last updated: {dateTime(updated)} · refreshes every minute while visible</p>
      <section className="ad-stats" aria-label="Clinic statistics">{stats.map(([label, value, note, Icon]) => <article className="ad-stat" key={label}><span className="ad-stat-icon"><Icon size={21} /></span><div><p>{label}</p><strong>{value.toLocaleString()}</strong><small>{note}</small></div></article>)}</section>
      <section className="ad-panel"><div className="ad-panel-heading"><div><h2>Quick actions</h2><p>Access common clinic tasks</p></div></div><div className="ad-actions">{actions.map(([label, path, Icon]) => <Link key={label} to={path}><Icon size={18} />{label}</Link>)}</div></section>
      <div className="ad-grid">
        <section className="ad-panel ad-wide"><ConsultationOverview records={data.consultations} compact /></section>
        <section className="ad-panel ad-wide"><div className="ad-panel-heading"><div><h2>Consultation analytics</h2><p>Counts by consultation date · Philippine calendar</p></div><label className="ad-period">Period<select value={period} onChange={(event) => setPeriod(event.target.value)}><option value="daily">Daily · last 7 days</option><option value="weekly">Weekly · last 8 weeks</option><option value="monthly">Monthly · last 12 months</option><option value="yearly">Yearly · last 5 years</option></select></label></div>
          <div className="ad-chart-grid"><div><h3>Consultation trend</h3><div className="ad-chart"><ResponsiveContainer width="100%" height="100%"><BarChart data={chart.trend}><CartesianGrid strokeDasharray="3 3" vertical={false} /><XAxis dataKey="label" /><YAxis allowDecimals={false} /><Tooltip /><Bar dataKey="count" name="Consultations" fill="#1677c8" radius={[4, 4, 0, 0]} /></BarChart></ResponsiveContainer></div>{!chart.types.length && <p className="ad-empty">No consultations in this period.</p>}</div><div><h3>Most common types</h3>{chart.types.length ? <ul className="ad-type-list">{chart.types.map((item) => <li key={item.name}><span>{item.name}</span><strong>{item.count}</strong></li>)}</ul> : <p className="ad-empty">No consultation types in this period.</p>}</div></div>
        </section>
        <section className="ad-panel"><div className="ad-panel-heading"><div><h2>Recent activities</h2><p>Events available from existing records</p></div><Activity size={20} /></div>{!data.activities.length && <p className="ad-empty">No recent activities available.</p>}<div className="ad-list">{data.activities.map((item) => <article key={item.id}><strong>{item.description}</strong><small>{item.user || "User not recorded"} · {dateTime(item.date)}</small></article>)}</div><p className="ad-note">Medical-record edits and inventory update actors are not recorded in an audit log.</p></section>
        <section className="ad-panel"><div className="ad-panel-heading"><div><h2>Announcements</h2><p>Latest published announcements</p></div><Link to="/admin/notifications">View all</Link></div>{!data.announcements.length && <p className="ad-empty">No published announcements.</p>}<div className="ad-list">{data.announcements.map((item) => <article key={item.id}><strong>{item.title || "Untitled announcement"}</strong><p>{item.message}</p><small>{dateTime(item.publishedAt)} · {item.recipients.join(", ") || "Audience not recorded"} · {item.status}</small></article>)}</div></section>
        <section className="ad-panel ad-wide"><div className="ad-panel-heading"><div><h2>Medicine inventory alerts</h2><p>Low stock, expiry and current quantities · expiry window: 30 days</p></div><Link to="/admin/medicine-inventory">View inventory</Link></div><div className="ad-table-wrap"><table><thead><tr><th>Medicine</th><th>Quantity</th><th>Expiration</th><th>Status</th></tr></thead><tbody>{data.medicines.slice(0, 10).map((item) => <tr key={item.id}><td>{item.name || "Not recorded"}</td><td>{item.quantity === null ? "Unknown" : `${item.quantity} ${item.unit}`}</td><td>{item.expiry || "Not recorded"}</td><td><span className={`ad-badge ad-status-${item.status.toLowerCase().replaceAll(" ", "-")}`}>{item.status}</span>{(item.lowStock || item.quantity === 0) && item.status !== "Low Stock" && item.status !== "Out of Stock" && <span className={`ad-badge ${item.quantity === 0 ? "ad-status-out-of-stock" : "ad-status-low-stock"}`}>{item.quantity === 0 ? "Out of Stock" : "Low Stock"}</span>}{item.expiring && item.status !== "Near Expiration" && <span className="ad-badge ad-status-near-expiration">Near Expiration</span>}</td></tr>)}</tbody></table></div>{!data.medicines.length && <p className="ad-empty">No medicines in inventory.</p>}<p className="ad-note">Low-stock counts include out-of-stock items with valid reorder levels. Invalid stock or expiry information is marked Unknown.</p></section>
      </div>
    </>}
  </main>;
}
