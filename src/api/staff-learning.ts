import { getLang, localeOf } from "../i18n/core";
import { supabase } from "./client";

import { tr } from "../i18n/tr";
/**
 * الفصول الرقمية + الواجبات والاختبارات للكادر الإداري (ws/15): نفس استعلامات الويب حرفيا.
 * المصدر: smart-school-management routes/app/classrooms.index.tsx, classrooms.section.$id.tsx, homework.index.tsx,
 * homework.$id.tsx, components/classroom-posts.tsx, components/homework/{list,submissions,exam-paper}.tsx.
 * الخادم (RLS/RPC) هو الحكم؛ هذه الطبقة لا تضيف قواعد.
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type Row = Record<string, any>;

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const db = supabase as any;
const ok = <T,>(r: { data: unknown; error: unknown }): T => { if (r.error) throw r.error; return r.data as T; };
const rpc = async <T,>(name: string, args: Record<string, unknown>): Promise<T> => ok<T>(await db.rpc(name, args));

/** وقت الرياض بصيغة الويب (ar-SA ميلادي، أرقام لاتينية، تاريخ متوسط + وقت قصير). */
export const schoolTime = (v: string | null | undefined) => (v ? new Intl.DateTimeFormat(localeOf(getLang(), true), { timeZone: "Asia/Riyadh", dateStyle: "medium", timeStyle: "short" }).format(new Date(v)) : "—");

/* ---------- الفصول الرقمية ---------- */
export type SectionRoomRow = { id: string; title: string; stage?: string | null; grade?: string | null; section?: string | null; year?: string | null; subjects?: number | null; teachers?: number | null; students?: number | null; posts?: number | null; mine?: boolean | null };
export const fetchSectionRooms = (school: string) => rpc<SectionRoomRow[]>("section_rooms_list", { _school: school }).then((r) => r ?? []);

export type RoomSubject = { classroom_id: string; course_id: string; subject: string; can_post: boolean; teachers: string[] };
export type RoomGuardian = { name: string; child: string; relationship: string; verified: boolean; account: boolean };
export type SectionRoom = { id: string; title: string; school_id: string; view: string; subjects: RoomSubject[]; students: string[] | null; guardians: RoomGuardian[] | null; class_group: string | null };
export const fetchSectionRoom = (room: string) => rpc<SectionRoom>("section_room_get", { _room: room });

export const fetchIsCourseTeacher = (course: string) => rpc<boolean>("is_course_teacher", { _course: course }).then((r) => !!r).catch(() => false);

export type PostRow = { id: string; title: string; body: string | null; pinned: boolean | null; status: string; created_at: string; school_id: string; comments_enabled?: boolean | null; audience?: string | null; author_user_id?: string | null };
export type PostFile = { id: string; name: string; storage_path: string; source_id: string; size_bytes?: number | null };
export async function fetchClassroomPosts(classroom: string): Promise<{ posts: PostRow[]; files: PostFile[] }> {
  const { data, error } = await db.from("classroom_posts").select("*").eq("classroom_id", classroom).order("pinned", { ascending: false }).order("created_at", { ascending: false });
  if (error) throw error;
  const posts = (data ?? []) as PostRow[];
  const ids = posts.map((p) => p.id);
  const f = await db.from("files").select("*").eq("source_type", "post").in("source_id", ids.length ? ids : ["00000000-0000-0000-0000-000000000000"]);
  if (f.error) throw f.error;
  return { posts, files: (f.data ?? []) as PostFile[] };
}
export type CommentRow = { id: string; body: string; created_at: string; author_user_id?: string | null };
export const fetchPostComments = async (post: string): Promise<CommentRow[]> =>
  ok<CommentRow[]>(await db.from("post_comments").select("id, body, created_at, author_user_id").eq("post_id", post).order("created_at"));
export const addPostComment = async (post: PostRow, body: string) => ok(await db.from("post_comments").insert({ post_id: post.id, school_id: post.school_id, body: body.trim() }));
/** منشور المعلم: مسودة ثم نشر/أرشفة/تثبيت/تعليقات/جمهور (web classroom-posts.tsx). */
export const createPostDraft = async (classroom: string, school: string, title: string, body: string) =>
  ok(await db.from("classroom_posts").insert({ classroom_id: classroom, school_id: school, title: title.trim(), body }));
export const updatePost = async (id: string, v: Partial<Pick<PostRow, "status" | "pinned" | "comments_enabled" | "audience">>) => ok(await db.from("classroom_posts").update(v).eq("id", id));

/* ---------- قوائم الواجبات/الاختبارات ---------- */
export type CourseOption = { id: string; subjects?: { name: string } | null; sections?: { name: string } | null };
export const fetchHwCourses = async (school: string): Promise<CourseOption[]> =>
  ok<CourseOption[]>(await db.from("courses").select("id, subjects(name), sections(name)").eq("school_id", school));

export type HwListRow = {
  id: string; title: string; kind: string; status: string; due_at: string; subject: string; section: string;
  submitted: number; targets: number; late: number; to_grade: number; max_score: number | null; published_results: number; unpublished: number; total: number;
};
export async function fetchHomeworkList(school: string, f: { course: string; status: string; q: string; page: number; kind: "homework" | "test" }): Promise<{ rows: HwListRow[]; total: number }> {
  const data = await rpc<HwListRow[]>("homework_list", { _school: school, _course: f.course || null, _status: f.status || null, _q: f.q || null, _limit: 20, _offset: f.page * 20, _kind: f.kind || null });
  const rows = data ?? [];
  return { rows, total: Number(rows[0]?.total ?? 0) };
}

