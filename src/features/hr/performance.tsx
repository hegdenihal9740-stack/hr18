import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Cell,
  LabelList,
  ReferenceLine,
} from "recharts";
import { performance } from "./data";
const fills = [
  "var(--chart-1)",
  "var(--chart-2)",
  "var(--chart-3)",
  "var(--chart-4)",
  "var(--chart-5)",
];
export function PerformanceDashboard() {
  const average = performance.reduce((sum, e) => sum + e.score, 0) / performance.length;
  const top = performance.reduce((best, e) => (e.score > best.score ? e : best));
  return (
    <section className="dashboard-performance">
      <div className="dashboard-section-heading">
        <div>
          <span className="ats-eyebrow">PEOPLE OPERATIONS</span>
          <h2>Employee Performance Dashboard</h2>
        </div>
      </div>
      <div className="hr-summary">
        {[
          { label: "Total Employees", value: performance.length },
          { label: "Average Score", value: average.toFixed(1) },
          { label: "Top Performer", value: top.name },
        ].map((item) => (
          <article key={item.label}>
            <h3>{item.label}</h3>
            <p>{item.value}</p>
          </article>
        ))}
      </div>
      <h3 className="hr-chart-title">Employee Performance Scores</h3>
      <div
        className="hr-chart hr-chart-fancy"
        role="img"
        aria-label={performance.map((e) => `${e.name}: ${e.score} out of 100`).join(", ")}
      >
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={performance} margin={{ top: 28, right: 16, bottom: 30, left: -12 }}>
            <defs>
              {fills.map((f, i) => (
                <linearGradient key={i} id={`perf-bar-${i}`} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor={f} stopOpacity={1} />
                  <stop offset="100%" stopColor={f} stopOpacity={0.35} />
                </linearGradient>
              ))}
              <filter id="perf-glow" x="-50%" y="-50%" width="200%" height="200%">
                <feGaussianBlur stdDeviation="6" result="b" />
                <feMerge>
                  <feMergeNode in="b" />
                  <feMergeNode in="SourceGraphic" />
                </feMerge>
              </filter>
            </defs>
            <CartesianGrid stroke="var(--border)" strokeDasharray="4 6" vertical={false} />
            <XAxis
              dataKey="name"
              tick={{ fill: "var(--muted-foreground)", fontSize: 12 }}
              axisLine={false}
              tickLine={false}
              interval={0}
              tickMargin={10}
            />
            <YAxis
              domain={[0, 100]}
              ticks={[0, 25, 50, 75, 100]}
              axisLine={false}
              tickLine={false}
              tick={{ fill: "var(--muted-foreground)", fontSize: 12 }}
            />
            <ReferenceLine
              y={average}
              stroke="var(--muted-foreground)"
              strokeDasharray="6 6"
              label={{
                value: `Avg ${average.toFixed(1)}`,
                position: "insideTopRight",
                fill: "var(--muted-foreground)",
                fontSize: 11,
              }}
            />
            <Tooltip
              cursor={{ fill: "var(--accent)", radius: 10 }}
              contentStyle={{
                background: "var(--popover)",
                color: "var(--foreground)",
                border: "1px solid var(--border)",
                borderRadius: 12,
                boxShadow: "var(--hr-glass-shadow)",
              }}
              itemStyle={{ color: "var(--foreground)" }}
              labelStyle={{ color: "var(--muted-foreground)", marginBottom: 4 }}
            />
            <Bar
              dataKey="score"
              name="Performance Score"
              maxBarSize={64}
              radius={[10, 10, 4, 4]}
              animationDuration={900}
              animationEasing="ease-out"
            >
              {performance.map((e, i) => (
                <Cell
                  key={e.name}
                  fill={`url(#perf-bar-${i % fills.length})`}
                  stroke={fills[i % fills.length]}
                  strokeOpacity={e.name === top.name ? 1 : 0}
                  strokeWidth={1.5}
                  filter="url(#perf-glow)"
                />
              ))}
              <LabelList
                dataKey="score"
                position="top"
                offset={8}
                style={{ fill: "var(--foreground)", fontSize: 12, fontWeight: 600 }}
              />
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
    </section>
  );
}
