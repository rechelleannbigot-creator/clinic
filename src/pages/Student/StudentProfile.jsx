import { useEffect, useState } from "react";
import { AlertCircle, CheckCircle, Eye, EyeOff, GraduationCap, LockKeyhole, Pencil, Save, UserRound, X } from "lucide-react";
import { updateProfile } from "firebase/auth";
import { useAuth } from "../../context/AuthContext";
import { changePassword } from "../../services/authService";
import { auth } from "../../services/firebase";
import { getStudentProfile, saveStudentProfile } from "../../services/studentProfileService";
import { studentPasswordError, validateStudentPassword } from "./studentPassword";
import "../../styles/StudentProfile.css";

const emptyPasswords = { current: "", next: "", confirm: "" };
const editable = ["firstName", "middleName", "lastName", "birthDate", "phone", "address"];
const display = (value) => value === 0 ? "0" : value || "Not provided";

function ageOf(birthDate, fallback) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(birthDate || "")) return fallback;
  const birth = new Date(`${birthDate}T00:00:00`);
  if (Number.isNaN(birth.getTime())) return fallback;
  const now = new Date();
  const age = now.getFullYear() - birth.getFullYear() -
    (now.getMonth() < birth.getMonth() || (now.getMonth() === birth.getMonth() && now.getDate() < birth.getDate()) ? 1 : 0);
  return age >= 0 ? age : fallback;
}

