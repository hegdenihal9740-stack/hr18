import { createFileRoute } from "@tanstack/react-router";
import { AttendancePage } from "@/features/hr/attendance";
import { pageHead } from "@/features/hr/data";

export const Route = createFileRoute("/attendance")({
  head: () =>
    pageHead(
      "Attendance",
      "Review today's attendance and record employee check-in and check-out times.",
    ),
  component: AttendancePage,
});
