import { supabase } from "./client";
import "../i18n/dict";
import { translate as t } from "../i18n/core";

/**
 * الجدول المدرسي للكادر الإداري (ws/04): نفس استعلامات الويب حرفيا.
 * المصدر: smart-school-management src/lib/schedule.ts + components/schedule/{substitutions-tab,settings-tab,generate-panel}.tsx + routes/app/schedule.tsx.
 * الخادم (RLS/RPC) هو الحكم؛ هذه الطبقة لا تضيف قواعد.
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type Row = Record<string, any>;

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const db = supabase as any;
const ok = <T,>(r: { data: unknown; error: unknown }): T => { if (r.error) throw r.error; return r.data as T; };
const rpc = async <T,>(name: string, args: Record<string, unknown>): Promise<T> => ok<T>(await db.rpc(name, args));

const DAY_KEYS = ["day.sun", "day.mon", "day.tue", "day.wed", "day.thu", "day.fri", "day.sat"];
/** أسماء الأيام تُترجم عند الوصول (الفهرسة و.map يعملان كالمعتاد). */
export const DAY_NAMES: string[] = (() => {
  const a = new Array<string>(7);
  DAY_KEYS.forEach((k, i) => Object.defineProperty(a, i, { get: () => t(k), enumerable: true, configurable: true }));
  return a;
})();
export const SLOT_SELECT = "id, timetable_id, day, period_id, course_id, section_id, teacher_id, room_id, pinned, periods(name, sort_order, start_time, end_time), courses(subjects(name, department_id)), sections(name, grades(name)), teachers(full_name, department_id), rooms(name)";

export const todayISO = () => new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Riyadh" }).format(new Date());
/** بداية الأسبوع (الأحد) للتاريخ المعطى، 7 تواريخ. */
export function weekDates(iso: string): string[] {
  const d = new Date(`${iso}T00:00:00Z`);
  const start = d.getTime() - d.getUTCDay() * 864e5;
  return Array.from({ length: 7 }, (_, i) => new Date(start + i * 864e5).toISOString().slice(0, 10));
}
export const dowOf = (iso: string) => new Date(`${iso}T00:00:00Z`).getUTCDay();

export type DaySetup = { studyDays: number[]; settings: Row | null; periods: Row[]; rooms: Row[] };
export async function fetchDaySetup(school: string): Promise<DaySetup> {
  const [s, p, r] = await Promise.all([
    db.from("school_day_settings").select("*").eq("school_id", school).maybeSingle(),
    db.from("periods").select("*").eq("school_id", school).order("sort_order"),
    db.from("rooms").select("*").eq("school_id", school).order("name"),
  ]);
  if (p.error) throw p.error;
  return { studyDays: (s.data?.study_days as number[] | undefined) ?? [0, 1, 2, 3, 4], settings: (s.data as Row | null) ?? null, periods: (p.data ?? []) as Row[], rooms: (r.data ?? []) as Row[] };
}

export async function fetchSlots(timetableId: string | null | undefined): Promise<Row[]> {
  if (!timetableId) return [];
  const all: Row[] = [];
  for (let from = 0; ; from += 1000) {
    const { data, error } = await db.from("timetable_slots").select(SLOT_SELECT).eq("timetable_id", timetableId).order("id").range(from, from + 999);
    if (error) throw error;
    all.push(...(data as Row[]));
    if ((data as Row[]).length < 1000) break;
  }
  const [names, subs] = await Promise.all([db.rpc("schedule_teacher_names", { _timetable: timetableId }), db.rpc("schedule_slot_subjects", { _timetable: timetableId })]);
  const nm = new Map(((names.data ?? []) as Row[]).map((n) => [n["teacher_id"], n["full_name"]]));
  const sn = new Map(((subs.data ?? []) as Row[]).map((n) => [n["slot_id"], n["subject"]]));
  return all.map((s): Row => ({ ...s, courses: s["courses"] ?? (sn.has(s["id"]) ? { subjects: { name: sn.get(s["id"]) } } : null), teachers: { ...(s["teachers"] ?? {}), full_name: s["teachers"]?.full_name ?? nm.get(s["teacher_id"]) ?? "" }, _names: nm }));
}
export const fetchCurrentTimetable = async (school: string, date: string): Promise<string | null> => (await rpc<string | null>("current_timetable", { _school: school, _date: date })) ?? null;

