import { useCallback, useRef, useState, type ReactNode } from "react";
import { initialJobs, demoPayrollRows, normalizePayrollRow, type PayrollRow } from "./data";
import { initialCandidates, candidateEmployee } from "./recruitment-data";
import type { Employee } from "./db";
import {
  HRContext,
  type ActivityEntry,
  type EmployeeCredential,
  type EmployeeModuleAccess,
  type PayrollCorrectionRequest,
  type Role,
} from "./context";
import { createDemoAttendance, createDemoTimeOff } from "./time-off-data";
import type { EmployeeDocument } from "./employee-documents-data";
export function HRProvider({
  children,
  initialRole = "Admin",
}: {
  children: ReactNode;
  initialRole?: Role;
}) {
  const [candidates, setCandidates] = useState(initialCandidates);
  const [sessionEmployees, setSessionEmployees] = useState<Employee[]>(() =>
    initialCandidates
      .filter((c) => c.employeeId)
      .map((c) => {
        const job = initialJobs.find((j) => j.id === c.jobId);
        return candidateEmployee(c, job?.title ?? "", job?.department ?? "", "2026-11-24");
      }),
  );
  const [jobs, setJobs] = useState(initialJobs);
  const [payroll, setPayroll] = useState<PayrollRow[]>(() =>
    demoPayrollRows.map(normalizePayrollRow),
  );
  const [payrollSheets, setPayrollSheets] = useState<Record<string, PayrollRow[]>>(() => ({
    [new Date().toISOString().slice(0, 7)]: demoPayrollRows.map(normalizePayrollRow),
  }));
  const [savedPayroll, setSavedPayroll] = useState<PayrollRow[] | null>(() =>
    demoPayrollRows.map(normalizePayrollRow),
  );
  const [payrollCorrectionRequests, setPayrollCorrectionRequests] = useState<
    PayrollCorrectionRequest[]
  >([]);
  const [leaveRequests, setLeaveRequests] = useState(createDemoTimeOff);
  const [attendance, setAttendance] = useState(createDemoAttendance);
  const [employeeDocuments, setEmployeeDocuments] = useState<EmployeeDocument[]>([]);
  const [employeeModuleAccess, setEmployeeModuleAccess] = useState<EmployeeModuleAccess[]>([]);
  const [employeeCredentials, setEmployeeCredentials] = useState<EmployeeCredential[]>([]);
  const [role, setRole] = useState<Role>(initialRole);
  const [activity, setActivity] = useState<ActivityEntry[]>([
    {
      id: "seed-1",
      at: "2026-11-24T09:30:00Z",
      who: "HR Manager",
      action: "Hired candidate",
      detail: "Neha Joshi joined as Marketing Manager",
    },
    {
      id: "seed-2",
      at: "2026-11-23T10:00:00Z",
      who: "Team Lead",
      action: "Added interview note",
      detail: "Arjun Patel · screening completed",
    },
    {
      id: "seed-3",
      at: "2026-11-22T15:20:00Z",
      who: "Recruiter",
      action: "Moved candidate",
      detail: "Rohan Kapoor advanced to Offer",
    },
    {
      id: "seed-4",
      at: "2026-11-21T11:45:00Z",
      who: "Finance Lead",
      action: "Updated payroll",
      detail: "November payroll review started",
    },
  ]);
  const logActivity = useCallback(
    (action: string, detail: string) =>
      setActivity((old) => [
        {
          id: `${Date.now()}-${old.length}`,
          at: new Date().toISOString(),
          who: roleRef.current,
          action,
          detail,
        },
        ...old,
      ]),
    [],
  );
  const roleRef = useRef(role);
  roleRef.current = role;
  return (
    <HRContext.Provider
      value={{
        candidates,
        setCandidates,
        sessionEmployees,
        setSessionEmployees,
        jobs,
        setJobs,
        payroll,
        setPayroll,
        payrollSheets,
        setPayrollSheets,
        savedPayroll,
        setSavedPayroll,
        payrollCorrectionRequests,
        setPayrollCorrectionRequests,
        leaveRequests,
        setLeaveRequests,
        attendance,
        setAttendance,
        employeeDocuments,
        setEmployeeDocuments,
        employeeModuleAccess,
        setEmployeeModuleAccess,
        employeeCredentials,
        setEmployeeCredentials,
        role,
        setRole,
        activity,
        logActivity,
      }}
    >
      {children}
    </HRContext.Provider>
  );
}
