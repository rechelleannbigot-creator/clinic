import { Link } from "react-router-dom";
import {
  AlertCircle,
  Bell,
  CalendarDays,
  ClipboardList,
  FileText,
  Hospital,
  Loader2,
  QrCode,
  UserRound,
} from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import { notificationDate, useNotifications } from "../../hooks/useNotifications";
import { useStudentClinicData } from "../../hooks/useStudentClinicData";
import QRCodeCard from "../../components/student/QRCodeCard";
import SectionCard from "../../components/student/SectionCard";
import StatCard from "../../components/student/StatCard";
import "../../styles/StudentDashboard.css";

const NONE = "Not provided";
const joinList = (list) => (Array.isArray(list) && list.length ? list.join(", ") : "None reported");

const formatDate = (value) => {
  const date = new Date(/^\d{4}-\d{2}-\d{2}$/.test(value) ? `${value}T00:00:00` : value);
  return Number.isNaN(date.getTime())
    ? NONE
    : date.toLocaleDateString("en-US", { month: "short", day: "2-digit", year: "numeric" });
};

const formatDateTime = (date) =>
  date
    ? `${date.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })} · ${date.toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit" })}`
    : "Date unavailable";

function StudentDashboard() {
  const { user } = useAuth();
  const uid = user?.uid;
  const { visits: records, profile, loading, visitsError, profileError, reload } = useStudentClinicData(uid);
  const { notifications, loading: notificationsLoading, error: notificationsError } = useNotifications(uid);

  const visits = [...records].sort((a, b) =>
    `${b.consultationDate || ""}${b.createdAt || ""}`.localeCompare(`${a.consultationDate || ""}${a.createdAt || ""}`)
  );
  const recentVisits = visits.slice(0, 5);
  const lastVisit = visits.find((visit) => visit.consultationDate)?.consultationDate;
  const medicalRecords = visits.filter((visit) => visit.diagnosis).length;
  const unread = notifications.filter((item) => !item.isRead);

  const fullName =
    [profile?.firstName, profile?.middleName, profile?.lastName].filter(Boolean).join(" ") ||
    [user?.firstName, user?.lastName].filter(Boolean).join(" ") ||
    user?.name ||
    "Student";
  const medical = profile?.medical;
  const emergency = medical
    ? [medical.emergencyName, medical.emergencyRelationship && `(${medical.emergencyRelationship})`, medical.emergencyPhone].filter(Boolean).join(" ")
    : "";

  if (!uid) return <div className="sdash" role="alert">Please sign in to view your dashboard.</div>;

  return (
    <div className="sdash">
      <header className="sdash-header">
        <h1>Student Dashboard</h1>
        <p className="sdash-welcome">Welcome back, {fullName}!</p>
        <p>Here's an overview of your clinic information and health records.</p>
      </header>

      {(visitsError || profileError) && (
        <div className="sdash-alert" role="alert">
          <AlertCircle size={19} aria-hidden="true" />
          <span>{visitsError || profileError}</span>
          <button type="button" onClick={reload}>Retry</button>
        </div>
      )}

      <div className="sdash-stats">
        <StatCard icon={Hospital} label="Total Clinic Visits" value={loading ? "…" : visits.length} hint="All recorded visits" />
        <StatCard icon={CalendarDays} label="Last Clinic Visit" value={loading ? "…" : lastVisit ? formatDate(lastVisit) : "No visits yet"} hint="Most recent consultation" />
        <StatCard icon={FileText} label="Medical Records" value={loading ? "…" : medicalRecords} hint="Visits with a recorded diagnosis" />
        <StatCard icon={Bell} label="Unread Notifications" value={notificationsLoading ? "…" : unread.length} hint="Waiting for you" />
      </div>

      <SectionCard
        title="Recent Clinic Visits"
        icon={ClipboardList}
        action={<Link className="sdash-button sdash-button-outline" to="/student/history">View All</Link>}
      >
        {loading ? (
          <div className="sdash-state" role="status"><Loader2 size={30} className="sdash-spin" aria-hidden="true" /><p>Loading your clinic visits…</p></div>
        ) : recentVisits.length === 0 ? (
          <div className="sdash-state">
            <ClipboardList size={36} aria-hidden="true" />
            <h3>No clinic visits recorded</h3>
            <p>Your clinic visits will appear here after your first consultation.</p>
          </div>
        ) : (
          <div className="sdash-table-wrap">
            <table className="sdash-table">
              <thead>
                <tr><th>Visit ID</th><th>Date</th><th>Symptoms</th><th>Diagnosis</th><th>Treatment</th><th>Clinic Staff</th></tr>
              </thead>
              <tbody>
                {recentVisits.map((visit) => (
                  <tr key={visit.consultationId}>
                    <td data-label="Visit ID">{visit.consultationId}</td>
                    <td data-label="Date">{formatDate(visit.consultationDate)}</td>
                    <td data-label="Symptoms">{visit.symptoms || NONE}</td>
                    <td data-label="Diagnosis">{visit.diagnosis || NONE}</td>
                    <td data-label="Treatment">{visit.treatment || NONE}</td>
                    <td data-label="Clinic Staff">{visit.clinicStaff || NONE}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </SectionCard>

      <div className="sdash-two">
        <SectionCard
          title="My Medical Information"
          icon={UserRound}
          action={<Link className="sdash-button sdash-button-outline" to="/student/medical-profile">View Medical Profile</Link>}
        >
          {loading ? (
            <div className="sdash-state" role="status"><Loader2 size={30} className="sdash-spin" aria-hidden="true" /><p>Loading your medical information…</p></div>
          ) : !medical ? (
            <div className="sdash-state">
              <UserRound size={36} aria-hidden="true" />
              <h3>Medical information unavailable</h3>
              <p>{profileError || "Your medical profile could not be loaded."}</p>
            </div>
          ) : (
            <dl className="sdash-info">
              <div><dt>Blood Type</dt><dd>{medical.bloodType || NONE}</dd></div>
              <div><dt>Allergies</dt><dd>{joinList(medical.allergies)}</dd></div>
              <div><dt>Existing Medical Conditions</dt><dd>{joinList(medical.conditions)}</dd></div>
              <div><dt>Emergency Contact</dt><dd>{emergency || NONE}</dd></div>
            </dl>
          )}
        </SectionCard>

        <SectionCard
          title="My QR Code"
          icon={QrCode}
          action={<Link className="sdash-button sdash-button-outline" to="/student/qr-code">Open</Link>}
        >
          <QRCodeCard patientId={profile?.patientId} studentId={profile?.studentId} name={fullName === "Student" ? "" : fullName} loading={loading} error={profileError} />
        </SectionCard>
      </div>

      <SectionCard
        title="Recent Notifications"
        icon={Bell}
        action={<Link className="sdash-button sdash-button-outline" to="/student/notifications">View All Notifications</Link>}
      >
        {notificationsError ? (
          <div className="sdash-state" role="alert"><AlertCircle size={34} aria-hidden="true" /><p>{notificationsError}</p></div>
        ) : notificationsLoading ? (
          <div className="sdash-state" role="status"><Loader2 size={30} className="sdash-spin" aria-hidden="true" /><p>Loading notifications…</p></div>
        ) : notifications.length === 0 ? (
          <div className="sdash-state">
            <Bell size={36} aria-hidden="true" />
            <h3>No notifications yet</h3>
            <p>Announcements and clinic updates will appear here.</p>
          </div>
        ) : (
          <ul className="sdash-notifications">
            {notifications.slice(0, 4).map((item) => (
              <li key={item.id} className={item.isRead ? "read" : "unread"}>
                <div className="sdash-icon" aria-hidden="true"><Bell size={18} /></div>
                <div>
                  <strong>{item.title}</strong>
                  <p>{item.message}</p>
                  <small>{formatDateTime(notificationDate(item))}</small>
                </div>
                <span className="sdash-badge">{item.isRead ? "Read" : "Unread"}</span>
              </li>
            ))}
          </ul>
        )}
      </SectionCard>
    </div>
  );
}

export default StudentDashboard;
