import { createFileRoute, redirect } from "@tanstack/react-router";

export const Route = createFileRoute("/record")({
  beforeLoad: () => {
    throw redirect({ to: "/records" });
  },
});
