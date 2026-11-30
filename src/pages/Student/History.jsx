import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Search,
  CalendarDays,
  UserRound,
  FileText,
  Eye,
  X,
  Activity,
  Pill,
  ClipboardList,
  ClipboardX,
  Clock,
  CheckCircle,
  Printer,
  RotateCcw,
  AlertCircle,
  ChevronLeft,
  ChevronRight,
  Stethoscope,
  Loader2,
} from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import { getMyConsultations } from "../../services/clinicService";
import { getStudentProfile } from "../../services/studentProfileService";
import "../../styles/History.css";

const PAGE_SIZE = 10;
const REFRESH_MS = 30000;
const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const NONE = "Not recorded";

const formatDate = (date) => {
  const parsed = new Date(`${date}T00:00:00`);
  return Number.isNaN(parsed.getTime())
    ? NONE
    : parsed.toLocaleDateString("en-US", { month: "short", day: "2-digit", year: "numeric" });
};

const formatTime = (iso) => {
  const parsed = new Date(iso);
  return Number.isNaN(parsed.getTime())
    ? NONE
    : parsed.toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit" });
};

const escapeHtml = (value) =>
  String(value ?? "").replace(/[&<>"']/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char]);

function toVisit(record) {
  return {
    id: record.consultationId,
    patientName: record.patientName || "",
    date: record.consultationDate || "",
    createdAt: record.createdAt || "",
    time: formatTime(record.createdAt),
    type: record.consultationType || "",
    symptoms: record.symptoms || NONE,
    diagnosis: record.diagnosis || NONE,
    treatment: record.treatment || NONE,
    medicine: record.medicine || "",
    dosage: record.dosage || "",
    quantity: Number.isFinite(record.quantity) ? record.quantity : null,
    instructions: record.instructions || "",
    staff: record.clinicStaff || NONE,
    status: record.status === "Pending" ? "Pending" : "Completed",
    notes: record.notes || "",
  };
}

const medicineText = (visit) => visit.medicine || "No medicine given";
const dosageText = (visit) =>
  visit.medicine
    ? [visit.dosage, visit.quantity != null ? `Quantity: ${visit.quantity}` : ""].filter(Boolean).join(" • ") || NONE
    : "Not applicable";

function printVisits(visits, student) {
  const rows = visits.map((visit) => `
    <tr>
      <td>${escapeHtml(visit.id)}</td>
      <td>${escapeHtml(formatDate(visit.date))}<br>${escapeHtml(visit.time)}</td>
      <td>${escapeHtml(visit.symptoms)}</td>
      <td>${escapeHtml(visit.diagnosis)}</td>
      <td>${escapeHtml(visit.treatment)}</td>
      <td>${escapeHtml(medicineText(visit))}<br>${escapeHtml(dosageText(visit))}</td>
      <td>${escapeHtml(visit.staff)}</td>
      <td>${escapeHtml(visit.status)}</td>
    </tr>`).join("");
  const html = `<!doctype html><html><head><meta charset="utf-8"><title>Visit History</title>
    <style>
      body{font-family:Arial,sans-serif;color:#1e293b;margin:28px;font-size:12px}
      h1{color:#173b63;margin:0 0 4px;font-size:22px}
      .college{color:#1677c8;font-weight:700;margin-bottom:14px}
      .meta{margin:12px 0 18px;line-height:1.7}
      table{width:100%;border-collapse:collapse}
      th{background:#173b63;color:#fff;text-align:left;padding:8px;font-size:11px}
      td{border-bottom:1px solid #dbe4ee;padding:8px;vertical-align:top}
      tr{page-break-inside:avoid}
      .foot{margin-top:20px;color:#64748b;font-size:11px}
    </style></head><body>
    <div class="college">La Consolacion College of Isabela - School Clinic</div>
    <h1>Visit History</h1>
    <div class="meta">
      <div><strong>Student:</strong> ${escapeHtml(student.name || NONE)}</div>
      <div><strong>Student ID:</strong> ${escapeHtml(student.studentId || NONE)}</div>
      <div><strong>Total records:</strong> ${visits.length}</div>
      <div><strong>Printed on:</strong> ${escapeHtml(new Date().toLocaleString("en-US"))}</div>
    </div>
    <table><thead><tr><th>Visit ID</th><th>Date / Time</th><th>Symptoms</th><th>Diagnosis</th><th>Treatment</th><th>Medicine</th><th>Attending Staff</th><th>Status</th></tr></thead>
    <tbody>${rows}</tbody></table>
    <div class="foot">Confidential medical information. For the named student only.</div>
    </body></html>`;

  const frame = document.createElement("iframe");
  frame.setAttribute("aria-hidden", "true");
  Object.assign(frame.style, { position: "fixed", right: "0", bottom: "0", width: "0", height: "0", border: "0" });
  frame.srcdoc = html;
  frame.onload = () => {
    frame.contentWindow.focus();
    frame.contentWindow.print();
    setTimeout(() => frame.remove(), 1000);
  };
  document.body.appendChild(frame);
}

const emptyFilters = { search: "", from: "", to: "", month: "", year: "", status: "" };

function History() {
  const { user } = useAuth();
  const uid = user?.uid;

  const [visits, setVisits] = useState([]);
  const [student, setStudent] = useState({ name: "", studentId: "" });
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [filters, setFilters] = useState(emptyFilters);
  const [page, setPage] = useState(1);
  const [selectedVisit, setSelectedVisit] = useState(null);

  const loadVisits = useCallback(async () => {
    try {
      const records = await getMyConsultations();
      setVisits(records.map(toVisit).sort((a, b) => `${b.date}${b.createdAt}`.localeCompare(`${a.date}${a.createdAt}`)));
      setLoadError("");
    } catch (error) {
      setLoadError(error.message || "Unable to load your visit history. Please try again.");
    } finally {
      setLoading(false);
    }
  }, []);

  // Initial load plus periodic and on-focus refresh so new consultations appear automatically.
  useEffect(() => {
    if (!uid) return undefined;
    const first = setTimeout(loadVisits, 0);
    const timer = setInterval(loadVisits, REFRESH_MS);
    const onVisible = () => { if (document.visibilityState === "visible") loadVisits(); };
    document.addEventListener("visibilitychange", onVisible);
    window.addEventListener("focus", onVisible);
    return () => {
      clearTimeout(first);
      clearInterval(timer);
      document.removeEventListener("visibilitychange", onVisible);
      window.removeEventListener("focus", onVisible);
    };
  }, [uid, loadVisits]);

  useEffect(() => {
    if (!uid) return undefined;
    let active = true;
    getStudentProfile(uid).then((profile) => {
      if (!active) return;
      setStudent({
        name: [profile.firstName, profile.middleName, profile.lastName].filter(Boolean).join(" ") || profile.name || profile.fullName || "",
        studentId: profile.studentId || profile.studentNumber || "",
      });
    }).catch(() => {});
    return () => { active = false; };
  }, [uid]);

  useEffect(() => {
    if (!selectedVisit) return undefined;
    const onKey = (event) => { if (event.key === "Escape") setSelectedVisit(null); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [selectedVisit]);

  const studentName = student.name || visits.find((visit) => visit.patientName)?.patientName || "";

  const years = useMemo(
    () => [...new Set(visits.map((visit) => visit.date.slice(0, 4)).filter(Boolean))].sort().reverse(),
    [visits]
  );

  const filtered = useMemo(() => {
    const term = filters.search.trim().toLowerCase();
    return visits.filter((visit) => {
      if (term && ![visit.id, visit.symptoms, visit.diagnosis].join(" ").toLowerCase().includes(term)) return false;
      if (filters.from && visit.date < filters.from) return false;
      if (filters.to && visit.date > filters.to) return false;
      if (filters.month && visit.date.slice(5, 7) !== filters.month) return false;
      if (filters.year && visit.date.slice(0, 4) !== filters.year) return false;
      if (filters.status && visit.status !== filters.status) return false;
      return true;
    });
  }, [visits, filters]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const pageItems = filtered.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);

  const today = new Date();
  const monthKey = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}`;
  const thisMonth = visits.filter((visit) => visit.date.startsWith(monthKey)).length;
  const lastVisit = visits.find((visit) => visit.date)?.date;

  const setFilter = (key) => (event) => {
    setFilters((old) => ({ ...old, [key]: event.target.value }));
    setPage(1);
  };
  const clearFilters = () => { setFilters(emptyFilters); setPage(1); };
  const hasFilters = Object.values(filters).some(Boolean);
  const printTarget = hasFilters ? filtered : visits;

  const summary = [
    { label: "Total Clinic Visits", value: visits.length, icon: Stethoscope, tone: "blue" },
    { label: "This Month", value: thisMonth, icon: CalendarDays, tone: "green" },
    { label: "Last Visit", value: lastVisit ? formatDate(lastVisit) : "No visits yet", icon: Clock, tone: "purple", small: true },
  ];

  return (
    <div className="history-page">
      <div className="history-header">
        <div>
          <h1>Visit History</h1>
          <p>View and monitor your previous visits to the school clinic.</p>
          {(studentName || student.studentId) && (
            <div className="history-student">
              <span><UserRound size={15} /> {studentName || NONE}</span>
              <span><FileText size={15} /> Student ID: {student.studentId || NONE}</span>
            </div>
          )}
        </div>
        <div className="history-header-actions">
          <button
            type="button"
            className="history-print-button"
            disabled={printTarget.length === 0}
            onClick={() => printVisits(printTarget, { name: studentName, studentId: student.studentId })}
          >
            <Printer size={17} /> Print Visit History
          </button>
          <div className="history-header-icon"><CalendarDays size={27} /></div>
        </div>
      </div>

      {loadError && (
        <div className="history-error" role="alert">
          <AlertCircle size={19} />
          <span>{loadError}</span>
          <button type="button" onClick={loadVisits}>Retry</button>
        </div>
      )}

      <div className="history-summary">
        {summary.map(({ label, value, icon: Icon, tone, small }) => (
          <div className="history-summary-card" key={label}>
            <div className={`history-summary-icon ${tone}`}><Icon size={23} /></div>
            <div>
              <span>{label}</span>
              <h2 className={small ? "history-summary-small" : ""}>{loading ? "…" : value}</h2>
            </div>
          </div>
        ))}
      </div>

      <div className="history-filter-card">
        <div className="history-search-box">
          <Search size={19} />
          <input
            type="text"
            placeholder="Search by Visit ID, symptoms, or diagnosis..."
            value={filters.search}
            onChange={setFilter("search")}
            aria-label="Search visit history"
          />
        </div>
        <div className="history-filters">
          <label>From
            <input type="date" value={filters.from} max={filters.to || undefined} onChange={setFilter("from")} />
          </label>
          <label>To
            <input type="date" value={filters.to} min={filters.from || undefined} onChange={setFilter("to")} />
          </label>
          <label>Month
            <select value={filters.month} onChange={setFilter("month")}>
              <option value="">All months</option>
              {MONTHS.map((name, index) => (
                <option key={name} value={String(index + 1).padStart(2, "0")}>{name}</option>
              ))}
            </select>
          </label>
          <label>Year
            <select value={filters.year} onChange={setFilter("year")}>
              <option value="">All years</option>
              {years.map((year) => <option key={year} value={year}>{year}</option>)}
            </select>
          </label>
          <label>Status
            <select value={filters.status} onChange={setFilter("status")}>
              <option value="">All statuses</option>
              <option value="Completed">Completed</option>
              <option value="Pending">Pending</option>
            </select>
          </label>
          <button type="button" className="history-clear-button" onClick={clearFilters} disabled={!hasFilters}>
            <RotateCcw size={15} /> Clear Filters
          </button>
        </div>
      </div>

      <div className="history-table-card">
        <div className="history-table-heading">
          <div>
            <h2><CalendarDays size={19} /> Clinic Visit Records</h2>
            <p>Your recorded clinic visits, most recent first.</p>
          </div>
          <span className="history-count">
            {filtered.length} {filtered.length === 1 ? "Record" : "Records"}
          </span>
        </div>

        {loading ? (
          <div className="history-empty" role="status">
            <Loader2 size={34} className="history-spin" />
            <h3>Loading your visit history…</h3>
          </div>
        ) : visits.length === 0 ? (
          !loadError && (
            <div className="history-empty">
              <ClipboardX size={42} />
              <h3>No Visit History Found</h3>
              <p>You haven't visited the school clinic yet. Your clinic visit records will appear here once you have a consultation.</p>
            </div>
          )
        ) : filtered.length === 0 ? (
          <div className="history-empty">
            <Search size={38} />
            <h3>No matching records</h3>
            <p>No visits match your search or filters. Try adjusting them or clear all filters.</p>
          </div>
        ) : (
          <>
            <div className="history-table-wrapper">
              <table className="history-table">
                <thead>
                  <tr>
                    <th>Visit ID</th>
                    <th>Visit Date</th>
                    <th>Time</th>
                    <th>Symptoms</th>
                    <th>Diagnosis</th>
                    <th>Treatment</th>
                    <th>Attending Staff</th>
                    <th>Status</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {pageItems.map((visit) => (
                    <tr key={visit.id}>
                      <td><span className="history-record-id">{visit.id}</span></td>
                      <td>
                        <div className="history-date-cell"><CalendarDays size={16} />{formatDate(visit.date)}</div>
                      </td>
                      <td>{visit.time}</td>
                      <td>{visit.symptoms}</td>
                      <td>{visit.diagnosis}</td>
                      <td>{visit.treatment}</td>
                      <td>{visit.staff}</td>
                      <td>
                        <span className={`history-status ${visit.status === "Completed" ? "completed" : "pending"}`}>
                          {visit.status}
                        </span>
                      </td>
                      <td>
                        <button type="button" className="history-view-button" onClick={() => setSelectedVisit(visit)}>
                          <Eye size={16} /> View Details
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {totalPages > 1 && (
              <div className="history-pagination">
                <span>Page {currentPage} of {totalPages}</span>
                <div>
                  <button type="button" disabled={currentPage === 1} onClick={() => setPage(currentPage - 1)}>
                    <ChevronLeft size={17} /> Previous
                  </button>
                  <button type="button" disabled={currentPage === totalPages} onClick={() => setPage(currentPage + 1)}>
                    Next <ChevronRight size={17} />
                  </button>
                </div>
              </div>
            )}
          </>
        )}
      </div>

      {selectedVisit && (
        <div className="history-modal-overlay" onClick={() => setSelectedVisit(null)}>
          <div
            className="history-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="history-modal-title"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="history-modal-header">
              <div>
                <span className="history-modal-label">CLINIC VISIT RECORD</span>
                <h2 id="history-modal-title">Visit Details</h2>
                <p>{selectedVisit.id}</p>
              </div>
              <button type="button" className="history-modal-close" onClick={() => setSelectedVisit(null)} aria-label="Close visit details">
                <X size={21} />
              </button>
            </div>

            <div className="history-modal-body">
              <div className="history-detail-highlight">
                <div className="history-detail-icon"><ClipboardList size={24} /></div>
                <div>
                  <span>Consultation Type</span>
                  <strong>{selectedVisit.type || NONE}</strong>
                </div>
                <span className={`history-status ${selectedVisit.status === "Completed" ? "completed" : "pending"}`}>
                  {selectedVisit.status}
                </span>
              </div>

              <div className="history-detail-grid">
                {[
                  [UserRound, "Student Name", studentName || selectedVisit.patientName || NONE],
                  [FileText, "Student ID", student.studentId || NONE],
                  [CalendarDays, "Visit Date and Time", `${formatDate(selectedVisit.date)} at ${selectedVisit.time}`],
                  [Activity, "Symptoms", selectedVisit.symptoms],
                  [FileText, "Diagnosis", selectedVisit.diagnosis],
                  [ClipboardList, "Treatment / First Aid", selectedVisit.treatment],
                  [Pill, "Medicine Given", medicineText(selectedVisit)],
                  [FileText, "Dosage and Quantity", dosageText(selectedVisit)],
                  [ClipboardList, "Instructions / Recommendations", selectedVisit.instructions || "None provided"],
                  [UserRound, "Attending Clinic Staff", selectedVisit.staff],
                  [CheckCircle, "Visit Status", selectedVisit.status],
                ].map(([Icon, label, value]) => (
                  <div className="history-detail-item" key={label}>
                    <span><Icon size={15} /> {label}</span>
                    <strong>{value}</strong>
                  </div>
                ))}
              </div>

              <div className="history-notes">
                <h3>Additional Notes</h3>
                <p>{selectedVisit.notes || "No additional notes recorded."}</p>
              </div>
            </div>

            <div className="history-modal-footer">
              <button type="button" className="history-close-button" onClick={() => setSelectedVisit(null)}>Close</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default History;
