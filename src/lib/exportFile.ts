/**
 * تصدير حقيقي (xlsx / pdf / csv) ومشاركته. يحتاج وحدات native جديدة (expo-file-system وexpo-sharing وexpo-print)،
 * لذلك يوجد على فرع native-prep فقط ويُدمج مع بناء جديد (runtimeVersion 1.1.0). لا يُستورد من develop.
 */
import * as FileSystem from "expo-file-system";
import * as Sharing from "expo-sharing";
import * as Print from "expo-print";
import { strToU8, zipSync } from "fflate";
import { t as tg } from "../i18n/pure";

export type Cell = string | number | null | undefined;
const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const col = (i: number) => { let n = i, s = ""; do { s = String.fromCharCode(65 + (n % 26)) + s; n = Math.floor(n / 26) - 1; } while (n >= 0); return s; };

/** ملف xlsx بسيط (ورقة واحدة، اتجاه من اليمين لليسار) من صفوف نصية/رقمية. */
export function buildXlsx(sheetName: string, rows: Cell[][]): Uint8Array {
  const data = rows.map((r, ri) => `<row r="${ri + 1}">${r.map((v, ci) => {
    const ref = `${col(ci)}${ri + 1}`;
    if (v === null || v === undefined || v === "") return "";
    return typeof v === "number" && Number.isFinite(v) ? `<c r="${ref}"><v>${v}</v></c>` : `<c r="${ref}" t="inlineStr"><is><t xml:space="preserve">${esc(String(v))}</t></is></c>`; // نص مضمّن: لا يُقيَّم كصيغة
  }).join("")}</row>`).join("");
  const files: Record<string, Uint8Array> = {
    "[Content_Types].xml": strToU8(`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/></Types>`),
    "_rels/.rels": strToU8(`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>`),
    "xl/workbook.xml": strToU8(`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets><sheet name="${esc(sheetName.slice(0, 31))}" sheetId="1" r:id="rId1"/></sheets></workbook>`),
    "xl/_rels/workbook.xml.rels": strToU8(`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/></Relationships>`),
    "xl/worksheets/sheet1.xml": strToU8(`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetViews><sheetView rightToLeft="1" workbookViewId="0"/></sheetViews><sheetData>${data}</sheetData></worksheet>`),
  };
  return zipSync(files);
}

const safeName = (n: string) => n.replace(/[^\p{L}\p{N}_-]+/gu, "_").slice(0, 60) || "export";
function toBase64(u8: Uint8Array): string {
  let s = ""; for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode(...u8.subarray(i, i + 0x8000));
  return btoa(s);
}
async function shareFile(uri: string, mime: string, uti: string) {
  if (!(await Sharing.isAvailableAsync())) throw new Error(tg("export.unavailable"));
  await Sharing.shareAsync(uri, { mimeType: mime, UTI: uti });
}
export async function shareXlsx(name: string, rows: Cell[][]) {
  const file = new FileSystem.File(FileSystem.Paths.cache, `${safeName(name)}.xlsx`);
  if (file.exists) file.delete();
  file.create();
  file.write(toBase64(buildXlsx(name, rows)), { encoding: "base64" });
  await shareFile(file.uri, "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", "org.openxmlformats.spreadsheetml.sheet");
}
export async function shareCsv(name: string, rows: Cell[][]) {
  // خلية تبدأ بـ = + - @ أو tab/CR تُعامل كصيغة في Excel: نسبقها بفاصلة علوية لمنع حقن الصيغ.
  const q = (v: Cell) => { let t = String(v ?? ""); if (typeof v !== "number" && /^[=+\-@\t\r]/.test(t)) t = "'" + t; return `"${t.replace(/"/g, '""')}"`; };
  const file = new FileSystem.File(FileSystem.Paths.cache, `${safeName(name)}.csv`);
  if (file.exists) file.delete();
  file.create();
  file.write("\uFEFF" + rows.map((r) => r.map(q).join(",")).join("\r\n"));
  await shareFile(file.uri, "text/csv", "public.comma-separated-values-text");
}
/** PDF من جدول (RTL، خط النظام) عبر expo-print ثم المشاركة. */
export async function sharePdfTable(title: string, rows: Cell[][]) {
  const [head, ...body] = rows;
  const tr = (r: Cell[], tag: string) => `<tr>${r.map((c) => `<${tag}>${esc(String(c ?? ""))}</${tag}>`).join("")}</tr>`;
  const html = `<html dir="rtl" lang="ar"><head><meta charset="utf-8"/><style>body{font-family:sans-serif;padding:16px}h1{font-size:18px}table{width:100%;border-collapse:collapse;font-size:11px}th,td{border:1px solid #ccc;padding:4px 6px;text-align:right}th{background:#eef5f2}</style></head><body><h1>${esc(title)}</h1><table>${head ? tr(head, "th") : ""}${body.map((r) => tr(r, "td")).join("")}</table></body></html>`;
  const { uri } = await Print.printToFileAsync({ html });
  await shareFile(uri, "application/pdf", "com.adobe.pdf");
}
