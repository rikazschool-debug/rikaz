import { BREAK_MIN, toMinutes, type LessonState } from "./studentDay";

/** قواعد عرض يوم المعلم (خالصة ومختبرة): التقدم، الحصة الحالية/القادمة، الفسح، والنصاب. */
type Timed = { start: string | null | undefined; end?: string | null | undefined };

export function byStart<T extends Timed>(rows: T[]): T[] {
  return [...rows].sort((a, b) => (toMinutes(a.start) ?? 0) - (toMinutes(b.start) ?? 0));
}

/** إنجاز اليوم = الحصص التي اعتُمد تحضيرها من مجموع حصص اليوم. */
export function lessonProgress(rows: { status: string | null }[]): { done: number; total: number; ratio: number } {
  const done = rows.filter((r) => r.status === "approved").length;
  return { done, total: rows.length, ratio: rows.length ? done / rows.length : 0 };
}

export function timeState(r: Timed, now: number | null): LessonState {
  const a = toMinutes(r.start);
  const b = toMinutes(r.end ?? null);
  if (now === null || a === null || b === null || b <= a) return "none";
  if (now >= b) return "done";
  if (now >= a) return "now";
  return "next";
}

/** الحصة الجارية، وإلا أول حصة لم تبدأ بعد. */
export function upcoming<T extends Timed>(rows: T[], now: number): { item: T; live: boolean; startsIn: number } | null {
  for (const r of byStart(rows)) {
    const s = timeState(r, now);
    if (s === "now") return { item: r, live: true, startsIn: 0 };
    if (s === "next") return { item: r, live: false, startsIn: (toMinutes(r.start) as number) - now };
  }
  return null;
}

export type TimedItem<T> = { kind: "item"; item: T; index: number } | { kind: "break"; start: string; end: string };
/** يدرج فسحة بين حصتين متتاليتين إذا كانت الفجوة BREAK_MIN دقيقة أو أكثر. */
export function withBreaks<T extends Timed>(rows: T[]): TimedItem<T>[] {
  const sorted = byStart(rows);
  const out: TimedItem<T>[] = [];
  sorted.forEach((r, i) => {
    out.push({ kind: "item", item: r, index: i });
    const n = sorted[i + 1];
    const end = toMinutes(r.end ?? null);
    const next = toMinutes(n?.start);
    if (n && end !== null && next !== null && next - end >= BREAK_MIN) out.push({ kind: "break", start: r.end as string, end: n.start as string });
  });
  return out;
}

/** النصاب الأسبوعي من الجدول المنشور: عدد الحصص والشعب المسندة وأيام التدريس. */
export function weekLoad(slots: { day: number; section: string }[]): { weekly: number; sections: string[]; days: number } {
  const sections = [...new Set(slots.map((s) => s.section.trim()).filter((s) => s && s !== "/"))].sort((a, b) => a.localeCompare(b, "ar"));
  return { weekly: slots.length, sections, days: new Set(slots.map((s) => s.day)).size };
}

/** تاريخ يوم من أسبوع المدرسة الحالي (الأحد = 0) بالنسبة لتاريخ اليوم. */
export function weekDate(today: string, todayWeekday: number, day: number): string {
  return new Date(Date.parse(today + "T00:00:00Z") + (day - todayWeekday) * 864e5).toISOString().slice(0, 10);
}

/** اسم اليوم المختصر بلا «ال» للجوالات الصغيرة حتى لا يُقص (الإثنين ← إثنين). */
export const shortDay = (name: string | undefined): string => (name ?? "").replace(/^ال/, "");

const MONTHS = ["يناير", "فبراير", "مارس", "أبريل", "مايو", "يونيو", "يوليو", "أغسطس", "سبتمبر", "أكتوبر", "نوفمبر", "ديسمبر"];
/** «29 نوفمبر» من تاريخ yyyy-mm-dd. */
export const dayMonth = (iso: string): string => `${Number(iso.slice(8))} ${MONTHS[Number(iso.slice(5, 7)) - 1]}`;
/** نطاق أسبوع الدراسة الحالي (الأحد إلى الخميس) كما يظهر تحت عنوان «جدولي». */
export function weekRangeLabel(today: string, todayWeekday: number): string {
  return `${dayMonth(weekDate(today, todayWeekday, 0))} - ${dayMonth(weekDate(today, todayWeekday, 4))}`;
}
