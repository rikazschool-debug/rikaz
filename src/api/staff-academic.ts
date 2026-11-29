/* eslint-disable @typescript-eslint/no-explicit-any */
import { supabase } from "./client";

/** استدعاءات القسم الأكاديمي للكادر (ws/03). كل قراءة وكتابة هي نفسها في الويب (academic.tsx, courses.tsx, results.tsx, grades/*)؛ RLS والخادم هما الحكم. */
const db: any = supabase;
export type Row = Record<string, any>;
const need = <T>(r: { data: T; error: any }): T => { if (r.error) throw r.error; return r.data; };
const rpc = async <T = any>(name: string, args: Record<string, unknown>): Promise<T> => need(await db.rpc(name, args));
export const PAGE = 50;
const safe = (s: string) => s.trim().replace(/[,()%*]/g, " ");
const searchOr = (q: any, keys: string[], s: string) => (s.trim() && keys.length ? q.or(keys.map((k) => `${k}.ilike.%${safe(s)}%`).join(",")) : q);

/* ---------- الهيكل (stages / grades / sections / departments / subjects) ---------- */
export const fetchStages = async (school: string): Promise<Row[]> => need(await db.from("stages").select("id,name,sort_order,available").eq("school_id", school).eq("available", true).order("sort_order"));
export const fetchStageOptions = async (school: string): Promise<Row[]> => need(await db.from("stages").select("id,name").eq("school_id", school).eq("available", true).order("sort_order"));
export const fetchGrades = async (school: string, stageId: string, search: string, page: number): Promise<Row[]> => {
  let q = db.from("grades").select("*, stages(name)").eq("school_id", school).eq("available", true);
  if (stageId) q = q.eq("stage_id", stageId);
  q = searchOr(q, ["name"], search);
  return need(await q.order("sort_order").range(page * PAGE, page * PAGE + PAGE - 1));
};
export const fetchGradeOptions = async (school: string): Promise<Row[]> => need(await db.from("grades").select("id,name,stage_id").eq("school_id", school).eq("available", true).order("sort_order"));
export const fetchYearOptions = async (school: string): Promise<Row[]> => need(await db.from("academic_years").select("id,name,is_current").eq("school_id", school).eq("available", true).order("start_date", { ascending: false }));
export const fetchTermOptions = async (school: string): Promise<Row[]> => need(await db.from("terms").select("id,name,year_id").eq("school_id", school).eq("available", true).order("name"));
export const fetchSections = async (school: string, search: string, page: number): Promise<Row[]> => {
  const q = searchOr(db.from("sections").select("*, grades(name,stage_id), academic_years(name), enrollments(count)").eq("school_id", school), ["name"], search);
  return need(await q.order("name").range(page * PAGE, page * PAGE + PAGE - 1));
};
export const fetchDepartments = async (school: string, search: string, page: number): Promise<Row[]> => {
  const q = searchOr(db.from("departments").select("*").eq("school_id", school), ["name"], search);
  return need(await q.order("name").range(page * PAGE, page * PAGE + PAGE - 1));
};
export const fetchDepartmentOptions = async (school: string): Promise<Row[]> => need(await db.from("departments").select("id,name").eq("school_id", school).order("name"));
export const fetchSubjects = async (school: string, search: string, page: number): Promise<Row[]> => {
  const q = searchOr(db.from("subjects").select("*, departments(name)").eq("school_id", school), ["name", "code"], search);
  return need(await q.order("name").range(page * PAGE, page * PAGE + PAGE - 1));
};
export const fetchSubjectOptions = async (school: string): Promise<Row[]> => need(await db.from("subjects").select("id,name").eq("school_id", school).order("name"));
/** إدراج/تعديل صف بنفس منطق CrudTable: التعديل بالقيم فقط، والإضافة مع school_id والقيم الافتراضية. */
export async function saveRow(table: string, school: string, id: string | null, values: Row, defaults?: Row): Promise<void> {
  if (id) need(await db.from(table).update(values).eq("id", id));
  else need(await db.from(table).insert({ ...(defaults ?? {}), ...values, school_id: school }));
}
export const deleteRow = async (table: string, id: string): Promise<void> => { need(await db.from(table).delete().eq("id", id)); };

/* ---------- السنوات والفصول (للمجموعة: عرض فقط لغير المالك) ---------- */
export type OrgYear = { name: string; start_date: string; end_date: string; is_current: boolean; schools: number; terms: { name: string; start_date: string | null; end_date: string | null }[] };
export const fetchOrgYears = (org: string) => rpc<OrgYear[]>("org_year_list", { _org: org });

/* ---------- نطاق الوكلاء والمشرفين ---------- */
export type ScopePerson = { user_id: string; kind: "vice" | "supervisor"; full_name: string; departments: string[] | null; teachers: string[] | null };
export async function fetchScopes(school: string) {
  const [list, depts, teachers] = await Promise.all([db.rpc("staff_scope_list", { _school: school }), db.from("departments").select("id, name").eq("school_id", school).order("name"), db.rpc("workspace_teacher_options", { _school: school })]);
  if (list.error) throw list.error;
  return { people: (list.data ?? []) as ScopePerson[], depts: (depts.data ?? []) as Row[], teachers: (teachers.data ?? []) as Row[] };
}
export const saveScope = (school: string, user: string, kind: string, departments: string[], teachers: string[]) => rpc("set_staff_scope", { _school: school, _user: user, _kind: kind, _departments: departments, _teachers: teachers });