export function slotLabel(s: Row) {
  return { subject: s["courses"]?.subjects?.name ?? t("teacher.course"), section: `${s["sections"]?.grades?.name ?? ""} / ${s["sections"]?.name ?? ""}`, teacher: s["teachers"]?.full_name ?? "", room: s["rooms"]?.name ?? "" };
}
/** day|period -> slots */
export const byCell = (slots: Row[]) => { const m = new Map<string, Row[]>(); for (const s of slots) { const k = `${s["day"]}|${s["period_id"]}`; const l = m.get(k); if (l) l.push(s); else m.set(k, [s]); } return m; };
export const applyFilter = (slots: Row[], f: string) => (!f ? slots : f.startsWith("s:") ? slots.filter((s) => s["section_id"] === f.slice(2)) : f.startsWith("r:") ? slots.filter((s) => s["room_id"] === f.slice(2)) : slots.filter((s) => s["teacher_id"] === f.slice(2)));

export async function fetchWeekSubs(school: string, from: string, to: string): Promise<Row[]> {
  return ok<Row[]>(await db.from("substitutions").select("id, slot_id, date, status, substitute_teacher_id, teachers:substitute_teacher_id(full_name)").eq("school_id", school).eq("status", "active").gte("date", from).lte("date", to));
}
export async function fetchMyTeacherIds(school: string, userId: string): Promise<string[]> {
  const { data } = await db.from("teachers").select("id").eq("school_id", school).eq("user_id", userId);
  return ((data ?? []) as Row[]).map((r) => r["id"] as string);
}
/** نطاق المشرف (supervisor_teachers) أو الوكيل (vice_scopes). */
export async function fetchScope(school: string, role: string, userId: string): Promise<string[]> {
  if (role === "vice_principal") {
    const { data } = await db.from("vice_scopes").select("id").eq("school_id", school).eq("vice_user_id", userId);
    return ((data ?? []) as Row[]).map((r) => r["id"] as string);
  }
  const { data } = await db.from("supervisor_teachers").select("teacher_id").eq("supervisor_user_id", userId);
  return ((data ?? []) as Row[]).map((r) => r["teacher_id"] as string);
}

/* ---------- المدير: المسودات والتوليد والنشر ---------- */
export async function fetchTimetables(school: string): Promise<Row[]> {
  return ok<Row[]>(await db.from("timetables").select("*").eq("school_id", school).neq("status", "discarded").order("created_at", { ascending: false }));
}
export const fetchOptions = async (table: string, label: string, school: string, order?: string) =>
  ok<Row[]>(await db.from(table).select(`id, ${label}`).eq("school_id", school).order(order ?? label)).map((r) => ({ value: r["id"] as string, label: String(r[label]) }));
export const createDraft = async (school: string, v: { year: string; term: string; name: string; kind: string }): Promise<Row> =>
  ok<Row>(await db.from("timetables").insert({ school_id: school, year_id: v.year, term_id: v.term || null, name: v.name, kind: v.kind }).select().single());
export const validateTimetable = (tt: string) => rpc<Row[] | null>("tt_validate", { _tt: tt }).then((d) => d ?? []);
export const activateTimetable = (id: string) => rpc<unknown>("tt_activate", { _id: id });
export const publishTimetable = (id: string, effectiveFrom: string) => rpc<unknown>("publish_timetable", { _id: id, _effective_from: effectiveFrom });
export const startRevision = (id: string) => rpc<string>("start_timetable_revision", { _id: id });
export const discardDraft = async (id: string) => ok(await db.from("timetables").update({ status: "discarded" }).eq("id", id));
export const setPinned = async (id: string, pinned: boolean) => ok(await db.from("timetable_slots").update({ pinned }).eq("id", id));
export const deleteSlot = async (id: string) => ok(await db.from("timetable_slots").delete().eq("id", id));
export async function fetchApprovedAssignments(school: string, yearId: string): Promise<Row[]> {
  const data = ok<Row[]>(await db.from("teacher_assignments").select("teacher_id, course_id, start_date, end_date, teachers(full_name), courses(year_id, section_id, subjects(name), sections(name, grades(name)))").eq("school_id", school).eq("status", "approved"));
  return data.filter((a) => a["courses"]?.year_id === yearId);
}
export const addSlot = async (v: { timetable_id: string; school_id: string; day: number; period_id: string; course_id: string; section_id: string; teacher_id: string; room_id: string | null }) => ok(await db.from("timetable_slots").insert(v));
export const ttInput = (tt: string) => rpc<unknown>("tt_input", { _tt: tt });
export const genStart = (tt: string, mode: string) => rpc<{ run_id: string; input: unknown }>("tt_gen_start", { _tt: tt, _mode: mode });
export const genFinish = (run: string, status: string, summary: unknown) => rpc<unknown>("tt_gen_finish", { _run: run, _status: status, _summary: summary });
export const genIgnore = (run: string) => rpc<unknown>("tt_gen_ignore", { _run: run });
export const genApply = (run: string, slots: unknown) => rpc<number>("tt_gen_apply", { _run: run, _slots: slots });

