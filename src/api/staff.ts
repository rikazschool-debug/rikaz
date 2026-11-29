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

export type PickupPending = { id: string; kind: string; reason: string | null; pickup_name: string | null; planned_at: string | null; student: string; section: string; guardian: string };
export type PickupQueueRow = { id: string; student_name: string; section: string; kind: string; status: string; pickup_name: string | null; relationship: string | null; delegate_mode: string | null; delegate_status: string | null; phone_hint: string | null; pickup_national_id: string | null };
export type DelegateReview = { id: string; student_name: string; section: string; kind: string; status: string; guardian_name: string; pickup_name: string; relationship: string | null; phone: string | null; id_last4: string | null; valid_until: string | null };
type Enr = { status?: string; sections?: { name?: string; grades?: { name?: string } } };
const sectionOf = (enr?: Enr[]) => { const e = (enr ?? []).find((x) => x.status === "active"); return e?.sections ? `${e.sections.grades?.name ?? ""} / ${e.sections.name ?? ""}` : "—"; };
/** استئذانات بانتظار القرار (نفس استعلام الويب؛ RLS يحكم). */
export async function fetchPickupPending(school: string): Promise<PickupPending[]> {
  const { data, error } = await supabase.from("pickup_requests" as never).select("id, kind, reason, pickup_name, planned_at, created_at, students(full_name, enrollments(status, sections(name, grades(name)))), guardians(full_name)" as never).eq("school_id" as never, school as never).in("status" as never, ["submitted", "under_review"] as never).order("created_at" as never);
  if (error) throw error;
  return ((data ?? []) as unknown as { id: string; kind: string; reason: string | null; pickup_name: string | null; planned_at: string | null; students?: { full_name?: string; enrollments?: Enr[] }; guardians?: { full_name?: string } }[]).map((r) => ({ id: r.id, kind: r.kind, reason: r.reason, pickup_name: r.pickup_name, planned_at: r.planned_at, student: r.students?.full_name ?? "", section: sectionOf(r.students?.enrollments), guardian: r.guardians?.full_name ?? "" }));
}
export const fetchPickupQueue = (school: string) => rpc<PickupQueueRow[] | null>("pickup_queue", { _school: school });
export const fetchDelegateReviewRows = (school: string) => rpc<DelegateReview[] | null>("delegate_reviews", { _school: school });
export const decidePickup = (id: string, approve: boolean, note: string | null) => rpc<unknown>("decide_pickup", { _id: id, _approve: approve, _note: note });
export const decideDelegate = (id: string, approve: boolean, note: string | null) => rpc<unknown>("decide_delegate", { _id: id, _approve: approve, _note: note });
export const pickupProgress = (id: string, to: "preparing" | "ready") => rpc<unknown>("pickup_progress", { _id: id, _to: to });
export const handoverPickup = (id: string) => rpc<unknown>("handover_pickup", { _id: id });
export const cancelPickupStaff = (id: string, reason: string) => rpc<unknown>("cancel_pickup", { _id: id, _reason: reason });
/** تسجيل وصول المستلم؛ للتفويض لمرة واحدة يُرسل آخر 4 أرقام من الهوية. يعيد {ok,message,attempts_left}. */
export const pickupArrived = (id: string, last4: string | null) => rpc<{ ok?: boolean; message?: string; attempts_left?: number | null } | null>("pickup_arrived", last4 ? { _id: id, _id_last4: last4, _confirmed: true } : { _id: id, _confirmed: true });
