import { payrollColumns, type PayrollRow } from "./data";

const esc = (v: string) => v.replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);

/** Opens a branded printable payslip with a company stamp; the print dialog's "Save as PDF" downloads it. */
export function openPayslip(row: PayrollRow, month: string) {
  const w = window.open("", "_blank");
  if (!w) return;
  const v = (i: number) => esc(row[i] || "—");
  const attendance = [3, 4, 5, 6, 7, 8, 9]
    .map((i) => `<tr><th>${esc(payrollColumns[i] ?? "")}</th><td>${v(i)}</td></tr>`)
    .join("");
  w.document.write(`<!doctype html><html><head><title>Payslip ${v(1)} ${esc(month)}</title><style>
@page{size:A4;margin:14mm}*{-webkit-print-color-adjust:exact;print-color-adjust:exact}
body{font-family:system-ui,sans-serif;max-width:720px;margin:24px auto;color:#111}
.brand{display:flex;justify-content:space-between;align-items:center;background:linear-gradient(120deg,#1e293b,#3b82f6);color:#fff;padding:20px 24px;border-radius:12px}
.logo{display:flex;gap:12px;align-items:center}.mark{width:42px;height:42px;border-radius:10px;background:#fff;color:#3b82f6;display:grid;place-items:center;font-weight:800}
h1{margin:0;font-size:20px}.brand small{opacity:.8}.grid{display:grid;grid-template-columns:1fr 1fr;gap:16px;margin-top:20px}
table{width:100%;border-collapse:collapse}th,td{border:1px solid #ddd;padding:8px;text-align:left;font-size:13px}th{background:#f4f6fb;width:55%}
h3{margin:0 0 6px;font-size:13px;text-transform:uppercase;letter-spacing:.08em;color:#3b82f6}
.net{margin-top:20px;display:flex;justify-content:space-between;align-items:center;border:2px solid #3b82f6;border-radius:12px;padding:16px 20px;font-size:18px}
.net strong{font-size:26px;color:#1e293b}.foot{display:flex;justify-content:space-between;align-items:flex-end;margin-top:40px}
.stamp{width:120px;height:120px;border:4px double #dc2626;border-radius:50%;color:#dc2626;display:grid;place-items:center;text-align:center;font-weight:800;font-size:12px;transform:rotate(-14deg);opacity:.85}
.sign{border-top:1px solid #999;padding-top:6px;width:200px;text-align:center;font-size:12px;color:#555}</style></head><body>
<div class="brand"><div class="logo"><div class="mark">HR</div><div><h1>HR Management</h1><small>People Operations</small></div></div><div style="text-align:right"><strong>PAYSLIP</strong><br><small>Pay period: ${esc(month)}</small></div></div>
<p><strong>Employee:</strong> ${v(1)} &nbsp; · &nbsp; <strong>Department:</strong> ${v(2)} &nbsp; · &nbsp; <strong>Payment mode:</strong> ${v(19)}</p>
<div class="grid"><div><h3>Attendance</h3><table>${attendance}</table></div>
<div><h3>Earnings & deductions</h3><table>${[10, 11, 12, 13, 14, 15, 16, 18, 17]
    .map((i) => `<tr><th>${esc(payrollColumns[i] ?? "")}</th><td>${v(i)}</td></tr>`)
    .join("")}</table></div></div>
<div class="net"><span>Net Salary</span><strong>${v(20)}</strong></div>
<div class="foot"><div class="stamp">HR MANAGEMENT<br>★ APPROVED ★<br>${esc(month)}</div><div class="sign">Authorised signatory</div></div>
<script>window.onload=()=>window.print()</script></body></html>`);
  w.document.close();
}
