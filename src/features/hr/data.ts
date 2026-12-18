export type Job = {
  id: number;
  title: string;
  department: string;
  vacancies: number;
  employment: string;
  location: string;
  status: string;
  createdAt: string;
  details?: Record<string, string>;
};
export const initialJobs: Job[] = [
  {
    id: 1,
    title: "Software Engineer",
    department: "IT",
    vacancies: 2,
    employment: "Full-time",
    location: "Office",
    status: "Open",
    createdAt: "2026-11-18",
  },
  {
    id: 2,
    title: "Marketing Manager",
    department: "Marketing",
    vacancies: 1,
    employment: "Full-time",
    location: "Office",
    status: "Open",
    createdAt: "2026-11-16",
  },
  {
    id: 3,
    title: "Accountant",
    department: "Finance",
    vacancies: 1,
    employment: "Full-time",
    location: "Office",
    status: "Closed",
    createdAt: "2026-10-28",
  },
];
export const employees = [
  { id: "EMP001", name: "John Doe", department: "IT", role: "Software Engineer", status: "Active" },
  {
    id: "EMP002",
    name: "Jane Smith",
    department: "Marketing",
    role: "Marketing Manager",
    status: "Active",
  },
  {
    id: "EMP003",
    name: "Bob Johnson",
    department: "Finance",
    role: "Accountant",
    status: "Active",
  },
];
export const performance = [
  { name: "John Doe", score: 85 },
  { name: "Jane Smith", score: 92 },
  { name: "Bob Johnson", score: 78 },
  { name: "Alice Brown", score: 88 },
  { name: "Charlie Wilson", score: 95 },
];
export const payrollColumns = [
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
];
export type PayrollRow = string[];
export const emptyPayroll = (): PayrollRow[] =>
  Array.from({ length: 5 }, (_, i) =>
    payrollColumns.map((_, col) => (col === 0 ? String(i + 1) : col === 19 ? "Bank Transfer" : "")),
  );
export function pageHead(title: string, description: string) {
  return {
    meta: [
      { title: `${title} | HR Management` },
      { name: "description", content: description },
      { property: "og:title", content: `${title} | HR Management` },
      { property: "og:description", content: description },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  };
}

/** Fills calculated payroll cells using office/WFH days and all listed earning components. */
export function recalcPayrollRow(row: PayrollRow): PayrollRow {
  const n = (i: number) => Number(row[i]) || 0;
  const has = (...idx: number[]) => idx.some((i) => (row[i] ?? "") !== "");
  const out = [...row];
  out[9] = has(3, 5, 6, 7, 8) ? String(n(3) + n(5) + n(6) + n(7) + n(8)) : "";
  const ctc = [10, 11, 12, 13, 14, 15, 16].reduce((total, index) => total + n(index), 0);
  out[18] = has(10, 11, 12, 13, 14, 15, 16) ? ctc.toFixed(2) : "";
  out[20] = has(10, 11, 12, 13, 14, 15, 16, 17) ? (ctc - n(17)).toFixed(2) : "";
  return out;
}
export function normalizePayrollRow(row: PayrollRow): PayrollRow {
  const legacyPaymentModes = ["Bank Transfer", "Cheque", "Cash"];
  const isLegacyLayout =
    row.length === 14 ||
    (row.length === payrollColumns.length &&
      legacyPaymentModes.includes(row[12] ?? "") &&
      row.slice(14).every((value) => !value));
  if (isLegacyLayout) {
    return recalcPayrollRow([
      row[0] ?? "",
      row[1] ?? "",
      "",
      row[2] ?? "",
      row[3] ?? "",
      row[4] ?? "",
      row[5] ?? "",
      "",
      row[6] ?? "",
      row[7] ?? "",
      row[8] ?? "",
      row[9] ?? "",
      "",
      "",
      "",
      "",
      "",
      row[10] ?? "",
      row[11] ?? "",
      row[12] ?? "Bank Transfer",
      row[13] ?? "",
    ]);
  }
  if (row.length === payrollColumns.length) return recalcPayrollRow(row);
  return recalcPayrollRow(
    payrollColumns.map((_, index) =>
      index === 0
        ? (row[index] ?? "")
        : index === 19
          ? (row[index] ?? "Bank Transfer")
          : (row[index] ?? ""),
    ),
  );
}
export const blankPayrollRow = (index: number): PayrollRow =>
  payrollColumns.map((_, col) =>
    col === 0 ? String(index + 1) : col === 19 ? "Bank Transfer" : "",
  );

export const demoPayrollRows = [
  [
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
  ],
  [
    "2",
    "Jane Smith",
    "23",
    "0",
    "1",
    "4",
    "1",
    "29",
    "92000",
    "12000",
    "11040",
    "104000",
    "Bank Transfer",
    "92960",
  ],
  [
    "3",
    "Bob Johnson",
    "18",
    "5",
    "1",
    "4",
    "0",
    "23",
    "68000",
    "5000",
    "8160",
    "73000",
    "Bank Transfer",
    "64840",
  ],
  [
    "4",
    "Alice Brown",
    "22",
    "1",
    "1",
    "4",
    "0",
    "27",
    "61000",
    "6000",
    "7320",
    "67000",
    "Cheque",
    "59680",
  ],
  [
    "5",
    "Charlie Wilson",
    "24",
    "0",
    "1",
    "4",
    "0",
    "29",
    "105000",
    "15000",
    "12600",
    "120000",
    "Bank Transfer",
    "107400",
  ],
].map(normalizePayrollRow);
