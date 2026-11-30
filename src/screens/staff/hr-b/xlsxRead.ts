// اختيار ملف Excel/CSV وقراءة الورقة الأولى كصفوف نصية (نفس سلوك الويب: header:1, raw:false, defval:"").
// يستخدم expo-document-picker وexpo-file-system وfflate الموجودة في المشروع؛ لا حزم جديدة.
import * as DocumentPicker from "expo-document-picker";
import * as FileSystem from "expo-file-system";
import { strFromU8, unzipSync } from "fflate";
import { translate as tr } from "../../../i18n/core";
import "../../../i18n/dict";

export type PickedSheet = { name: string; rows: string[][] };
const MAX = 5 * 1024 * 1024;

const dec = (s: string) => s.replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n))).replace(/&amp;/g, "&");
const colIdx = (ref: string) => { let n = 0; for (const ch of ref.replace(/[0-9]/g, "")) n = n * 26 + (ch.charCodeAt(0) - 64); return n - 1; };
const textOf = (xml: string) => { let t = ""; for (const m of xml.matchAll(/<t[^>]*>([\s\S]*?)<\/t>/g)) t += m[1]; return dec(t); };

export function parseXlsx(bytes: Uint8Array): string[][] {
  const z = unzipSync(bytes);
  const get = (p: string) => (z[p] ? strFromU8(z[p]!) : "");
  const wb = get("xl/workbook.xml");
  const rid = /<sheet\b[^>]*r:id="([^"]+)"/.exec(wb)?.[1];
  const rels = get("xl/_rels/workbook.xml.rels");
  let target = "worksheets/sheet1.xml";
  if (rid) {
    for (const m of rels.matchAll(/<Relationship\b[^>]*>/g)) {
      if (new RegExp(`Id="${rid}"`).test(m[0])) { const t = /Target="([^"]+)"/.exec(m[0])?.[1]; if (t) target = t.replace(/^\/?(xl\/)?/, ""); }
    }
  }
  const sheet = get(`xl/${target}`) || get("xl/worksheets/sheet1.xml");
  if (!sheet) throw new Error("no sheet");
  const sst: string[] = [];
  for (const m of get("xl/sharedStrings.xml").matchAll(/<si>([\s\S]*?)<\/si>/g)) sst.push(textOf(m[1]!));
  const out: string[][] = [];
  for (const rm of sheet.matchAll(/<row\b[^>]*>([\s\S]*?)<\/row>/g)) {
    const row: string[] = [];
    for (const cm of rm[1]!.matchAll(/<c\b([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g)) {
      const attrs = cm[1]!; const body = cm[2] ?? "";
      const ref = /r="([A-Z]+)\d+"/.exec(attrs)?.[1]; const type = /t="([^"]+)"/.exec(attrs)?.[1];
      const v = /<v>([\s\S]*?)<\/v>/.exec(body)?.[1];
      const val = type === "s" ? sst[Number(v)] ?? "" : type === "inlineStr" ? textOf(body) : dec(v ?? "");
      row[ref ? colIdx(ref) : row.length] = val;
    }
    out.push(Array.from(row, (c) => c ?? ""));
  }
  return out;
}

export function parseCsv(text: string): string[][] {
  const rows: string[][] = []; let row: string[] = []; let cur = ""; let q = false;
  const s = text.replace(/^\uFEFF/, "");
  for (let i = 0; i < s.length; i++) {
    const c = s[i]!;
    if (q) { if (c === '"') { if (s[i + 1] === '"') { cur += '"'; i++; } else q = false; } else cur += c; }
    else if (c === '"') q = true;
    else if (c === "," || c === ";") { row.push(cur); cur = ""; }
    else if (c === "\n" || c === "\r") { if (c === "\r" && s[i + 1] === "\n") i++; row.push(cur); rows.push(row); row = []; cur = ""; }
    else cur += c;
  }
  if (cur !== "" || row.length) { row.push(cur); rows.push(row); }
  return rows;
}

/** يفتح منتقي الملفات ويعيد الصفوف، أو null عند الإلغاء. يرمي رسالة عربية عند الفشل. */
export async function pickSheet(): Promise<PickedSheet | null> {
  const r = await DocumentPicker.getDocumentAsync({ type: ["application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", "application/vnd.ms-excel", "text/csv", "text/comma-separated-values"], copyToCacheDirectory: true });
  const a = r.canceled ? null : r.assets?.[0];
  if (!a) return null;
  if ((a.size ?? 0) > MAX) throw new Error(tr("w11.1172"));
  try {
    const f = new FileSystem.File(a.uri);
    const isCsv = /\.csv$/i.test(a.name) || (a.mimeType ?? "").includes("csv");
    if (isCsv) return { name: a.name, rows: parseCsv(await f.text()) };
    return { name: a.name, rows: parseXlsx(await f.bytes()) };
  } catch { throw new Error(tr("w11.437")); }
}
