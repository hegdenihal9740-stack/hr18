import { Button } from "@/components/ui/button";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { toast } from "sonner";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { FileDown, Plus, Trash2 } from "lucide-react";
import { useEmployees } from "./db";
import { openPayslip } from "./payslip";
import {
  blankPayrollRow,
  demoPayrollRows,
  normalizePayrollRow,
  payrollColumns,
  recalcPayrollRow,
} from "./data";
import { useHR, canProposePayrollCorrection, canSeeSalary } from "./context";
export function PayrollPage() {
  const {
    payroll,
    setPayroll,
    payrollSheets,
    setPayrollSheets,
    setSavedPayroll,
    payrollCorrectionRequests,
    setPayrollCorrectionRequests,
    role,
    logActivity,
  } = useHR();
  const [month, setMonth] = useState(() => new Date().toISOString().slice(0, 7));
  const { data: employees = [] } = useEmployees();
  const [correctionDraft, setCorrectionDraft] = useState<string[][] | null>(null);
  const [removeRowIndex, setRemoveRowIndex] = useState<number | null>(null);
  const [newlyAddedRow, setNewlyAddedRow] = useState<number | null>(null);
  const addedRowRef = useRef<HTMLTableRowElement>(null);
  const [requestNote, setRequestNote] = useState("");
  const canPropose = canProposePayrollCorrection(role);
  const officialRows = payroll.map(normalizePayrollRow);
  function changeMonth(nextMonth: string) {
    const rows = payrollSheets[nextMonth] ?? demoPayrollRows.map(normalizePayrollRow);
    setMonth(nextMonth);
    setPayroll(rows.map((row) => [...row]));
    setSavedPayroll(rows.map((row) => [...row]));
  }
  function update(row: number, col: number, value: string) {
    if (!correctionDraft) return;
    const selectedEmployee =
      col === 1
        ? employees.find((employee) => employee.name.toLowerCase() === value.trim().toLowerCase())
        : undefined;
    setCorrectionDraft(
      (rows) =>
        rows?.map((r, i) =>
          i === row
            ? recalcPayrollRow(
                r.map((v, j) =>
                  j === col ? value : j === 2 && selectedEmployee ? selectedEmployee.department : v,
                ),
              )
            : r,
        ) ?? null,
    );
  }
  const calculated = [9, 18, 20];
  const departmentForRow = (row: string[]) =>
    row[2] ||
    employees.find((employee) => employee.name.toLowerCase() === row[1]?.trim().toLowerCase())
      ?.department ||
    "";
  useEffect(() => {
    if (newlyAddedRow === null) return;
    addedRowRef.current?.scrollIntoView?.({ block: "nearest" });
    addedRowRef.current?.querySelector<HTMLInputElement>("input")?.focus({ preventScroll: true });
    setNewlyAddedRow(null);
  }, [newlyAddedRow]);
  function submitCorrectionRequest(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const note = requestNote.trim();
    if (!note) {
      toast.error("Add a short reason before submitting the correction.");
      return;
    }
    const proposedRows = (correctionDraft ?? []).map((row) => {
      const normalized = normalizePayrollRow(row);
      if (!normalized[2]) normalized[2] = departmentForRow(normalized);
      return normalized;
    });
    if (JSON.stringify(proposedRows) === JSON.stringify(officialRows)) {
      toast.error("Make a payroll correction before submitting a request.");
      return;
    }
    setPayrollCorrectionRequests((requests) => [
      {
        id: `${Date.now()}-${requests.length}`,
        month,
        requestedBy: role,
        note,
        proposedRows: proposedRows.map((row) => [...row]),
        status: "Pending",
        requestedAt: new Date().toISOString(),
      },
      ...requests,
    ]);
    logActivity("Requested payroll correction", `${month}: ${note}`);
    setRequestNote("");
    setCorrectionDraft(null);
    toast.success("Correction request sent to the Director review inbox.");
  }
  function addRow() {
    if (!correctionDraft) return;
    const lastRowIndex = correctionDraft.length - 1;
    if (lastRowIndex >= 0 && !correctionDraft[lastRowIndex][1]?.trim()) {
      setNewlyAddedRow(lastRowIndex);
      toast.info("Enter the employee name in the current blank row before adding another.");
      return;
    }
    setNewlyAddedRow(correctionDraft.length);
    setCorrectionDraft((rows) => {
      return rows ? [...rows, blankPayrollRow(rows.length)] : rows;
    });
  }
  function removeRow(row: number) {
    setCorrectionDraft((rows) =>
      rows ? rows.filter((_, i) => i !== row).map((r, i) => [String(i + 1), ...r.slice(1)]) : rows,
    );
    setRemoveRowIndex(null);
  }
  function openCorrectionDraft() {
    if (!canPropose) return;
    setCorrectionDraft(officialRows.map((row) => [...row]));
    setRequestNote("");
  }
  function reviewCorrection(requestId: string, approved: boolean) {
    const request = payrollCorrectionRequests.find((item) => item.id === requestId);
    if (role !== "Director" || !request || request.status !== "Pending") return;
    if (approved) {
      const approvedRows = request.proposedRows.map((row) => normalizePayrollRow(row));
      setPayroll(approvedRows);
      setSavedPayroll(approvedRows.map((row) => [...row]));
      setPayrollSheets((sheets) => ({
        ...sheets,
        [request.month]: approvedRows.map((row) => [...row]),
      }));
      setMonth(request.month);
    }
    setPayrollCorrectionRequests((requests) =>
      requests.map((item) =>
        item.id === requestId ? { ...item, status: approved ? "Approved" : "Rejected" } : item,
      ),
    );
    logActivity(
      approved ? "Approved payroll correction" : "Rejected payroll correction",
      `${request.month}: ${request.note}`,
    );
    toast.success(
      approved
        ? "Director approved the correction. Payroll updated for this session."
        : "Correction request rejected. Payroll was not changed.",
    );
  }
  if (!canSeeSalary(role))
    return (
      <section className="hr-panel hr-locked">
        <h2>Payroll is restricted</h2>
        <p>
          Only Admin, HR Manager, and Director can view salary details. You are viewing as {role}.
        </p>
      </section>
    );
  return (
    <>
      <section>
        <div className="hr-toolbar">
          <h2>Payroll Working Sheet</h2>
          <div className="hr-field">
            <label htmlFor="payroll-month">Month</label>
            <input
              id="payroll-month"
              type="month"
              value={month}
              onChange={(e) => e.target.value && changeMonth(e.target.value)}
            />
          </div>
        </div>
        {canPropose ? (
          <p className="payroll-view-only-note">
            Payroll details are read-only here. Submit corrections separately for Director approval.
          </p>
        ) : (
          <p className="payroll-view-only-note">
            Review pending corrections below. Approving a request applies its proposed payroll
            changes to this session.
          </p>
        )}
        {payrollCorrectionRequests.length > 0 && (
          <section
            className="hr-panel payroll-review-queue"
            aria-label="Payroll correction requests"
          >
            <div className="time-off-section-heading">
              <div>
                <h3>
                  {role === "Director" ? "Director review inbox" : "Correction request status"}
                </h3>
                <p>
                  {role === "Director"
                    ? "Review the proposed payroll details and approve or reject each request."
                    : "Request history and approvals are shared in this browser session only."}
                </p>
              </div>
            </div>
            <div className="payroll-request-list">
              {payrollCorrectionRequests
                .filter((request) => role === "Director" || request.requestedBy === role)
                .map((request) => (
                  <article className="payroll-request" key={request.id}>
                    <div>
                      <strong>{request.month} payroll</strong>
                      <span className={`hr-status time-off-status-${request.status.toLowerCase()}`}>
                        {request.status}
                      </span>
                      <p>{request.note}</p>
                      <small>Requested by {request.requestedBy}</small>
                      {role === "Director" && request.status === "Pending" && (
                        <details className="payroll-request-proposal">
                          <summary>
                            Review proposed payroll ({request.proposedRows.length} rows)
                          </summary>
                          <div className="hr-table-scroll">
                            <table className="hr-table hr-payroll">
                              <thead>
                                <tr>
                                  {payrollColumns.map((column) => (
                                    <th key={column}>{column}</th>
                                  ))}
                                </tr>
                              </thead>
                              <tbody>
                                {request.proposedRows.map((row, index) => (
                                  <tr key={`${request.id}-${index}`}>
                                    {payrollColumns.map((column, columnIndex) => (
                                      <td key={column}>{row[columnIndex] || "—"}</td>
                                    ))}
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          </div>
                        </details>
                      )}
                    </div>
                    {role === "Director" && request.status === "Pending" && (
                      <div className="payroll-review-actions">
                        <Button type="button" onClick={() => reviewCorrection(request.id, true)}>
                          Approve &amp; apply
                        </Button>
                        <Button
                          type="button"
                          variant="outline"
                          onClick={() => reviewCorrection(request.id, false)}
                        >
                          Reject
                        </Button>
                      </div>
                    )}
                  </article>
                ))}
            </div>
          </section>
        )}
        <div>
          <div className="hr-table-scroll">
            <table className="hr-table hr-payroll">
              <thead>
                <tr>
                  {payrollColumns.map((label) => (
                    <th key={label}>{label}</th>
                  ))}
                  <th aria-label="Row actions" />
                </tr>
              </thead>
              <tbody>
                {officialRows.map((row, i) => (
                  <tr key={i}>
                    {payrollColumns.map((label, j) => (
                      <td key={label}>
                        <output
                          aria-label={`${label} row ${i + 1}`}
                          className={j === 0 || calculated.includes(j) ? "hr-calc" : undefined}
                        >
                          {j === 2 ? departmentForRow(row) || "—" : row[j] || "—"}
                        </output>
                      </td>
                    ))}
                    <td className="whitespace-nowrap">
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        aria-label={`Download payslip row ${i + 1}`}
                        title="Download payslip"
                        disabled={!row[1]}
                        onClick={() => openPayslip(row, month)}
                      >
                        <FileDown />
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {canPropose ? (
            <Button type="button" variant="outline" className="mt-3" onClick={openCorrectionDraft}>
              Request correction
            </Button>
          ) : null}
        </div>
      </section>
      <AlertDialog
        open={correctionDraft !== null}
        onOpenChange={(open) => {
          if (!open) {
            setCorrectionDraft(null);
            setRequestNote("");
          }
        }}
      >
        <AlertDialogContent className="payroll-correction-dialog">
          <AlertDialogHeader>
            <AlertDialogTitle>Request payroll correction</AlertDialogTitle>
            <AlertDialogDescription>
              Changes in this draft will not affect payroll unless the Director approves them.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <form onSubmit={submitCorrectionRequest}>
            <div className="hr-table-scroll payroll-correction-table">
              <table className="hr-table hr-payroll">
                <thead>
                  <tr>
                    {payrollColumns.map((label) => (
                      <th key={label}>{label}</th>
                    ))}
                    <th aria-label="Draft row actions" />
                  </tr>
                </thead>
                <tbody>
                  {(correctionDraft ?? []).map((row, i) => (
                    <tr key={i} ref={i === newlyAddedRow ? addedRowRef : null}>
                      {payrollColumns.map((label, j) => (
                        <td key={label}>
                          {j === 19 ? (
                            <select
                              aria-label={`${label} draft row ${i + 1}`}
                              value={row[j] ?? ""}
                              onChange={(event) => update(i, j, event.target.value)}
                            >
                              {["Bank Transfer", "Cheque", "Cash"].map((mode) => (
                                <option key={mode}>{mode}</option>
                              ))}
                            </select>
                          ) : j === 0 || calculated.includes(j) ? (
                            <output aria-label={`${label} draft row ${i + 1}`} className="hr-calc">
                              {row[j] || "—"}
                            </output>
                          ) : (
                            <input
                              {...(j === 1 ? { list: "payroll-employees" } : {})}
                              {...(j === 2 ? { list: "payroll-departments" } : {})}
                              aria-label={`${label} draft row ${i + 1}`}
                              type={j < 3 ? "text" : "number"}
                              {...(j >= 3
                                ? { min: 0, step: j >= 10 && j <= 18 ? "0.01" : "1" }
                                : {})}
                              value={j === 2 ? departmentForRow(row) : (row[j] ?? "")}
                              onChange={(event) => update(i, j, event.target.value)}
                            />
                          )}
                        </td>
                      ))}
                      <td>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          aria-label={`Remove draft row ${i + 1}`}
                          onClick={() => setRemoveRowIndex(i)}
                        >
                          <Trash2 />
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <datalist id="payroll-employees">
                {employees.map((employee) => (
                  <option key={employee.id} value={employee.name} />
                ))}
              </datalist>
              <datalist id="payroll-departments">
                {[...new Set(employees.map((employee) => employee.department).filter(Boolean))].map(
                  (department) => (
                    <option key={department} value={department} />
                  ),
                )}
              </datalist>
            </div>
            <Button type="button" variant="outline" className="mt-3" onClick={addRow}>
              <Plus /> Add Row
            </Button>
            <div className="hr-field payroll-correction-note">
              <label htmlFor="payroll-correction-note">Reason for correction</label>
              <textarea
                id="payroll-correction-note"
                rows={3}
                value={requestNote}
                onChange={(event) => setRequestNote(event.target.value)}
                placeholder="Explain what needs correction and why"
                required
              />
            </div>
            <AlertDialogFooter className="mt-4">
              <AlertDialogCancel type="button">Cancel</AlertDialogCancel>
              <Button type="submit">Send to Director for approval</Button>
            </AlertDialogFooter>
          </form>
        </AlertDialogContent>
      </AlertDialog>
      <AlertDialog
        open={removeRowIndex !== null}
        onOpenChange={(open) => !open && setRemoveRowIndex(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              Remove payroll row {removeRowIndex !== null ? removeRowIndex + 1 : ""} from this
              draft?
            </AlertDialogTitle>
            <AlertDialogDescription>
              This removes the row from your correction draft. The official payroll stays unchanged
              until the Director approves the submitted request.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              onClick={() => {
                if (removeRowIndex !== null) removeRow(removeRowIndex);
                setRemoveRowIndex(null);
              }}
            >
              Remove row
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
