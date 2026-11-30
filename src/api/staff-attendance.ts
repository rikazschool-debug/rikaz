import { supabase } from "./client";
import "../i18n/dict";
import { localeOf, translate as t } from "../i18n/core";

/** واجهة بيانات المواظبة الإدارية (لوحة اليوم، السجلات، المتابعة، المقارنة، البطاقات والمستلمون، رصد الحصص، الإعدادات).
 *  مصدر الويب: components/attendance/staff.tsx, lessons.tsx, calls-settings.tsx. كل إجراء دالة RPC موجودة بالخادم تعيد التحقق من الدور. */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const db = supabase as any;
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type Row = Record<string, any>;
const ok = async <T>(p: PromiseLike<{ data: unknown; error: unknown }>): Promise<T> => { const { data, error } = await p; if (error) throw error; return data as T; };
const rpc = <T>(fn: string, args: Record<string, unknown>) => ok<T>(db.rpc(fn, args));

export const DAY_STATUS: Record<string, string> = {
  get present() { return t("att.status.present"); }, get late() { return t("att.status.late"); }, get pending_review() { return t("att.status.pending_review"); },
  get absent() { return t("att.status.absent"); }, get excused() { return t("att.status.excused"); }, get in_school_absent() { return t("att.status.in_school_absent"); },
};
export const MOVE_KIND: Record<string, string> = { get in() { return t("att.move.in"); }, get out() { return t("att.move.out"); }, get return() { return t("att.move.return"); } };
export const PICKUP_KIND: Record<string, string> = { get quick() { return t("att.pickup.kind.quick"); }, get permission() { return t("att.pickup.kind.permission"); } };
export const PICKUP_STATUS: Record<string, string> = {
  get submitted() { return t("att.pickup.status.submitted"); }, get under_review() { return t("att.pickup.status.under_review"); }, get approved() { return t("att.pickup.status.approved"); },
  get rejected() { return t("att.pickup.status.rejected"); }, get arrived() { return t("att.pickup.status.arrived"); }, get preparing() { return t("att.pickup.status.preparing"); },
  get ready() { return t("att.pickup.status.ready"); }, get handed_over() { return t("att.pickup.status.handed_over"); }, get cancelled() { return t("att.pickup.status.cancelled"); },
};
export const DAY_SOURCE: Record<string, string> = { get scan() { return t("att.source.scan"); }, get manual() { return t("att.source.manual"); }, get review() { return t("att.source.review"); }, get class() { return t("att.source.class"); } };
export const PAGE = 50;

const sectionOf = (r: Row) => { const e = (r["enrollments"] ?? []).find((x: Row) => x["status"] === "active"); return e?.sections ? `${e.sections.grades?.name ?? ""} / ${e.sections.name ?? ""}` : "—"; };
export { sectionOf };

/* ---------- لوحة اليوم ---------- */
export const fetchBoardFull = (school: string, date: string) => rpc<Row | null>("attendance_board", { _school: school, _date: date });
export const fetchTick = (school: string) => rpc<Row | null>("att_tick_status", { _school: school });
export const buildAbsenceReview = (school: string, date: string) => rpc<number | null>("build_absence_review", { _school: school, _date: date });

/* ---------- السجلات والتصحيح ---------- */
export const fetchDayRows = (school: string, from: string, to: string) => rpc<Row[] | null>("att_day_rows", { _school: school, _from: from, _to: to }).then((r) => r ?? []);
export const requestCorrection = (day: string, status: string, late: number, reason: string) => rpc<unknown>("request_attendance_correction", { _day: day, _new_status: status, _new_late: late, _reason: reason });
export type TimelineEvent = { at: string; date: string; text: string; tone?: string };
/** السجل الزمني للطالب: أيام الحضور + حركات البوابة (عدا الدخول) + طلبات الاستلام (نفس استعلامات الويب؛ RLS يحكم). */
export async function fetchTimeline(student: string, days = 30): Promise<TimelineEvent[]> {
  const from = new Date(Date.now() - days * 86400e3).toISOString().slice(0, 10);
  const [d, m, r] = await Promise.all([
    db.from("attendance_days").select("date, status, late_minutes, first_in_at, note").eq("student_id", student).gte("date", from),
    db.from("gate_movements").select("date, kind, at, note").eq("student_id", student).gte("date", from),
    db.from("pickup_requests").select("req_date, kind, status, created_at, handed_at, pickup_name").eq("student_id", student).gte("req_date", from),
  ]);
  const err = d.error ?? m.error; if (err) throw err;
  const ev: TimelineEvent[] = [
    ...((d.data ?? []) as Row[]).map((x) => ({ at: x["first_in_at"] ?? `${x["date"]}T00:00:00Z`, date: x["date"], text: `${x["status"] === "late" ? ` ${t("att.minutesLate", { n: x["late_minutes"] })}` : ""}${x["note"] ? ` — ${x["note"]}` : ""}`.trim(), tone: x["status"] })),
    ...((m.data ?? []) as Row[]).filter((x) => x["kind"] !== "in").map((x) => ({ at: x["at"], date: x["date"], text: `${MOVE_KIND[x["kind"]] ?? x["kind"]} ${new Date(x["at"]).toLocaleTimeString(localeOf(), { hour: "2-digit", minute: "2-digit", timeZone: "Asia/Riyadh" })}${x["note"] ? ` — ${x["note"]}` : ""}` })),
    ...((r.data ?? []) as Row[]).map((x) => ({ at: x["created_at"], date: x["req_date"], text: `${PICKUP_KIND[x["kind"]] ?? x["kind"]}: ${PICKUP_STATUS[x["status"]] ?? x["status"]}${t("att.recipient", { name: x["pickup_name"] ?? "—" })}` })),
  ];
  return ev.sort((a, b) => b.at.localeCompare(a.at));
}