function StudentProfile() {
  const { user } = useAuth();
  const uid = user?.uid;
  const [profile, setProfile] = useState(null);
  const [draft, setDraft] = useState({});
  const [editing, setEditing] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [retry, setRetry] = useState(0);
  const [saving, setSaving] = useState(false);
  const [changing, setChanging] = useState(false);
  const [passwords, setPasswords] = useState(emptyPasswords);
  const [visible, setVisible] = useState({});
  const [notice, setNotice] = useState(null);

  useEffect(() => {
    let active = true;
    if (!uid) return () => { active = false; };
    getStudentProfile(uid).then((data) => {
      if (active) setProfile(data);
    }).catch((error) => {
      if (active) setLoadError(error.message);
    }).finally(() => {
      if (active) setLoading(false);
    });
    return () => { active = false; };
  }, [uid, retry]);

  const beginEdit = () => {
    const [first = "", ...last] = (profile.name || profile.fullName || "").trim().split(/\s+/);
    setDraft(Object.fromEntries(editable.map((key) => [key, profile[key] || (key === "phone" ? profile.contact || profile.cellphone : key === "birthDate" ? profile.dateOfBirth : key === "firstName" ? first : key === "lastName" ? last.join(" ") : "") || ""])));
    setNotice(null);
    setEditing(true);
  };
  const save = async (event) => {
    event.preventDefault();
    if (saving) return;
    setSaving(true);
    setNotice(null);
    try {
      const saved = await saveStudentProfile(uid, draft);
      setProfile(saved);
      setEditing(false);
      try {
        if (!auth.currentUser || auth.currentUser.uid !== uid) throw new Error("Session changed");
        await updateProfile(auth.currentUser, { displayName: [saved.firstName, saved.middleName, saved.lastName].filter(Boolean).join(" ") });
        setNotice({ type: "success", text: "Profile updated successfully." });
      } catch {
        setNotice({ type: "error", text: "Your profile was saved, but your account display name could not be updated. Please sign in again and retry." });
      }
    } catch (error) {
      setNotice({ type: "error", text: error.message });
    } finally {
      setSaving(false);
    }
  };
  const cancelPassword = () => {
    setPasswords(emptyPasswords);
    setVisible({});
    setNotice(null);
  };
  const submitPassword = async (event) => {
    event.preventDefault();
    if (changing) return;
    const validation = validateStudentPassword(passwords);
    if (validation) {
      setNotice({ type: "error", text: validation });
      return;
    }
    setChanging(true);
    setNotice(null);
    try {
      await changePassword(passwords.current, passwords.next, uid);
      setPasswords(emptyPasswords);
      setVisible({});
      setNotice({ type: "success", text: "Your password has been successfully updated." });
    } catch (error) {
      setNotice({ type: "error", text: studentPasswordError(error) });
    } finally {
      setChanging(false);
    }
  };

  if (!uid) return <div className="student-profile-page" role="alert">Please sign in to view your profile.</div>;
  if (loading) return <div className="student-profile-page" role="status">Loading your profile...</div>;
  if (loadError) return <div className="student-profile-page" role="alert">{loadError} <button type="button" onClick={() => { setLoadError(""); setLoading(true); setRetry((value) => value + 1); }}>Retry</button></div>;
  if (!profile) return null;

  const name = [profile.firstName, profile.middleName, profile.lastName].filter(Boolean).join(" ") || profile.name || profile.fullName;
  const registered = profile.createdAt ? new Date(profile.createdAt).toLocaleDateString(undefined, { year: "numeric", month: "long", day: "numeric" }) : "";
  const fields = [
    ["Full Name", name], ["Student ID", profile.studentId || profile.studentNumber],
    ["Email Address", profile.email], ["Contact Number", profile.phone || profile.contact || profile.cellphone],
    ["Gender", profile.gender || profile.sex], ["Age", ageOf(profile.birthDate || profile.dateOfBirth, profile.age)],
    ["Course", profile.course], ["Year Level", profile.yearLevel || profile.yearSection],
    ["Section", profile.section], ["Account Status", profile.status], ["Date Registered", registered],
    ["Address", profile.address],
  ];

  return (
    <div className="student-profile-page">
      {notice && <div className={`student-profile-toast ${notice.type}`} role={notice.type === "error" ? "alert" : "status"}>
        {notice.type === "error" ? <AlertCircle size={20} /> : <CheckCircle size={20} />}
        <span>{notice.text}</span><button type="button" aria-label="Dismiss notification" onClick={() => setNotice(null)}><X size={18} /></button>
      </div>}
      <header className="student-profile-heading">
        <div><h1>My Profile</h1><p>Manage your personal information and account security.</p></div>
        {!editing && <button className="student-profile-primary" type="button" onClick={beginEdit}><Pencil size={17} /> Edit Profile</button>}
      </header>
      <section className="student-profile-hero">
        <div className="student-profile-picture">{profile.photoURL ? <img src={profile.photoURL} alt="Your profile" /> : <UserRound size={40} />}</div>
        <div><h2>{display(name)}</h2><p>Student</p><span>Student ID: {display(profile.studentId || profile.studentNumber)}</span></div>
        <span className="student-profile-status">{display(profile.status)}</span>
      </section>

      {editing ? <form className="student-profile-card" onSubmit={save}>
        <h2><Pencil size={20} /> Edit personal information</h2>
        <p>Student ID, email, role and academic details are managed by the clinic.</p>
        <div className="student-profile-form-grid">
          {[["firstName", "First Name", "text"], ["middleName", "Middle Name", "text"], ["lastName", "Last Name", "text"],
            ["birthDate", "Birth Date", "date"], ["phone", "Contact Number", "tel"], ["address", "Address", "text"]].map(([key, label, type]) =>
            <label key={key}>{label}<input type={type} required={key === "firstName" || key === "lastName"} maxLength={key === "address" ? 300 : 100} value={draft[key]} onChange={(event) => setDraft((old) => ({ ...old, [key]: event.target.value }))} /></label>)}
        </div>
        <div className="student-profile-actions"><button type="button" disabled={saving} onClick={() => setEditing(false)}>Cancel</button><button type="submit" className="student-profile-primary" disabled={saving}><Save size={17} />{saving ? "Saving..." : "Save Changes"}</button></div>
      </form> : <section className="student-profile-card">
        <h2><GraduationCap size={21} /> Personal &amp; Account Information</h2>
        <p>Your registered student details.</p>
        <dl className="student-profile-details">{fields.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{display(value)}</dd></div>)}</dl>
      </section>}

      <section className="student-profile-card">
        <h2><LockKeyhole size={20} /> Change Password</h2>
        <p>Use at least 8 characters, including an uppercase letter, a lowercase letter, and a number.</p>
        <form onSubmit={submitPassword} noValidate>
          <div className="student-profile-form-grid">
            {[["current", "Current Password", "current-password"], ["next", "New Password", "new-password"], ["confirm", "Confirm New Password", "new-password"]].map(([key, label, autoComplete]) =>
              <label key={key}>{label}<span className="student-profile-password-input">
                <input type={visible[key] ? "text" : "password"} autoComplete={autoComplete} value={passwords[key]} disabled={changing} onChange={(event) => setPasswords((old) => ({ ...old, [key]: event.target.value }))} />
                <button type="button" aria-label={`${visible[key] ? "Hide" : "Show"} ${label.toLowerCase()}`} aria-pressed={!!visible[key]} onClick={() => setVisible((old) => ({ ...old, [key]: !old[key] }))}>{visible[key] ? <EyeOff size={19} /> : <Eye size={19} />}</button>
              </span></label>)}
          </div>
          <div className="student-profile-actions"><button type="button" disabled={changing} onClick={cancelPassword}>Cancel</button><button className="student-profile-primary" type="submit" disabled={changing}>{changing ? "Changing..." : "Change Password"}</button></div>
        </form>
      </section>
    </div>
  );
}

export default StudentProfile;
