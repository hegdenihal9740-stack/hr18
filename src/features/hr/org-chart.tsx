import { useState } from "react";
import { ChevronDown, ChevronRight } from "lucide-react";
import type { Employee } from "./db";

type Node = { e: Employee; reports: Node[] };

/** Builds a tree by matching each employee's manager text to another employee's name; unmatched people become roots. */
export function buildOrgTree(list: Employee[]): Node[] {
  const byName = new Map(list.map((e) => [e.name.trim().toLowerCase(), e]));
  const nodes = new Map(list.map((e) => [e.id, { e, reports: [] as Node[] }]));
  const roots: Node[] = [];
  for (const e of list) {
    const node = nodes.get(e.id)!;
    const boss = byName.get(e.manager.trim().toLowerCase());
    const parent = boss && boss.id !== e.id ? nodes.get(boss.id) : undefined;
    if (parent) parent.reports.push(node);
    else roots.push(node);
  }
  return roots;
}

function OrgNode({ node, depth }: { node: Node; depth: number }) {
  const [open, setOpen] = useState(true);
  const { e, reports } = node;
  return (
    <li className="org-node" style={{ animationDelay: `${depth * 80}ms` }}>
      <div className="org-card">
        <span className="employee-avatar" aria-hidden="true">
          {e.name
            .split(" ")
            .map((p) => p[0])
            .slice(0, 2)
            .join("")}
        </span>
        <span className="min-w-0">
          <strong className="block truncate">{e.name}</strong>
          <small className="block truncate">{e.role || "—"}</small>
        </span>
        {reports.length > 0 && (
          <button
            type="button"
            className="org-toggle"
            aria-expanded={open}
            aria-label={`${open ? "Hide" : "Show"} ${reports.length} reports of ${e.name}`}
            onClick={() => setOpen(!open)}
          >
            {open ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
            {reports.length}
          </button>
        )}
      </div>
      {open && reports.length > 0 && (
        <ul>
          {reports.map((r) => (
            <OrgNode key={r.e.id} node={r} depth={depth + 1} />
          ))}
        </ul>
      )}
    </li>
  );
}

export function OrgChart({ employees }: { employees: Employee[] }) {
  const roots = buildOrgTree(employees);
  if (roots.length === 0) return <p className="hr-empty">No employees to show.</p>;
  return (
    <div className="hr-panel org-chart" aria-label="Organisation chart">
      <p className="org-hint">Reporting lines follow each person's "Reporting Manager".</p>
      <ul className="org-root">
        {roots.map((r) => (
          <OrgNode key={r.e.id} node={r} depth={0} />
        ))}
      </ul>
    </div>
  );
}
