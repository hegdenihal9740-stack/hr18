import { useState } from "react";
import { Search } from "lucide-react";
import { JobTable } from "./tables";
import { useHR, canSeeSalary } from "./context";
import { useEmployees } from "./db";
import { payrollColumns } from "./data";
import { ExportButtons } from "./export-menu";

export function RecordsPage() {
  const { jobs, savedPayroll, role } = useHR();
  const { data: employees = [] } = useEmployees();
  const salary = canSeeSalary(role);
  const [q, setQ] = useState("");
  const [dept, setDept] = useState("All");
  const [status, setStatus] = useState("All");
  const [joinedAfter, setJoinedAfter] = useState("");
  const text = q.trim().toLowerCase();
  const departments = [
    ...new Set(
      [...employees.map((e) => e.department), ...jobs.map((j) => j.department)].filter(Boolean),
    ),
  ].sort();
  const empRows = employees.filter(
    (e) =>
      (dept === "All" || e.department === dept) &&
      (status === "All" || e.status === status) &&
      (!joinedAfter || (e.joining_date ?? "") >= joinedAfter) &&
      `${e.code} ${e.name} ${e.department} ${e.role} ${e.email}`.toLowerCase().includes(text),
  );
  const jobRows = jobs.filter(
    (j) =>
      (dept === "All" || j.department === dept) &&
      `${j.title} ${j.department} ${j.status}`.toLowerCase().includes(text),
  );
  const payRows = (savedPayroll ?? []).filter((r) => (r[1] ?? "").toLowerCase().includes(text));
  return (
    <section className="hr-records">
      <h2>Records</h2>
      <div className="hr-filters">
        <div className="hr-search">
          <Search size={16} />
          <input
            aria-label="Search all records"
            placeholder="Search across jobs, employees and payroll…"
            value={q}
            onChange={(e) => setQ(e.target.value)}
          />
        </div>
        <select
          aria-label="Filter records by department"
          value={dept}
          onChange={(e) => setDept(e.target.value)}
        >
          <option value="All">All departments</option>
          {departments.map((d) => (
            <option key={d}>{d}</option>
          ))}
        </select>
        <select
          aria-label="Filter records by status"
          value={status}
          onChange={(e) => setStatus(e.target.value)}
        >
          <option value="All">All statuses</option>
          {["Active", "On Leave", "Terminated", "Resigned"].map((s) => (
            <option key={s}>{s}</option>
          ))}
        </select>
        <label className="records-date">
          Joined after
          <input type="date" value={joinedAfter} onChange={(e) => setJoinedAfter(e.target.value)} />
        </label>
      </div>
      <h3>Job Requirements ({jobRows.length})</h3>
      <JobTable jobs={jobRows} records />
      <div className="records-heading">
        <h3>Employees ({empRows.length})</h3>
        <ExportButtons
          name="employee-records"
          title="Employee records"
          headers={["ID", "Name", "Department", "Designation", "Joined", "Status"]}
          rows={empRows.map((e) => [
            e.code,
            e.name,
            e.department,
            e.role,
            e.joining_date ?? "",
            e.status,
          ])}
        />
      </div>
      <div className="hr-table-scroll">
        <table className="hr-table">
          <thead>
            <tr>
              {["ID", "Name", "Department", "Designation", "Joined", "Status"].map((h) => (
                <th key={h}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {empRows.map((e) => (
              <tr key={e.id}>
                <td>{e.code}</td>
                <td>{e.name}</td>
                <td>{e.department}</td>
                <td>{e.role}</td>
                <td>{e.joining_date ?? "—"}</td>
                <td>{e.status}</td>
              </tr>
            ))}
            {empRows.length === 0 && (
              <tr>
                <td colSpan={6} className="hr-empty">
                  No matching employees.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
      {savedPayroll && salary && (
        <>
          <div className="records-heading">
            <h3>Payroll Records</h3>
            <span className="records-count">{payRows.length} entries</span>
            <ExportButtons
              name="payroll-summary"
              title="Payroll summary"
              headers={payrollColumns}
              rows={payRows}
            />
          </div>
          <div className="hr-table-scroll">
            <table className="hr-table">
              <thead>
                <tr>
                  {payrollColumns.map((col) => (
                    <th key={col}>{col}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {payRows.map((row, i) => (
                  <tr key={i}>
                    {row.map((cell, j) => (
                      <td key={j}>{cell || "—"}</td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </section>
  );
}
