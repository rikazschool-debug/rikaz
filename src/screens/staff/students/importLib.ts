import { tr } from "../../../i18n/tr";
import { lazy } from "../../../i18n/lazyobj";
/** قواعد استيراد أولياء الأمور ومطابقة العقود (web: lib/people-import.ts + lib/contract-match.ts). مختبَرة في __tests__/importLib.test.ts. */
export type Field = { key: string; label: string; required?: boolean; hint: string; syn: string[] };
export const GUARDIAN_FIELDS: Field[] = lazy(() => ([
  { key: "full_name", label: tr("wp5.importLib.1"), required: true, hint: tr("wp5.importLib.2"), syn: ["اسم ولي الأمر", "ولي الأمر", "اسم ولي الامر", "الاسم"] },
  { key: "display_name", label: tr("wp5.importLib.6"), hint: tr("wp5.importLib.7"), syn: ["الاسم المعروض", "اسم العرض", "display name"] },
  { key: "national_id", label: tr("wp5.importLib.9"), required: true, hint: tr("wp5.importLib.10"), syn: ["هوية ولي الأمر أو إقامته", "هوية ولي الأمر", "رقم هوية ولي الأمر", "هوية ولي الامر", "رقم الهوية"] },
  { key: "phone", label: tr("wp5.importLib.15"), required: true, hint: tr("wp5.importLib.16"), syn: ["الجوال المعتمد", "جوال ولي الأمر", "الجوال", "رقم الجوال", "جوال ولي الامر"] },
  { key: "email", label: tr("wp5.importLib.21"), hint: tr("wp5.importLib.22"), syn: ["البريد (اختياري)", "البريد", "البريد الإلكتروني"] },
  { key: "relationship", label: tr("wp5.importLib.25"), hint: tr("wp5.importLib.26"), syn: ["صلة القرابة", "القرابة", "صلة ولي الأمر"] },
  { key: "student_nid", label: tr("wp5.importLib.29"), hint: tr("wp5.importLib.30"), syn: ["هوية الابن", "هوية الطالب", "رقم هوية الطالب"] },
  { key: "student_csmart", label: tr("wp5.importLib.33"), hint: tr("wp5.importLib.34"), syn: ["رقم الابن في C‑Smart", "رقم الطالب الداخلي", "رقم C-Smart", "C-Smart"] },
  { key: "school", label: tr("wp5.importLib.37"), hint: tr("wp5.importLib.38"), syn: ["مدرسة الابن", "المدرسة", "مدرسة الطالب"] },
]));

export const norm = (s: unknown): string => String(s ?? "").replace(/[\u064B-\u0652\u0640]/g, "").replace(/[أإآ]/g, "ا").replace(/ى/g, "ي").replace(/ة/g, "ه").replace(/[:：]/g, "").replace(/\s+/g, " ").trim().toLowerCase();
export const latinDigits = (s: unknown): string => String(s ?? "").replace(/[\u0660-\u0669]/g, (c) => String(c.charCodeAt(0) - 0x0660)).replace(/[\u06F0-\u06F9]/g, (c) => String(c.charCodeAt(0) - 0x06f0));
export function normCsmart(s: unknown): string | null {
  const t = latinDigits(s).replace(/[\s\u200f\u200e]/g, "").trim();
  if (!t) return null;
  return /^[A-Za-z0-9-]{1,30}$/.test(t) ? t : "";
}
export function normPhone(p: unknown): string | null {
  let d = latinDigits(p).replace(/\D/g, "");
  if (d.startsWith("00")) d = d.slice(2);
  if (/^9665\d{8}$/.test(d)) return d;
  if (/^05\d{8}$/.test(d)) return "966" + d.slice(1);
  if (/^5\d{8}$/.test(d)) return "966" + d;
  return null;
}
export const isNationalId = (s: string) => /^[12]\d{9}$/.test(s);
const REL: Record<string, string> = { [norm("أب")]: "father", [norm("الأب")]: "father", [norm("والد")]: "father", [norm("أم")]: "mother", [norm("الأم")]: "mother", [norm("والدة")]: "mother", [norm("أخ")]: "brother", [norm("أخت")]: "sister", [norm("أخرى")]: "other" , father: "father", mother: "mother", brother: "brother", sister: "sister", other: "other", parent: "father", guardian: "father" };
export const relCode = (s: unknown): string => { const r = norm(s); return r ? REL[r] ?? "" : "father"; };

export type RawRow = { sheet: string; line: number; values: Record<string, string> };
export type Parsed = { rows: RawRow[]; mapping: Record<string, number>; heads: string[]; width: number; sheets: number; problems: string[] };
type Sheet = { name: string; txt: string[][] };
const HAS_AR = /[\u0600-\u06FF]/;

