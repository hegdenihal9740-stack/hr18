import { createFileRoute } from "@tanstack/react-router";
import { LeavePage } from "@/features/hr/time-off";
import { pageHead } from "@/features/hr/data";

export const Route = createFileRoute("/leave")({
  head: () =>
    pageHead("Leave", "Review employee time-off requests, leave balances, and approvals."),
  component: LeavePage,
});
