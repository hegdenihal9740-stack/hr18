import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { canManage, useHR } from "./context";
import { useEmployees } from "./db";
import { leaveBalancesFor, workingDaysInclusive, type TimeOffRequest } from "./time-off-data";

export function LeavePage() {
  const { data: employees = [] } = useEmployees();
  const { leaveRequests, setLeaveRequests, logActivity, role } = useHR();
  const [employeeId, setEmployeeId] = useState("");
  const [filter, setFilter] = useState("All");
  const activeEmployees = employees.filter((employee) => employee.status !== "Terminated");
  const selectedEmployeeId = employeeId || activeEmployees[0]?.id || "";
  const balances = leaveBalancesFor(selectedEmployeeId, leaveRequests);
  const visibleRequests = leaveRequests
    .filter((request) => filter === "All" || request.status === filter)
    .sort((a, b) => b.requestedAt.localeCompare(a.requestedAt));

  function employeeName(id: string) {
    const employee = employees.find((item) => item.id === id);
    if (employee) return employee.name;
    const fixtureNumber = id.match(/^demo-(\d+)$/)?.[1];
    if (!fixtureNumber) return "Employee";
    return (
      employees.find((item) => item.code === `EMP${fixtureNumber.padStart(3, "0")}`)?.name ??
      "Employee"
    );
  }

  function decide(request: TimeOffRequest, status: "Approved" | "Rejected") {
    if (!canManage(role)) return;
    if (status === "Approved" && request.category !== "Unpaid") {
      const currentBalance = leaveBalancesFor(request.employeeId, leaveRequests)[request.category];
      const requestedDays = workingDaysInclusive(request.startDate, request.endDate);
      if (currentBalance.used + requestedDays > currentBalance.allocated) {
        toast.error(
          `This request exceeds the employee’s ${request.category.toLowerCase()} balance.`,
        );
        return;
      }
    }
    setLeaveRequests((previous) =>
      previous.map((item) => (item.id === request.id ? { ...item, status } : item)),
    );
    logActivity(`${status} leave`, `${employeeName(request.employeeId)} · ${request.category}`);
    toast.success(`Request ${status.toLowerCase()} for this session.`);
  }

  if (!canManage(role)) {
    return (
      <section className="time-off-page">
        <div className="hr-panel">
          <h2>HR access required</h2>
          <p>Only HR Managers and Admins can view and approve employee leave requests.</p>
        </div>
      </section>
    );
  }

  const balanceCategories = Object.entries(balances) as [
    keyof typeof balances,
    (typeof balances)["Annual"],
  ][];

  return (
    <section className="time-off-page">
      <div className="employee-intro">
        <div>
          <span className="ats-eyebrow">TIME OFF MANAGEMENT</span>
          <h2>Leave requests</h2>
          <p>Review employee requests, check leave balances, and record decisions.</p>
        </div>
      </div>

      <div className="time-off-toolbar">
        <label>
          <span>View balance for</span>
          <select
            aria-label="View balance for"
            value={selectedEmployeeId}
            onChange={(event) => setEmployeeId(event.target.value)}
          >
            {activeEmployees.map((employee) => (
              <option key={employee.id} value={employee.id}>
                {employee.name}
              </option>
            ))}
          </select>
        </label>
      </div>

      <div className="time-off-balances" aria-label="Leave balance summary">
        {balanceCategories.map(([name, balance]) => (
          <article className="hr-panel time-off-balance" key={name}>
            <span>{name} leave</span>
            <strong>{Math.max(0, balance.allocated - balance.used)}</strong>
            <small>
              of {balance.allocated} days · {balance.used} used
            </small>
          </article>
        ))}
      </div>
      <p className="time-off-demo-caption">
        Sample annual allowances: 20 annual, 10 sick, and 5 personal days. Only approved weekdays
        count against a balance.
      </p>

      <div className="hr-panel time-off-requests">
        <div className="time-off-section-heading">
          <div>
            <h3>Employee requests</h3>
            <p>Approvals here update this session only.</p>
          </div>
          <select
            aria-label="Filter leave requests"
            value={filter}
            onChange={(event) => setFilter(event.target.value)}
          >
            {["All", "Pending", "Approved", "Rejected"].map((item) => (
              <option key={item}>{item}</option>
            ))}
          </select>
        </div>
        <div className="hr-table-scroll">
          <table className="hr-table">
            <thead>
              <tr>
                <th>Employee</th>
                <th>Type</th>
                <th>Dates</th>
                <th>Days</th>
                <th>Reason</th>
                <th>Status</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {visibleRequests.map((request) => (
                <tr key={request.id}>
                  <td>{employeeName(request.employeeId)}</td>
                  <td>{request.category}</td>
                  <td>
                    <time dateTime={request.startDate}>{request.startDate}</time>
                    {" – "}
                    <time dateTime={request.endDate}>{request.endDate}</time>
                  </td>
                  <td>{workingDaysInclusive(request.startDate, request.endDate)}</td>
                  <td>{request.reason}</td>
                  <td>
                    <span className={`hr-status time-off-status-${request.status.toLowerCase()}`}>
                      {request.status}
                    </span>
                  </td>
                  <td>
                    {request.status === "Pending" ? (
                      <div className="time-off-actions">
                        <Button size="sm" onClick={() => decide(request, "Approved")}>
                          Approve
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => decide(request, "Rejected")}
                        >
                          Reject
                        </Button>
                      </div>
                    ) : (
                      "—"
                    )}
                  </td>
                </tr>
              ))}
              {visibleRequests.length === 0 && (
                <tr>
                  <td className="hr-empty" colSpan={7}>
                    No requests match this status.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}
