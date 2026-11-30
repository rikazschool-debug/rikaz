import { supabase } from "./client";
import "../i18n/dict";
import { translate as t } from "../i18n/core";

/** استدعاء RPC موجود في منصة الويب بنفس الاسم والمعاملات (الخادم هو الحكم). */
export const rpc = async <T>(name: string, args: Record<string, unknown> = {}): Promise<T> => {
  const { data, error } = await supabase.rpc(name as never, args as never);
  if (error) throw error;
  return data as unknown as T;
};

/* ===================== التقييم الشامل (evaluation.tsx) ===================== */
export type EvMe = { owner: boolean; org_read: boolean; due_day: number; caps: Record<string, boolean> };
export type FormItem = { code: string; text: string; desc?: string; na?: boolean; required?: boolean; weight?: number };
export type EvSummary = { month: string; teachers: { id: string; name: string; school: string; school_id: string; ratings: number; raters: number; students: number; g_avg: number | null; visits: number }[]; monthly: { school_id: string; school: string; required: number; done: number; drafts: number }[] };
export type EvTeacherFile = {
  teacher: { name: string }; can?: { guardian: boolean; visits: boolean };
  guardian: { ratings: number; raters: number; students: number; comments: { comment: string; at: string }[]; by_version: { version: number; title: string; n: number; avg: number | null; stars: Record<string, number>; items: { code: string; text: string; avg: number | null; n: number; na: number; weight: number }[] }[] };
  visits: { id: string; date: string; evaluator: string; status: string; version: number; scores: Record<string, number>; summary: string | null; plan: string | null; follow_up: string | null; subject: string | null; type: string | null }[];
};
export type MStaff = { user_id: string; name: string; role_key: string; status: string | null; id: string | null; avg: number | null; pct: number | null; version: number | null };
export type MGet = { form_snapshot: { items: FormItem[]; title: string; version: number }; answers: Record<string, number | "na">; na_reasons: Record<string, string>; notes: string | null; status: string; version: number; history: unknown[] };
export type EvForm = { id: string; kind: string; role_key: string; version: number; title: string; description: string | null; items: FormItem[]; status: string; published_at: string | null };

export const fetchEvMe = (school: string) => rpc<EvMe>("ev_me", { _school: school });
export const fetchEvSummary = (org: string, school: string | null, month: string) => rpc<EvSummary>("ev_summary", { _org: org, _school: school, _month: month + "-01" });
export const fetchTeacherFile = (teacher: string) => rpc<EvTeacherFile>("ev_teacher_file", { _teacher: teacher });
export const fetchMonthlyStaff = (school: string, month: string) => rpc<MStaff[]>("ev_m_staff", { _school: school, _month: month + "-01" });
export const fetchMonthlyGet = (id: string) => rpc<MGet>("ev_m_get", { _id: id });
export const fetchMonthlyForm = (school: string, role: string) => rpc<{ items: FormItem[]; title: string; version: number } | null>("ev_m_form", { _school: school, _role: role });
export const fetchMonthlyPerson = (school: string, user: string, role: string) => rpc<{ month: string; status: string; pct: number | null }[]>("ev_m_person", { _school: school, _user: user, _role: role });
export const saveMonthly = (a: { school: string; user: string; role: string; month: string; answers: Record<string, number | "na">; na: Record<string, string>; notes: string | null; approve: boolean; reason: string | null }) =>
  rpc<unknown>("ev_m_save", { _school: a.school, _user: a.user, _role: a.role, _month: a.month + "-01", _answers: a.answers, _na: a.na, _notes: a.notes, _approve: a.approve, _reason: a.reason });
export const fetchEvForms = (org: string) => rpc<EvForm[]>("ev_forms_list", { _org: org });
export const saveEvForm = (a: { org: string; kind: string; role: string; title: string; desc: string | null; items: FormItem[]; publish: boolean }) =>
  rpc<unknown>("ev_form_save", { _org: a.org, _kind: a.kind, _role: a.role, _title: a.title, _desc: a.desc, _items: a.items, _publish: a.publish });
export const fetchEvSettings = (org: string) => rpc<{ due_day: number; reminders: boolean } | null>("ev_settings_get", { _org: org });
export const saveEvSettings = (org: string, dueDay: number, reminders: boolean) => rpc<unknown>("ev_settings_save", { _org: org, _due_day: dueDay, _reminders: reminders });
/** تسجيل التصدير (يطلبه الخادم قبل أي تصدير: ev_export_log). */
export const logEvExport = (org: string, what: string) => rpc<unknown>("ev_export_log", { _org: org, _what: what });

