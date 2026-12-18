import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { afterEach, describe, expect, it, vi } from "vitest";
import { HRProvider } from "@/features/hr/store";
import { RecruitmentBoard } from "@/features/hr/recruitment";
import { EmployeesPage } from "@/features/hr/employees";
import { AccessSetupPage } from "@/features/hr/access-setup";
import {
  canConvert,
  blankCandidate,
  candidateEmployee,
  stages,
} from "@/features/hr/recruitment-data";
import { useHR } from "@/features/hr/context";

vi.mock("@/integrations/supabase/client", () => ({
  supabase: {
    from: () => ({ select: () => ({ order: async () => ({ data: [], error: null }) }) }),
  },
}));
afterEach(cleanup);
function StaffSummary() {
  const { sessionEmployees, candidates } = useHR();
  return (
    <output aria-label="Converted staff">
      {JSON.stringify({ staff: sessionEmployees, candidates })}
    </output>
  );
}
function renderBoard(includeAccessSetup = false) {
  return render(
    <QueryClientProvider
      client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}
    >
      <HRProvider>
        <RecruitmentBoard />
        {includeAccessSetup && <AccessSetupPage />}
        <StaffSummary />
      </HRProvider>
    </QueryClientProvider>,
  );
}
describe("Recruitment rules", () => {
  it("starts candidate tracking at Screening with no Applied stage", () => {
    renderBoard();

    expect(stages[0]).toBe("Screening");
    expect(blankCandidate(1).stage).toBe("Screening");
    expect(screen.queryByRole("region", { name: "Applied candidates" })).not.toBeInTheDocument();

    const screeningColumn = screen.getByRole("region", { name: "Screening candidates" });
    expect(within(screeningColumn).getByRole("button", { name: "Open Ananya Rao" })).toBeVisible();
    expect(within(screeningColumn).getByRole("button", { name: "Open Karan Shah" })).toBeVisible();
    expect(within(screeningColumn).getByRole("button", { name: "Open Ishita Sen" })).toBeVisible();
    expect(within(screeningColumn).getByRole("button", { name: "Open Dev Mehta" })).toBeVisible();
    expect(within(screeningColumn).getByRole("button", { name: "Open Pooja Menon" })).toBeVisible();
    expect(within(screeningColumn).getAllByRole("button", { name: /^Open / })).toHaveLength(11);
    expect(within(screeningColumn).getByRole("button", { name: "Open Rhea Kapoor" })).toBeVisible();
    expect(within(screeningColumn).getByRole("button", { name: "Open Kabir Sethi" })).toBeVisible();
    expect(within(screeningColumn).getByRole("button", { name: "Open Maya Bose" })).toBeVisible();
    expect(
      within(screeningColumn).getByRole("button", { name: "Open Aarav Kulkarni" }),
    ).toBeVisible();
    expect(within(screeningColumn).getByRole("button", { name: "Open Tara Das" })).toBeVisible();
  });

  it("requires an interview date before moving a candidate and prepares contact invites", async () => {
    renderBoard();
    const screeningColumn = screen.getByRole("region", { name: "Screening candidates" });
    const interviewColumn = screen.getByRole("region", { name: "Interview candidates" });

    fireEvent.click(
      within(screeningColumn).getByRole("button", { name: "Move Ananya Rao to Interview" }),
    );
    expect(
      await screen.findByRole("heading", { name: "Schedule candidate interview" }),
    ).toBeVisible();
    const confirmMove = screen.getByRole("button", { name: "Confirm move to Interview" });
    expect(confirmMove).toBeDisabled();
    expect(screen.queryByLabelText("Phone for WhatsApp invite")).not.toBeInTheDocument();
    fireEvent.change(screen.getByLabelText("Interview date"), {
      target: { value: "2026-12-20" },
    });
    fireEvent.change(screen.getByLabelText("Interview time"), {
      target: { value: "14:30" },
    });
    expect(confirmMove).toBeEnabled();
    expect(
      within(screeningColumn).getByRole("button", { name: "Open Ananya Rao", hidden: true }),
    ).toBeInTheDocument();
    expect(
      within(interviewColumn).queryByRole("button", { name: "Open Ananya Rao", hidden: true }),
    ).toBeNull();

    fireEvent.click(screen.getByRole("button", { name: "Cancel" }));
    expect(within(screeningColumn).getByRole("button", { name: "Open Ananya Rao" })).toBeVisible();

    fireEvent.click(
      within(screeningColumn).getByRole("button", { name: "Move Ananya Rao to Interview" }),
    );
    fireEvent.change(screen.getByLabelText("Interview date"), {
      target: { value: "2026-12-20" },
    });
    fireEvent.change(screen.getByLabelText("Interview time"), {
      target: { value: "14:30" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Confirm move to Interview" }));

    expect(
      await within(interviewColumn).findByRole("button", { name: "Open Ananya Rao" }),
    ).toBeVisible();
    expect(within(interviewColumn).getByText("Interview · 2026-12-20 · 14:30")).toBeInTheDocument();
    expect(
      within(interviewColumn).getByRole("button", {
        name: "WhatsApp interview invite unavailable for Ananya Rao",
      }),
    ).toBeDisabled();
    expect(
      within(interviewColumn).getByRole("link", {
        name: "Open email interview invite for Ananya Rao",
      }),
    ).toHaveAttribute("href", expect.stringContaining("mailto:ananya.rao@example.com"));

    fireEvent.click(within(interviewColumn).getByRole("button", { name: "Open Ananya Rao" }));
    const candidateProfile = await screen.findByRole("dialog");
    fireEvent.change(within(candidateProfile).getByLabelText("Phone"), {
      target: { value: "+1 555 123 4567" },
    });
    fireEvent.click(within(candidateProfile).getByRole("button", { name: /Save changes/ }));
    await waitFor(() =>
      expect(
        within(interviewColumn).getByRole("link", {
          name: "Open WhatsApp interview invite for Ananya Rao",
        }),
      ).toHaveAttribute("href", expect.stringContaining("https://wa.me/15551234567?text=")),
    );
    const whatsappHref = within(interviewColumn)
      .getByRole("link", { name: "Open WhatsApp interview invite for Ananya Rao" })
      .getAttribute("href");
    expect(new URL(whatsappHref ?? "").searchParams.get("text")).toBe(
      "Hi Ananya Rao, your interview for Software Engineer is scheduled for 2026-12-20 at 14:30.",
    );
    expect(within(screeningColumn).queryByRole("button", { name: "Open Ananya Rao" })).toBeNull();
  }, 10000);

  it("requires an accepted offer and positive salary before employee conversion", () => {
    const candidate = { ...blankCandidate(1), stage: "Offer" as const, salary: 60000 };
    expect(canConvert(candidate)).toBe(false);
    expect(canConvert({ ...candidate, offer: "Accepted" })).toBe(true);
    expect(canConvert({ ...candidate, offer: "Accepted", salary: 0 })).toBe(false);
    expect(canConvert({ ...candidate, offer: "Accepted", stage: "Interview" })).toBe(false);
  });
  it("does not allow converting an already linked employee twice", () => {
    expect(
      canConvert({
        ...blankCandidate(1),
        stage: "Offer",
        offer: "Accepted",
        salary: 60000,
        employeeId: "ats-existing",
      }),
    ).toBe(false);
  });
  it("shows the Offer to Hired step and waits for an accepted offer", async () => {
    renderBoard();
    const offerColumn = screen.getByRole("region", { name: "Offer candidates" });
    const hireButton = within(offerColumn).getByRole("button", { name: "Hire Rohan Kapoor" });
    expect(hireButton).toBeEnabled();

    fireEvent.click(within(offerColumn).getByRole("button", { name: "Open Rohan Kapoor" }));
    const profile = await screen.findByRole("dialog");
    fireEvent.change(within(profile).getByLabelText("Offer status"), {
      target: { value: "Pending" },
    });
    fireEvent.click(within(profile).getByRole("button", { name: /Save changes/ }));

    await waitFor(() =>
      expect(within(offerColumn).getByRole("button", { name: "Hire Rohan Kapoor" })).toBeDisabled(),
    );
  });
  it("confirms hiring and generates visible temporary credentials", async () => {
    renderBoard(true);
    const offerColumn = screen.getByRole("region", { name: "Offer candidates" });
    const hireButton = within(offerColumn).getByRole("button", { name: "Hire Rohan Kapoor" });

    fireEvent.click(hireButton);
    let confirmation = await screen.findByRole("alertdialog");
    expect(confirmation).toHaveTextContent("Hire Rohan Kapoor?");
    expect(confirmation).toHaveTextContent("for this session");
    fireEvent.click(within(confirmation).getByRole("button", { name: "Cancel" }));
    expect(hireButton).toBeVisible();

    fireEvent.click(hireButton);
    confirmation = await screen.findByRole("alertdialog");
    fireEvent.click(within(confirmation).getByRole("button", { name: "Confirm hire" }));

    await waitFor(() =>
      expect(screen.getByLabelText("Converted staff")).toHaveTextContent('"stage":"Hired"'),
    );
    expect(screen.getByLabelText("Converted staff")).toHaveTextContent('"name":"Rohan Kapoor"');
    expect(within(offerColumn).queryByRole("button", { name: "Hire Rohan Kapoor" })).toBeNull();
    expect(screen.getByRole("tab", { name: "Credential Creation" })).toHaveAttribute(
      "aria-selected",
      "true",
    );
    const credentialPanel = screen.getByRole("tabpanel", { name: "Credential Creation" });
    const credentialRow = await within(credentialPanel).findByRole("row", {
      name: /Rohan Kapoor/,
    });
    expect(credentialRow).toHaveTextContent("Rohan Kapoor");
    expect(
      within(credentialRow).getByRole("cell", { name: /^[a-f0-9]{12}$/i }),
    ).toBeInTheDocument();
    expect(within(credentialRow).getByRole("cell", { name: "Session only" })).toBeInTheDocument();
  });
  it("maps candidate contact, agreed salary, role and department to employee records", () => {
    const candidate = {
      ...blankCandidate(1),
      id: "test",
      name: "Test Candidate",
      email: "test@example.com",
      phone: "123456789",
      salary: 60000,
    };
    const employee = candidateEmployee(candidate, "Software Engineer", "IT", "2026-11-27");
    expect(employee).toMatchObject({
      id: "ats-test",
      code: "ATS-TEST",
      name: "Test Candidate",
      email: "test@example.com",
      phone: "123456789",
      basic_salary: 60000,
      role: "Software Engineer",
      department: "IT",
      joining_date: "2026-11-27",
      status: "Active",
    });
  });
  it("records feedback and confirms converting an accepted offer into staff", async () => {
    const page = renderBoard();
    fireEvent.click(screen.getByRole("button", { name: "Open Rohan Kapoor" }));
    const profile = await screen.findByRole("dialog");
    fireEvent.change(within(profile).getByLabelText("New note"), {
      target: { value: "Interview passed; offer accepted." },
    });
    fireEvent.click(within(profile).getByRole("button", { name: "Add note" }));
    fireEvent.click(within(profile).getByRole("button", { name: "Convert to Employee" }));
    const confirmation = await screen.findByRole("alertdialog");
    fireEvent.click(within(confirmation).getByRole("button", { name: "Confirm hire" }));
    expect(screen.getByLabelText("Converted staff")).toHaveTextContent(
      "Interview passed; offer accepted.",
    );
    expect(screen.getByLabelText("Converted staff")).toHaveTextContent('"basic_salary":60000');
    expect(screen.getByLabelText("Converted staff")).toHaveTextContent('"stage":"Hired"');
    page.rerender(
      <QueryClientProvider client={new QueryClient()}>
        <HRProvider>
          <EmployeesPage />
        </HRProvider>
      </QueryClientProvider>,
    );
    expect(await screen.findByText("Rohan Kapoor")).toBeInTheDocument();
  }, 30000);
  it("shows the recruitment board without candidate filter controls", () => {
    renderBoard();
    expect(screen.getByRole("region", { name: "Screening candidates" })).toBeInTheDocument();
    expect(screen.queryByRole("textbox", { name: "Search candidates" })).not.toBeInTheDocument();
    expect(screen.queryByRole("combobox", { name: "Filter job opening" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "List view" })).not.toBeInTheDocument();
  });
});
