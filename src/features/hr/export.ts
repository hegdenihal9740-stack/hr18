const esc = (v: string) => v.replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);

export function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30_000);
}

/** Excel opens this HTML-table workbook directly. */
export function exportExcel(name: string, headers: string[], rows: (string | number)[][]) {
  const html = `<html xmlns:x="urn:schemas-microsoft-com:office:excel"><head><meta charset="utf-8"></head><body><table border="1"><tr>${headers
    .map((h) => `<th>${esc(h)}</th>`)
    .join(
      "",
    )}</tr>${rows.map((r) => `<tr>${r.map((c) => `<td>${esc(String(c ?? ""))}</td>`).join("")}</tr>`).join("")}</table></body></html>`;
  downloadBlob(new Blob([html], { type: "application/vnd.ms-excel" }), `${name}.xls`);
}

/** Opens a branded printable report; the print dialog's "Save as PDF" makes the file. */
export function exportPdf(title: string, headers: string[], rows: (string | number)[][]) {
  const w = window.open("", "_blank");
  if (!w) return;
  w.document.write(`<!doctype html><html><head><title>${esc(title)}</title><style>
@page{size:A4 landscape;margin:12mm}body{font-family:system-ui,sans-serif;color:#111}
header{display:flex;justify-content:space-between;align-items:center;border-bottom:3px solid #3b82f6;padding-bottom:8px}
h1{font-size:20px;margin:0}small{color:#666}table{width:100%;border-collapse:collapse;margin-top:16px;font-size:11px}
th{background:#1e293b;color:#fff;-webkit-print-color-adjust:exact;print-color-adjust:exact}th,td{border:1px solid #ccc;padding:6px;text-align:left}
tr{break-inside:avoid}</style></head><body><header><div><h1>${esc(title)}</h1><small>HR Management · People Operations</small></div><small>Generated ${new Date().toLocaleString()}</small></header>
<table><tr>${headers.map((h) => `<th>${esc(h)}</th>`).join("")}</tr>${rows
    .map((r) => `<tr>${r.map((c) => `<td>${esc(String(c ?? ""))}</td>`).join("")}</tr>`)
    .join("")}</table><script>window.onload=()=>window.print()</script></body></html>`);
  w.document.close();
}
