import type { ReactNode } from "react";
import { useEffect, useRef, useState } from "react";
import { ArrowLeft } from "lucide-react";
import { Link, useRouter, useRouterState } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { useHR } from "./context";
const navigation = [
  { to: "/dashboard" as const, label: "Dashboard" },
  { to: "/hiring" as const, label: "Hiring" },
  { to: "/employees" as const, label: "Employees" },
  { to: "/leave" as const, label: "Leave" },
  { to: "/attendance" as const, label: "Attendance" },
  { to: "/payroll" as const, label: "Payroll" },
  { to: "/access" as const, label: "Access Setup" },
  { to: "/records" as const, label: "Records" },
];
type HrPath = (typeof navigation)[number]["to"];

export function HRShell({ children }: { children: ReactNode }) {
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  const router = useRouter();
  const routeHistory = useRef<HrPath[]>([]);
  const [canGoBack, setCanGoBack] = useState(false);
  const activeNavigation = navigation.find((item) => item.to === pathname);
  const currentPath = activeNavigation?.to;

  useEffect(() => {
    if (!currentPath) return;
    const history = routeHistory.current;
    if (history[history.length - 1] !== currentPath) {
      if (history.length > 1 && history[history.length - 2] === currentPath) history.pop();
      else history.push(currentPath);
    }
    setCanGoBack(history.length > 1 || currentPath !== "/dashboard");
  }, [currentPath]);

  function goBack() {
    const history = routeHistory.current;
    let destination: HrPath;
    if (history.length > 1) {
      history.pop();
      const previousPath = history[history.length - 1];
      if (!previousPath) return;
      destination = previousPath;
    } else if (currentPath !== "/dashboard") {
      history.splice(0, history.length, "/dashboard");
      destination = "/dashboard";
    } else {
      return;
    }
    setCanGoBack(history.length > 1 || destination !== "/dashboard");
    void router.navigate({ to: destination });
  }

  return (
    <div className="hr-shell">
      <nav className="hr-bottom-tabs" aria-label="HR navigation">
        {navigation.map((item) => (
          <Link
            key={item.to}
            to={item.to}
            className={`hr-bottom-tab ${pathname === item.to ? "hr-bottom-tab-active" : ""}`}
            aria-current={pathname === item.to ? "page" : undefined}
          >
            {item.label}
          </Link>
        ))}
      </nav>
      <div className="hr-main">
        <div className="hr-page-context" aria-label="Breadcrumb">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="hr-back-button"
            aria-label="Go back"
            title="Go back"
            disabled={!canGoBack}
            onClick={goBack}
          >
            <ArrowLeft size={14} />
            Back
          </Button>
          <span>HR workspace</span>
          <span aria-hidden="true">/</span>
          <strong>{activeNavigation?.label ?? "Page"}</strong>
        </div>
        <main className="hr-content hr-page-enter" key={pathname}>
          {children}
        </main>
      </div>
    </div>
  );
}
