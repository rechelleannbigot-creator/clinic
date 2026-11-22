import { useEffect, useState } from "react";
import { HeartPulse, Pencil, QrCode, Save, ShieldCheck, UserRound } from "lucide-react";
import { QRCodeCanvas } from "qrcode.react";
import { useAuth } from "../../context/AuthContext";
import { getStudentMedicalProfile, saveStudentMedicalProfile } from "../../services/studentProfileService";
import "../../styles/MedicalProfile.css";

const personalFields = [
  ["firstName", "First name", "text"], ["middleName", "Middle name", "text"],
  ["lastName", "Last name", "text"], ["birthDate", "Date of birth", "date"],
  ["gender", "Gender", "text"], ["phone", "Contact number", "tel"],
  ["course", "Course", "text"], ["yearLevel", "Year level", "text"],
  ["section", "Section", "text"], ["address", "Address", "text"],
];
const medicalFields = [
  ["bloodType", "Blood type", "select"], ["height", "Height (cm)", "number"], ["weight", "Weight (kg)", "number"],
  ["allergies", "Known allergies", "list"], ["conditions", "Existing medical conditions", "list"],
  ["medications", "Current medications", "list"], ["surgeries", "Previous surgeries", "list"],
];
const emergencyFields = [
  ["emergencyName", "Emergency contact person", "text"], ["emergencyPhone", "Emergency contact number", "tel"],
  ["emergencyRelationship", "Relationship", "text"],
];
const lists = ["allergies", "conditions", "medications", "surgeries"];

function makeDraft(profile) {
  const personal = Object.fromEntries(personalFields.map(([key]) => [key, profile[key] || ""]));
  const medical = Object.fromEntries([...medicalFields, ...emergencyFields].map(([key]) => {
    const value = profile.medical?.[key];
    return [key, lists.includes(key) ? (Array.isArray(value) ? value.join("\n") : value || "") : value || ""];
  }));
  return { ...personal, medical };
}

function ageOf(value) {
  if (!value) return "";
  const birth = new Date(`${value}T00:00:00`);
  if (Number.isNaN(birth.getTime())) return "";
  const today = new Date();
  const age = today.getFullYear() - birth.getFullYear() - (today.getMonth() < birth.getMonth() || (today.getMonth() === birth.getMonth() && today.getDate() < birth.getDate()) ? 1 : 0);
  return age >= 0 ? age : "";
}

