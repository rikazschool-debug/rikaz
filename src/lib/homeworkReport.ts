/** تصدير تقرير الواجبات: نفس ترتيب الأعمدة وترجمة القيم وحماية الصيغ كما في export.tsx بالمنصة (الصفوف من homework_report وتقيّدها الصلاحيات في الخادم). */
export const REPORT_LABEL: Record<string, string> = {
  homework: "واجبات المقرر وحالاتها",
  submissions: "التسليمات والمحاولات والتأخر",
  pending: "ما ينتظر التصحيح",
  results: "الدرجات الظاهرة للطلاب",
  family: "ملخص واجبات أبنائي",
};
const ORDER = ["الطالب", "الواجب", "الحالة", "الإتاحة", "الموعد", "الموعد المطبق", "النوع", "المحاولة", "وقت التسليم", "متأخر", "الدرجة", "من", "النسبة %", "تاريخ الظهور", "المستهدفون", "سلّموا", "نتائج ظاهرة"];
const VALUE_AR: Record<string, string> = {
  draft: "مسودة", scheduled: "مجدول", published: "متاح للطلاب", closed: "مغلق", archived: "مؤرشف", cancelled: "ملغى",
  none: "لم يسلّم", submitted: "مسلّم", resubmitted: "أعيد التسليم", returned: "معاد للاستكمال", paper: "تسليم ورقي", late: "متأخر",
};
type Row = Record<string, unknown>;
const cell = (v: unknown) => {
  let s = v == null ? "" : String(v);
  if (VALUE_AR[s]) s = VALUE_AR[s]!;
  if (/^-?\d+\.00$/.test(s)) s = s.slice(0, -3);
  if (/^[=+\-@\t\r]/.test(s) && !/^-?\d/.test(s)) s = "'" + s;
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};
const rank = (k: string) => { const i = ORDER.indexOf(k); return i < 0 ? 99 : i; };
export const reportColumns = (rows: Row[]) => [...Object.keys(rows[0] ?? {})].sort((a, b) => rank(a) - rank(b));
export function toCsv(rows: Row[]): string {
  if (!rows.length) return "\uFEFF";
  const cols = reportColumns(rows);
  return "\uFEFF" + [cols.join(","), ...rows.map((r) => cols.map((c) => cell(r[c])).join(","))].join("\r\n");
}

const plain = (v: unknown): string | number | null => {
  if (v == null) return null;
  if (typeof v === "number") return v;
  const s = String(v);
  return VALUE_AR[s] ?? (/^-?\d+(\.\d+)?$/.test(s) ? Number(s) : s);
};
/** عناوين وصفوف مكتوبة للـ Excel/PDF: نفس الترتيب والترجمة كما في toTable بالمنصة (الأرقام أرقام، والحالات بالعربية). */
export function toTable(rows: Row[]): { headers: string[]; body: (string | number | null)[][] } {
  const headers = reportColumns(rows);
  return { headers, body: rows.map((r) => headers.map((k) => plain(r[k]))) };
}
export const reportNote = (kind: string) => (kind === "family" ? "تظهر الدرجة بعد حفظ المعلم للتصحيح فقط." : "تقرير اطلاع؛ لا يمنح صلاحية تعديل.");
