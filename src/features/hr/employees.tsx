import { useEffect, useRef, useState, type FormEvent } from "react";
import { toast } from "sonner";
import { FileText, Mail, Pencil, Phone, Plus, Trash2 } from "lucide-react";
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
import { useHR, canManage, canSeeSalary } from "./context";
import { ExportButtons } from "./export-menu";
import { EmployeeProfile } from "./employee-profile";
import { EmployeeDocumentsDialog } from "./employee-documents";
import { Button } from "@/components/ui/button";
import {
  useDeleteEmployee,
  useEmployees,
  useSaveEmployee,
  type Employee,
  type EmployeeInput,
} from "./db";
import { candidateEmployee } from "./recruitment-data";

const statuses = ["Active", "On Leave", "Terminated", "Resigned"];
const departmentPartitions = ["DevOps", "Multimedia", "Sales", "Management"] as const;
const blank: EmployeeInput = {
  code: "",
  name: "",
  email: "",
  phone: "",
  department: "",
  role: "",
  manager: "",
  joining_date: null,
  basic_salary: 0,
  status: "Active",
};

export function EmployeesPage() {
  const { data: employees = [], isLoading, isError } = useEmployees();
  const save = useSaveEmployee();
  const del = useDeleteEmployee();
  const [form, setForm] = useState<EmployeeInput | null>(null);
  const [candidatePickerOpen, setCandidatePickerOpen] = useState(false);
  const [selectedHiredCandidateId, setSelectedHiredCandidateId] = useState("");
  const [search, setSearch] = useState("");
  const [department, setDepartment] = useState("All");
  const [status, setStatus] = useState("All");
  const [sort, setSort] = useState("name");
  const [profileEmployee, setProfileEmployee] = useState<Employee | null>(null);
  const [deleteEmployee, setDeleteEmployee] = useState<Employee | null>(null);
  const [documentsEmployee, setDocumentsEmployee] = useState<Employee | null>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  const {
    role,
    logActivity,
    setEmployeeDocuments,
    candidates,
    jobs,
    employeeCredentials,
    setEmployeeCredentials,
  } = useHR();
  const manage = canManage(role);
  const salary = canSeeSalary(role);
  const hiredCandidates = candidates.filter((candidate) => candidate.stage === "Hired");
  useEffect(() => {
    const handleShortcut = (event: KeyboardEvent) => {
      if (
        event.key === "/" &&
        !["INPUT", "TEXTAREA", "SELECT"].includes((event.target as HTMLElement)?.tagName)
      ) {
        event.preventDefault();
        searchRef.current?.focus();
      }
    };
    window.addEventListener("keydown", handleShortcut);
    return () => window.removeEventListener("keydown", handleShortcut);
  }, []);
  function changeStatus(e: (typeof employees)[number], next: string) {
    save.mutate(
      { ...e, status: next },
      {
        onSuccess: () => {
          toast.success(`${e.name} is now ${next}.`);
          logActivity("Changed status", `${e.name} → ${next}`);
        },
        onError: (err) => toast.error(err.message),
      },
    );
  }
  const set = (k: keyof EmployeeInput, v: string | number | null) =>
    setForm((f) => (f ? { ...f, [k]: v } : f));

  function submit(e: FormEvent) {
    e.preventDefault();
    if (!form) return;
    const hiredCandidate = hiredCandidates.find(
      (candidate) => candidate.id === selectedHiredCandidateId,
    );
    save.mutate(form, {
      onSuccess: () => {
        if (hiredCandidate) {
          const credentialEmployeeId =
            hiredCandidate.employeeId || form.id || `ats-${hiredCandidate.id}`;
          if (
            !employeeCredentials.some(
              (credential) => credential.employeeId === credentialEmployeeId,
            )
          ) {
            const temporaryPassword = crypto.randomUUID().replaceAll("-", "").slice(0, 12);
            setEmployeeCredentials((current) =>
              current.some((credential) => credential.employeeId === credentialEmployeeId)
                ? current
                : [...current, { employeeId: credentialEmployeeId, password: temporaryPassword }],
            );
          }
        }
        toast.success("Employee saved.");
        logActivity(form.id ? "Updated employee" : "Added employee", form.name);
        setForm(null);
        setSelectedHiredCandidateId("");
      },
      onError: (err) => toast.error(err.message),
    });
  }

  function prefillHiredCandidate(candidateId: string) {
    const candidate = hiredCandidates.find((item) => item.id === candidateId);
    if (!candidate) {
      setForm({ ...blank });
      return;
    }
    setSelectedHiredCandidateId(candidate.id);
    const job = jobs.find((item) => item.id === candidate.jobId);
    const generated = candidateEmployee(
      candidate,
      job?.title ?? "Role not set",
      job?.department ?? "",
      new Date().toISOString().slice(0, 10),
    );
    const existing = employees.find(
      (employee) => employee.id === candidate.employeeId || employee.code === generated.code,
    );
    setForm({
      ...(existing ?? generated),
      code: existing?.code || generated.code,
      name: existing?.name || candidate.name,
      email: existing?.email || candidate.email,
      phone: existing?.phone || candidate.phone,
      department: existing?.department || generated.department,
      role: existing?.role || generated.role,
      joining_date: existing?.joining_date || generated.joining_date,
      basic_salary: existing?.basic_salary || candidate.salary || 0,
      status: existing?.status || "Active",
    });
    setCandidatePickerOpen(false);
  }

  const departments = [
    ...new Set(
      employees
        .map((employee) => employee.department)
        .filter((item): item is string => Boolean(item)),
    ),
  ].sort();
  const shown = employees
    .filter(
      (employee) =>
        (department === "All" || employee.department === department) &&
        (status === "All" || employee.status === status) &&
        `${employee.code} ${employee.name} ${employee.department} ${employee.role} ${employee.email}`
          .toLowerCase()
          .includes(search.trim().toLowerCase()),
    )
    .sort((a, b) => {
      const sortValue = (employee: (typeof employees)[number]) => {
        if (sort === "department") return employee.department ?? "";
        if (sort === "joining_date") return employee.joining_date ?? "";
        return employee.name ?? "";
      };
      const left = sortValue(a);
      const right = sortValue(b);
      return left.localeCompare(right, undefined, { numeric: true, sensitivity: "base" });
    });
  const exportHeaders = [
    "ID",
    "Name",
    "Email",
    "Phone",
    "Department",
    "Designation",
    "Manager",
    "Joined",
    ...(salary ? ["Basic Salary"] : []),
    "Status",
  ];
  const exportRows = shown.map((e) => [
    e.code,
    e.name,
    e.email,
    e.phone,
    e.department,
    e.role,
    e.manager,
    e.joining_date ?? "",
    ...(salary ? [Number(e.basic_salary)] : []),
    e.status,
  ]);
  const fields: [keyof EmployeeInput, string, string][] = [
    ["code", "Employee ID", "text"],
    ["name", "Full Name", "text"],
    ["email", "Email", "email"],
    ["phone", "Phone", "tel"],
    ["department", "Department", "text"],
    ["role", "Designation", "text"],
    ["manager", "Reporting Manager", "text"],
    ["joining_date", "Joining Date", "date"],
    ...(salary
      ? ([["basic_salary", "Basic Salary", "number"]] as [keyof EmployeeInput, string, string][])
      : []),
  ];

  return (
    <>
      <section className="employee-page">
        <div className="employee-intro">
          <div>
            <span className="ats-eyebrow">YOUR PEOPLE, ALL IN ONE PLACE</span>
            <h2>Employee directory</h2>
            <p>Find teammates quickly and keep the details that matter close at hand.</p>
          </div>
          <Button
            disabled={!manage}
            onClick={() => {
              setForm(null);
              setSelectedHiredCandidateId("");
              setCandidatePickerOpen(true);
            }}
          >
            <Plus /> Add Employee
          </Button>
        </div>
        {candidatePickerOpen && !form && (
          <div className="hr-panel hired-employee-picker">
            <h3>Choose hired employee</h3>
            {hiredCandidates.length > 0 ? (
              <ul className="hired-employee-list" aria-label="Hired employees">
                {hiredCandidates.map((candidate) => {
                  const job = jobs.find((item) => item.id === candidate.jobId);
                  return (
                    <li key={candidate.id}>
                      <button
                        type="button"
                        className="hired-employee-option"
                        aria-label={`Add ${candidate.name}`}
                        onClick={() => prefillHiredCandidate(candidate.id)}
                      >
                        <span>
                          <strong>{candidate.name}</strong>
                          <small>{job?.title ?? "Role not set"}</small>
                        </span>
                        <small className="hired-employee-code">
                          {candidate.employeeId?.toUpperCase() || "Employee ID pending"}
                        </small>
                      </button>
                    </li>
                  );
                })}
              </ul>
            ) : (
              <p className="employee-profile-empty">No hired candidates are available.</p>
            )}
            <div className="hr-actions">
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  setCandidatePickerOpen(false);
                  setSelectedHiredCandidateId("");
                }}
              >
                Cancel
              </Button>
            </div>
          </div>
        )}
        {form && (
          <form className="hr-panel" onSubmit={submit}>
            <h3>{form.id ? "Edit employee" : "New employee"}</h3>
            <div className="hr-form-grid">
              {fields.map(([k, label, type]) => (
                <div className="hr-field" key={k}>
                  <label htmlFor={`emp-${k}`}>{label}</label>
                  <input
                    id={`emp-${k}`}
                    type={type}
                    required={["code", "name", "email", "department", "role"].includes(k)}
                    value={(form[k] as string | number | null) ?? ""}
                    onChange={(e) =>
                      set(
                        k,
                        type === "number"
                          ? Number(e.target.value)
                          : type === "date"
                            ? e.target.value || null
                            : e.target.value,
                      )
                    }
                  />
                </div>
              ))}
              <div className="hr-field">
                <label htmlFor="emp-status">Status</label>
                <select
                  id="emp-status"
                  value={form.status ?? "Active"}
                  onChange={(e) => set("status", e.target.value)}
                >
                  {statuses.map((s) => (
                    <option key={s}>{s}</option>
                  ))}
                </select>
              </div>
            </div>
            <div className="hr-actions">
              <Button type="button" variant="outline" onClick={() => setForm(null)}>
                Cancel
              </Button>
              <Button type="submit" disabled={save.isPending}>
                Save Employee
              </Button>
            </div>
          </form>
        )}
        <div className="hr-filters employee-filters">
          <div className="hr-search">
            <input
              ref={searchRef}
              aria-label="Search employees"
              placeholder="Search name, role, email…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <select
            aria-label="Filter department"
            value={department}
            onChange={(e) => setDepartment(e.target.value)}
          >
            <option value="All">All departments</option>
            {departmentPartitions.map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </select>
          <select
            aria-label="Filter employee status"
            value={status}
            onChange={(e) => setStatus(e.target.value)}
          >
            <option value="All">All statuses</option>
            {statuses.map((item) => (
              <option key={item}>{item}</option>
            ))}
          </select>
          <select
            aria-label="Sort employees"
            value={sort}
            onChange={(e) => setSort(e.target.value)}
          >
            <option value="name">Name A–Z</option>
            <option value="department">Department</option>
            <option value="joining_date">Join date</option>
          </select>
        </div>
        <ExportButtons
          name="employees"
          title="Employee list"
          headers={exportHeaders}
          rows={exportRows}
        />
        <div className="hr-filter-summary" aria-live="polite">
          <strong>{shown.length}</strong>
          <span>{shown.length === 1 ? "employee" : "employees"} found</span>
          {(search.trim() || department !== "All" || status !== "All") && (
            <button
              type="button"
              onClick={() => {
                setSearch("");
                setDepartment("All");
                setStatus("All");
              }}
            >
              Clear filters
            </button>
          )}
          <span className="hr-keyboard-hint">
            <kbd>/</kbd> Search
          </span>
        </div>
        <div className="hr-table-scroll employee-table-scroll">
          <table className="hr-table">
            <thead>
              <tr>
                {[
                  "ID",
                  "Name",
                  "Department",
                  "Designation",
                  "Manager",
                  "Joined",
                  ...(salary ? ["Basic Salary"] : []),
                  "Status",
                  "Documents",
                  "",
                ].map((h) => (
                  <th key={h}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {shown.map((e) => (
                <tr key={e.id}>
                  <td>{e.code}</td>
                  <td>
                    <button
                      type="button"
                      className="employee-profile-link"
                      aria-label={`Open profile for ${e.name}`}
                      onClick={() => setProfileEmployee(e)}
                    >
                      {e.name}
                    </button>
                    <br />
                    <small>{e.email}</small>
                  </td>
                  <td>{e.department}</td>
                  <td>{e.role}</td>
                  <td>{e.manager}</td>
                  <td>{e.joining_date ?? "—"}</td>
                  {salary && <td>{Number(e.basic_salary).toLocaleString()}</td>}
                  <td>
                    {manage ? (
                      <select
                        className="employee-status-select"
                        aria-label={`Status of ${e.name}`}
                        value={e.status}
                        onChange={(ev) => changeStatus(e, ev.target.value)}
                      >
                        {statuses.map((s) => (
                          <option key={s}>{s}</option>
                        ))}
                      </select>
                    ) : (
                      <span
                        className={`hr-status ${e.status !== "Active" ? "hr-status-neutral" : ""}`}
                      >
                        {e.status}
                      </span>
                    )}
                  </td>
                  <td className="employee-documents-cell">
                    {manage ? (
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        aria-label={`Manage documents for ${e.name}`}
                        onClick={() => setDocumentsEmployee(e)}
                      >
                        <FileText aria-hidden="true" />
                        Documents
                      </Button>
                    ) : (
                      <span className="employee-documents-restricted">Restricted</span>
                    )}
                  </td>
                  <td className="whitespace-nowrap">
                    <Button asChild variant="ghost" size="icon" aria-label={`Email ${e.name}`}>
                      <a href={`mailto:${e.email}`}>
                        <Mail />
                      </a>
                    </Button>
                    <Button asChild variant="ghost" size="icon" aria-label={`Call ${e.name}`}>
                      <a href={`tel:${e.phone}`}>
                        <Phone />
                      </a>
                    </Button>
                    {manage && (
                      <>
                        <Button
                          variant="ghost"
                          size="icon"
                          aria-label={`Edit ${e.name}`}
                          onClick={() => setForm({ ...e })}
                        >
                          <Pencil />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          aria-label={`Delete ${e.name}`}
                          onClick={() => setDeleteEmployee(e)}
                        >
                          <Trash2 />
                        </Button>
                      </>
                    )}
                  </td>
                </tr>
              ))}
              {!isLoading && !isError && shown.length === 0 && (
                <tr>
                  <td colSpan={salary ? 10 : 9} className="hr-empty">
                    No employees match those filters. Try broadening your search.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
        {profileEmployee && (
          <EmployeeProfile employee={profileEmployee} onClose={() => setProfileEmployee(null)} />
        )}
      </section>
      <EmployeeDocumentsDialog
        employee={documentsEmployee}
        onClose={() => setDocumentsEmployee(null)}
      />
      <AlertDialog
        open={Boolean(deleteEmployee)}
        onOpenChange={(open) => !open && setDeleteEmployee(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete {deleteEmployee?.name}?</AlertDialogTitle>
            <AlertDialogDescription>
              This removes the employee from the workspace directory. This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              onClick={() => {
                if (!deleteEmployee) return;
                del.mutate(deleteEmployee.id, {
                  onSuccess: () => {
                    toast.success(`${deleteEmployee.name} deleted.`);
                    logActivity("Deleted employee", deleteEmployee.name);
                    setEmployeeDocuments((current) =>
                      current.filter((item) => item.employeeId !== deleteEmployee.id),
                    );
                    setDeleteEmployee(null);
                  },
                  onError: (err) => toast.error(err.message),
                });
              }}
            >
              Delete employee
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
