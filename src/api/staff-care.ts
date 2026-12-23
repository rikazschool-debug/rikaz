/**
 * ws/09 care: الصحة المدرسية، التوجيه الطلابي، رعاية الموهوبين، الخطط العلاجية.
 * كل استدعاء هنا هو نفس RPC الذي تستعمله صفحات الويب (smart-school-management)؛ الخادم هو الحكم على الصلاحيات.
 */
import { supabase } from "./client";
import "../i18n/dict";
import { translate as t } from "../i18n/core";
import { uploadWithRetry } from "./upload";

export async function careRpc<T>(name: string, args: Record<string, unknown>): Promise<T> {
  const { data, error } = await supabase.rpc(name as never, args as never);
  if (error) throw error;
  return data as unknown as T;
}

/* ───────────── الصحة المدرسية (health_*) ───────────── */
export type HealthRow = { id: string; name: string; national_id: string | null; section: string | null; blood: string | null; allergies: string | null; conditions: { name: string; severity: string }[]; meds: number; school_meds: number; last_event: string | null; has_file: boolean };
export type HealthDose = { med_id: string; student_id: string; student: string; name: string; dose: string | null; time: string; given: boolean };
export type HealthToday = { doses: HealthDose[]; visits_today: number; sent_home_today: number; recent: { id: string; student_id: string; student: string; kind: string; summary: string; at: string }[]; can_record: boolean; can_manage: boolean; can_export: boolean };
export const fetchHealthToday = (school: string) => careRpc<HealthToday>("health_today", { _school: school });
export const fetchHealthStudents = (school: string, q: string | null, flag: string | null) => careRpc<HealthRow[]>("health_students", { _school: school, _q: q, _flag: flag });

export type HCond = { id: string; name: string; category: string; severity: string; instructions: string | null; source: string };
export type HMed = { id: string; name: string; dose: string | null; times: string[]; at_school: boolean; start_date: string | null; end_date: string | null; instructions: string | null; source: string };
export type HEvent = { id: string; kind: string; occurred_at: string; summary: string; action_taken: string | null; shared: boolean; by: string | null };
export type HFile = {
  viewer: "staff" | "guardian"; can_record: boolean; can_manage: boolean;
  student: { id: string; name: string; national_id: string | null; birth_date: string | null; gender: string | null; section: string | null; guardians: { name: string; phone: string | null; relationship: string | null }[] };
  profile: Record<string, string | number | null> | null; conditions: HCond[]; meds: HMed[]; events: HEvent[];
};
export const fetchHealthFile = (student: string) => careRpc<HFile>("health_file", { _student: student });
export const saveHealthProfile = (student: string, p: Record<string, string>) => careRpc<unknown>("health_profile_save", { _student: student, _p: p });
export const saveHealthCondition = (student: string, id: string | null, p: Record<string, unknown>) => careRpc<unknown>("health_condition_save", { _student: student, _id: id, _p: p });
export const saveHealthMed = (student: string, id: string | null, p: Record<string, unknown>) => careRpc<unknown>("health_med_save", { _student: student, _id: id, _p: p });
export const removeHealthItem = (kind: "condition" | "med", id: string) => careRpc<unknown>("health_item_remove", { _kind: kind, _id: id });
export const addHealthEvent = (student: string, p: Record<string, unknown>) => careRpc<unknown>("health_event_add", { _student: student, _p: p });

export type HealthOccasion = { id: string; title: string; starts_on: string; ends_on: string; source_year: number; source_url: string; description: string; verified_at: string; recurrence_verified: boolean };
export const fetchHealthCalendar = (school: string, year: number) => careRpc<HealthOccasion[]>("health_calendar_list", { _school: school, _year: year });

/* ───────────── مشترك: الملفات الخاصة (rikaz-files) ───────────── */
export async function storedFileUrl(path: string, name: string): Promise<string | null> {
  const { data, error } = await supabase.storage.from("rikaz-files").createSignedUrl(path, 60, { download: name });
  return error || !data ? null : data.signedUrl;
}
export const schoolDay = () => new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Riyadh" }).format(new Date());
export const addDaysIso = (d: string, n: number) => { const x = new Date(`${d}T12:00:00Z`); x.setUTCDate(x.getUTCDate() + n); return x.toISOString().slice(0, 10); };

/** رفع ملف محلي إلى مسار مُنشأ من الخادم (rikaz-files). */
export async function uploadStored(path: string, uri: string, mime: string): Promise<void> {
  const buf = await (await fetch(uri)).arrayBuffer();
  const up = await uploadWithRetry("rikaz-files", path, buf, { contentType: mime });
  if (up.error) throw new Error(t("fam.uploadFailed"));
}
