/** صفوف التصدير وطباعة البطاقات. مصدر الويب: lib/attendance.ts (RECORD_HEADERS, recordRow) + attendance/staff.tsx (CardsTab.print, FollowupTab export). */
import * as Print from "expo-print";
import { DAY_SOURCE, DAY_STATUS, type Row } from "../../../api/staff-attendance";
import { code128Svg } from "../../../lib/code128";
import { hm } from "./time";

export const RECORD_HEADERS = ["التاريخ", "الطالب", "الشعبة", "الحالة", "دقائق التأخر", "وقت الدخول", "المصدر", "ملاحظة"];
/** نفس صف الشاشة يغذّي Excel وPDF وCSV. */
export const recordRow = (d: Row) => [d["date"] ?? "", d["student_name"] ?? "", d["section"] ?? "", DAY_STATUS[d["status"] ?? ""] ?? d["status"] ?? "", d["late_minutes"] || "", d["first_in_at"] ? hm(d["first_in_at"]) : "", DAY_SOURCE[d["source"] ?? ""] ?? "مراجعة", d["note"] ?? ""];
export const FOLLOWUP_HEADERS = ["الطالب", "الشعبة", "تأخر", "غياب", "خروج مبكر"];
export const followupRow = (r: Row) => [r["student_name"], r["section"], r["late"], r["absent"], r["early_out"]];
export const CARD_HEADERS = ["الطالب", "الشعبة", "البطاقة", "تاريخ الإصدار"];
export const cardRow = (name: string, section: string, c: Row | undefined) => [name, section, c ? "صادرة" : "لا توجد", c?.["issued_at"] ? String(c["issued_at"]).slice(0, 10) : ""];

const h = (x: unknown) => String(x ?? "").replace(/[&<>"']/g, (ch) => `&#${ch.charCodeAt(0)};`);
/** HTML بطاقات 85×54 مم بباركود CODE128 كما في الويب. يعيد "" إن لم توجد بطاقات. */
export function cardsHtml(items: { name: string; section: string; id: string; token: string | null }[], school: string): string {
  const cards = items.filter((x) => x.token).map((x) => `<div class="card"><div class="n">${h(x.name)}</div><div class="m">${h(school)} • ${h(x.section)}</div><div class="m">رقم الطالب: ${h(x.id.slice(0, 8))}</div>${code128Svg(String(x.token), { module: 2, height: 60, font: 12 })}<div class="f">بطاقة حضور صباحي فقط — ليست تصريح خروج</div></div>`).join("");
  if (!cards) return "";
  return `<html dir="rtl" lang="ar"><head><meta charset="utf-8"/><style>body{font-family:sans-serif;display:flex;flex-wrap:wrap;gap:8px}.card{width:85mm;height:54mm;border:1px solid #999;border-radius:8px;padding:8px;box-sizing:border-box;display:flex;flex-direction:column;gap:2px}.n{font-weight:700;font-size:15px}.m{font-size:11px;color:#444}svg{max-width:100%;height:auto;margin-top:auto;align-self:center}.f{font-size:9px;color:#666}@media print{.card{break-inside:avoid}}</style></head><body>${cards}</body></html>`;
}
export const printHtml = (html: string) => Print.printAsync({ html });
