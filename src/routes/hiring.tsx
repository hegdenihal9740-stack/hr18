import { createFileRoute } from "@tanstack/react-router";
import { HiringPage } from "@/features/hr/hiring";
import { pageHead } from "@/features/hr/data";

export const Route = createFileRoute("/hiring")({
  head: () =>
    pageHead(
      "Recruitment & Hiring",
      "Track candidates, manage interviews, review offers, and convert hires into employee profiles.",
    ),
  component: HiringPage,
});
