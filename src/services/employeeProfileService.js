import { requestPatientApi } from "./userManagementService";

export const getMyProfile = async () => {
  const result = await requestPatientApi("/api/employees/me/profile");

  if (!result.employee?.id) {
    throw new Error("The employee service did not return your profile.");
  }

  return result.employee;
};

export const getEmployees = async (filters = {}) => {
  let path = "/api/employees";
  const params = new URLSearchParams();
  
  if (filters.department) params.append("department", filters.department);
  if (filters.role) params.append("role", filters.role);
  
  if (params.toString()) {
    path += `?${params.toString()}`;
  }

  const result = await requestPatientApi(path);

  if (!Array.isArray(result.employees)) {
    throw new Error("The employee service returned an invalid employee list.");
  }

  return result.employees;
};

export const getEmployeeById = async (employeeId) => {
  if (!employeeId || typeof employeeId !== "string") {
    throw new Error("Valid employee ID is required.");
  }

  const result = await requestPatientApi(`/api/employees/${encodeURIComponent(employeeId)}`);

  if (!result.employee?.id) {
    throw new Error("The employee service did not return a valid employee record.");
  }

  return result.employee;
};

export const getEmployeeMedicineRequests = async (employeeId) => {
  if (!employeeId || typeof employeeId !== "string") {
    throw new Error("Valid employee ID is required.");
  }

  const result = await requestPatientApi(
    `/api/employees/${encodeURIComponent(employeeId)}/medicine-requests`,
  );
  if (!Array.isArray(result.medicineRequests)) {
    throw new Error("The employee service returned an invalid medicine request list.");
  }
  return result.medicineRequests;
};

export const recordEmployeeMedicineRequest = async (employeeId, medicineRequest) => {
  if (!employeeId || typeof employeeId !== "string") {
    throw new Error("Valid employee ID is required.");
  }
  if (!medicineRequest || typeof medicineRequest !== "object") {
    throw new Error("Medicine request details are required.");
  }
  if (!medicineRequest.medicineId || typeof medicineRequest.medicineId !== "string") {
    throw new Error("Select a valid medicine.");
  }
  if (!Number.isSafeInteger(Number(medicineRequest.quantity)) || Number(medicineRequest.quantity) < 1) {
    throw new Error("Quantity must be a positive whole number.");
  }
  if (typeof medicineRequest.requestId !== "string" || !medicineRequest.requestId) {
    throw new Error("A unique request ID is required.");
  }

  const result = await requestPatientApi(
    `/api/employees/${encodeURIComponent(employeeId)}/medicine-requests`,
    {
      method: "POST",
      body: JSON.stringify({
        requestId: medicineRequest.requestId,
        medicineId: medicineRequest.medicineId,
        quantity: Number(medicineRequest.quantity),
      }),
    },
  );
  if (!result.medicineRequest?.id) {
    throw new Error("The employee service did not return the saved medicine request.");
  }
  return result.medicineRequest;
};

export const getEmployeesByDepartment = async () => {
  const result = await requestPatientApi("/api/employees-by-department");

  if (!result.byDepartment || typeof result.byDepartment !== "object") {
    throw new Error("The employee service returned an invalid response.");
  }

  return result.byDepartment;
};

export const createEmployee = async (employeeData) => {
  if (!employeeData) {
    throw new Error("Employee data is required.");
  }

  const result = await requestPatientApi("/api/employees", {
    method: "POST",
    body: JSON.stringify(employeeData),
  });

  if (!result.employee?.id) {
    throw new Error("The employee service did not return the created employee.");
  }

  return result.employee;
};

export const updateEmployee = async (employeeId, employeeData) => {
  if (!employeeId || typeof employeeId !== "string") {
    throw new Error("Valid employee ID is required.");
  }

  if (!employeeData) {
    throw new Error("Employee data is required.");
  }

  const result = await requestPatientApi(
    `/api/employees/${encodeURIComponent(employeeId)}`,
    {
      method: "PUT",
      body: JSON.stringify(employeeData),
    },
  );

  if (!result.employee?.id) {
    throw new Error("The employee service did not return the updated employee.");
  }

  return result.employee;
};

export const deleteEmployee = async (employeeId) => {
  if (!employeeId || typeof employeeId !== "string") {
    throw new Error("Valid employee ID is required.");
  }

  const result = await requestPatientApi(
    `/api/employees/${encodeURIComponent(employeeId)}`,
    { method: "DELETE" },
  );

  return result;
};
