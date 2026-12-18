import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useHR } from "./context";
import type { Database } from "@/integrations/supabase/types";

export type Employee = Database["public"]["Tables"]["employees"]["Row"];
export type EmployeeInput = Database["public"]["Tables"]["employees"]["Insert"];
export type LeaveRequest = Database["public"]["Tables"]["leave_requests"]["Row"];
export type LeaveInput = Database["public"]["Tables"]["leave_requests"]["Insert"];

const departmentMappings: Record<string, string> = {
  finance: "Management",
  it: "DevOps",
  marketing: "Sales",
  operations: "Management",
};

export const demoEmployees: Employee[] = [
  {
    id: "demo-1",
    code: "EMP001",
    name: "John Doe",
    email: "john.doe@example.com",
    phone: "+91 98765 41001",
    department: "IT",
    role: "Software Engineer",
    manager: "Amit Sharma",
    joining_date: "2024-04-08",
    basic_salary: 78000,
    status: "Active",
    created_by: null,
    created_at: "2024-04-08T09:00:00Z",
  },
  {
    id: "demo-2",
    code: "EMP002",
    name: "Jane Smith",
    email: "jane.smith@example.com",
    phone: "+91 98765 41002",
    department: "Marketing",
    role: "Marketing Manager",
    manager: "Sunita Rao",
    joining_date: "2023-08-14",
    basic_salary: 92000,
    status: "Active",
    created_by: null,
    created_at: "2023-08-14T09:00:00Z",
  },
  {
    id: "demo-3",
    code: "EMP003",
    name: "Bob Johnson",
    email: "bob.johnson@example.com",
    phone: "+91 98765 41003",
    department: "Finance",
    role: "Accountant",
    manager: "Neha Mehta",
    joining_date: "2022-11-21",
    basic_salary: 68000,
    status: "On Leave",
    created_by: null,
    created_at: "2022-11-21T09:00:00Z",
  },
  {
    id: "demo-4",
    code: "EMP004",
    name: "Alice Brown",
    email: "alice.brown@example.com",
    phone: "+91 98765 41004",
    department: "Operations",
    role: "Operations Analyst",
    manager: "Ravi Kumar",
    joining_date: "2024-01-15",
    basic_salary: 61000,
    status: "Active",
    created_by: null,
    created_at: "2024-01-15T09:00:00Z",
  },
  {
    id: "demo-5",
    code: "EMP005",
    name: "Charlie Wilson",
    email: "charlie.wilson@example.com",
    phone: "+91 98765 41005",
    department: "IT",
    role: "Senior Developer",
    manager: "Amit Sharma",
    joining_date: "2021-06-02",
    basic_salary: 105000,
    status: "Active",
    created_by: null,
    created_at: "2021-06-02T09:00:00Z",
  },
];

export function useEmployees() {
  const { sessionEmployees } = useHR();
  const query = useQuery({
    queryKey: ["employees"],
    queryFn: async () => {
      const { data, error } = await supabase.from("employees").select("*").order("code");
      if (error) throw error;
      return data;
    },
  });
  const databaseEmployees = query.data?.length ? query.data : demoEmployees;
  const employees = [...databaseEmployees, ...sessionEmployees].map((employee) => ({
    ...employee,
    department:
      departmentMappings[employee.department?.trim().toLowerCase() ?? ""] ?? employee.department,
  }));
  return {
    ...query,
    data: employees,
    isDemoData: !query.data?.length,
  };
}

export function useSaveEmployee() {
  const { sessionEmployees, setSessionEmployees } = useHR();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (e: EmployeeInput) => {
      if (sessionEmployees.some((row) => row.id === e.id)) {
        setSessionEmployees((old) => old.map((row) => (row.id === e.id ? { ...row, ...e } : row)));
        return;
      }
      const { error } = e.id
        ? await supabase.from("employees").update(e).eq("id", e.id)
        : await supabase.from("employees").insert(e);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["employees"] }),
  });
}

export function useDeleteEmployee() {
  const { sessionEmployees, setSessionEmployees } = useHR();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      if (sessionEmployees.some((row) => row.id === id)) {
        setSessionEmployees((old) => old.filter((row) => row.id !== id));
        return;
      }
      const { error } = await supabase.from("employees").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries(),
  });
}

export function useLeaveRequests() {
  return useQuery({
    queryKey: ["leave"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("leave_requests")
        .select("*")
        .order("start_date", { ascending: false });
      if (error) throw error;
      return data;
    },
  });
}

export function useSaveLeave() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (l: LeaveInput) => {
      const { error } = l.id
        ? await supabase.from("leave_requests").update(l).eq("id", l.id)
        : await supabase.from("leave_requests").insert(l);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["leave"] }),
  });
}

export function usePayrollSheet(month: string) {
  return useQuery({
    queryKey: ["payroll", month],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("payroll_sheets")
        .select("rows")
        .eq("month", month)
        .maybeSingle();
      if (error) throw error;
      return (data?.rows as string[][] | undefined) ?? null;
    },
  });
}

export function useSavePayroll() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ month, rows }: { month: string; rows: string[][] }) => {
      const { error } = await supabase
        .from("payroll_sheets")
        .upsert({ month, rows, updated_at: new Date().toISOString() });
      if (error) throw error;
    },
    onSuccess: (_, v) => qc.invalidateQueries({ queryKey: ["payroll", v.month] }),
  });
}

/** Inclusive calendar days between two ISO dates (0 if invalid or reversed). */
export function leaveDays(start: string, end: string) {
  const ms = new Date(end).getTime() - new Date(start).getTime();
  return Number.isFinite(ms) && ms >= 0 ? Math.round(ms / 86400000) + 1 : 0;
}
