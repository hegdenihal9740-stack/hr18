import { describe, expect, it } from "vitest";
import {
  leaveBalancesFor,
  requestsOverlap,
  workingDaysInclusive,
  type TimeOffRequest,
} from "@/features/hr/time-off-data";

describe("time-off calculations", () => {
  it("counts weekdays inclusively and excludes weekends", () => {
    expect(workingDaysInclusive("2026-11-27", "2026-11-30")).toBe(2);
    expect(workingDaysInclusive("2026-11-28", "2026-11-29")).toBe(0);
    expect(workingDaysInclusive("2026-11-30", "2026-11-30")).toBe(1);
  });

  it("rejects reversed date ranges and detects inclusive overlap", () => {
    expect(workingDaysInclusive("2026-12-02", "2026-12-01")).toBe(0);
    expect(workingDaysInclusive("2026-02-30", "2026-03-01")).toBe(0);
    expect(workingDaysInclusive("not-a-date", "2026-03-01")).toBe(0);
    expect(
      requestsOverlap(
        { startDate: "2026-12-01", endDate: "2026-12-03" },
        { startDate: "2026-12-03", endDate: "2026-12-04" },
      ),
    ).toBe(true);
    expect(
      requestsOverlap(
        { startDate: "2026-12-01", endDate: "2026-12-02" },
        { startDate: "2026-12-03", endDate: "2026-12-04" },
      ),
    ).toBe(false);
  });

  it("counts only approved paid leave within the current calendar year", () => {
    const year = new Date().getFullYear();
    const requests: TimeOffRequest[] = [
      {
        id: "approved",
        employeeId: "employee-1",
        category: "Annual",
        startDate: `${year}-11-30`,
        endDate: `${year}-12-01`,
        reason: "",
        status: "Approved",
        requestedAt: "",
      },
      {
        id: "pending",
        employeeId: "employee-1",
        category: "Annual",
        startDate: `${year}-12-02`,
        endDate: `${year}-12-04`,
        reason: "",
        status: "Pending",
        requestedAt: "",
      },
      {
        id: "unpaid",
        employeeId: "employee-1",
        category: "Unpaid",
        startDate: `${year}-12-07`,
        endDate: `${year}-12-08`,
        reason: "",
        status: "Approved",
        requestedAt: "",
      },
    ];

    expect(leaveBalancesFor("employee-1", requests).Annual).toEqual({ allocated: 20, used: 2 });
  });
});