/* ---------- المقررات والتكليفات ---------- */
export const fetchTeacherOptions = async (school: string): Promise<Row[]> => (await rpc<Row[] | null>("workspace_teacher_options", { _school: school })) ?? [];
export const fetchAssignments = async (school: string): Promise<Row[]> => need(await db.from("teacher_assignments").select("*, teachers(full_name), courses(subjects(name, department_id), sections(name, grades(name)))").eq("school_id", school).order("created_at", { ascending: false }));
export const decideAssignment = (id: string, approve: boolean) => rpc("decide_assignment", { _id: id, _approve: approve });
export const endAssignment = (id: string) => rpc("end_assignment", { _id: id });
export async function insertAssignment(school: string, courseId: string, v: { teacher_id: string; start_date: string; end_date: string | null }): Promise<void> {
  need(await db.from("teacher_assignments").insert({ ...v, course_id: courseId, school_id: school, status: "pending" }));
}
export const fetchCourses = async (school: string, page: number): Promise<Row[]> =>
  need(await db.from("courses").select("*, academic_years(name), subjects(name, department_id), sections(name, grades(name)), teacher_assignments(status, teachers(full_name))").eq("school_id", school).order("created_at", { ascending: false }).range(page * PAGE, page * PAGE + PAGE - 1));
export const fetchSectionOptions = async (school: string): Promise<Row[]> => need(await db.from("sections").select("id,name,grades(name)").eq("school_id", school).order("name"));
export const fetchYearAllOptions = async (school: string): Promise<Row[]> => need(await db.from("academic_years").select("id,name").eq("school_id", school).order("name"));

export type MultiData = { teachers: Row[]; subjects: Row[]; years: Row[]; sections: Row[]; courses: Row[] };
export async function fetchMultiAssign(school: string, canAssign: boolean): Promise<MultiData> {
  const [t, s, y, sec, co] = await Promise.all([
    canAssign ? db.rpc("workspace_teacher_options", { _school: school }) : Promise.resolve({ data: [], error: null }),
    db.from("subjects").select("id, name").eq("school_id", school).order("name"),
    db.from("academic_years").select("id, name, is_current").eq("school_id", school).order("start_date", { ascending: false }),
    db.from("sections").select("id, name, year_id, grades(name, sort_order, stages(name, sort_order))").eq("school_id", school),
    db.from("courses").select("id, subject_id, section_id, year_id, teacher_assignments(status, teachers(full_name))").eq("school_id", school),
  ]);
  for (const r of [t, s, y, sec, co]) if (r.error) throw r.error;
  return { teachers: t.data ?? [], subjects: s.data ?? [], years: y.data ?? [], sections: sec.data ?? [], courses: co.data ?? [] };
}
export async function createCourse(school: string, year: string, subject: string, section: string, weekly: number | null): Promise<string> {
  return need<Row>(await db.from("courses").insert({ school_id: school, year_id: year, subject_id: subject, section_id: section, weekly_periods: weekly }).select("id").single())["id"];
}
export async function createAssignmentReturningId(school: string, course: string, teacher: string, start: string, end: string | null): Promise<string> {
  return need<Row>(await db.from("teacher_assignments").insert({ school_id: school, course_id: course, teacher_id: teacher, start_date: start, end_date: end, status: "pending" }).select("id").single())["id"];
}

/* ---------- النتائج المنشورة ---------- */
export const fetchResults = async (school: string): Promise<Row[]> =>
  need(await db.from("grade_results").select("id, student_id, student_name, section_name, subject_name, period_name, items, total, max_total, complete, version, published_at, change_note, note").is("superseded_at", null).eq("school_id", school).order("published_at", { ascending: false }));

/* ---------- أرشيف الدرجات (قراءة فقط) ---------- */
export const fetchPeriods = async (school: string): Promise<Row[]> => need(await db.from("grade_periods").select("*").eq("school_id", school).order("entry_start", { ascending: false }));
export const fetchPlans = async (school: string): Promise<Row[]> => need(await db.from("grade_plans").select("*, grade_plan_items(*), academic_years(name), terms(name), grades(name), subjects(name)").eq("school_id", school).order("created_at", { ascending: false }));
export const fetchGbOverview = (school: string, period: string) => rpc<Row[]>("gb_overview", { _school: school, _period: period });
export const fetchGbCorrections = (school: string, period: string) => rpc<Row[]>("gb_corrections_report", { _school: school, _period: period });
export const fetchGbSheet = (gb: string) => rpc<Row>("gb_sheet", { _gb: gb });
export const fetchGbPublished = async (gb: string): Promise<Row[]> => need(await db.from("grade_results").select("student_name, section_name, subject_name, period_name, items, total, max_total, complete, version, published_at").eq("gradebook_id", gb).is("superseded_at", null).order("student_name"));
