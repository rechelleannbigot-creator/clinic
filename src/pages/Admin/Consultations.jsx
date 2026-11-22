import { Link } from "react-router-dom";
import ConsultationOverview from "./ConsultationOverview";
import { useAdminDashboard } from "./useAdminDashboard";
import "./AdminDashboard.css";

export default function Consultations() {
  const { data, loading, error, refresh } = useAdminDashboard();
  return <main className="ad-dashboard"><div className="ad-panel-heading"><div><p className="ad-eyebrow">CLINIC DATA</p><h1>Consultations</h1><p>Browse recorded clinic visits.</p></div><Link to="/admin">Dashboard</Link></div>{loading && <p role="status">Loading consultations...</p>}{error && <p role="alert" className="ad-error">Could not refresh consultations: {error} {data && "Displayed data may be out of date."} <button type="button" onClick={refresh}>Try again</button></p>}{data && <section className="ad-panel"><ConsultationOverview records={data.consultations} /></section>}</main>;
}
