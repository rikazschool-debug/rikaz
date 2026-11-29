import { supabase } from "./client";

type Sch = { id: string; name: string };
type Kind = "school" | "bus";
export type MtMe = { enabled: boolean; owner?: boolean; caps?: Record<Kind, Record<"request" | "execute" | "follow" | "view" | "fleet", Sch[]>> };
export type PcMe = { enabled: boolean; is_owner?: boolean; caps?: Record<string, unknown> | null };
export type AdMe = { enabled: boolean; owner?: boolean; org_level?: boolean; caps?: Record<string, Sch[]> };
const call = async <T>(fn: string, args: Record<string, unknown>): Promise<T | null> => {
  const { data, error } = await supabase.rpc(fn as never, args as never);
  return error ? null : (data as unknown as T);
};
export const fetchMtMe = (org: string) => call<MtMe>("mt_me", { _org: org });
export const fetchPcMe = (org: string) => call<PcMe>("pc_me", { _org: org });
export const fetchAdMe = (org: string) => call<AdMe>("ad_me", { _org: org });
/** هل لديه سجل معلم في هذه المدرسة؟ (موظف التشغيل: عضوية teacher بلا سجل معلم) */
export async function hasTeacherRow(school: string, user: string): Promise<boolean> {
  const { count } = await supabase.from("teachers" as never).select("id" as never, { count: "exact", head: true } as never).eq("school_id" as never, school as never).eq("user_id" as never, user as never);
  return (count ?? 0) > 0;
}