/* ---------- المتابعة والمقارنة ---------- */
export const fetchAlerts = (school: string, from: string, to: string, min: number) => rpc<Row[] | null>("attendance_alerts", { _school: school, _from: from, _to: to, _min: min }).then((r) => r ?? []);
export const fetchCompare = (org: string, from: string, to: string) => rpc<Row[] | null>("attendance_compare", { _org: org, _from: from, _to: to }).then((r) => r ?? []);

/* ---------- البطاقات والمستلمون المفوضون ---------- */
export const fetchActiveStudents = (school: string) => ok<Row[]>(db.from("students").select("id, full_name, status, enrollments(status, sections(name, grades(name)))").eq("school_id", school).eq("status", "active").order("full_name"));
export const fetchActiveCards = (school: string) => ok<Row[]>(db.from("student_cards").select("id, student_id, token, status, issued_at").eq("school_id", school).eq("status", "active"));
export const issueCard = (student: string, reason: string | null) => rpc<unknown>("issue_student_card", { _student: student, _reason: reason });
export const revokeCard = (card: string, reason: string) => rpc<unknown>("revoke_student_card", { _card: card, _reason: reason });
export const fetchPickupPersons = (student: string) => ok<Row[]>(db.from("authorized_pickups").select("*").eq("student_id", student).order("created_at"));
export const addPickupPerson = (student: string, f: { name: string; nid: string; rel: string; phone: string }) => rpc<unknown>("add_authorized_pickup", { _student: student, _name: f.name, _national_id: f.nid || null, _relationship: f.rel || null, _phone: f.phone || null });
export const setPickupPersonActive = (id: string, active: boolean) => rpc<unknown>("set_authorized_pickup_active", { _id: id, _active: active });

/* ---------- رصد حضور اليوم (الإدارة) ---------- */
export type SchoolLesson = { daily?: boolean; slot_id: string; start: string; period: string; subject: string; section: string; teacher?: string; session_id: string | null; status: "draft" | "approved" | "none" | null; absent: number; late: number; kind?: "daily" | "lesson"; no_taker?: boolean; in_school_absent?: number };
export const fetchSchoolDay = (school: string, date: string) => rpc<SchoolLesson[] | null>("la_school_day", { _school: school, _date: date }).then((r) => r ?? []);
export const openException = (slot: string, date: string, reason: string) => rpc<string>("la_exception_open", { _slot: slot, _date: date, _reason: reason });
export type LaMark = { day_status?: string | null; day_note?: string | null; student_id: string; name: string; status: "present" | "absent" | "late" | "excused"; note: string | null; gate_in?: string | null; gate_by?: string | null; gate_after?: boolean };
export type LaDetail = { id: string; date: string; status: "draft" | "approved"; rev: number; can_edit: boolean; writer?: string | null; exception_reason?: string | null; subject: string; section: string; period: string; teacher: string; approved_at: string | null; approved_by: string | null; marks: LaMark[]; events: { action: string; at: string; by: string | null; reason: string | null; changes: { student_id: string; from?: string; to: string }[] }[] };
export const fetchLaDetail = (id: string) => rpc<LaDetail>("la_get", { _id: id });
export const saveLa = (id: string, rev: number, marks: { student_id: string; status: string }[], reason: string | null) => rpc<number>("la_save", { _id: id, _rev: rev, _marks: marks, _reason: reason });
export const approveLa = (id: string, rev: number) => rpc<unknown>("la_approve", { _id: id, _rev: rev });
export const dayEvent = (student: string, kind: "late_arrival" | "left_early", reason: string) => rpc<unknown>("att_day_event", { _student: student, _kind: kind, _reason: reason });
export const fetchEditDays = (school: string) => ok<{ teacher_edit_days: number } | null>(db.from("att_daily_settings").select("teacher_edit_days,updated_at").eq("school_id", school).maybeSingle());
export const saveEditDays = (school: string, days: number) => rpc<unknown>("att_daily_settings_save", { _school: school, _days: days });
/** حضور اليوم المعتمد للشعبة (حصص المعلم اللاحقة) وبلاغ «غير موجود في حصتي». */
export const fetchSectionToday = (slot: string) => rpc<{ status: string | null; students: { student_id: string; name: string; status: string | null }[] }>("la_section_today", { _slot: slot });
export const reportMissing = (slot: string, student: string, note: string | null) => rpc<unknown>("la_report_missing", { _slot: slot, _student: student, _note: note });

/* ---------- سياسة الحضور ---------- */
export const fetchPolicies = (org: string, school: string) => ok<Row[]>(db.from("attendance_policies").select("*").eq("org_id", org).or(`school_id.eq.${school},school_id.is.null`).order("effective_from", { ascending: false }));
export const savePolicy = (org: string, school: string | null, effective: string, v: Row) => rpc<unknown>("save_attendance_policy", { _org: org, _school: school, _effective_from: effective, _v: v });
