import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  canManage,
  academicPortalSections,
  adminSections,
  employeeModules,
  financeSections,
  useHR,
  type AcademicPortalSection,
  type AdminSection,
  type EmployeeModule,
  type FinanceSection,
} from "./context";
import { useEmployees } from "./db";

const moduleDescriptions: Record<EmployeeModule, string> = {
  Finance: "Payroll, transactions, and financial reporting",
  Admin: "Employee records, leave approvals, and certificates",
  Academics: "Schedules, notes, and academic examinations",
};

export function AccessSetupPage() {
  const { data: employees = [] } = useEmployees();
  const { employeeModuleAccess, setEmployeeModuleAccess, employeeCredentials, role, logActivity } =
    useHR();
  const [employeeId, setEmployeeId] = useState("");
  const [selectedModules, setSelectedModules] = useState<EmployeeModule[]>([]);
  const [selectedFinanceSections, setSelectedFinanceSections] = useState<FinanceSection[]>([]);
  const [selectedAdminSections, setSelectedAdminSections] = useState<AdminSection[]>([]);
  const [selectedAcademicPortalSections, setSelectedAcademicPortalSections] = useState<
    AcademicPortalSection[]
  >([]);
  const manageableEmployees = employees.filter((employee) => employee.status !== "Terminated");
  const selectedEmployee = manageableEmployees.find((employee) => employee.id === employeeId);

  function chooseEmployee(nextEmployeeId: string) {
    setEmployeeId(nextEmployeeId);
    const assignment = employeeModuleAccess.find((item) => item.employeeId === nextEmployeeId);
    setSelectedModules(assignment?.modules ?? []);
    setSelectedFinanceSections(assignment?.financeSections ?? []);
    setSelectedAdminSections(assignment?.adminSections ?? []);
    setSelectedAcademicPortalSections(assignment?.academicPortalSections ?? []);
  }

  function toggleModule(module: EmployeeModule) {
    const isSelected = selectedModules.includes(module);
    setSelectedModules((current) =>
      isSelected ? current.filter((item) => item !== module) : [...current, module],
    );
    if (module === "Finance" && isSelected) setSelectedFinanceSections([]);
    if (module === "Admin" && isSelected) setSelectedAdminSections([]);
    if (module === "Academics" && isSelected) setSelectedAcademicPortalSections([]);
  }

  function toggleFinanceSection(section: FinanceSection) {
    setSelectedFinanceSections((current) =>
      current.includes(section)
        ? current.filter((item) => item !== section)
        : [...current, section],
    );
    setSelectedModules((current) =>
      current.includes("Finance") ? current : [...current, "Finance"],
    );
  }

  function toggleAdminSection(section: AdminSection) {
    setSelectedAdminSections((current) =>
      current.includes(section)
        ? current.filter((item) => item !== section)
        : [...current, section],
    );
    setSelectedModules((current) => (current.includes("Admin") ? current : [...current, "Admin"]));
  }

  function toggleAcademicPortalSection(section: AcademicPortalSection) {
    setSelectedAcademicPortalSections((current) =>
      current.includes(section)
        ? current.filter((item) => item !== section)
        : [...current, section],
    );
    setSelectedModules((current) =>
      current.includes("Academics") ? current : [...current, "Academics"],
    );
  }

  function saveAccess(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!selectedEmployee) {
      toast.error("Choose an active employee first.");
      return;
    }

    setEmployeeModuleAccess((current) => {
      const remaining = current.filter((item) => item.employeeId !== selectedEmployee.id);
      return selectedModules.length
        ? [
            ...remaining,
            {
              employeeId: selectedEmployee.id,
              employeeName: selectedEmployee.name,
              modules: selectedModules,
              financeSections: selectedFinanceSections,
              adminSections: selectedAdminSections,
              academicPortalSections: selectedAcademicPortalSections,
            },
          ]
        : remaining;
    });
    logActivity(
      "Updated module access",
      `${selectedEmployee.name}: ${
        [
          ...selectedModules,
          ...selectedFinanceSections.map((section) => `Finance · ${section}`),
          ...selectedAdminSections.map((section) => `Admin · ${section}`),
          ...selectedAcademicPortalSections.map((section) => `Academics · ${section}`),
        ].join(", ") || "all modules revoked"
      }`,
    );
    toast.success(`Module access updated for ${selectedEmployee.code} in this session.`);
  }

  function revokeModule(employeeIdToUpdate: string, module: EmployeeModule) {
    const assignment = employeeModuleAccess.find((item) => item.employeeId === employeeIdToUpdate);
    if (!assignment) return;
    const modules = assignment.modules.filter((item) => item !== module);
    const remainingFinanceSections = module === "Finance" ? [] : assignment.financeSections;
    const remainingAdminSections = module === "Admin" ? [] : assignment.adminSections;
    const remainingAcademicPortalSections =
      module === "Academics" ? [] : assignment.academicPortalSections;
    setEmployeeModuleAccess((current) =>
      modules.length ||
      remainingFinanceSections.length ||
      remainingAdminSections.length ||
      remainingAcademicPortalSections.length
        ? current.map((item) =>
            item.employeeId === employeeIdToUpdate
              ? {
                  ...item,
                  modules,
                  financeSections: remainingFinanceSections,
                  adminSections: remainingAdminSections,
                  academicPortalSections: remainingAcademicPortalSections,
                }
              : item,
          )
        : current.filter((item) => item.employeeId !== employeeIdToUpdate),
    );
    logActivity("Revoked module access", `${assignment.employeeName}: ${module}`);
    toast.success(`${module} access revoked.`);
  }

  function revokeFinanceSection(employeeIdToUpdate: string, section: FinanceSection) {
    const assignment = employeeModuleAccess.find((item) => item.employeeId === employeeIdToUpdate);
    if (!assignment) return;
    setEmployeeModuleAccess((current) =>
      current.map((item) =>
        item.employeeId === employeeIdToUpdate
          ? {
              ...item,
              financeSections: item.financeSections.filter((assigned) => assigned !== section),
            }
          : item,
      ),
    );
    logActivity("Revoked finance section access", `${assignment.employeeName}: ${section}`);
    toast.success(`${section} access revoked.`);
  }

  function revokeAdminSection(employeeIdToUpdate: string, section: AdminSection) {
    const assignment = employeeModuleAccess.find((item) => item.employeeId === employeeIdToUpdate);
    if (!assignment) return;
    setEmployeeModuleAccess((current) =>
      current.map((item) =>
        item.employeeId === employeeIdToUpdate
          ? {
              ...item,
              adminSections: item.adminSections.filter((assigned) => assigned !== section),
            }
          : item,
      ),
    );
    logActivity("Revoked admin section access", `${assignment.employeeName}: ${section}`);
    toast.success(`${section} access revoked.`);
  }

  function revokeAcademicPortalSection(employeeIdToUpdate: string, section: AcademicPortalSection) {
    const assignment = employeeModuleAccess.find((item) => item.employeeId === employeeIdToUpdate);
    if (!assignment) return;
    setEmployeeModuleAccess((current) =>
      current.map((item) =>
        item.employeeId === employeeIdToUpdate
          ? {
              ...item,
              academicPortalSections: item.academicPortalSections.filter(
                (assigned) => assigned !== section,
              ),
            }
          : item,
      ),
    );
    logActivity("Revoked academics section access", `${assignment.employeeName}: ${section}`);
    toast.success(`${section} access revoked.`);
  }

  if (!canManage(role)) {
    return (
      <section className="access-setup-page">
        <div className="hr-panel">
          <h2>HR access required</h2>
          <p>Only HR Managers and Admins can configure employee module access.</p>
        </div>
      </section>
    );
  }

  return (
    <section className="access-setup-page">
      <Tabs defaultValue="credential-creation" className="access-setup-tabs">
        <TabsList aria-label="Access setup sections" className="access-setup-tab-list">
          <TabsTrigger value="access-control">Access Control</TabsTrigger>
          <TabsTrigger value="credential-creation">Credential Creation</TabsTrigger>
        </TabsList>
        <TabsContent value="access-control" className="access-setup-tab-content">
          <form className="hr-panel access-setup-form" onSubmit={saveAccess}>
            <div className="access-form-heading">
              <span className="ats-eyebrow">ACCESS CONTROL</span>
              <h3>Configure employee access</h3>
              <p>Select an employee and assign the modules they are allowed to use.</p>
            </div>

            <div className="access-form-section">
              <div className="hr-field access-employee-field">
                <label htmlFor="access-employee">Employee</label>
                <select
                  id="access-employee"
                  value={employeeId}
                  onChange={(event) => chooseEmployee(event.target.value)}
                  required
                >
                  <option value="">Select an employee</option>
                  {manageableEmployees.map((employee) => (
                    <option key={employee.id} value={employee.id}>
                      {employee.code} · {employee.name}
                    </option>
                  ))}
                </select>
                <small>Existing module permissions will load automatically.</small>
              </div>
            </div>

            <fieldset className="access-module-options">
              <legend>Module access</legend>
              <p>Choose one or more modules for this employee.</p>
              {employeeModules.map((module) => (
                <label className="access-module-option" key={module}>
                  <input
                    type="checkbox"
                    aria-label={`Grant access to the ${module} module`}
                    checked={selectedModules.includes(module)}
                    onChange={() => toggleModule(module)}
                  />
                  <span>
                    <strong>{module}</strong>
                    <small>{moduleDescriptions[module]}</small>
                  </span>
                </label>
              ))}
            </fieldset>

            {selectedModules.includes("Finance") && (
              <fieldset className="access-module-options access-submodule-sections">
                <legend>Finance section access</legend>
                {financeSections.map((section) => (
                  <label className="access-module-option" key={section}>
                    <input
                      type="checkbox"
                      aria-label={`Grant access to Finance: ${section}`}
                      checked={selectedFinanceSections.includes(section)}
                      onChange={() => toggleFinanceSection(section)}
                    />
                    <span>
                      <strong>{section}</strong>
                      <small>Grant access to Finance: {section}</small>
                    </span>
                  </label>
                ))}
              </fieldset>
            )}

            {selectedModules.includes("Admin") && (
              <fieldset className="access-module-options access-submodule-sections">
                <legend>Admin section access</legend>
                {adminSections.map((section) => (
                  <label className="access-module-option" key={section}>
                    <input
                      type="checkbox"
                      aria-label={`Grant access to Admin: ${section}`}
                      checked={selectedAdminSections.includes(section)}
                      onChange={() => toggleAdminSection(section)}
                    />
                    <span>
                      <strong>{section}</strong>
                      <small>Grant access to Admin: {section}</small>
                    </span>
                  </label>
                ))}
              </fieldset>
            )}

            {selectedModules.includes("Academics") && (
              <fieldset className="access-module-options access-submodule-sections">
                <legend>Academics section access</legend>
                {academicPortalSections.map((section) => (
                  <label className="access-module-option" key={section}>
                    <input
                      type="checkbox"
                      aria-label={`Grant access to Academics: ${section}`}
                      checked={selectedAcademicPortalSections.includes(section)}
                      onChange={() => toggleAcademicPortalSection(section)}
                    />
                    <span>
                      <strong>{section}</strong>
                      <small>Grant access to Academics: {section}</small>
                    </span>
                  </label>
                ))}
              </fieldset>
            )}

            <div className="hr-actions">
              <Button type="submit" disabled={!selectedEmployee}>
                Save module access
              </Button>
            </div>
          </form>

          <div className="hr-panel access-assignment-panel">
            <div className="time-off-section-heading">
              <div>
                <h3>Current assignments</h3>
                <p>{employeeModuleAccess.length} employees have module access in this session.</p>
              </div>
            </div>
            {employeeModuleAccess.length ? (
              <div className="hr-table-scroll">
                <table className="hr-table">
                  <thead>
                    <tr>
                      <th>Employee ID</th>
                      <th>Employee</th>
                      <th>Module access</th>
                    </tr>
                  </thead>
                  <tbody>
                    {employeeModuleAccess.map((assignment) => (
                      <tr key={assignment.employeeId}>
                        <td>
                          {manageableEmployees.find(
                            (employee) => employee.id === assignment.employeeId,
                          )?.code ?? assignment.employeeId}
                        </td>
                        <td>{assignment.employeeName}</td>
                        <td>
                          <div className="access-assignment-modules">
                            {assignment.modules.map((module) => (
                              <span className="access-module-badge" key={module}>
                                {module}
                                <button
                                  type="button"
                                  aria-label={`Revoke ${module} access for ${assignment.employeeName}`}
                                  onClick={() => revokeModule(assignment.employeeId, module)}
                                >
                                  Revoke
                                </button>
                              </span>
                            ))}
                            {assignment.financeSections.map((section) => (
                              <span className="access-module-badge" key={`Finance:${section}`}>
                                Finance · {section}
                                <button
                                  type="button"
                                  aria-label={`Revoke Finance ${section} access for ${assignment.employeeName}`}
                                  onClick={() =>
                                    revokeFinanceSection(assignment.employeeId, section)
                                  }
                                >
                                  Revoke
                                </button>
                              </span>
                            ))}
                            {assignment.adminSections.map((section) => (
                              <span className="access-module-badge" key={`Admin:${section}`}>
                                Admin · {section}
                                <button
                                  type="button"
                                  aria-label={`Revoke Admin ${section} access for ${assignment.employeeName}`}
                                  onClick={() => revokeAdminSection(assignment.employeeId, section)}
                                >
                                  Revoke
                                </button>
                              </span>
                            ))}
                            {assignment.academicPortalSections.map((section) => (
                              <span className="access-module-badge" key={`Academics:${section}`}>
                                Academics · {section}
                                <button
                                  type="button"
                                  aria-label={`Revoke Academics ${section} access for ${assignment.employeeName}`}
                                  onClick={() =>
                                    revokeAcademicPortalSection(assignment.employeeId, section)
                                  }
                                >
                                  Revoke
                                </button>
                              </span>
                            ))}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <p className="access-empty">No module access has been assigned yet.</p>
            )}
          </div>
        </TabsContent>
        <TabsContent value="credential-creation" className="access-setup-tab-content">
          <div className="hr-panel access-assignment-panel">
            <div className="time-off-section-heading">
              <div>
                <h3>Current credentials</h3>
                <p>
                  {employeeCredentials.length} employees have credentials configured in this
                  session.
                </p>
              </div>
            </div>
            {employeeCredentials.length ? (
              <div className="hr-table-scroll">
                <table className="hr-table">
                  <thead>
                    <tr>
                      <th>Employee ID</th>
                      <th>Employee</th>
                      <th>Temporary password</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {employeeCredentials.map((credential) => {
                      const employee = manageableEmployees.find(
                        (item) => item.id === credential.employeeId,
                      );
                      return (
                        <tr key={credential.employeeId}>
                          <td>{employee?.code ?? credential.employeeId}</td>
                          <td>{employee?.name ?? "Employee unavailable"}</td>
                          <td>
                            <code>{credential.password}</code>
                          </td>
                          <td>Session only</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            ) : (
              <p className="access-empty">
                Employee ID and temporary password appear here after hiring.
              </p>
            )}
          </div>
        </TabsContent>
      </Tabs>
    </section>
  );
}
