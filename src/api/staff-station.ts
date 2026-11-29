import { supabase } from "./client";

/**
 * محطة الحضور (ws/16): نفس استدعاءات الويب حرفيا (RPC وجدول call_queue). الخادم هو الحكم.
 * مصدر الويب: src/components/attendance/scanner.tsx وstaff.tsx وstudent-search.tsx وcalls-settings.tsx.
 */
const rpc = async <T>(name: string, args: Record<string, unknown>): Promise<T> => {
  const { data, error } = await supabase.rpc(name as never, args as never);
  if (error) throw error;
  return data as unknown as T;
};

/** نتيجة مسح/تسجيل كما يعيدها الخادم. */
export type ScanResult = { result?: string; name?: string | null; section?: string | null; message?: string | null; student_id?: string | null; at?: string | null };

/** وقت الخادم (server_now): لا يُسجَّل حضور على ساعة الجهاز أبدا. */
export const serverNow = () => rpc<string>("server_now", {});
/** مسح بطاقة حضور صباحي (scan_attendance). */
export const scanAttendance = (school: string, token: string) => rpc<ScanResult | null>("scan_attendance", { _school: school, _token: token });

export type SearchStudent = { id: string; full_name: string; code?: string | number | null; section?: string | null };
/** بحث باسم الطالب أو رقمه (att_search_students) من أول حرفين. */
export const searchStudents = (school: string, q: string) => rpc<SearchStudent[] | null>("att_search_students", { _school: school, _q: q });
/** تسجيل حضور بالاختيار من البحث (checkin_student)؛ نفس قواعد مسح البطاقة. */
export const checkinStudent = (school: string, student: string) => rpc<ScanResult | null>("checkin_student", { _school: school, _student: student });

export type RosterRow = { id: string; full_name: string; section: string | null };
/** المتوقع حضورهم اليوم (att_roster)؛ للمعتمدين وحاملي attendance.record. */
export const fetchRoster = (school: string) => rpc<RosterRow[] | null>("att_roster", { _school: school });
/** تسجيل يدوي استثنائي بسبب موثق (manual_attendance). */
export const manualAttendance = (student: string, status: "arrived" | "excused", reason: string) => rpc<unknown>("manual_attendance", { _student: student, _status: status, _reason: reason });

export type PresentRow = { student_id: string; student_name: string; section: string | null; last_kind: string; last_at: string | null };
/** الموجودون بالمدرسة الآن (present_now): آخر حركة لكل طالب. */
export const fetchPresentNow = (school: string) => rpc<PresentRow[] | null>("present_now", { _school: school });
/** تسجيل عودة طالب خرج (record_return). */
export const recordReturn = (student: string, note: string | null) => rpc<unknown>("record_return", { _student: student, _note: note });

export type CallRow = { id: string; announce: string; status: string; attempts: number; last_error: string | null; created_at: string; played_at: string | null };
/** نداءات اليوم (نفس استعلام الويب من call_queue؛ RLS يحكم). */
export async function fetchCallQueue(school: string, day: string): Promise<CallRow[]> {
  const { data, error } = await supabase.from("call_queue" as never).select("id, announce, status, attempts, last_error, created_at, played_at" as never).eq("school_id" as never, school as never).gte("created_at" as never, `${day}T00:00:00+03:00` as never).order("created_at" as never);
  if (error) throw error;
  return (data ?? []) as unknown as CallRow[];
}
/** سحب النداء التالي من الطابور (call_next). */
export const callNext = (school: string) => rpc<CallRow[] | null>("call_next", { _school: school });
/** نتيجة نداء: played/failed/repeat/skip (call_result). */
export const callResult = (id: string, action: "played" | "failed" | "repeat" | "skip", error: string | null = null) => rpc<unknown>("call_result", { _id: id, _action: action, _error: error });
