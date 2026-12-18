import type { Candidate } from "./recruitment-data";

const esc = (v: string) => v.replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);

/** Opens a branded printable offer letter and the candidate's email draft; nothing is sent automatically. */
export function openOfferLetter(c: Candidate, title: string, department: string) {
  const w = window.open("", "_blank");
  if (!w) return;
  const today = new Date().toLocaleDateString("en", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
  w.document.write(`<!doctype html><html><head><title>Offer letter · ${esc(c.name)}</title><style>
@page{size:A4;margin:18mm}*{-webkit-print-color-adjust:exact;print-color-adjust:exact}body{font-family:Georgia,serif;max-width:680px;margin:30px auto;color:#111;line-height:1.6}
.brand{border-bottom:4px solid #3b82f6;padding-bottom:10px;display:flex;justify-content:space-between;font-family:system-ui}
.brand strong{font-size:20px}.box{background:#f4f6fb;border-radius:10px;padding:14px 18px;font-family:system-ui;font-size:14px}</style></head><body>
<div class="brand"><strong>HR Management</strong><span>${today}</span></div>
<p>Dear ${esc(c.name)},</p>
<p>We are delighted to offer you the position of <strong>${esc(title)}</strong>${department ? ` in our ${esc(department)} department` : ""}.</p>
<div class="box"><p><strong>Monthly salary:</strong> ${c.salary ? c.salary.toLocaleString() : "To be confirmed"}</p><p><strong>Notice period:</strong> ${c.notice} days</p></div>
<p>Please confirm your acceptance by replying to this letter. We look forward to welcoming you to the team.</p>
<p>Warm regards,<br><strong>HR Department</strong></p><script>window.onload=()=>window.print()</script></body></html>`);
  w.document.close();
  if (c.email) {
    const body = encodeURIComponent(
      `Dear ${c.name},\n\nPlease find attached your offer letter for the ${title} position.\n\nWarm regards,\nHR Department`,
    );
    window.location.href = `mailto:${c.email}?subject=${encodeURIComponent(`Offer letter – ${title}`)}&body=${body}`;
  }
}
