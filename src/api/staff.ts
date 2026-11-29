import { supabase } from "./client";

const rpc = async <T>(name: string, args: Record<string, unknown>): Promise<T> => {
  const { data, error } = await supabase.rpc(name as never, args as never);
  if (error) throw error;
  return data as unknown as T;
};
export type AttendanceBoard = { expected: number; not_yet: number; present: number; late: number; pending_review: number; absent: number; excused: number; in_school_absent: number; inside: number; early_out: number; open_requests: number; pending_corrections: number };
/** لوحة حضور اليوم (attendance_board): تعيد null لمن لا يملك صلاحية الحضور. */
export const fetchBoard = (school: string, date: string) => rpc<AttendanceBoard | null>("attendance_board", { _school: school, _date: date });
/** طلبات تفويض بانتظار الاعتماد (delegate_reviews)؛ فارغة لمن لا يملك الصلاحية. */
export const fetchDelegateReviews = (school: string) => rpc<{ id: string }[] | null>("delegate_reviews", { _school: school });

export type AbsenceRow = { id: string; student_name: string; section: string; escalated_at?: string | null; escalation_note?: string | null };
export type CorrectionRow = { id: string; old_status: string; new_status: string; new_late: number | null; reason: string; date: string; student: string };
/** غياب بانتظار المراجعة ليوم معيّن (att_day_rows). */
export const fetchPendingAbsences = (school: string, date: string) => rpc<AbsenceRow[] | null>("att_day_rows", { _school: school, _from: date, _to: date, _status: "pending_review" });
/** طلبات تصحيح الحضور المعلقة (نفس استعلام الويب؛ RLS يحكم). */
export async function fetchCorrections(school: string): Promise<CorrectionRow[]> {
  const { data, error } = await supabase.from("attendance_corrections" as never).select("id, old_status, new_status, new_late, reason, requested_at, attendance_days(date, students(full_name))" as never).eq("school_id" as never, school as never).eq("status" as never, "pending" as never).order("requested_at" as never);
  if (error) throw error;
  return ((data ?? []) as unknown as { id: string; old_status: string; new_status: string; new_late: number | null; reason: string; attendance_days?: { date?: string; students?: { full_name?: string } } }[]).map((c) => ({ id: c.id, old_status: c.old_status, new_status: c.new_status, new_late: c.new_late, reason: c.reason, date: c.attendance_days?.date ?? "", student: c.attendance_days?.students?.full_name ?? "" }));
}
export const resolveAbsence = (day: string, status: "absent" | "excused", reason: string | null) => rpc<unknown>("resolve_absence", { _day: day, _status: status, _reason: reason });
export const escalateAbsence = (day: string, reason: string) => rpc<unknown>("escalate_absence", { _day: day, _reason: reason });
export const decideCorrection = (id: string, approve: boolean, note: string | null) => rpc<unknown>("decide_attendance_correction", { _id: id, _approve: approve, _note: note });
