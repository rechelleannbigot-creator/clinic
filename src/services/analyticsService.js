import { requestPatientApi } from "./userManagementService";

export async function getAnalytics(startDate, endDate) {
  const query = new URLSearchParams({ startDate, endDate });
  const result = await requestPatientApi(`/api/admin/analytics?${query.toString()}`);
  if (!result.overview || !result.consultations || !result.medicines || !result.students || !result.staff) {
    throw new Error("The analytics service returned an invalid response.");
  }
  return result;
}
