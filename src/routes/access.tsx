import { createFileRoute } from "@tanstack/react-router";
import { AccessSetupPage } from "@/features/hr/access-setup";
import { pageHead } from "@/features/hr/data";

export const Route = createFileRoute("/access")({
  head: () => pageHead("Access Setup", "Manage Finance and Academic module access for employees."),
  component: AccessSetupPage,
});
