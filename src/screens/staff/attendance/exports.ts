/** صفوف التصدير وطباعة البطاقات. مصدر الويب: lib/attendance.ts (RECORD_HEADERS, recordRow) + attendance/staff.tsx (CardsTab.print, FollowupTab export). */
import * as Print from "expo-print";
import { DAY_SOURCE, DAY_STATUS, type Row } from "../../../api/staff-attendance";
import { code128Svg } from "../../../lib/code128";
import { hm } from "./time";

import { t as tr, isRtlLang, getLang } from "../../../i18n/pure";
import { lazy } from "../../../i18n/wp12lazy";
export const RECORD_HEADERS = lazy(() => ([tr("wp12.adm.315"), tr("wp12.ads.6"), tr("wp12.att.103"), tr("wp12.adm.52"), tr("wp12.att.122"), tr("wp12.att.211"), tr("wp12.ads.15"), tr("wp12.adm.432")]), true);
/** نفس صف الشاشة يغذّي Excel وPDF وCSV. */
export const recordRow = (d: Row) => [d["date"] ?? "", d["student_name"] ?? "", d["section"] ?? "", DAY_STATUS[d["status"] ?? ""] ?? d["status"] ?? "", d["late_minutes"] || "", d["first_in_at"] ? hm(d["first_in_at"]) : "", DAY_SOURCE[d["source"] ?? ""] ?? tr("wp12.att.212"), d["note"] ?? ""];
export const FOLLOWUP_HEADERS = lazy(() => ([tr("wp12.ads.6"), tr("wp12.att.103"), tr("wp12.att.213"), tr("wp12.att.214"), tr("wp12.att.38")]), true);
export const followupRow = (r: Row) => [r["student_name"], r["section"], r["late"], r["absent"], r["early_out"]];
export const CARD_HEADERS = lazy(() => ([tr("wp12.ads.6"), tr("wp12.att.103"), tr("wp12.att.6"), tr("wp12.ads.218")]), true);
export const cardRow = (name: string, section: string, c: Row | undefined) => [name, section, c ? tr("wp12.att.215") : tr("wp12.att.216"), c?.["issued_at"] ? String(c["issued_at"]).slice(0, 10) : ""];

const h = (x: unknown) => String(x ?? "").replace(/[&<>"']/g, (ch) => `&#${ch.charCodeAt(0)};`);
/** HTML بطاقات 85×54 مم بباركود CODE128 كما في الويب. يعيد "" إن لم توجد بطاقات. */
export function cardsHtml(items: { name: string; section: string; id: string; token: string | null }[], school: string): string {
  const cards = items.filter((x) => x.token).map((x) => tr("wp12.att.217", { p0: h(x.name), p1: h(school), p2: h(x.section), p3: h(x.id.slice(0, 8)), p4: code128Svg(String(x.token), { module: 2, height: 60, font: 12 }) })).join("");
  if (!cards) return "";
  return `<html dir="${isRtlLang() ? "rtl" : "ltr"}" lang="${getLang()}"><head><meta charset="utf-8"/><style>body{font-family:sans-serif;display:flex;flex-wrap:wrap;gap:8px}.card{width:85mm;height:54mm;border:1px solid #999;border-radius:8px;padding:8px;box-sizing:border-box;display:flex;flex-direction:column;gap:2px}.n{font-weight:700;font-size:15px}.m{font-size:11px;color:#444}svg{max-width:100%;height:auto;margin-top:auto;align-self:center}.f{font-size:9px;color:#666}@media print{.card{break-inside:avoid}}</style></head><body>${cards}</body></html>`;
}
export const printHtml = (html: string) => Print.printAsync({ html });
