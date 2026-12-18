import {
  Area,
  AreaChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { useEmployees, type Employee } from "./db";
import { useHR, canSeeSalary } from "./context";
import { ExportButtons } from "./export-menu";

const colors = ["#3b82f6", "#f43f5e", "#22c55e", "#f59e0b", "#a855f7", "#06b6d4", "#ec4899"];

/** Monthly salary cost for the last `months` months: everyone who had joined by month end and is not Terminated/Resigned. */
export function payrollTrend(employees: Employee[], today: Date, months = 6) {
  return Array.from({ length: months }, (_, i) => {
    const d = new Date(today.getFullYear(), today.getMonth() - (months - 1 - i) + 1, 0);
    const end = d.toISOString().slice(0, 10);
    const cost = employees
      .filter(
        (e) =>
          !["Terminated", "Resigned"].includes(e.status) &&
          (!e.joining_date || e.joining_date <= end),
      )
      .reduce((s, e) => s + (Number(e.basic_salary) || 0), 0);
    return { month: d.toLocaleString("en", { month: "short" }), cost };
  });
}

export function ReportsPage() {
  const { data: employees = [] } = useEmployees();
  const { role } = useHR();
  const salary = canSeeSalary(role);
  const active = employees.filter((e) => e.status === "Active");
  const left = employees.filter((e) => ["Resigned", "Terminated"].includes(e.status)).length;
  const byDept = Object.entries(
    employees.reduce<Record<string, { count: number; cost: number }>>((acc, e) => {
      const d = e.department || "Unassigned";
      acc[d] ??= { count: 0, cost: 0 };
      acc[d].count++;
      acc[d].cost += Number(e.basic_salary) || 0;
      return acc;
    }, {}),
  ).map(([name, v]) => ({ name, ...v }));
  const trend = payrollTrend(employees, new Date());
  const currentPayrollCost = trend.at(-1)?.cost ?? 0;
  const previousPayrollCost = trend.at(-2)?.cost ?? 0;
  const payrollChange =
    previousPayrollCost > 0
      ? ((currentPayrollCost - previousPayrollCost) / previousPayrollCost) * 100
      : 0;
  const cards: [string, string | number][] = [
    ["Total Employees", employees.length],
    ["Active", active.length],
    ["Attrition", employees.length ? `${Math.round((left / employees.length) * 100)}%` : "0%"],
    ...(salary
      ? ([
          [
            "Monthly Salary Cost",
            active.reduce((s, e) => s + (Number(e.basic_salary) || 0), 0).toLocaleString(),
          ],
        ] as [string, string][])
      : []),
  ];
  return (
    <section className="reports-page">
      <div className="hr-stats">
        {cards.map(([label, value]) => (
          <div className="hr-panel hr-stat" key={label}>
            <span>{label}</span>
            <strong>{value}</strong>
          </div>
        ))}
      </div>
      <ExportButtons
        name="department-report"
        title="Headcount by department"
        headers={["Department", "Headcount", ...(salary ? ["Monthly cost"] : [])]}
        rows={byDept.map((d) => [d.name, d.count, ...(salary ? [d.cost] : [])])}
      />
      <div className="reports-grid">
        <div className="hr-panel report-chart">
          <div className="report-chart-heading">
            <div>
              <span className="ats-eyebrow">HEADCOUNT</span>
              <h2>Department breakdown</h2>
            </div>
            <strong className="report-chart-total">
              {employees.length}
              <small>Total employees</small>
            </strong>
          </div>
          {byDept.length === 0 ? (
            <p className="hr-empty">No employees yet.</p>
          ) : (
            <div className="report-pie">
              <div className="report-donut">
                <ResponsiveContainer width="100%" height={260}>
                  <PieChart>
                    <Pie
                      data={byDept}
                      dataKey="count"
                      nameKey="name"
                      innerRadius={72}
                      outerRadius={105}
                      paddingAngle={3}
                      cornerRadius={5}
                      animationDuration={900}
                      stroke="rgba(255,255,255,.08)"
                      strokeWidth={1}
                    >
                      {byDept.map((d, i) => (
                        <Cell key={d.name} fill={colors[i % colors.length]} />
                      ))}
                    </Pie>
                  </PieChart>
                </ResponsiveContainer>
                <div className="report-donut-center" aria-hidden="true">
                  <strong>{employees.length}</strong>
                  <span>People</span>
                </div>
              </div>
              <ul className="report-legend">
                {byDept.map((d, i) => (
                  <li key={d.name}>
                    <span
                      className="report-legend-dot"
                      style={{ background: colors[i % colors.length] }}
                    />
                    <span className="report-legend-name">{d.name}</span>
                    <strong>{d.count}</strong>
                    <small>
                      {employees.length ? Math.round((d.count / employees.length) * 100) : 0}%
                    </small>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
        <div className="hr-panel report-chart">
          <div className="report-chart-heading payroll-chart-heading">
            <div>
              <span className="ats-eyebrow">MONTHLY TREND</span>
              <h2>Payroll expense</h2>
            </div>
            {salary && (
              <div className="payroll-chart-summary">
                <strong>{currentPayrollCost.toLocaleString("en-IN")}</strong>
                <small className={payrollChange >= 0 ? "trend-up" : "trend-down"}>
                  {payrollChange >= 0 ? "+" : ""}
                  {payrollChange.toFixed(1)}% vs last month
                </small>
              </div>
            )}
          </div>
          {salary ? (
            <div className="payroll-trend-chart">
              <ResponsiveContainer width="100%" height={260}>
                <AreaChart data={trend} margin={{ left: -12, right: 8, top: 18, bottom: 0 }}>
                  <defs>
                    <linearGradient id="trendFill" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#3b82f6" stopOpacity={0.42} />
                      <stop offset="70%" stopColor="#3b82f6" stopOpacity={0.1} />
                      <stop offset="100%" stopColor="#3b82f6" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid stroke="rgba(255,255,255,0.055)" vertical={false} />
                  <XAxis
                    dataKey="month"
                    stroke="#777"
                    tickLine={false}
                    axisLine={false}
                    dy={8}
                    tick={{ fontSize: 10 }}
                  />
                  <YAxis
                    stroke="#777"
                    tickLine={false}
                    axisLine={false}
                    width={64}
                    tick={{ fontSize: 9 }}
                    tickFormatter={(value) =>
                      value === 0 ? "0" : `${Math.round(Number(value) / 1000)}k`
                    }
                  />
                  <Tooltip
                    cursor={{ stroke: "rgba(59,130,246,.35)", strokeDasharray: "4 4" }}
                    contentStyle={{
                      background: "#201f20",
                      border: "1px solid rgba(255,255,255,.12)",
                      borderRadius: 12,
                      fontSize: 12,
                    }}
                    labelStyle={{ color: "#aaa", marginBottom: 4 }}
                    formatter={(value) => [
                      `₹${Number(value).toLocaleString("en-IN")}`,
                      "Salary cost",
                    ]}
                  />
                  <Area
                    type="monotone"
                    dataKey="cost"
                    name="Salary cost"
                    stroke="#3b82f6"
                    strokeWidth={3}
                    fill="url(#trendFill)"
                    activeDot={{ r: 5, fill: "#60a5fa", stroke: "#fff", strokeWidth: 2 }}
                    dot={{ r: 2.5, fill: "#3b82f6", stroke: "#1f1f22", strokeWidth: 1.5 }}
                    animationDuration={1200}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <p className="hr-empty">Salary figures are visible to Admin and HR Manager only.</p>
          )}
        </div>
      </div>
    </section>
  );
}
