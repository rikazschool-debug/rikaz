import { supabase } from "./client";

/** مصدر الويب: src/routes/_authenticated/app/teachers.tsx + components/staff-directory*.tsx + account-button.tsx.
 *  كل الاستدعاءات هي نفسها في الويب (RPC/جداول موجودة)، والخادم هو الحكم. */
const rpc = async <T>(name: string, args: Record<string, unknown>): Promise<T> => {
  const { data, error } = await supabase.rpc(name as never, args as never);
  if (error) throw error;
  return data as unknown as T;
};

export type AccountState = "linked" | "inactive" | "none";
export type DirectoryRow = { employee_id: string; full_name: string; employee_no: string | null; job_title: string | null; assignment_note: string | null; department: string | null; phone: string | null; kind: string; school_name: string | null; account: AccountState };
export type StaffTag = { id: string; name: string; active: boolean; assignable: boolean };
export type StaffTools = { tag_view: boolean; tags: StaffTag[]; employees: Record<string, { assignment_edit: boolean; tags_edit: boolean; tags: string[] }> };
export type Presence = { online: boolean; last_seen: string | null };
export type IdState = { teacher_id: string; national_id: string | null; hr_national_id: string | null; state: "ready" | "missing" | "conflict"; problem: string | null };
export type StaffExtra = { employee_id: string | null; teacher_id: string | null; employee_no: string | null; assignment_title: string | null; school_name: string | null; stages: string | null };
export type TeacherRow = { id: string; school_id: string; user_id: string | null; full_name: string; display_name: string | null; email: string | null; phone: string | null; specialization: string | null; department_id: string | null; status: string; created_at: string; departments?: { name?: string } | null };

/** school_staff_directory_details */
export const fetchDirectory = (school: string) => rpc<DirectoryRow[] | null>("school_staff_directory_details", { _school: school }).then((r) => r ?? []);
/** staff_directory_tools */
export const fetchDirectoryTools = (school: string) => rpc<StaffTools>("staff_directory_tools", { _school: school });
/** staff_hr_identity: الهوية من ملف الموارد البشرية (people_identity.view)، المفتاح employee_id. */
export const fetchHrIdentity = (school: string) => rpc<{ employee_id: string; national_id: string | null }[] | null>("staff_hr_identity", { _school: school })
  .then((r) => new Map((r ?? []).map((x) => [x.employee_id, x.national_id] as const)));
/** edu_staff_presence: المفتاح employee_id أو teacher_id. */
export const fetchPresence = (school: string) => rpc<(Presence & { employee_id?: string; teacher_id?: string })[] | null>("edu_staff_presence", { _school: school })
  .then((r) => new Map((r ?? []).map((x) => [x.employee_id ?? x.teacher_id ?? "", { online: x.online, last_seen: x.last_seen }] as const)));
/** staff_directory_update: تعديل الإسناد أو إضافة/إزالة وسم لمجموعة موظفين؛ يعيد العدد. */
export const updateDirectory = (school: string, ids: string[], p: { action: "assignment"; value: string; reason: string } | { action: "tag_add" | "tag_remove"; tag: string }) =>
  rpc<number>("staff_directory_update", { _school: school, _ids: ids, _action: p.action, ...(p.action === "assignment" ? { _value: p.value, _reason: p.reason } : { _tag: p.tag }) });

/** teacher_id_status (people_identity.view) */
export const fetchIdStatus = (school: string) => rpc<IdState[] | null>("teacher_id_status", { _school: school }).then((r) => new Map((r ?? []).map((x) => [x.teacher_id, x] as const)));
/** staff_extra: الرقم الوظيفي، مسمى الإسناد، المدرسة، المراحل. */
export const fetchStaffExtra = (school: string) => rpc<StaffExtra[] | null>("staff_extra", { _school: school })
  .then((r) => new Map((r ?? []).flatMap((x) => (x.teacher_id ? [[x.teacher_id, x] as const] : []))));
/** teacher_nid_save (people_identity.edit) */
export const saveTeacherNid = (teacher: string, nid: string) => rpc<unknown>("teacher_nid_save", { _teacher: teacher, _nid: nid });

const COLS = "id, school_id, user_id, full_name, display_name, email, phone, specialization, department_id, status, created_at, departments(name)";
/** كل سجلات المعلمين للمدرسة (الويب يصفّحها على الخادم بـ25؛ هنا تُجلب كاملة ثم تُصفّى محليا بنفس الشروط). */
export async function fetchTeachers(school: string): Promise<TeacherRow[]> {
  const out: TeacherRow[] = [];
  for (let p = 0; p < 20; p++) {
    const { data, error } = await supabase.from("teachers" as never).select(COLS as never).eq("school_id" as never, school as never).order("full_name" as never, { ascending: true } as never).order("id" as never).range(p * 1000, p * 1000 + 999);
    if (error) throw error;
    const rows = (data ?? []) as unknown as TeacherRow[];
    out.push(...rows);
    if (rows.length < 1000) break;
  }
  return out;
}
export async function fetchDepartments(school: string): Promise<{ value: string; label: string }[]> {
  const { data, error } = await supabase.from("departments" as never).select("id, name" as never).eq("school_id" as never, school as never).order("name" as never);
  if (error) throw error;
  return ((data ?? []) as unknown as { id: string; name: string }[]).map((d) => ({ value: d.id, label: d.name }));
}
/** تعديل سجل معلم (نفس update في CrudTable). */
export async function updateTeacher(id: string, v: Record<string, unknown>) {
  const { error } = await supabase.from("teachers" as never).update(v as never).eq("id" as never, id as never);
  if (error) throw error;
}
/** حذف سجل معلم (CrudTable: canDelete = canWrite). */
export async function deleteTeacher(id: string) {
  const { error } = await supabase.from("teachers" as never).delete().eq("id" as never, id as never);
  if (error) throw error;
}
/** AccountButton: المالك يدعو (invite_member)، غيره يرفع طلب حساب للمالك (request_account). */
export const inviteTeacher = (email: string, school: string) => rpc<unknown>("invite_member", { _email: email, _school: school, _role: "teacher" });
export const requestTeacherAccount = (record: string) => rpc<unknown>("request_account", { _kind: "teacher", _record: record });
