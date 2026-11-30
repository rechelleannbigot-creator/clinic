import { useCallback, useEffect, useState } from "react";
import { getMyConsultations } from "../services/clinicService";
import { getStudentMedicalProfile } from "../services/studentProfileService";

const REFRESH_MS = 30000;

// Loads only the signed-in student's own visits and medical profile, and keeps them fresh.
export function useStudentClinicData(uid) {
  const [state, setState] = useState({ visits: [], profile: null, loading: true, visitsError: "", profileError: "" });

  const load = useCallback(async () => {
    const [visits, profile] = await Promise.allSettled([getMyConsultations(), getStudentMedicalProfile(uid)]);
    setState((old) => ({
      loading: false,
      visits: visits.status === "fulfilled" ? visits.value : old.visits,
      visitsError: visits.status === "rejected" ? visits.reason?.message || "Unable to load your clinic visits." : "",
      profile: profile.status === "fulfilled" ? profile.value : old.profile,
      profileError: profile.status === "rejected" ? profile.reason?.message || "Unable to load your medical profile." : "",
    }));
  }, [uid]);

  useEffect(() => {
    if (!uid) return undefined;
    const first = setTimeout(load, 0);
    const timer = setInterval(load, REFRESH_MS);
    const onVisible = () => { if (document.visibilityState === "visible") load(); };
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      clearTimeout(first);
      clearInterval(timer);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [uid, load]);

  return { ...state, reload: load };
}
