import { supabase } from "./client";
import { CONFIG } from "../config";

/**
 * الاجتماعات الافتراضية (صوت جماعي). الوصول والأدوار والإشراف تقررها قاعدة البيانات (دوال adm_live_*)،
 * وAgora تنقل الوسائط فقط. شهادة Agora تبقى على الخادم؛ التطبيق يطلب رمزًا قصير العمر من الدالة meeting-live.
 */
type Json = Record<string, unknown>;
const rpc = async <T>(name: string, args?: Json): Promise<T> => {
  const { data, error } = await supabase.rpc(name as never, (args ?? {}) as never);
  if (error) throw error;
  return data as unknown as T;
};

export type LivePerson = {
  user_id: string; full_name: string; school_name: string | null; is_host: boolean; rsvp: string | null; uid: number | null; present: boolean;
  hand_at: string | null; can_share: boolean; share_req_at: string | null; host_muted: boolean; mic_req_at: string | null; banned: boolean;
};
export type LiveRoster = {
  meeting: { id: string; title: string; live_status: string; status: string; screen_sharer: string | null; organizer: string; school_name: string };
  me: { role: "host" | "member"; user_id: string };
  people: LivePerson[];
};
export type LiveToken = { appId: string; channel: string; uid: number; token: string; ttl: number; host: boolean; publishAudio: boolean };

export const fetchRoster = (id: string) => rpc<LiveRoster>("adm_live_roster", { _id: id });
export const liveStart = (id: string) => rpc<unknown>("adm_live_start", { _id: id });
export const liveLeave = (id: string) => rpc<unknown>("adm_live_leave", { _id: id });
export const liveBeat = (id: string) => rpc<{ ok: boolean; reason?: string }>("adm_live_beat", { _id: id });
/** إجراءات المشارك على نفسه: hand | lower | ack_mic */
export const liveSelf = (id: string, action: "hand" | "lower" | "ack_mic") => rpc<unknown>("adm_live_self", { _id: id, _action: action });

export class LiveError extends Error {}

/** رمز Agora قصير العمر (10 دقائق): تجديده يعيد فحص العضوية والدعوة والحالة في قاعدة البيانات. */
export async function fetchLiveToken(id: string, kind: "join" | "renew"): Promise<LiveToken> {
  const { data } = await supabase.auth.getSession();
  const jwt = data.session?.access_token;
  if (!jwt) throw new LiveError("انتهت الجلسة. سجّل الدخول من جديد.");
  let res: Response;
  try {
    res = await fetch(`${CONFIG.supabaseUrl}/functions/v1/meeting-live`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${jwt}`, apikey: CONFIG.supabaseKey },
      body: JSON.stringify({ id, kind }),
    });
  } catch {
    throw new LiveError("تعذّر الاتصال بالخادم. تحقق من الإنترنت.");
  }
  const j = (await res.json().catch(() => ({}))) as Partial<LiveToken> & { error?: string; message?: string };
  if (!res.ok || !j.token) {
    const m = j.message ?? "";
    throw new LiveError(/[\u0600-\u06FF]/.test(m) ? m : "لا يمكنك الانضمام إلى هذا الاجتماع الآن.");
  }
  return j as LiveToken;
}
