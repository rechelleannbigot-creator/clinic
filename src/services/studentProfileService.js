import { requestPatientApi } from "./userManagementService";
import { auth } from "./firebase";

function requireCurrentStudent(uid) {
  if (!uid || auth.currentUser?.uid !== uid) throw new Error("Your session has changed. Please sign in again.");
}

export async function getStudentProfile(uid) {
  requireCurrentStudent(uid);
  const result = await requestPatientApi("/api/student/me/profile");
  if (!result.profile) throw new Error("The clinic service returned an invalid profile.");
  return result.profile;
}

export async function saveStudentProfile(uid, profile) {
  requireCurrentStudent(uid);
  const result = await requestPatientApi("/api/student/me/profile", {
    method: "PUT",
    body: JSON.stringify(profile),
  });
  if (!result.profile) throw new Error("The clinic service returned an invalid profile.");
  return result.profile;
}

export async function getStudentMedicalProfile(uid) {
  requireCurrentStudent(uid);
  const result = await requestPatientApi("/api/student/me/medical-profile");
  if (!result.profile) throw new Error("The clinic service returned an invalid medical profile.");
  return result.profile;
}

export async function saveStudentMedicalProfile(uid, profile) {
  requireCurrentStudent(uid);
  await requestPatientApi("/api/student/me/medical-profile", {
    method: "PUT",
    body: JSON.stringify(profile),
  });
}