/* ---------- البدلاء ---------- */
export async function fetchAbsences(school: string, date: string): Promise<Row[]> {
  return ok<Row[]>(await db.from("teacher_absences").select("id, note, teacher_id, teachers(full_name)").eq("school_id", school).eq("date", date));
}
export async function fetchDaySubs(school: string, date: string): Promise<Row[]> {
  return ok<Row[]>(await db.from("substitutions").select("id, slot_id, status, reason, cancel_reason, teachers:substitute_teacher_id(full_name)").eq("school_id", school).eq("date", date).order("created_at"));
}
export const recordAbsence = (teacher: string, date: string, note: string | null) => rpc<unknown>("record_absence", { _teacher: teacher, _date: date, _note: note });
export const affectedSlots = (absence: string) => rpc<Row[] | null>("affected_slots", { _absence: absence }).then((d) => d ?? []);
export const availableSubstitutes = (slot: string, date: string) => rpc<Row[] | null>("available_substitutes", { _slot: slot, _date: date }).then((d) => d ?? []);
export const assignSubstitute = (absence: string, slot: string, substitute: string, reason: string | null) => rpc<unknown>("assign_substitute", { _absence: absence, _slot: slot, _substitute: substitute, _reason: reason });
export const cancelSubstitution = (id: string, reason: string) => rpc<unknown>("cancel_substitution", { _id: id, _reason: reason });

