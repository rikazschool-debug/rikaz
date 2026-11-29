/** HTML طباعة بيانات الموظفين (ويب: lib/hr-sheet.ts sheetHtml): كل موظف في صفحة، نفس ترتيب أقسام «إضافة موظف». لا تُطبع كلمات المرور. */
export type PrintSection = { title: string; rows: { label: string; value: string; ltr?: boolean; masked?: boolean }[] };
export type PrintPage = { name: string; no: string; secs: PrintSection[] };
const esc = (s: unknown) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
const SECRET = /pass(word)?_?hash|password|secret|token|otp/i;

export function sheetHtml(pages: PrintPage[], opts: { org?: string; at?: Date } = {}): string {
  const at = (opts.at ?? new Date()).toLocaleString("ar-SA-u-nu-latn", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Riyadh" });
  const body = pages.map((p, i) => {
    const secs = p.secs.map((s, n) => `<section><h2>${n + 1}. ${esc(s.title)}</h2><table>${s.rows.filter((r) => !SECRET.test(r.label)).map((r) => `<tr><th>${esc(r.label)}</th><td${r.ltr ? ' dir="ltr"' : ""}${r.masked ? ' class="m"' : ""}>${esc(r.value || "—")}</td></tr>`).join("")}</table></section>`).join("");
    return `<article${i ? ' class="pb"' : ""}><header><div><h1>بيانات الموظف</h1><p>${esc(p.name)} · <bdi dir="ltr">${esc(p.no)}</bdi></p></div><div class="meta">${opts.org ? esc(opts.org) + "<br>" : ""}تاريخ الطباعة: ${esc(at)}</div></header>${secs}<footer>وثيقة سرية للاستخدام الداخلي في الموارد البشرية</footer></article>`;
  }).join("");
  return `<!doctype html><html dir="rtl" lang="ar"><head><meta charset="utf-8"><title>بيانات الموظفين</title>
<style>@page{margin:12mm 10mm}*{box-sizing:border-box}body{font-family:Tahoma,sans-serif;color:#111;margin:0;padding:12px;font-size:11.5px;background:#fff}
article{max-width:190mm;margin:0 auto}.pb{break-before:page;page-break-before:always;margin-top:24px}
header{display:flex;justify-content:space-between;align-items:flex-end;border-bottom:2px solid #0f5e4a;padding-bottom:6px;margin-bottom:8px}
h1{margin:0;font-size:18px;color:#0f5e4a}header p{margin:2px 0 0;font-weight:700;font-size:13px}.meta{font-size:10px;color:#555;text-align:left}
section{break-inside:avoid;margin-top:8px}h2{font-size:12.5px;margin:0 0 3px;background:#eef5f2;padding:3px 8px;border-radius:4px;color:#0f5e4a}
table{width:100%;border-collapse:collapse}th,td{border:1px solid #d6dedb;padding:3px 6px;text-align:right;vertical-align:top}
th{width:34%;background:#fafafa;font-weight:600;color:#333}td.m{color:#888;font-size:10px}
footer{margin-top:10px;font-size:9.5px;color:#777;text-align:center;border-top:1px solid #ddd;padding-top:4px}</style></head><body>${body}</body></html>`;
}
