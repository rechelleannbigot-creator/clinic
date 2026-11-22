import { useCallback, useEffect, useRef, useState } from "react";
import { requestPatientApi } from "../../services/userManagementService";

export function useAdminDashboard() {
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [updated, setUpdated] = useState("");
  const state = useRef({ active: false, inFlight: false });
  const refresh = useCallback(async () => {
    const current = state.current;
    if (current.inFlight) return;
    current.inFlight = true;
    try {
      const result = await requestPatientApi("/api/admin/dashboard");
      if (!result.stats || !["consultations", "medicines", "announcements", "activities", "notifications"].every((key) => Array.isArray(result[key]))) {
        throw new Error("The dashboard service returned an invalid response.");
      }
      if (current.active) { setData(result); setError(""); setUpdated(new Date().toISOString()); }
    } catch (loadError) {
      if (current.active) setError(loadError.message);
    } finally {
      current.inFlight = false;
      if (current.active) setLoading(false);
    }
  }, []);
  useEffect(() => {
    const current = { active: true, inFlight: false };
    state.current = current;
    Promise.resolve().then(() => { if (current.active) refresh(); });
    const timer = window.setInterval(() => { if (!document.hidden) refresh(); }, 60000);
    const onVisible = () => { if (!document.hidden) refresh(); };
    document.addEventListener("visibilitychange", onVisible);
    return () => { current.active = false; window.clearInterval(timer); document.removeEventListener("visibilitychange", onVisible); };
  }, [refresh]);
  return { data, setData, error, loading, updated, refresh };
}