/** صف العناوين (سطر أو سطران) الأكثر مطابقة؛ عمود الاسم لازم. */
function findHeader(g: (string | null)[][], fields: Field[]) {
  const syn = new Map<string, string>();
  for (const f of fields) { syn.set(norm(f.label), f.key); for (const s of f.syn) syn.set(norm(s), f.key); }
  let best: { row: number; depth: number; map: Record<string, number>; width: number; heads: string[] } | null = null;
  const lim = Math.min(g.length, 60);
  for (let r = 0; r < lim; r++) for (const depth of [1, 2]) {
    if (depth === 2 && r + 1 >= g.length) continue;
    const map: Record<string, number> = {};
    const width = Math.max(g[r]!.length, g[r + 1]?.length ?? 0);
    for (let c = 0; c < width; c++) for (let k = 0; k < depth; k++) {
      const t = g[r + k]?.[c]; const key = t ? syn.get(norm(t)) : undefined;
      if (key && map[key] === undefined) { map[key] = c; break; }
    }
    const n = Object.keys(map).length;
    if (map["full_name"] !== undefined && n >= 2 && (!best || n > Object.keys(best.map).length)) {
      const heads = Array.from({ length: width }, (_, c) => (g[r]?.[c] ?? "") || (depth === 2 ? g[r + 1]?.[c] ?? "" : "") || "");
      best = { row: r, depth, map, width, heads };
    }
  }
  return best;
}

export function parseGuardianSheets(sheets: Sheet[], override?: Record<string, number>): Parsed {
  const fields = GUARDIAN_FIELDS; const rows: RawRow[] = []; const problems: string[] = [];
  let mapping: Record<string, number> = {}; let heads: string[] = []; let width = 0; let count = 0;
  for (const sh of sheets) {
    const g = sh.txt.map((r) => r.map((c) => { const t = String(c ?? "").trim(); return t === "" ? null : t; }));
    const h = findHeader(g, fields);
    if (!h) continue;
    count++;
    const map = override ?? h.map;
    if (!Object.keys(mapping).length) { mapping = map; heads = h.heads; width = h.width; }
    for (let r = h.row + h.depth; r < g.length; r++) {
      const row = g[r]!;
      if (!row.some(Boolean)) continue;
      const values: Record<string, string> = {};
      for (const f of fields) { const c = map[f.key]; values[f.key] = c === undefined ? "" : row[c] ?? ""; }
      const keyed = !!(values["national_id"] || values["phone"] || values["student_nid"]);
      const prev = rows[rows.length - 1]?.values;
      const echo = !!prev && !!values["national_id"] && prev["national_id"] === values["national_id"];
      if (!values["full_name"] || !HAS_AR.test(values["full_name"])) { if (!keyed || echo) continue; values["full_name"] = HAS_AR.test(values["full_name"] ?? "") ? values["full_name"]! : ""; }
      if (fields.some((f) => [f.label, ...f.syn].some((x) => norm(values[f.key]) === norm(x)))) continue;
      rows.push({ sheet: sh.name, line: r + 1, values });
    }
  }
  if (!count) problems.push(tr("wp5.importLib.53"));
  return { rows, mapping, heads, width, sheets: count, problems };
}

export type GuardianCheck = { errors: string[]; payload: Record<string, string> };
export function checkGuardianRows(rows: RawRow[], schoolName: string): GuardianCheck[] {
  const pairs = new Set<string>(), phoneOf = new Map<string, string>();
  return rows.map((r) => {
    const v = r.values; const e: string[] = [];
    const nid = latinDigits(v["national_id"]).replace(/\D/g, "");
    const ph = normPhone(v["phone"]);
    const snid = latinDigits(v["student_nid"]).replace(/\D/g, "");
    const scs = normCsmart(v["student_csmart"]);
    const rel = relCode(v["relationship"]);
    if (!(v["full_name"] ?? "").trim()) e.push(tr("wp5.importLib.54"));
    if (!isNationalId(nid)) e.push(tr("wp5.importLib.55"));
    if (!ph) e.push(tr("wp5.importLib.56"));
    if (!rel) e.push(tr("wp5.importLib.57"));
    if (snid && !isNationalId(snid)) e.push(tr("wp5.importLib.58"));
    if (scs === "") e.push(tr("wp5.importLib.59"));
    if (!snid && !scs) e.push(tr("wp5.importLib.60"));
    if ((v["school"] ?? "").trim() && norm(v["school"]) !== norm(schoolName)) e.push(tr("wp5.importLib.61", { v0: v["school"] }));
    if (nid && ph) { const p = phoneOf.get(nid); if (p && p !== ph) e.push(tr("wp5.importLib.62")); phoneOf.set(nid, ph); }
    const pair = `${nid}|${snid || scs}`;
    if (nid && (snid || scs)) { if (pairs.has(pair)) e.push(tr("wp5.importLib.63")); pairs.add(pair); }
    return { errors: e, payload: { full_name: (v["full_name"] ?? "").replace(/\s+/g, " ").trim(), display_name: (v["display_name"] ?? "").replace(/\s+/g, " ").trim(), national_id: nid, phone: ph ?? "", email: (v["email"] ?? "").trim(), relationship: rel, student_nid: snid, student_csmart: scs ?? "" } };
  });
}