/* ===================== الزيارات الصفية (visits.tsx) ===================== */
export type CVisit = { id: string; teacher_id: string; teacher: string; visit_date: string; lesson: string | null; status: string; scores: Record<string, number>; notes: Record<string, string>; summary: string | null; return_reason: string | null; evaluator: string; mine: boolean; can_decide: boolean; can_correct?: boolean; version?: number; subject?: string | null; section?: string | null; visit_type?: string | null; improvement_plan?: string | null; follow_up?: string | null };
export const fetchCVisits = (school: string) => rpc<CVisit[]>("cv_list", { _school: school });
export const fetchCVTeachers = (school: string) => rpc<{ id: string; name: string }[]>("cv_teachers", { _school: school });
export const saveCVisit = (v: Partial<CVisit>, submit: boolean) =>
  rpc<string>("cv_save", { _id: v.id ?? null, _teacher: v.teacher_id, _date: v.visit_date, _lesson: v.lesson ?? null, _scores: v.scores ?? {}, _notes: v.notes ?? {}, _summary: v.summary ?? null, _submit: submit });
export const planCVisit = (id: string, v: Partial<CVisit>) =>
  rpc<unknown>("cv_plan", { _id: id, _plan: v.improvement_plan ?? null, _follow: v.follow_up || null, _subject: v.subject ?? null, _section: v.section ?? null, _type: v.visit_type ?? null });
export const correctCVisit = (v: Partial<CVisit>, reason: string) =>
  rpc<unknown>("cv_correct", { _id: v.id, _scores: v.scores ?? {}, _notes: v.notes ?? {}, _summary: v.summary ?? null, _reason: reason });
export const decideCVisit = (id: string, approve: boolean, reason: string | null) => rpc<unknown>("cv_decide", { _id: id, _approve: approve, _reason: reason });

/** نموذج الزيارة الصفية v1 (5 محاور، 24 بندًا) كما في الويب: الرموز c1..c24 تطابق public._cv_codes(). */
const VISIT_AXES_SRC: { titleKey: string; itemKeys: string[] }[] = [
  { titleKey: "evalApi.axis1", itemKeys: ["evalApi.i1", "evalApi.i2", "evalApi.i3", "evalApi.i4"] },
  { titleKey: "evalApi.axis2", itemKeys: ["evalApi.i5", "evalApi.i6", "evalApi.i7", "evalApi.i8"] },
  { titleKey: "evalApi.axis3", itemKeys: ["evalApi.i9", "evalApi.i10", "evalApi.i11", "evalApi.i12", "evalApi.i13", "evalApi.i14"] },
  { titleKey: "evalApi.axis4", itemKeys: ["evalApi.i15", "evalApi.i16", "evalApi.i17"] },
  { titleKey: "evalApi.axis5", itemKeys: ["evalApi.i18", "evalApi.i19", "evalApi.i20", "evalApi.i21"] },
];
/** المحاور والبنود تُترجم عند الوصول (الفهرسة و.map يعملان كالمعتاد). */
export const VISIT_AXES: { title: string; items: string[] }[] = (() => {
  const a = new Array<{ title: string; items: string[] }>(VISIT_AXES_SRC.length);
  VISIT_AXES_SRC.forEach((x, i) => Object.defineProperty(a, i, { get: () => ({ title: t(x.titleKey), items: x.itemKeys.map((k) => t(k)) }), enumerable: true, configurable: true }));
  return a;
})();
export const VISIT_ITEM_COUNT = VISIT_AXES.reduce((n, a) => n + a.items.length, 0);
export function visitPercent(scores: Record<string, number>): number | null {
  const v = Object.values(scores).filter((x) => x >= 1 && x <= 5);
  if (!v.length) return null;
  return Math.round((v.reduce((a, b) => a + b, 0) / (v.length * 5)) * 100);
}

/* ===================== تقارير الأتمتة المشتركة (auto-reports) ===================== */
export type AutoReportRow = { id: string; title: string; school?: string | null; rule?: string | null; rows: number; created_at: string };
export type AutoReport = { id: string; title: string; school?: string | null; rule?: string | null; created_at: string; period_from?: string | null; period_to?: string | null; truncated?: boolean; columns?: { key: string; label: string }[]; rows: Record<string, unknown>[]; summary?: Record<string, unknown> & { doc?: boolean; body?: string } };
export const fetchAutoReports = (org: string) => rpc<AutoReportRow[]>("au_reports_list", { _org: org });
export const fetchAutoReport = (id: string) => rpc<AutoReport>("au_report_get", { _id: id });
