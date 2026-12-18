import { describe, it, expect } from "vitest";
import {
  blankPayrollRow,
  normalizePayrollRow,
  payrollColumns,
  recalcPayrollRow,
} from "@/features/hr/data";

function row(vals: Record<number, string>) {
  const r = blankPayrollRow(0);
  for (const [k, v] of Object.entries(vals)) r[Number(k)] = v;
  return recalcPayrollRow(r);
}
describe("payroll calculations", () => {
  it("uses the spreadsheet's payroll headings", () => {
    expect(payrollColumns).toEqual([
      "Sl No",
      "Employee Name",
      "Department",
      "Days Working in Mangalore Office (Days)",
      "Leave",
      "Govt Holiday",
      "Sunday",
      "WFH",
      "Training",
      "Total Working Days",
      "Basic Salary",
      "LTAE",
      "OT",
      "Bonus",
      "Increment",
      "HRA",
      "TA",
      "Deductions",
      "Total CTC",
      "Payment Mode",
      "Net Salary",
    ]);
  });
  it("counts office, WFH, holidays, Sundays, and training but excludes leave", () => {
    expect(row({ 3: "20", 4: "2", 5: "1", 6: "4", 7: "2", 8: "1" })[9]).toBe("28");
  });
  it("adds the spreadsheet earning components into CTC and subtracts deductions", () => {
    expect(
      row({
        10: "30000",
        11: "1000",
        12: "500",
        13: "200",
        14: "300",
        15: "400",
        16: "600",
        17: "2500",
      })[18],
    ).toBe("33000.00");
    expect(
      row({
        10: "30000",
        11: "1000",
        12: "500",
        13: "200",
        14: "300",
        15: "400",
        16: "600",
        17: "2500",
      })[20],
    ).toBe("30500.00");
  });
  it("converts existing 14-column payroll rows to the new layout", () => {
    const migrated = normalizePayrollRow([
      "1",
      "John Doe",
      "22",
      "1",
      "1",
      "4",
      "1",
      "28",
      "78000",
      "8000",
      "9360",
      "86000",
      "Bank Transfer",
      "76640",
    ]);
    expect(migrated).toHaveLength(payrollColumns.length);
    expect(migrated[3]).toBe("22");
    expect(migrated[11]).toBe("8000");
    expect(migrated[17]).toBe("9360");
    expect(migrated[20]).toBe("76640.00");
  });
  it("recognizes legacy payroll rows padded to the new column count", () => {
    const paddedLegacy = [
      "1",
      "John Doe",
      "22",
      "1",
      "1",
      "4",
      "1",
      "28",
      "78000",
      "8000",
      "9360",
      "86000",
      "Bank Transfer",
      "76640.00",
      "",
      "",
      "",
      "",
      "",
      "",
      "",
    ];
    const migrated = normalizePayrollRow(paddedLegacy);
    expect(migrated[2]).toBe("");
    expect(migrated[3]).toBe("22");
    expect(migrated[10]).toBe("78000");
    expect(migrated[19]).toBe("Bank Transfer");
    expect(migrated[20]).toBe("76640.00");
  });
});
