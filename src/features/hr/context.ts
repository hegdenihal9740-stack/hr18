import { createContext, useContext, type Dispatch, type SetStateAction } from "react";
import type { Job, PayrollRow } from "./data";

import type { Candidate } from "./recruitment-data";
import type { Employee } from "./db";
import type { AttendanceRecord, TimeOffRequest } from "./time-off-data";
import type { EmployeeDocument } from "./employee-documents-data";

export type EmployeeCredential = {
  employeeId: string;
  password: string;
};

export type HRState = {
  candidates: Candidate[];
  setCandidates: Dispatch<SetStateAction<Candidate[]>>;
  sessionEmployees: Employee[];
  setSessionEmployees: Dispatch<SetStateAction<Employee[]>>;
  jobs: Job[];
  setJobs: Dispatch<SetStateAction<Job[]>>;
  payroll: PayrollRow[];
  setPayroll: Dispatch<SetStateAction<PayrollRow[]>>;
  payrollSheets: Record<string, PayrollRow[]>;
  setPayrollSheets: Dispatch<SetStateAction<Record<string, PayrollRow[]>>>;
  savedPayroll: PayrollRow[] | null;
  setSavedPayroll: Dispatch<SetStateAction<PayrollRow[] | null>>;
  payrollCorrectionRequests: PayrollCorrectionRequest[];
  setPayrollCorrectionRequests: Dispatch<SetStateAction<PayrollCorrectionRequest[]>>;
  leaveRequests: TimeOffRequest[];
  setLeaveRequests: Dispatch<SetStateAction<TimeOffRequest[]>>;
  attendance: AttendanceRecord[];
  setAttendance: Dispatch<SetStateAction<AttendanceRecord[]>>;
  employeeDocuments: EmployeeDocument[];
  setEmployeeDocuments: Dispatch<SetStateAction<EmployeeDocument[]>>;
  employeeModuleAccess: EmployeeModuleAccess[];
  setEmployeeModuleAccess: Dispatch<SetStateAction<EmployeeModuleAccess[]>>;
  employeeCredentials: EmployeeCredential[];
  setEmployeeCredentials: Dispatch<SetStateAction<EmployeeCredential[]>>;
  role: Role;
  setRole: Dispatch<SetStateAction<Role>>;
  activity: ActivityEntry[];
  logActivity: (action: string, detail: string) => void;
};

export const roles = ["Admin", "HR Manager", "Director", "Team Lead", "Staff"] as const;
export type Role = (typeof roles)[number];
export const employeeModules = ["Finance", "Admin", "Academics"] as const;
export type EmployeeModule = (typeof employeeModules)[number];
export const financeSections = [
  "Dashboard",
  "Daily Transactions",
  "Petty Cash",
  "Books & Ledgers",
  "Fee Collection",
  "Daily Settlements",
  "Course Fees",
  "Financial Reports",
  "Finance Settings",
] as const;
export type FinanceSection = (typeof financeSections)[number];
export const adminSections = [
  "Dashboard",
  "Batch Allocation",
  "Academic Information",
  "Examination",
  "Leave Approvals",
  "Certificates",
] as const;
export type AdminSection = (typeof adminSections)[number];
export const academicPortalSections = [
  "Dashboard",
  "My Class Schedule",
  "Notes",
  "Examinations",
] as const;
export type AcademicPortalSection = (typeof academicPortalSections)[number];
export type EmployeeModuleAccess = {
  employeeId: string;
  employeeName: string;
  modules: EmployeeModule[];
  financeSections: FinanceSection[];
  adminSections: AdminSection[];
  academicPortalSections: AcademicPortalSection[];
};
export type PayrollCorrectionRequest = {
  id: string;
  month: string;
  requestedBy: Role;
  note: string;
  proposedRows: PayrollRow[];
  status: "Pending" | "Approved" | "Rejected";
  requestedAt: string;
};
export type ActivityRole = Role | "Recruiter" | "Finance Lead";
export type ActivityEntry = {
  id: string;
  at: string;
  who: ActivityRole;
  action: string;
  detail: string;
};

/** Admin, HR Manager, and Director may see salary and payroll figures. */
export function canSeeSalary(role: Role) {
  return role === "Admin" || role === "HR Manager" || role === "Director";
}
/** Non-directors may edit a proposed draft; only the Director can apply it. */
export function canProposePayrollCorrection(role: Role) {
  return role !== "Director";
}
/** Only Admin and HR Manager may add, edit, delete, or change employee records. */
export function canManage(role: Role) {
  return role === "Admin" || role === "HR Manager";
}

// Keep context identity outside the provider's Fast Refresh boundary.
export const HRContext = createContext<HRState | null>(null);

export function useHR() {
  const state = useContext(HRContext);
  if (!state) throw new Error("HR pages require HRProvider");
  return state;
}