/* ---------- الإعدادات ---------- */
export const saveStudyDays = async (school: string, days: number[]) => ok(await db.from("school_day_settings").upsert({ school_id: school, study_days: days }));
export const savePeriodDays = async (id: string, days: number[] | null) => ok(await db.from("periods").update({ days }).eq("id", id));
export const deletePeriod = async (id: string) => ok(await db.from("periods").delete().eq("id", id));
export const addPeriod = async (v: { school_id: string; sort_order: number; name: string; start_time: string; end_time: string; kind: string }) => ok(await db.from("periods").insert(v));
export const setRoomActive = async (id: string, active: boolean) => ok(await db.from("rooms").update({ is_active: active }).eq("id", id));
export const addRoom = async (v: { school_id: string; name: string; kind: string; capacity: number | null }) => ok(await db.from("rooms").insert(v));
export async function fetchYearTerm(school: string) {
  const [y, t] = await Promise.all([
    db.from("academic_years").select("id, name, is_current, start_date").eq("school_id", school).order("start_date", { ascending: false }),
    db.from("terms").select("id, name, year_id, start_date").eq("school_id", school).order("start_date"),
  ]);
  if (y.error) throw y.error;
  return { years: (y.data ?? []) as Row[], terms: (t.data ?? []) as Row[] };
}
const riyadhPlus = () => new Date(Date.now() + 3 * 3600e3).toISOString().slice(0, 10);
export async function fetchScopeCourses(school: string, year: string, term: string): Promise<Row[]> {
  let q = db.from("courses").select("id, term_id, weekly_periods, daily_max, needs_double, room_kind, day_prefs, subjects(name), sections(name, grades(name)), teacher_assignments(teacher_id, status, start_date, end_date, teachers(full_name, status))").eq("school_id", school).eq("year_id", year);
  if (term) q = q.or(`term_id.is.null,term_id.eq.${term}`);
  const data = ok<Row[]>(await q);
  const today = riyadhPlus();
  return data.map((c) => {
    const live = ((c["teacher_assignments"] ?? []) as Row[]).filter((a) => a["status"] === "approved" && (!a["start_date"] || a["start_date"] <= today) && (!a["end_date"] || a["end_date"] >= today) && a["teachers"]?.status === "active");
    return { ...c, live, label: `${c["subjects"]?.name ?? ""} — ${c["sections"]?.grades?.name ?? ""} / ${c["sections"]?.name ?? ""}` } as Row;
  }).sort((a, b) => String(a["label"]).localeCompare(String(b["label"]), "ar"));
}
export const saveCourse = async (id: string, patch: Row) => ok(await db.from("courses").update(patch).eq("id", id));
export async function fetchLoads(school: string, year: string, term: string) {
  const today = riyadhPlus();
  const wk = new Date(Date.parse(today) - new Date(today).getUTCDay() * 864e5).toISOString().slice(0, 10);
  const wkEnd = new Date(Date.parse(wk) + 6 * 864e5).toISOString().slice(0, 10);
  const [t, l, tt, subs, accounts] = await Promise.all([
    db.rpc("workspace_teacher_options", { _school: school }),
    db.from("teacher_loads").select("*").eq("school_id", school).eq("year_id", year),
    db.from("timetables").select("id, status, term_id, version, created_at").eq("school_id", school).eq("year_id", year).neq("status", "discarded").order("created_at", { ascending: false }),
    db.from("substitutions").select("substitute_teacher_id").eq("school_id", school).eq("status", "active").gte("date", wk).lte("date", wkEnd),
    db.rpc("workspace_teacher_accounts", { _school: school }),
  ]);
  if (t.error) throw t.error;
  const hasAccount = new Map(((accounts.data ?? []) as Row[]).map((x) => [x["id"], x["has_account"]]));
  const tts = ((tt.data ?? []) as Row[]).filter((x) => (x["term_id"] ?? "") === term);
  const ref = tts.find((x) => x["status"] === "draft") ?? tts.find((x) => x["status"] === "published");
  const placed = new Map<string, number>();
  if (ref) {
    const { data: sl } = await db.from("timetable_slots").select("teacher_id").eq("timetable_id", ref["id"]);
    for (const s of (sl ?? []) as Row[]) placed.set(s["teacher_id"], (placed.get(s["teacher_id"]) ?? 0) + 1);
  }
  const subN = new Map<string, number>();
  for (const s of (subs.data ?? []) as Row[]) subN.set(s["substitute_teacher_id"], (subN.get(s["substitute_teacher_id"]) ?? 0) + 1);
  return { teachers: ((t.data ?? []) as Row[]).map((x): Row => ({ ...x, has_account: hasAccount.get(x["id"]) })), loads: (l.data ?? []) as Row[], placed, ref: ref ?? null, subN };
}
export async function saveLoad(school: string, year: string, term: string, teacher: string, weekly: number, daily: number, existingId: string | null) {
  const row = { school_id: school, teacher_id: teacher, year_id: year, term_id: term || null, weekly_max: weekly, daily_max: daily };
  return ok(existingId ? await db.from("teacher_loads").update(row).eq("id", existingId) : await db.from("teacher_loads").insert(row));
}
export const fetchTeacherOptions = async (school: string) => ok<Row[]>(await db.rpc("workspace_teacher_options", { _school: school })).map((t) => ({ value: String(t["id"]), label: String(t["full_name"]) }));
export async function fetchUnavailability(school: string): Promise<Row[]> {
  return ok<Row[]>(await db.from("teacher_unavailability").select("id, day, kind, hard, valid_from, valid_to, reason, teacher_id, teachers(full_name), periods(name)").eq("school_id", school).order("created_at", { ascending: false }));
}
export const addUnavailability = async (v: Row) => ok(await db.from("teacher_unavailability").insert(v));
export const deleteUnavailability = async (id: string) => ok(await db.from("teacher_unavailability").delete().eq("id", id));
export const saveSubsInDaily = async (school: string, studyDays: number[], on: boolean) => ok(await db.from("school_day_settings").upsert({ school_id: school, study_days: studyDays, subs_in_daily: on }));
