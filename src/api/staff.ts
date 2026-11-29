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
