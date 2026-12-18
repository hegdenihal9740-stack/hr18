import { fireEvent, render, screen, cleanup, waitFor, within } from "@testing-library/react";
import type { ReactElement } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  createMemoryHistory,
  createRootRoute,
  createRoute,
  createRouter,
  Outlet,
  RouterProvider,
} from "@tanstack/react-router";
import { HRProvider } from "@/features/hr/store";
import { HRShell } from "@/features/hr/shell";
import { useHR, type Role } from "@/features/hr/context";
import { HiringPage } from "@/features/hr/hiring";
import { PayrollPage } from "@/features/hr/payroll";
import { RecordsPage } from "@/features/hr/records";
import { EmployeesPage } from "@/features/hr/employees";
import { LeavePage } from "@/features/hr/time-off";
import { AttendancePage } from "@/features/hr/attendance";
import { DashboardPage } from "@/features/hr/dashboard";
import { ReportsPage } from "@/features/hr/reports";
import { AccessSetupPage } from "@/features/hr/access-setup";

// Pages read employees and payroll sheets from the app database through react-query,
// so tests need the same QueryClientProvider the root route supplies (src/routes/__root.tsx)
// plus a stand-in database they can seed and read back.
const db = vi.hoisted(() => ({
  employees: [
    {
      id: "1",
      code: "EMP001",
      name: "John Doe",
      department: "IT",
      role: "Software Engineer",
      status: "Active",
    },
    {
      id: "2",
      code: "EMP002",
      name: "Jane Smith",
      department: "Marketing",
      role: "Marketing Manager",
      status: "Active",
    },
    {
      id: "3",
      code: "EMP003",
      name: "Bob Johnson",
      department: "Finance",
      role: "Accountant",
      status: "Active",
    },
  ] as Array<Record<string, unknown>>,
  payrollRows: null as string[][] | null,
  employeeError: null as Error | null,
}));

vi.mock("@/integrations/supabase/client", () => ({
  supabase: {
    from: (table: string) => {
      const builder: Record<string, unknown> = {
        select: () => builder,
        order: () => builder,
        eq: () => builder,
        maybeSingle: () =>
          Promise.resolve({ data: db.payrollRows ? { rows: db.payrollRows } : null, error: null }),
        upsert: (value: { rows: string[][] }) => {
          db.payrollRows = value.rows;
          return Promise.resolve({ error: null });
        },
        then: (resolve: (value: unknown) => void) =>
          Promise.resolve({
            data: table === "employees" && !db.employeeError ? db.employees : null,
            error: table === "employees" ? db.employeeError : null,
          }).then(resolve),
      };
      return builder;
    },
  },
}));

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  db.employeeError = null;
  db.payrollRows = null;
});

function renderHR(ui: ReactElement, initialRole: Role = "Admin") {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={client}>
      <HRProvider initialRole={initialRole}>{ui}</HRProvider>
    </QueryClientProvider>,
  );
}

function renderHRShell(initialEntry: "/dashboard" | "/hiring") {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const rootRoute = createRootRoute({
    component: () => (
      <QueryClientProvider client={client}>
        <HRProvider>
          <HRShell>
            <Outlet />
          </HRShell>
        </HRProvider>
      </QueryClientProvider>
    ),
  });
  const dashboardRoute = createRoute({
    getParentRoute: () => rootRoute,
    path: "/dashboard",
    component: () => <div>Dashboard route</div>,
  });
  const hiringRoute = createRoute({
    getParentRoute: () => rootRoute,
    path: "/hiring",
    component: () => <div>Hiring route</div>,
  });
  const router = createRouter({
    routeTree: rootRoute.addChildren([dashboardRoute, hiringRoute]),
    history: createMemoryHistory({ initialEntries: [initialEntry] }),
  });
  return render(<RouterProvider router={router} />);
}

function DemoRoleSwitcher() {
  const { setRole } = useHR();
  return <button onClick={() => setRole("Director")}>Switch to Director</button>;
}

function renderDashboardHR() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const rootRoute = createRootRoute({
    component: () => (
      <QueryClientProvider client={client}>
        <HRProvider>
          <Outlet />
        </HRProvider>
      </QueryClientProvider>
    ),
  });
  const dashboardRoute = createRoute({
    getParentRoute: () => rootRoute,
    path: "/",
    component: DashboardPage,
  });
  const router = createRouter({
    routeTree: rootRoute.addChildren([dashboardRoute]),
    history: createMemoryHistory({ initialEntries: ["/"] }),
  });
  return render(<RouterProvider router={router} />);
}

