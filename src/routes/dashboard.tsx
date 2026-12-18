import { createFileRoute } from "@tanstack/react-router";
import { DashboardPage } from "@/features/hr/dashboard";
import { pageHead } from "@/features/hr/data";

export const Route = createFileRoute("/dashboard")({
  head: () =>
    pageHead("Dashboard", "A session-only overview of recruitment, people and payroll activity."),
  component: DashboardPage,
});