function MedicalProfile() {
  const { user } = useAuth();
  const uid = user?.uid;
  const [profile, setProfile] = useState(null);
  const [draft, setDraft] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [retry, setRetry] = useState(0);
  const dirty = Boolean(draft && profile && JSON.stringify(draft) !== JSON.stringify(makeDraft(profile)));

  useEffect(() => {
    let active = true;
    if (!uid) return () => { active = false; };
    getStudentMedicalProfile(uid).then((data) => {
      if (active) { setProfile(data); setError(""); }
    }).catch((failure) => { if (active) setError(failure.message); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [uid, retry]);

  useEffect(() => {
    if (!dirty) return undefined;
    const warn = (event) => { event.preventDefault(); event.returnValue = ""; };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  const cancel = () => {
    if (dirty && !window.confirm("Discard your unsaved changes?")) return;
    setDraft(null);
    setError("");
  };
  const save = async (event) => {
    event.preventDefault();
    if (saving) return;
    setSaving(true);
    setError("");
    setNotice("");
    const medical = Object.fromEntries(Object.entries(draft.medical).map(([key, value]) => [key, lists.includes(key) ? value.split("\n").map((item) => item.trim()).filter(Boolean) : value]));
    try {
      await saveStudentMedicalProfile(uid, { ...draft, medical });
    } catch (failure) {
      setError(failure.message);
      setSaving(false);
      return;
    }
    try {
      const updated = await getStudentMedicalProfile(uid);
      setProfile(updated);
      setDraft(null);
      setNotice("Your medical profile was saved successfully.");
    } catch (failure) {
      setDraft(null);
      setProfile(null);
      setError(`Your changes were saved, but the updated profile could not be loaded: ${failure.message}`);
    } finally {
      setSaving(false);
    }
  };

  if (!uid) return <div className="smp-page" role="alert">Please sign in to view your medical profile.</div>;
  if (loading) return <div className="smp-page" role="status">Loading your medical profile...</div>;
  if (!profile) return <div className="smp-page" role="alert">{error || "Unable to load your medical profile."} <button type="button" onClick={() => { setLoading(true); setRetry((n) => n + 1); }}>Retry</button></div>;

  const data = draft || makeDraft(profile);
  const completionFields = ["bloodType", "height", "weight", ...lists, ...emergencyFields.map(([key]) => key)];
  const completed = completionFields.filter((key) => String(data.medical[key]).trim()).length;
  const percentage = Math.round(completed / completionFields.length * 100);
  const field = ([key, label, type], medical = false) => {
    const value = medical ? data.medical[key] : data[key];
    const onChange = (event) => {
      const next = event.target.value;
      setDraft((old) => medical ? { ...old, medical: { ...old.medical, [key]: next } } : { ...old, [key]: next });
    };
    return <label className={`smp-field ${type === "list" ? "smp-wide" : ""}`} key={key}>
      <span>{label}{["firstName", "lastName"].includes(key) && " *"}</span>
      {type === "list" ? <textarea value={value} onChange={onChange} disabled={!draft || saving} placeholder="One entry per line; enter None if applicable" maxLength={6000} rows={3} />
        : type === "select" ? <select value={value} onChange={onChange} disabled={!draft || saving}><option value="">Not provided</option>{["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-", "Unknown"].map((item) => <option key={item}>{item}</option>)}</select>
          : <input type={type} value={value} onChange={onChange} disabled={!draft || saving} required={["firstName", "lastName"].includes(key)} maxLength={key === "address" ? 300 : 100} min={type === "number" ? "0.01" : undefined} max={type === "number" ? "999" : type === "date" ? new Date().toISOString().slice(0, 10) : undefined} step={type === "number" ? "0.01" : undefined} placeholder={type === "tel" ? "e.g. 09123456789" : ""} />}
      {medical && !String(value).trim() && <small>Not provided</small>}
    </label>;
  };

  return <div className="smp-page">
    <header className="smp-heading"><div><h1>My Medical Profile</h1><p><ShieldCheck size={16} /> Personal medical information</p></div>
      {!draft && <button className="smp-primary" type="button" onClick={() => { setDraft(makeDraft(profile)); setNotice(""); setError(""); }}><Pencil size={17} /> Edit Profile</button>}
    </header>
    {notice && <p className="smp-notice success" role="status">{notice}</p>}
    {error && <p className="smp-notice error" role="alert">{error}</p>}
    <div className="smp-notice">Please keep your information accurate and up to date. Enter “None” for medical history where applicable.</div>
    <section className="smp-card smp-summary">
      {profile.photoURL ? <img className="smp-avatar" src={profile.photoURL} alt="" /> : <div className="smp-avatar"><UserRound size={32} /></div>}
      <div><h2>{[profile.firstName, profile.middleName, profile.lastName].filter(Boolean).join(" ") || "Student"}</h2><p>Student ID: {profile.studentId || "Not provided"}</p><p>Last updated: {profile.updatedAt ? new Date(profile.updatedAt).toLocaleString() : "Not yet updated"}</p></div>
      <div className="smp-completion"><strong>{percentage}% medical profile complete</strong><progress max="100" value={percentage} /><small>Complete the highlighted fields, including “None” where applicable.</small></div>
    </section>
    <form onSubmit={save}>
      <section className="smp-card"><h2><UserRound size={21} /> Personal Information</h2><div className="smp-grid">
        <label className="smp-field"><span>Student ID</span><input value={profile.studentId || "Not provided"} readOnly /></label>
        {personalFields.map((item) => field(item))}
        <label className="smp-field"><span>Age</span><input value={ageOf(data.birthDate)} readOnly placeholder="Calculated from date of birth" /></label>
        <label className="smp-field"><span>Email address</span><input value={profile.email} readOnly /><small>Contact the clinic to change your account email.</small></label>
      </div></section>
      <section className="smp-card"><h2><HeartPulse size={21} /> Medical Information</h2><p>For lists, enter one item per line.</p><div className="smp-grid">{medicalFields.map((item) => field(item, true))}</div></section>
      <section className="smp-card"><h2><HeartPulse size={21} /> Emergency Contact</h2><div className="smp-grid">{emergencyFields.map((item) => field(item, true))}</div></section>
      <section className="smp-card"><h2><QrCode size={21} /> Identification QR Code</h2><p>This code contains only your patient ID. Clinic staff must sign in to access your record.</p><QRCodeCanvas value={profile.patientId} size={150} level="H" includeMargin /><p>Patient ID: {profile.patientId}</p></section>
      {draft && <div className="smp-actions"><button type="button" disabled={saving} onClick={cancel}>Cancel</button><button type="submit" className="smp-primary" disabled={saving}><Save size={17} />{saving ? "Saving..." : "Save Changes"}</button></div>}
    </form>
  </div>;
}

export default MedicalProfile;