/* ---- مطابقة العقود: كشف العناوين ---- */
export const CT_KEYS = ["nid", "status", "type", "year"] as const;
export type CtKey = (typeof CT_KEYS)[number];
const n2 = (s: string) => s.replace(/[\u064B-\u0652\u0640]/g, "").replace(/[أإآ]/g, "ا").replace(/ة/g, "ه").replace(/\s+/g, " ").trim().toLowerCase();
const CT_SYN: Record<CtKey, string[]> = {
  nid: ["رقم الهويه", "الهويه", "رقم الاقامه", "الاقامه", "رقم الهويه/الاقامه", "السجل المدني", "national id", "id number"],
  status: ["حاله العقد", "contract status"],
  type: ["نوع العقد", "contract type"],
  year: ["العام الدراسي", "السنه الدراسيه", "academic year"],
};
export function ctHeaderMap(g: string[][]): { row: number; map: Partial<Record<CtKey, number>> } {
  for (let r = 0; r < Math.min(g.length, 15); r++) {
    const map: Partial<Record<CtKey, number>> = {};
    (g[r] ?? []).forEach((c, i) => {
      const h = n2(String(c ?? "")); if (!h) return;
      for (const k of CT_KEYS) if (map[k] === undefined && CT_SYN[k].some((s) => h === n2(s) || h.includes(n2(s)))) { map[k] = i; break; }
    });
    if (map.nid !== undefined) return { row: r, map };
  }
  return { row: 0, map: {} };
}

/* ---- SHA-256 (hex) بلا حزم: Hermes لا يوفّر crypto.subtle. نفس ناتج الويب لنفس النص (UTF-8). ---- */
const K = [0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5, 0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174, 0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da, 0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967, 0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85, 0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070, 0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3, 0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2];
export function utf8(s: string): number[] {
  const out: number[] = [];
  for (let i = 0; i < s.length; i++) {
    let c = s.charCodeAt(i);
    if (c >= 0xd800 && c < 0xdc00 && i + 1 < s.length) { c = 0x10000 + ((c - 0xd800) << 10) + (s.charCodeAt(++i) - 0xdc00); }
    if (c < 0x80) out.push(c);
    else if (c < 0x800) out.push(0xc0 | (c >> 6), 0x80 | (c & 63));
    else if (c < 0x10000) out.push(0xe0 | (c >> 12), 0x80 | ((c >> 6) & 63), 0x80 | (c & 63));
    else out.push(0xf0 | (c >> 18), 0x80 | ((c >> 12) & 63), 0x80 | ((c >> 6) & 63), 0x80 | (c & 63));
  }
  return out;
}
export function sha256Hex(text: string): string {
  const b = utf8(text); const l = b.length * 8;
  b.push(0x80); while (b.length % 64 !== 56) b.push(0);
  const hi = Math.floor(l / 4294967296), lo = l >>> 0;
  for (const w of [hi, lo]) b.push((w >>> 24) & 255, (w >>> 16) & 255, (w >>> 8) & 255, w & 255);
  const H = [0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19];
  const w = new Array<number>(64);
  const rr = (x: number, n: number) => (x >>> n) | (x << (32 - n));
  for (let o = 0; o < b.length; o += 64) {
    for (let i = 0; i < 16; i++) w[i] = ((b[o + i * 4]! << 24) | (b[o + i * 4 + 1]! << 16) | (b[o + i * 4 + 2]! << 8) | b[o + i * 4 + 3]!) >>> 0;
    for (let i = 16; i < 64; i++) { const s0 = rr(w[i - 15]!, 7) ^ rr(w[i - 15]!, 18) ^ (w[i - 15]! >>> 3), s1 = rr(w[i - 2]!, 17) ^ rr(w[i - 2]!, 19) ^ (w[i - 2]! >>> 10); w[i] = (w[i - 16]! + s0 + w[i - 7]! + s1) >>> 0; }
    let [a, bb, c, d, e, f, g, h] = H as [number, number, number, number, number, number, number, number];
    for (let i = 0; i < 64; i++) {
      const t1 = (h + (rr(e, 6) ^ rr(e, 11) ^ rr(e, 25)) + ((e & f) ^ (~e & g)) + K[i]! + w[i]!) >>> 0;
      const t2 = ((rr(a, 2) ^ rr(a, 13) ^ rr(a, 22)) + ((a & bb) ^ (a & c) ^ (bb & c))) >>> 0;
      h = g; g = f; f = e; e = (d + t1) >>> 0; d = c; c = bb; bb = a; a = (t1 + t2) >>> 0;
    }
    H[0] = (H[0]! + a) >>> 0; H[1] = (H[1]! + bb) >>> 0; H[2] = (H[2]! + c) >>> 0; H[3] = (H[3]! + d) >>> 0; H[4] = (H[4]! + e) >>> 0; H[5] = (H[5]! + f) >>> 0; H[6] = (H[6]! + g) >>> 0; H[7] = (H[7]! + h) >>> 0;
  }
  return H.map((x) => x.toString(16).padStart(8, "0")).join("");
}
