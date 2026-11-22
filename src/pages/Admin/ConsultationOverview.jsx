import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { Eye, X } from "lucide-react";

export default function ConsultationOverview({ records, compact = false }) {
  const [search, setSearch] = useState("");
  const [date, setDate] = useState("");
  const [status, setStatus] = useState("");
  const [selected, setSelected] = useState(null);
  const [page, setPage] = useState(1);
  const statuses = [...new Set(records.map((item) => item.status || "Not tracked"))].sort();
  const filtered = useMemo(() => records.filter((item) =>
    [item.id, item.patientName, item.studentId, item.staff, item.type].some((value) => String(value || "").toLowerCase().includes(search.trim().toLowerCase())) &&
    (!date || item.date === date) && (!status || (item.status || "Not tracked") === status)), [records, search, date, status]);
  const pages = Math.max(1, Math.ceil(filtered.length / 10));
  const currentPage = Math.min(page, pages);
  return <>
    <div className="ad-panel-heading"><div><h2>{compact ? "Recent consultations" : "Consultations"}</h2><p>Recorded visits; scheduling status is not tracked unless present in the record.</p></div>{compact && <Link to="/admin/consultations">View all</Link>}</div>
    <div className="ad-filters">
      <label>Search<input value={search} onChange={(event) => { setSearch(event.target.value); setPage(1); }} placeholder="Name, ID, type or staff" /></label>
      <label>Date<input type="date" value={date} onChange={(event) => { setDate(event.target.value); setPage(1); }} /></label>
      <label>Status<select value={status} onChange={(event) => { setStatus(event.target.value); setPage(1); }}><option value="">All statuses</option>{statuses.map((value) => <option key={value}>{value}</option>)}</select></label>
    </div>
    <div className="ad-table-wrap"><table><thead><tr><th>Consultation ID</th><th>Student</th><th>Student ID</th><th>Date</th><th>Type</th><th>Clinic staff</th><th>Status</th><th>Details</th></tr></thead><tbody>
      {filtered.slice((currentPage - 1) * 10, currentPage * 10).map((item) => <tr key={item.id}><td>{item.id}</td><td>{item.patientName || "Not available"}</td><td>{item.studentId || "Not recorded"}</td><td>{item.date || "Not recorded"}</td><td>{item.type || "Not recorded"}</td><td>{item.staff || "Not recorded"}</td><td><span className="ad-badge">{item.status || "Not tracked"}</span></td><td><button type="button" className="ad-link-button" onClick={() => setSelected(item)} aria-label={`View ${item.id}`}><Eye size={16} /> View</button></td></tr>)}
    </tbody></table></div>
    {!filtered.length && <p className="ad-empty">No consultations match these filters.</p>}
    {pages > 1 && <div className="ad-pagination"><button type="button" disabled={currentPage === 1} onClick={() => setPage(currentPage - 1)}>Previous</button><span>Page {currentPage} of {pages}</span><button type="button" disabled={currentPage === pages} onClick={() => setPage(currentPage + 1)}>Next</button></div>}
    {selected && <div className="ad-modal-overlay" onClick={() => setSelected(null)}><div className="ad-modal" role="dialog" aria-modal="true" aria-labelledby="ad-detail-title" onClick={(event) => event.stopPropagation()}><div className="ad-panel-heading"><h2 id="ad-detail-title">Consultation details</h2><button type="button" onClick={() => setSelected(null)} aria-label="Close details"><X size={20} /></button></div><dl><dt>Consultation ID</dt><dd>{selected.id}</dd><dt>Student</dt><dd>{selected.patientName || "Not available"}</dd><dt>Student ID</dt><dd>{selected.studentId || "Not recorded"}</dd><dt>Date</dt><dd>{selected.date || "Not recorded"}</dd><dt>Type</dt><dd>{selected.type || "Not recorded"}</dd><dt>Clinic staff</dt><dd>{selected.staff || "Not recorded"}</dd><dt>Status</dt><dd>{selected.status || "Not tracked"}</dd></dl>{selected.patientId && <Link className="ad-button" to={`/admin/medical-records?patientId=${encodeURIComponent(selected.patientId)}`}>Open medical record</Link>}</div></div>}
  </>;
}
