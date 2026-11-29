/** قراءة xlsx / csv على الجهاز بلا مكتبات إضافية (fflate فقط). تُعيد لكل ورقة القيم الخام (أرقام كما هي) والنصية. xls القديم غير مدعوم. */
import { strFromU8, unzipSync } from "fflate";

export type Sheet = { name: string; raw: unknown[][]; txt: string[][] };
const dec = (s: string) => s.replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(+n)).replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16))).replace(/&amp;/g, "&");
const colIdx = (ref: string) => { let n = 0; for (const ch of ref.replace(/\d+/g, "")) n = n * 26 + (ch.charCodeAt(0) - 64); return n - 1; };
const texts = (xml: string) => { let o = ""; for (const m of xml.replace(/<rPh[\s\S]*?<\/rPh>/g, "").matchAll(/<t(?:\s[^>]*)?>([\s\S]*?)<\/t>/g)) o += dec(m[1]!); return o; };
const numTxt = (v: number) => (Number.isInteger(v) ? String(v) : String(Number(v.toPrecision(15))));

export function readXlsx(buf: Uint8Array): Sheet[] {
  const z = unzipSync(buf);
  const get = (p: string) => (z[p] ? strFromU8(z[p]!) : "");
  const wbx = get("xl/workbook.xml");
  if (!wbx) throw new Error("ملف غير صالح");
  const rels = new Map<string, string>();
  for (const m of get("xl/_rels/workbook.xml.rels").matchAll(/<Relationship\b[^>]*>/g)) {
    const id = /\bId="([^"]*)"/.exec(m[0])?.[1], t = /\bTarget="([^"]*)"/.exec(m[0])?.[1];
    if (id && t) rels.set(id, t.startsWith("/") ? t.slice(1) : `xl/${t}`);
  }
  const shared: string[] = [];
  for (const m of get("xl/sharedStrings.xml").matchAll(/<si\b[^>]*>([\s\S]*?)<\/si>/g)) shared.push(texts(m[1]!));
  const out: Sheet[] = [];
  for (const m of wbx.matchAll(/<sheet\b[^>]*>/g)) {
    const name = dec(/\bname="([^"]*)"/.exec(m[0])?.[1] ?? "");
    const rid = /\br:id="([^"]*)"/.exec(m[0])?.[1] ?? "";
    const path = rels.get(rid);
    const xml = path ? get(path) : "";
    const raw: unknown[][] = [], txt: string[][] = [];
    for (const r of xml.matchAll(/<row\b([^>]*?)(?:\/>|>([\s\S]*?)<\/row>)/g)) {
      const ri = +(/\br="(\d+)"/.exec(r[1]!)?.[1] ?? raw.length + 1) - 1;
      const ra: unknown[] = [], ta: string[] = [];
      for (const c of (r[2] ?? "").matchAll(/<c\b([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g)) {
        const at = c[1]!, body = c[2] ?? "";
        const ci = colIdx(/\br="([A-Z]+\d+)"/.exec(at)?.[1] ?? "A1");
        const t = /\bt="([^"]*)"/.exec(at)?.[1] ?? "n";
        const v = /<v>([\s\S]*?)<\/v>/.exec(body)?.[1];
        let val: unknown = "", tx = "";
        if (t === "s") { tx = shared[+(v ?? -1)] ?? ""; val = tx; }
        else if (t === "inlineStr") { tx = texts(body); val = tx; }
        else if (t === "str" || t === "e") { tx = dec(v ?? ""); val = tx; }
        else if (t === "b") { tx = v === "1" ? "TRUE" : "FALSE"; val = tx; }
        else if (v !== undefined && v !== "") { const n = Number(v); if (Number.isFinite(n)) { val = n; tx = numTxt(n); } else { val = dec(v); tx = String(val); } }
        while (ra.length < ci) { ra.push(""); ta.push(""); }
        ra[ci] = val; ta[ci] = tx;
      }
      while (raw.length < ri) { raw.push([]); txt.push([]); }
      raw[ri] = ra; txt[ri] = ta;
    }
    out.push({ name, raw, txt });
  }
  return out;
}

export function readCsv(text: string, name = "ورقة1"): Sheet[] {
  const s = text.replace(/^\uFEFF/, "");
  const delim = (s.split("\n", 1)[0] ?? "").split(";").length > (s.split("\n", 1)[0] ?? "").split(",").length ? ";" : ",";
  const rows: string[][] = []; let row: string[] = [], cur = "", q = false;
  for (let i = 0; i < s.length; i++) {
    const ch = s[i]!;
    if (q) { if (ch === '"') { if (s[i + 1] === '"') { cur += '"'; i++; } else q = false; } else cur += ch; }
    else if (ch === '"') q = true;
    else if (ch === delim) { row.push(cur); cur = ""; }
    else if (ch === "\n" || ch === "\r") { if (ch === "\r" && s[i + 1] === "\n") i++; row.push(cur); rows.push(row); row = []; cur = ""; }
    else cur += ch;
  }
  if (cur || row.length) { row.push(cur); rows.push(row); }
  return [{ name, raw: rows, txt: rows }];
}

export function readWorkbook(fileName: string, bytes: Uint8Array): Sheet[] {
  if (/\.csv$/i.test(fileName)) return readCsv(new TextDecoder("utf-8").decode(bytes));
  if (/\.xls$/i.test(fileName)) throw new Error("صيغة xls القديمة غير مدعومة؛ احفظ الملف بصيغة xlsx أو csv");
  return readXlsx(bytes);
}