/* ---------- تفاصيل الواجب/الاختبار (اطلاع الإدارة) ---------- */
export type HwPeople = { current_teachers?: string[]; author_name?: string | null; author_is_current?: boolean };
export type HwFull = Row & { files: PostFile[]; isTeacher: boolean; people: HwPeople | null };
export async function fetchHwFull(id: string): Promise<HwFull | null> {
  const { data, error } = await db.from("homework").select("*, courses(subjects(name)), sections(name, grades(name, stages(name)))").eq("id", id).maybeSingle();
  if (error) throw error;
  if (!data) return null;
  const [isT, files, people] = await Promise.all([
    db.rpc("is_course_teacher", { _course: data.course_id }),
    db.from("files").select("id, name, storage_path, size_bytes").eq("source_type", "homework").eq("source_id", id),
    db.rpc("homework_people", { _hw: id }),
  ]);
  const ppl = ((people.data as Row[] | null) ?? [])[0] ?? null;
  return { ...data, isTeacher: !!isT.data, files: (files.data ?? []) as PostFile[], people: ppl } as HwFull;
}

/** حزمة التسليمات (web SubmissionsPanel): المستهدفون + التسليمات + المحاولات + الدرجات + المرفقات. */
export type SubBundle = Row & { sub: Row | null; atts: Row[]; grade: Row | null; files: Row[] };
export async function fetchHwSubmissions(hw: string): Promise<SubBundle[]> {
  const [t, s, a, g, f] = await Promise.all([
    db.from("homework_targets").select("*, students(full_name, user_id, csmart_no)").eq("homework_id", hw),
    db.from("homework_submissions").select("*").eq("homework_id", hw),
    db.from("homework_attempts").select("*").eq("homework_id", hw).order("attempt_no"),
    db.from("homework_grades").select("*").eq("homework_id", hw),
    db.from("homework_submission_files").select("submission_id, attempt_no, files(id, name, storage_path, size_bytes)").not("attempt_no", "is", null),
  ]);
  for (const r of [t, s, a, g]) if (r.error) throw r.error;
  return ((t.data ?? []) as Row[]).map((tg): SubBundle => {
    const sub = ((s.data ?? []) as Row[]).find((x) => x["student_id"] === tg["student_id"]) ?? null;
    return {
      ...tg,
      sub,
      atts: ((a.data ?? []) as Row[]).filter((x) => x["student_id"] === tg["student_id"]),
      grade: ((g.data ?? []) as Row[]).find((x) => x["student_id"] === tg["student_id"]) ?? null,
      files: (((f.data ?? []) as Row[]).filter((x) => sub && x["submission_id"] === sub["id"] && x["files"])),
    };
  }).sort((x, y) => String(x["students"]?.["full_name"] ?? "").localeCompare(String(y["students"]?.["full_name"] ?? ""), "ar"));
}

/** مرفقات ملاحظات التصحيح (web FeedbackFiles). */
export const fetchFeedbackFiles = async (grade: string): Promise<PostFile[]> =>
  ok<PostFile[]>(await db.from("files").select("*").eq("source_type", "feedback").eq("source_id", grade).order("created_at"));

/** سجل الواجب/الاختبار (web Activity). */
export type HwEvent = { id: string; action: string; created_at: string; details?: { reason?: string; note?: string } | null };
export const fetchHwEvents = async (hw: string): Promise<HwEvent[]> =>
  ok<HwEvent[]>(await db.from("homework_events").select("*").eq("homework_id", hw).order("created_at", { ascending: false }).limit(30));

/* ---------- ورقة الاختبار (web exam-paper.tsx، اطلاع فقط للإدارة) ---------- */
export type ExamQ = { type: string; prompt: string; points: number; options: string[]; correct?: number[] };
export type ExamPaper = { questions: ExamQ[]; can_edit: boolean; can_grade: boolean; delivery: string; duration_minutes: number | null; forms: { id: string; questions: ExamQ[] }[]; hidden?: boolean };
export const fetchExamPaper = (hw: string) => rpc<ExamPaper>("exam_get", { _hw: hw });

/** نص إجابات المحاولة الإلكترونية (web exam-model.ts examAnswersText). */
export function examAnswersText(body: string): string {
  try {
    const v = JSON.parse(body) as { form?: unknown; answers?: unknown };
    if (typeof v?.form !== "string" || !Array.isArray(v.answers)) return body;
    const one = (a: unknown) => (Array.isArray(a) ? (a.length ? a.map((j) => String.fromCharCode(65 + Number(j))).join(tr("wp5b.staff-learning.1")) : tr("wp5b.staff-learning.2")) : a === null ? tr("wp5b.staff-learning.3") : String(a));
    return tr("wp5b.staff-learning.4", { form: v.form }) + v.answers.map((a, i) => `${i + 1}: ${one(a)}`).join("\n");
  } catch { return body; }
}

/** الرابط يُفتح فقط إن كان http/https (web safeHref). */
export const safeHref = (u: string | null | undefined) => (u && /^https?:\/\/[^\s<>"]+$/i.test(u) ? u : null);