describe("Native HR interactions", () => {
  it("goes back through HR pages and falls back to Dashboard on direct entry", async () => {
    renderHRShell("/hiring");
    const backButton = await screen.findByRole("button", { name: "Go back" });

    expect(screen.queryByRole("combobox", { name: "Role" })).not.toBeInTheDocument();
    expect(screen.queryByText(/demo/i)).not.toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "Reports" })).not.toBeInTheDocument();
    await waitFor(() => expect(backButton).toBeEnabled());
    fireEvent.click(screen.getByRole("link", { name: "Dashboard" }));
    expect(await screen.findByText("Dashboard route")).toBeInTheDocument();

    fireEvent.click(backButton);
    expect(await screen.findByText("Hiring route")).toBeInTheDocument();

    fireEvent.click(backButton);
    expect(await screen.findByText("Dashboard route")).toBeInTheDocument();
    await waitFor(() => expect(backButton).toBeDisabled());
  });

  it("keeps the employee directory clear when the employee service is unavailable", async () => {
    db.employeeError = new Error("Connection refused");
    renderHR(<EmployeesPage />);

    expect(await screen.findByText("John Doe")).toBeInTheDocument();
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Retry connection" })).not.toBeInTheDocument();
  });

  it("keeps the department donut free of tooltip content when its slices are clicked", async () => {
    const { container } = renderHR(<ReportsPage />);

    await screen.findByRole("heading", { name: "Department breakdown" });
    const donut = container.querySelector(".report-donut");
    expect(donut).not.toBeNull();
    if (donut) fireEvent.click(donut);

    expect(donut?.querySelector(".recharts-tooltip-wrapper")).toBeNull();
  });

  it("uploads and previews employee appointment and agreement PDFs", async () => {
    vi.stubGlobal("URL", {
      createObjectURL: vi.fn(() => "blob:employee-document"),
      revokeObjectURL: vi.fn(),
    });
    renderHR(<EmployeesPage />);

    fireEvent.click(
      await screen.findByRole("button", { name: "Manage documents for Alice Brown" }),
    );
    const dialog = await screen.findByRole("dialog");
    const appointmentLetter = new File(["%PDF-1.7"], "appointment-letter.pdf", {
      type: "application/pdf",
    });
    fireEvent.change(
      within(dialog).getByLabelText("Upload Appointment letter PDF for Alice Brown"),
      { target: { files: [appointmentLetter] } },
    );
    expect(await screen.findByText("appointment-letter.pdf")).toBeInTheDocument();

    fireEvent.click(
      screen.getByRole("button", { name: "View Appointment letter for Alice Brown" }),
    );
    expect(await screen.findByTitle("Preview appointment-letter.pdf")).toHaveAttribute(
      "src",
      "blob:employee-document",
    );

    const agreement = new File(["%PDF-1.7"], "employment-agreement.pdf", {
      type: "application/pdf",
    });
    fireEvent.change(
      within(dialog).getByLabelText("Upload Employment agreement PDF for Alice Brown"),
      { target: { files: [agreement] } },
    );
    expect(await screen.findByText("employment-agreement.pdf")).toBeInTheDocument();
  });

  it("splits recruitment stages between the Hiring and Recruitment tabs", async () => {
    renderHR(<HiringPage />);

    const hiringTab = screen.getByRole("tab", { name: "Hiring" });
    const recruitmentTab = screen.getByRole("tab", { name: "Recruitment" });
    expect(hiringTab).toHaveAttribute("id", "tab-Recruitment");
    expect(recruitmentTab).toHaveAttribute("id", "tab-Hiring");
    expect(hiringTab).toHaveAttribute("aria-selected", "true");
    expect(
      await screen.findByRole("heading", { name: "Recruitment pipeline" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("region", { name: "Screening candidates" })).toBeInTheDocument();
    expect(screen.queryByRole("region", { name: "Interview candidates" })).not.toBeInTheDocument();

    fireEvent.click(recruitmentTab);
    expect(await screen.findByRole("heading", { name: "Job Requirements" })).toBeInTheDocument();
    expect(await screen.findByRole("region", { name: "Interview candidates" })).toBeInTheDocument();
    expect(screen.getByRole("region", { name: "Offer candidates" })).toBeInTheDocument();
    expect(screen.getByRole("region", { name: "Hired candidates" })).toBeInTheDocument();
    expect(screen.getByRole("region", { name: "Rejected candidates" })).toBeInTheDocument();
    expect(screen.queryByRole("region", { name: "Screening candidates" })).not.toBeInTheDocument();

    fireEvent.click(hiringTab);
    expect(
      await screen.findByRole("heading", { name: "Recruitment pipeline" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("region", { name: "Screening candidates" })).toBeInTheDocument();
    expect(screen.queryByRole("region", { name: "Interview candidates" })).not.toBeInTheDocument();
  });

  it("filters employees by input and department", async () => {
    renderHR(<HiringPage />);
    fireEvent.click(screen.getByRole("tab", { name: "Current employees" }));
    fireEvent.change(screen.getByLabelText("Search employees"), { target: { value: "Jane" } });
    expect(await screen.findByText("Jane Smith")).toBeInTheDocument();
    expect(screen.queryByText("John Doe")).not.toBeInTheDocument();
    fireEvent.change(screen.getByLabelText("Filter department"), { target: { value: "IT" } });
    expect(screen.queryByText("Jane Smith")).not.toBeInTheDocument();
  });

  it("maps existing employee departments to the requested filters", async () => {
    db.employeeError = new Error("Connection refused");
    const { container } = renderHR(<EmployeesPage />);

    expect(await screen.findByText("Alice Brown")).toBeInTheDocument();
    expect(container.querySelector(".employee-department-options")).toBeNull();
    const departmentSelect = screen.getByLabelText("Filter department") as HTMLSelectElement;
    expect(Array.from(departmentSelect.options).map((option) => option.textContent)).toEqual([
      "All departments",
      "DevOps",
      "Multimedia",
      "Sales",
      "Management",
    ]);

    fireEvent.change(departmentSelect, { target: { value: "DevOps" } });
    expect(await screen.findByText("John Doe")).toBeInTheDocument();
    expect(screen.getByText("Charlie Wilson")).toBeInTheDocument();
    expect(screen.queryByText("Jane Smith")).not.toBeInTheDocument();

    fireEvent.change(departmentSelect, { target: { value: "Sales" } });
    expect(await screen.findByText("Jane Smith")).toBeInTheDocument();
    expect(screen.getByText("Neha Joshi")).toBeInTheDocument();
    expect(screen.queryByText("John Doe")).not.toBeInTheDocument();

    fireEvent.change(departmentSelect, { target: { value: "Management" } });
    expect(await screen.findByText("Alice Brown")).toBeInTheDocument();
    expect(screen.getByText("Bob Johnson")).toBeInTheDocument();
    expect(screen.queryByText("John Doe")).not.toBeInTheDocument();
  });

  it("links current employees to the employee directory", async () => {
    renderHR(<HiringPage />);
    fireEvent.click(screen.getByRole("tab", { name: "Current employees" }));

    expect(await screen.findByRole("heading", { name: "Current employees" })).toBeInTheDocument();
    expect(
      await screen.findByRole("link", { name: "View Bob Johnson in employee directory" }),
    ).toHaveAttribute("href", "/employees");
  });

  it("filters employees by status and sorts the directory", async () => {
    renderHR(<EmployeesPage />);
    expect(await screen.findByRole("table")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Card view" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Org chart" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Table view" })).not.toBeInTheDocument();

    fireEvent.change(screen.getByLabelText("Filter employee status"), {
      target: { value: "Active" },
    });
    expect(await screen.findByText("Jane Smith")).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText("Sort employees"), { target: { value: "department" } });
    const names = Array.from(document.querySelectorAll(".employee-table-scroll tbody tr")).map(
      (row) => row.querySelectorAll("td")[1]?.textContent?.trim(),
    );
    expect(names.slice(0, 3)).toEqual(["John Doe", "Bob Johnson", "Jane Smith"]);
    expect(names[3]).toContain("Neha Joshi");
  });

  it("opens an employee profile with job and leave details", async () => {
    renderHR(<EmployeesPage />);
    fireEvent.click(await screen.findByRole("button", { name: "Open profile for Bob Johnson" }));

    const profile = await screen.findByRole("dialog");
    expect(profile).toHaveTextContent("Bob Johnson");
    expect(profile).toHaveTextContent("Accountant");
    expect(
      within(profile).queryByRole("heading", { name: "Recent attendance" }),
    ).not.toBeInTheDocument();
    expect(profile).toHaveTextContent("Leave history");
    expect(profile).toHaveTextContent("Annual");
    expect(profile).toHaveTextContent("Approved");
  });

  it("prefills a new employee from a hired candidate", async () => {
    renderHR(<EmployeesPage />, "HR Manager");

    expect(screen.queryByRole("group", { name: "Employee overview" })).not.toBeInTheDocument();
    fireEvent.click(await screen.findByRole("button", { name: "Add Employee" }));
    expect(screen.queryByRole("button", { name: "Save Employee" })).not.toBeInTheDocument();
    expect(document.querySelector(".hr-form-grid")).not.toBeInTheDocument();
    expect(document.querySelector(".hired-employee-picker")).toBeInTheDocument();
    expect(screen.getByRole("list", { name: "Hired employees" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Add Neha Joshi" })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Add Neha Joshi" }));

    expect(screen.getByLabelText("Full Name")).toHaveValue("Neha Joshi");
    expect(screen.getByLabelText("Email")).toHaveValue("neha.joshi@example.com");
    expect(screen.getByLabelText("Employee ID")).toHaveValue("ATS-C7");
    fireEvent.click(screen.getByRole("button", { name: "Save Employee" }));
    expect(await screen.findByText("Neha Joshi")).toBeInTheDocument();
  });

  it("adds a job and reads it back from hiring records", () => {
    renderHR(
      <>
        <HiringPage />
        <RecordsPage />
      </>,
    );
    fireEvent.click(screen.getByRole("button", { name: "Create job requirement" }));
    const fields = {
      "Job Title *": "Support Engineer",
      "Department *": "IT",
      "Number of Vacancies *": "2",
      "Employment Type *": "Full-time",
      "Work Location *": "Remote",
      "Required Experience *": "3 years",
      "Required Skills *": "Support",
      "Job Responsibilities *": "Customer support",
      "Qualification *": "Degree",
    };
    for (const [label, value] of Object.entries(fields))
      fireEvent.change(screen.getByLabelText(label), { target: { value } });
    fireEvent.click(screen.getByRole("button", { name: "Add Job Requirement" }));
    expect(screen.getByText("Support Engineer")).toBeInTheDocument();
    expect(screen.getByText("Remote")).toBeInTheDocument();
  });

  it("keeps payroll changes as drafts until the Director approves them", async () => {
    renderHR(
      <>
        <PayrollPage />
        <RecordsPage />
        <DemoRoleSwitcher />
      </>,
      "HR Manager",
    );
    expect(screen.getByLabelText("Basic Salary row 1").tagName).toBe("OUTPUT");
    expect(screen.getByLabelText("Basic Salary row 1")).toHaveTextContent("78000");
    expect(screen.getByLabelText("Department row 1")).toHaveTextContent("DevOps");
    expect(
      screen.getByLabelText("Days Working in Mangalore Office (Days) row 1"),
    ).toBeInTheDocument();
    expect(screen.getByLabelText("OT row 1").tagName).toBe("OUTPUT");
    expect(screen.getByLabelText("Payment Mode row 1")).toHaveTextContent("Bank Transfer");

    fireEvent.click(screen.getByRole("button", { name: "Request correction" }));
    fireEvent.change(screen.getByLabelText("Basic Salary draft row 1"), {
      target: { value: "3000" },
    });
    fireEvent.change(screen.getByLabelText("LTAE draft row 1"), { target: { value: "500" } });
    fireEvent.change(screen.getByLabelText("Deductions draft row 1"), {
      target: { value: "0" },
    });
    fireEvent.change(screen.getByLabelText("Reason for correction"), {
      target: { value: "Correct John Doe's payroll components." },
    });
    fireEvent.click(screen.getByRole("button", { name: "Send to Director for approval" }));
    expect(await screen.findByText("Payroll Records")).toBeInTheDocument();
    expect(db.payrollRows).toBeNull();

    fireEvent.click(screen.getByRole("button", { name: "Switch to Director" }));
    expect(await screen.findByText("Director review inbox")).toBeInTheDocument();
    expect(screen.getByLabelText("Basic Salary row 1")).toHaveTextContent("78000");
    expect(screen.queryByLabelText("Basic Salary draft row 1")).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Approve & apply" }));
    expect(screen.getByLabelText("Basic Salary row 1")).toHaveTextContent("3000");
    expect(screen.getByLabelText("Net Salary row 1")).toHaveTextContent("3500.00");
    expect(await screen.findByText("Approved")).toBeInTheDocument();
    expect(db.payrollRows).toBeNull();
  }, 30000);

  it("adds a payroll row as a draft and shows it only after Director approval", async () => {
    renderHR(
      <>
        <PayrollPage />
        <DemoRoleSwitcher />
      </>,
      "HR Manager",
    );

    fireEvent.click(screen.getByRole("button", { name: "Request correction" }));
    fireEvent.click(screen.getByRole("button", { name: "Add Row" }));

    const newEmployeeName = await screen.findByLabelText("Employee Name draft row 6");
    expect(document.activeElement).toBe(newEmployeeName);
    fireEvent.click(screen.getByRole("button", { name: "Add Row" }));
    expect(screen.queryByLabelText("Employee Name draft row 7")).not.toBeInTheDocument();
    fireEvent.change(newEmployeeName, { target: { value: "New Payroll Hire" } });
    fireEvent.change(screen.getByLabelText("Department draft row 6"), {
      target: { value: "IT" },
    });
    fireEvent.change(screen.getByLabelText("Basic Salary draft row 6"), {
      target: { value: "50000" },
    });
    fireEvent.change(screen.getByLabelText("Reason for correction"), {
      target: { value: "Add the new employee to payroll." },
    });
    fireEvent.click(screen.getByRole("button", { name: "Send to Director for approval" }));

    expect(screen.queryByLabelText("Employee Name row 6")).not.toBeInTheDocument();
    expect(db.payrollRows).toBeNull();

    fireEvent.click(screen.getByRole("button", { name: "Switch to Director" }));
    expect(await screen.findByText("Director review inbox")).toBeInTheDocument();
    fireEvent.click(screen.getByText("Review proposed payroll (6 rows)"));
    expect(screen.getByText("New Payroll Hire")).toBeInTheDocument();
    expect(screen.queryByLabelText("Employee Name row 6")).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Approve & apply" }));

    expect(screen.getByLabelText("Employee Name row 6")).toHaveTextContent("New Payroll Hire");
    expect(screen.getByLabelText("Basic Salary row 6")).toHaveTextContent("50000");
    expect(await screen.findByText("Approved")).toBeInTheDocument();
    expect(db.payrollRows).toBeNull();
  }, 30000);

  it("keeps the payroll table read-only and edits only the separate correction draft", async () => {
    renderHR(
      <>
        <PayrollPage />
        <DemoRoleSwitcher />
      </>,
      "HR Manager",
    );

    const salaryField = await screen.findByLabelText("Basic Salary row 1");
    expect(salaryField.tagName).toBe("OUTPUT");
    expect(screen.getByRole("button", { name: "Request correction" })).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Request correction" }));
    expect(screen.getByLabelText("Basic Salary draft row 1")).not.toHaveAttribute("readonly");
    fireEvent.click(screen.getByRole("button", { name: "Add Row" }));
    expect(await screen.findByLabelText("Basic Salary draft row 2")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Cancel" }));

    fireEvent.click(screen.getByRole("button", { name: "Switch to Director" }));
    expect(screen.getByLabelText("Basic Salary row 1").tagName).toBe("OUTPUT");
    expect(screen.queryByRole("button", { name: "Request correction" })).not.toBeInTheDocument();
  }, 30000);

  it("shows approvals to HR without an employee request form", async () => {
    renderHR(<LeavePage />);
    expect(screen.queryByRole("heading", { name: "Request time off" })).not.toBeInTheDocument();
    const approveButton = await screen.findByRole("button", { name: "Approve" });
    const requestRow = approveButton.closest("tr");
    expect(requestRow).toHaveTextContent("Pending");
    fireEvent.click(approveButton);
    expect(requestRow).toHaveTextContent("Approved");
  });

  it("assigns and revokes prototype employee module access for HR", async () => {
    renderHR(<AccessSetupPage />, "HR Manager");
    fireEvent.mouseDown(screen.getByRole("tab", { name: "Access Control" }), {
      button: 0,
      ctrlKey: false,
    });

    await waitFor(() => {
      expect(
        screen.getByLabelText("Employee ID").querySelector('option[value="1"]'),
      ).not.toBeNull();
    });
    fireEvent.change(screen.getByLabelText("Employee ID"), { target: { value: "1" } });
    fireEvent.click(screen.getByLabelText("Grant access to the Finance module"));
    fireEvent.click(screen.getByLabelText("Grant access to Finance: Dashboard"));
    fireEvent.click(screen.getByLabelText("Grant access to Finance: Financial Reports"));
    fireEvent.click(screen.getByLabelText("Grant access to the Admin module"));
    fireEvent.click(screen.getByLabelText("Grant access to Admin: Batch Allocation"));
    fireEvent.click(screen.getByLabelText("Grant access to Admin: Certificates"));
    fireEvent.click(screen.getByLabelText("Grant access to the Academics module"));
    fireEvent.click(screen.getByLabelText("Grant access to Academics: My Class Schedule"));
    fireEvent.click(screen.getByLabelText("Grant access to Academics: Examinations"));
    fireEvent.click(screen.getByRole("button", { name: "Save module access" }));

    expect(await screen.findByText("Current assignments")).toBeInTheDocument();
    expect(screen.getByText("John Doe")).toBeInTheDocument();
    expect(screen.getByRole("cell", { name: "EMP001" })).toBeInTheDocument();
    expect(screen.getByText("Finance", { selector: ".access-module-badge" })).toBeInTheDocument();
    expect(screen.getByText("Finance · Dashboard")).toBeInTheDocument();
    expect(screen.getByText("Finance · Financial Reports")).toBeInTheDocument();
    expect(screen.getByText("Admin", { selector: ".access-module-badge" })).toBeInTheDocument();
    expect(screen.getByText("Admin · Batch Allocation")).toBeInTheDocument();
    expect(screen.getByText("Admin · Certificates")).toBeInTheDocument();
    expect(screen.getByText("Academics", { selector: ".access-module-badge" })).toBeInTheDocument();
    expect(screen.getByText("Academics · My Class Schedule")).toBeInTheDocument();
    expect(screen.getByText("Academics · Examinations")).toBeInTheDocument();

    fireEvent.click(
      screen.getByRole("button", { name: "Revoke Admin Batch Allocation access for John Doe" }),
    );
    expect(screen.queryByText("Admin · Batch Allocation")).not.toBeInTheDocument();
    expect(screen.getByText("Admin · Certificates")).toBeInTheDocument();

    fireEvent.click(
      screen.getByRole("button", {
        name: "Revoke Academics My Class Schedule access for John Doe",
      }),
    );
    expect(screen.queryByText("Academics · My Class Schedule")).not.toBeInTheDocument();
    expect(screen.getByText("Academics · Examinations")).toBeInTheDocument();

    fireEvent.click(
      screen.getByRole("button", { name: "Revoke Finance Dashboard access for John Doe" }),
    );
    expect(screen.queryByText("Finance · Dashboard")).not.toBeInTheDocument();
    expect(screen.getByText("Finance · Financial Reports")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Revoke Finance access for John Doe" }));
    expect(
      screen.queryByText("Finance", { selector: ".access-module-badge" }),
    ).not.toBeInTheDocument();
    expect(screen.queryByText("Finance · Financial Reports")).not.toBeInTheDocument();
    expect(screen.getByText("Admin", { selector: ".access-module-badge" })).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Revoke Admin access for John Doe" }));
    expect(
      screen.queryByText("Admin", { selector: ".access-module-badge" }),
    ).not.toBeInTheDocument();
    expect(screen.queryByText("Admin · Certificates")).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Revoke Academics access for John Doe" }));
    expect(
      screen.queryByText("Academics", { selector: ".access-module-badge" }),
    ).not.toBeInTheDocument();
    expect(screen.queryByText("Academics · Examinations")).not.toBeInTheDocument();
  });

  it("shows generated credentials by default without manual password fields", () => {
    renderHR(<AccessSetupPage />, "HR Manager");
    expect(screen.queryByText(/demo/i)).not.toBeInTheDocument();
    expect(screen.getByRole("tab", { name: "Credential Creation" })).toHaveAttribute(
      "aria-selected",
      "true",
    );

    const credentialPanel = screen.getByRole("tabpanel", { name: "Credential Creation" });
    expect(
      within(credentialPanel).getByRole("heading", { name: "Current credentials" }),
    ).toBeInTheDocument();
    expect(
      within(credentialPanel).getByText(
        "Employee ID and temporary password appear here after hiring.",
      ),
    ).toBeInTheDocument();
    expect(within(credentialPanel).queryByLabelText("Password")).not.toBeInTheDocument();
    expect(
      within(credentialPanel).queryByRole("button", { name: "Create credentials" }),
    ).not.toBeInTheDocument();
    expect(screen.queryByRole("tab", { name: "Access Control" })).toBeInTheDocument();
  });

  it("restricts module access setup to HR managers and admins", () => {
    renderHR(<AccessSetupPage />, "Staff");

    expect(screen.getByRole("heading", { name: "HR access required" })).toBeInTheDocument();
    expect(screen.queryByLabelText("Employee")).not.toBeInTheDocument();
  });

  it("shows workforce, pending leave, attendance, and activity on the dashboard", async () => {
    renderDashboardHR();

    expect(await screen.findByRole("heading", { name: "Workforce overview" })).toBeInTheDocument();
    expect(await screen.findByRole("heading", { name: "Reports" })).toBeInTheDocument();
    expect(
      await screen.findByRole("heading", { name: "Department breakdown" }),
    ).toBeInTheDocument();
    expect(screen.getByText("Active employees")).toBeInTheDocument();
    expect(
      await screen.findByRole("heading", { name: "Employee Performance Dashboard" }),
    ).toBeInTheDocument();
    expect(screen.getByText("1 request waiting for review.")).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Attendance" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Recent activity" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Review requests" })).toHaveAttribute("href", "/leave");
  });

  it("omits the attendance clock controls while keeping the attendance log", async () => {
    renderHR(<AttendancePage />);
    expect(await screen.findByRole("heading", { name: "Attendance log" })).toBeInTheDocument();
    expect(screen.queryByLabelText("Attendance employee")).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Check in" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Check out" })).not.toBeInTheDocument();
  });

  it("shows all employees in the attendance log, even without a record", async () => {
    renderHR(<AttendancePage />);

    await screen.findByRole("cell", { name: "Jane Smith" });
    const employeeRows = screen.getAllByRole("row").slice(1);
    const employeeCount = employeeRows.length;
    expect(employeeCount).toBeGreaterThan(0);
    expect(screen.getByText(`${employeeCount} people`)).toBeInTheDocument();
    expect(screen.getAllByRole("row")).toHaveLength(employeeCount + 1);
    expect(screen.getByRole("row", { name: /Neha Joshi/ })).toHaveTextContent("Not recorded");
  });

  it("opens an employee's monthly attendance history from the name", async () => {
    renderHR(<AttendancePage />);

    fireEvent.click(
      await screen.findByRole("button", { name: "View monthly attendance for Alice Brown" }),
    );

    const dialog = await screen.findByRole("dialog");
    expect(dialog).toHaveTextContent("Alice Brown attendance");
    const summary = screen.getByRole("group", { name: "Monthly attendance summary" });
    expect(summary).toHaveTextContent("Present");
    expect(summary).toHaveTextContent("Half day");
    expect(summary).toHaveTextContent("Absent");
    expect(summary).toHaveTextContent("Not recorded");
    expect(within(summary).queryByText("Incomplete", { exact: true })).not.toBeInTheDocument();
    expect(dialog.querySelector(".attendance-calendar-grid")).toBeInTheDocument();
    expect(dialog.querySelectorAll(".attendance-calendar-day-present").length).toBeGreaterThan(0);
    expect(dialog.querySelectorAll(".attendance-calendar-day-half-day").length).toBeGreaterThan(0);
    expect(dialog.querySelectorAll(".attendance-calendar-day-absent").length).toBeGreaterThan(0);
    expect(screen.getAllByRole("button", { name: /Half day$/ }).length).toBeGreaterThan(0);
    expect(screen.getByRole("button", { name: "Previous attendance month" })).toBeInTheDocument();
    const monthLabel = dialog.querySelector(".attendance-month-controls strong")?.textContent ?? "";
    expect(monthLabel).not.toBe("");

    fireEvent.click(screen.getByRole("button", { name: "Previous attendance month" }));
    await waitFor(() =>
      expect(dialog.querySelector(".attendance-month-controls strong")).not.toHaveTextContent(
        monthLabel,
      ),
    );
    fireEvent.click(screen.getByRole("button", { name: "Next attendance month" }));
    await waitFor(() =>
      expect(dialog.querySelector(".attendance-month-controls strong")).toHaveTextContent(
        monthLabel,
      ),
    );

    fireEvent.click(screen.getByRole("button", { name: "Day-wise check-in / check-out" }));
    const daywiseTable = dialog.querySelector(".attendance-daywise-table");
    expect(daywiseTable).toBeInTheDocument();
    expect(daywiseTable).toHaveTextContent("Check in");
    expect(daywiseTable).toHaveTextContent("Check out");
    expect(daywiseTable?.querySelectorAll("tbody tr").length).toBeGreaterThan(20);
    const halfDayRow = Array.from(daywiseTable?.querySelectorAll("tbody tr") ?? []).find((row) =>
      row.textContent?.includes("Half day"),
    );
    expect(halfDayRow?.textContent).toContain("09:07");
    expect(halfDayRow?.textContent).toContain("12:00");

    fireEvent.click(screen.getByRole("button", { name: "Back to calendar" }));
    expect(dialog.querySelector(".attendance-daywise-table")).not.toBeInTheDocument();
    expect(dialog.querySelector(".attendance-calendar-grid")).toBeInTheDocument();
  });

  it("labels approved leave in the monthly attendance history", async () => {
    renderHR(<AttendancePage />);
    fireEvent.click(
      await screen.findByRole("button", { name: "View monthly attendance for Bob Johnson" }),
    );

    const previousMonth = screen.getByRole("button", { name: "Previous attendance month" });
    const januaryLabel = `January ${new Date().getFullYear()}`;
    for (let month = 0; month < 12; month++) {
      if (
        screen
          .getByRole("dialog")
          .querySelector(".attendance-month-controls strong")
          ?.textContent?.includes(januaryLabel)
      ) {
        break;
      }
      fireEvent.click(previousMonth);
    }

    const summary = screen.getByRole("group", { name: "Monthly attendance summary" });
    expect(
      Number(summary.querySelector(".attendance-month-stat-approved-leave strong")?.textContent),
    ).toBeGreaterThan(0);
    expect(
      document.querySelectorAll(".attendance-calendar-day-approved-leave").length,
    ).toBeGreaterThan(0);
  });

  it("navigates attendance log dates and returns to today", async () => {
    renderHR(<AttendancePage />);
    await screen.findByRole("cell", { name: "Jane Smith" });

    const getLogDate = () =>
      screen.getAllByRole("cell").find((cell) => /^\d{4}-\d{2}-\d{2}$/.test(cell.textContent ?? ""))
        ?.textContent;
    const today = getLogDate();
    expect(today).toBeDefined();
    const todayButton = screen.getByRole("button", { name: "Today" });
    expect(todayButton).not.toHaveClass("bg-primary");
    expect(screen.getByRole("button", { name: "Next attendance day" })).toBeDisabled();

    fireEvent.click(screen.getByRole("button", { name: "Previous attendance day" }));
    await waitFor(() => expect(getLogDate()).not.toBe(today));
    expect(todayButton).toHaveClass("bg-primary");
    expect(screen.getByRole("button", { name: "Next attendance day" })).toBeEnabled();
    expect(screen.getByRole("row", { name: /Neha Joshi/ })).toHaveTextContent(
      /Complete|Not recorded/,
    );

    fireEvent.click(screen.getByRole("button", { name: "Next attendance day" }));
    await waitFor(() => expect(getLogDate()).toBe(today));
    expect(screen.getByRole("button", { name: "Next attendance day" })).toBeDisabled();

    fireEvent.click(screen.getByRole("button", { name: "Previous attendance day" }));
    fireEvent.click(screen.getByRole("button", { name: "Today" }));
    await waitFor(() => expect(getLogDate()).toBe(today));
    expect(todayButton).not.toHaveClass("bg-primary");
  }, 30000);
});
