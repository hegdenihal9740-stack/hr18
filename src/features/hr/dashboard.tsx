import { Link } from "@tanstack/react-router";
import {
  ArrowRight,
  BriefcaseBusiness,
  CalendarCheck2,
  CircleHelp,
  Clock3,
  ClipboardList,
  UserRoundCheck,
  Users,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { useHR } from "./context";
import { useEmployees } from "./db";
import { PerformanceDashboard } from "./performance";
import { ReportsPage } from "./reports";

export function DashboardPage() {
  const { candidates, jobs, leaveRequests, attendance, activity } = useHR();
  const { data: employees = [] } = useEmployees();
  const activeCandidates = candidates.filter(
    (candidate) => !["Hired", "Rejected"].includes(candidate.stage),
  );
  const interviews = candidates.filter((candidate) => candidate.stage === "Interview").length;
  const offers = candidates.filter((candidate) => candidate.stage === "Offer").length;
  const hired = candidates.filter((candidate) => candidate.stage === "Hired").length;
  const openRoles = jobs.filter((job) => job.status !== "Closed").length;
  const activeEmployees = employees.filter((employee) => employee.status === "Active").length;
  const onLeave = employees.filter((employee) => employee.status === "On Leave").length;
  const pendingLeave = leaveRequests.filter((request) => request.status === "Pending");
  const localDate = new Date();
  const today = `${localDate.getFullYear()}-${String(localDate.getMonth() + 1).padStart(2, "0")}-${String(localDate.getDate()).padStart(2, "0")}`;
  const attendanceToday = attendance.filter((record) => record.date === today);
  const outcomeStages = ["Screening", "Interview", "Offer", "Hired", "Rejected"] as const;
  const outcomes = outcomeStages.map((stage) => {
    const count = candidates.filter((candidate) => candidate.stage === stage).length;
    return {
      stage,
      count,
      percentage: candidates.length ? Math.round((count / candidates.length) * 100) : 0,
    };
  });

  function resolveEmployeeId(id: string) {
    if (employees.some((employee) => employee.id === id)) return id;
    const fixtureNumber = id.match(/^demo-(\d+)$/)?.[1];
    if (!fixtureNumber) return id;
    return (
      employees.find((employee) => employee.code === `EMP${fixtureNumber.padStart(3, "0")}`)?.id ??
      id
    );
  }

  function employeeName(id: string) {
    const resolvedId = resolveEmployeeId(id);
    return employees.find((employee) => employee.id === resolvedId)?.name ?? "Employee";
  }

  const metrics = [
    {
      label: "Open roles",
      value: openRoles,
      icon: BriefcaseBusiness,
      tone: "blue",
      foot: "Roles currently hiring",
    },
    {
      label: "Active candidates",
      value: activeCandidates.length,
      icon: Users,
      tone: "teal",
      foot: "In the current pipeline",
    },
    {
      label: "In interview",
      value: interviews,
      icon: CalendarCheck2,
      tone: "amber",
      foot: "Candidates scheduled",
    },
    {
      label: "Offers",
      value: offers,
      icon: CircleHelp,
      tone: "rose",
      foot: `${hired} hired in this workspace`,
    },
  ];

  const workforceMetrics = [
    {
      label: "Total employees",
      value: employees.length,
      icon: Users,
      tone: "blue",
      foot: "People in the directory",
    },
    {
      label: "Active employees",
      value: activeEmployees,
      icon: UserRoundCheck,
      tone: "teal",
      foot: "Currently active",
    },
    {
      label: "On leave",
      value: onLeave,
      icon: CalendarCheck2,
      tone: "amber",
      foot: "Current employee status",
    },
    {
      label: "Leave pending",
      value: pendingLeave.length,
      icon: ClipboardList,
      tone: "rose",
      foot: "Awaiting HR review",
    },
  ];

  return (
    <section className="hr-dashboard">
      <div className="dashboard-section-heading">
        <div>
          <span className="ats-eyebrow">TALENT ACQUISITION</span>
          <h2>Hiring overview</h2>
          <span className="hr-data-freshness">Updated just now</span>
        </div>
        <Button asChild variant="ghost" className="dashboard-text-link">
          <Link to="/hiring">
            Open hiring <ArrowRight size={14} />
          </Link>
        </Button>
      </div>
      <div className="dashboard-metrics" aria-label="Hiring overview">
        {metrics.map(({ label, value, icon: Icon, tone, foot }, index) => (
          <article
            className={`dashboard-metric dashboard-metric-${tone}`}
            key={label}
            style={{ animationDelay: `${index * 90}ms` }}
          >
            <span className="dashboard-metric-icon">
              <Icon size={18} />
            </span>
            <span className="dashboard-metric-label">{label}</span>
            <strong>{value}</strong>
            <span className="dashboard-metric-foot">{foot}</span>
          </article>
        ))}
      </div>

      <div className="dashboard-section-heading dashboard-workforce-heading">
        <div>
          <span className="ats-eyebrow">PEOPLE OPERATIONS</span>
          <h2>Workforce overview</h2>
        </div>
        <Button asChild variant="ghost" className="dashboard-text-link">
          <Link to="/employees">
            View employees <ArrowRight size={14} />
          </Link>
        </Button>
      </div>
      <div className="dashboard-metrics" aria-label="Workforce overview">
        {workforceMetrics.map(({ label, value, icon: Icon, tone, foot }, index) => (
          <article
            className={`dashboard-metric dashboard-metric-${tone}`}
            key={label}
            style={{ animationDelay: `${index * 70}ms` }}
          >
            <span className="dashboard-metric-icon">
              <Icon size={18} />
            </span>
            <span className="dashboard-metric-label">{label}</span>
            <strong>{value}</strong>
            <span className="dashboard-metric-foot">{foot}</span>
          </article>
        ))}
      </div>

      <PerformanceDashboard />

      <div className="dashboard-lower">
        <article className="dashboard-panel dashboard-pipeline">
          <div className="dashboard-panel-heading">
            <div>
              <span className="ats-eyebrow">TALENT FLOW</span>
              <h3>Recruitment pulse</h3>
            </div>
            <span className="dashboard-panel-icon">
              <CircleHelp size={17} />
            </span>
          </div>
          <p className="dashboard-panel-copy">
            {activeCandidates.length
              ? `${activeCandidates.length} candidates are moving through your pipeline.`
              : "Your pipeline is clear. Add a candidate when you are ready."}
          </p>
          <div className="dashboard-stage-list">
            {(["Screening", "Interview", "Offer"] as const).map((stage, index) => {
              const count = candidates.filter((candidate) => candidate.stage === stage).length;
              const total = Math.max(activeCandidates.length, 1);
              return (
                <div className="dashboard-stage" key={stage}>
                  <span>{stage}</span>
                  <div className="dashboard-stage-track" aria-hidden="true">
                    <span
                      style={{
                        width: `${Math.min((count / total) * 100, 100)}%`,
                        animationDelay: `${index * 110}ms`,
                      }}
                    />
                  </div>
                  <strong>{count}</strong>
                </div>
              );
            })}
          </div>
          <Button asChild variant="ghost" className="dashboard-text-link">
            <Link to="/hiring">
              View candidate pipeline <ArrowRight size={14} />
            </Link>
          </Button>
        </article>

        <article className="dashboard-panel dashboard-outcomes">
          <div className="dashboard-panel-heading">
            <div>
              <span className="ats-eyebrow">PIPELINE DISTRIBUTION</span>
              <h3>Candidate outcomes</h3>
            </div>
          </div>
          <p className="dashboard-panel-copy">
            {candidates.length
              ? `All ${candidates.length} candidates by current stage.`
              : "Candidate stage counts will appear here."}
          </p>
          <div className="dashboard-outcome-list">
            {outcomes.map(({ stage, count, percentage }) => (
              <div className="dashboard-outcome-row" key={stage}>
                <span>{stage}</span>
                <div
                  className="dashboard-outcome-track"
                  role="img"
                  aria-label={`${percentage}% of candidates are at ${stage}`}
                >
                  <span style={{ width: `${percentage}%` }} />
                </div>
                <strong>{count}</strong>
                <small>{percentage}%</small>
              </div>
            ))}
          </div>
        </article>
      </div>

      <div className="dashboard-operations">
        <article className="dashboard-panel">
          <div className="dashboard-panel-heading">
            <div>
              <span className="ats-eyebrow">ACTION REQUIRED</span>
              <h3>Leave requests</h3>
            </div>
            <span className="dashboard-panel-icon dashboard-panel-icon-amber">
              <ClipboardList size={17} />
            </span>
          </div>
          <p className="dashboard-panel-copy">
            {pendingLeave.length
              ? `${pendingLeave.length} request${pendingLeave.length === 1 ? "" : "s"} waiting for review.`
              : "No leave requests are waiting for review."}
          </p>
          <div className="dashboard-activity-list">
            {pendingLeave.slice(0, 3).map((request) => (
              <div className="dashboard-activity-row" key={request.id}>
                <span className="dashboard-activity-mark dashboard-activity-mark-amber" />
                <div>
                  <strong>{employeeName(request.employeeId)}</strong>
                  <span>
                    {request.category} · {request.startDate} – {request.endDate}
                  </span>
                </div>
                <small>Pending</small>
              </div>
            ))}
            {!pendingLeave.length && (
              <p className="dashboard-empty-copy">The leave inbox is up to date.</p>
            )}
          </div>
          <Button asChild variant="ghost" className="dashboard-text-link">
            <Link to="/leave">
              Review requests <ArrowRight size={14} />
            </Link>
          </Button>
        </article>

        <article className="dashboard-panel">
          <div className="dashboard-panel-heading">
            <div>
              <span className="ats-eyebrow">TODAY</span>
              <h3>Attendance</h3>
            </div>
            <span className="dashboard-panel-icon dashboard-panel-icon-teal">
              <Clock3 size={17} />
            </span>
          </div>
          <p className="dashboard-panel-copy">
            {attendanceToday.length
              ? `${attendanceToday.length} attendance record${attendanceToday.length === 1 ? "" : "s"} today.`
              : "No attendance has been recorded today."}
          </p>
          <div className="dashboard-activity-list">
            {attendanceToday.slice(0, 3).map((record) => (
              <div className="dashboard-activity-row" key={record.id}>
                <span className="dashboard-activity-mark dashboard-activity-mark-teal" />
                <div>
                  <strong>{employeeName(record.employeeId)}</strong>
                  <span>
                    In {record.checkIn ?? "—"} · Out {record.checkOut ?? "—"}
                  </span>
                </div>
                <small>{record.checkOut ? "Complete" : "In progress"}</small>
              </div>
            ))}
            {!attendanceToday.length && (
              <p className="dashboard-empty-copy">Attendance log is empty for today.</p>
            )}
          </div>
          <Button asChild variant="ghost" className="dashboard-text-link">
            <Link to="/attendance">
              View attendance <ArrowRight size={14} />
            </Link>
          </Button>
        </article>

        <article className="dashboard-panel">
          <div className="dashboard-panel-heading">
            <div>
              <span className="ats-eyebrow">LATEST UPDATES</span>
              <h3>Recent activity</h3>
            </div>
            <span className="dashboard-panel-icon">
              <CircleHelp size={17} />
            </span>
          </div>
          <div className="dashboard-activity-list dashboard-recent-activity">
            {activity.slice(0, 4).map((entry) => (
              <div className="dashboard-activity-row" key={entry.id}>
                <span className="dashboard-activity-mark" />
                <div>
                  <strong>{entry.action}</strong>
                  <span>{entry.detail}</span>
                </div>
                <small>
                  {new Date(entry.at).toLocaleDateString("en", {
                    month: "short",
                    day: "numeric",
                  })}
                </small>
              </div>
            ))}
            {!activity.length && <p className="dashboard-empty-copy">No recent updates.</p>}
          </div>
        </article>
      </div>

      <div className="dashboard-section-heading dashboard-workforce-heading">
        <div>
          <span className="ats-eyebrow">PEOPLE ANALYTICS</span>
          <h2>Reports</h2>
        </div>
      </div>
      <ReportsPage />
    </section>
  );
}
