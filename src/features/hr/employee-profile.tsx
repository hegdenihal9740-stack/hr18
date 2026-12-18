import { canSeeSalary, useHR } from "./context";
import type { Employee } from "./db";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

const formatDate = (date: string) =>
  new Date(`${date}T12:00:00`).toLocaleDateString("en", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });

export function EmployeeProfile({
  employee,
  onClose,
}: {
  employee: Employee;
  onClose: () => void;
}) {
  const { leaveRequests, candidates, jobs, role } = useHR();
  const matchesEmployee = (employeeId: string) => {
    if (employeeId === employee.id) return true;
    const fixtureNumber = employeeId.match(/^demo-(\d+)$/)?.[1];
    return fixtureNumber ? employee.code === `EMP${fixtureNumber.padStart(3, "0")}` : false;
  };
  const employeeLeave = leaveRequests
    .filter((request) => matchesEmployee(request.employeeId))
    .sort((a, b) => b.startDate.localeCompare(a.startDate));
  const hiredCandidate = candidates.find((candidate) => candidate.employeeId === employee.id);
  const hiringOpening = jobs.find((job) => job.id === hiredCandidate?.jobId);
  const details = [
    ["Employee ID", employee.code],
    ["Job title", employee.role],
    ["Department", employee.department],
    ["Reporting manager", employee.manager],
    ["Joining date", employee.joining_date ? formatDate(employee.joining_date) : "—"],
    ["Email", employee.email],
    ["Phone", employee.phone],
    ...(hiringOpening ? [["Hiring opening", hiringOpening.title]] : []),
    ...(canSeeSalary(role)
      ? [["Basic salary", Number(employee.basic_salary).toLocaleString()]]
      : []),
  ];

  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <DialogContent className="employee-profile-dialog">
        <DialogHeader>
          <DialogTitle>{employee.name}</DialogTitle>
          <DialogDescription>
            {employee.code} · {employee.role || "Role not set"} ·{" "}
            {employee.department || "Department not set"}
          </DialogDescription>
        </DialogHeader>
        <div className="employee-profile-details" role="group" aria-label="Employee details">
          {details.map(([label, value]) => (
            <div className="employee-profile-detail" key={label}>
              <span>{label}</span>
              <strong>{value || "—"}</strong>
            </div>
          ))}
          <div className="employee-profile-detail">
            <span>Employment status</span>
            <strong>
              <span
                className={`hr-status ${employee.status === "Active" ? "" : "hr-status-neutral"}`}
              >
                {employee.status}
              </span>
            </strong>
          </div>
        </div>
        <section className="employee-profile-section">
          <h3>Leave history</h3>
          {employeeLeave.length ? (
            <div className="hr-table-scroll">
              <table className="hr-table">
                <thead>
                  <tr>
                    <th>Type</th>
                    <th>Dates</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {employeeLeave.map((request) => (
                    <tr key={request.id}>
                      <td>{request.category}</td>
                      <td>
                        {formatDate(request.startDate)}
                        {request.startDate !== request.endDate &&
                          ` – ${formatDate(request.endDate)}`}
                      </td>
                      <td>
                        <span
                          className={`hr-status ${
                            request.status === "Approved" ? "" : "hr-status-neutral"
                          }`}
                        >
                          {request.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="employee-profile-empty">No leave requests recorded.</p>
          )}
        </section>
      </DialogContent>
    </Dialog>
  );
}
