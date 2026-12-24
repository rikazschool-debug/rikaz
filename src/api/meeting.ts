import { supabase } from "./client";
import "../i18n/dict";
import { translate as t } from "../i18n/core";
import { CONFIG } from "../config";
import { fetchWithTimeout, isTransientStatus, NET_TIMEOUT_MS, NET_TOKEN_TIMEOUT_MS, withRetry } from "../lib/net";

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
/** خطأ نداء الاجتماع؛ retryable يعني انقطاعًا عابرًا يستحق محاولة أخرى. */
export class LiveError extends Error {
  constructor(message: string, readonly retryable = false) {
    super(message);
  }
}

const LIVE_URL = () => `${CONFIG.supabaseUrl}/functions/v1/meeting-live`;
/** كل الطلبات تمر بدالة meeting-live: قاعدة البيانات تقرر الصلاحية بهوية المستخدم، والدالة تطبّق قواعد Agora (طرد/كتم) بعدها. */
async function callLive<T>(body: Record<string, unknown>, timeoutMs: number = NET_TIMEOUT_MS.fn): Promise<T> {
  const { data } = await supabase.auth.getSession();
  const jwt = data.session?.access_token;
  if (!jwt) throw new LiveError(t("meeting.sessionExpired"));
  let res: Response;
  try {
    res = await fetchWithTimeout(LIVE_URL(), { method: "POST", headers: { "Content-Type": "application/json", Authorization: `Bearer ${jwt}`, apikey: CONFIG.supabaseKey }, body: JSON.stringify(body) }, timeoutMs);
  } catch {
    // انقطاع أو مهلة: عابر يستحق محاولة أخرى قبل إسقاط الاجتماع.
    throw new LiveError(t("meeting.network"), true);
  }
  const j = (await res.json().catch(() => ({}))) as T & { error?: string; message?: string };
  if (!res.ok) {
    const m = (j as { message?: string }).message ?? "";
    // أخطاء الخادم المؤقتة (5xx) تُعاد؛ رفض العضوية أو الجلسة قرار نهائي لا يُعاد.
    throw new LiveError(/[\u0600-\u06FF]/.test(m) ? m : t("meeting.failed"), isTransientStatus(res.status));
  }
  return j;
}

export const liveStart = (id: string) => callLive<{ ok: boolean }>({ id, op: "action", action: "start" });
export const liveLeave = (id: string) => callLive<{ ok: boolean }>({ id, op: "action", action: "leave" });
export const liveBeat = (id: string) => callLive<{ ok: boolean; reason?: string }>({ id, op: "beat" });
/** إجراءات المشارك على نفسه: hand | lower | ack_mic */
export const liveSelf = (id: string, action: "hand" | "lower" | "ack_mic") => callLive<{ ok: boolean }>({ id, op: "action", action });
/** إجراءات المضيف (منظم الاجتماع فقط؛ ترفضها قاعدة البيانات لغيره): mute | ask_unmute | remove | allow_back */
export const liveHost = (id: string, action: "mute" | "ask_unmute" | "remove" | "allow_back", user: string) => callLive<{ ok: boolean }>({ id, op: "action", action, user });
export const liveEnd = (id: string) => callLive<{ ok: boolean }>({ id, op: "action", action: "end" });

/** رمز Agora قصير العمر (10 دقائق): تجديده يعيد فحص العضوية والدعوة والحالة في قاعدة البيانات. */
export const fetchLiveToken = (id: string, kind: "join" | "renew") => callLive<LiveToken>({ id, kind }, NET_TOKEN_TIMEOUT_MS).then((tok) => {
  if (!tok.token) throw new LiveError(t("meeting.cannotJoin"));
  return tok;
});

/**
 * تجديد الرمز قبل انتهاء صلاحيته: ثلاث محاولات قصيرة بفاصل قصير،
 * ولا تُنهى المكالمة إلا بعد استنفادها. رفض العضوية أو انتهاء الجلسة لا يُعاد.
 */
export const fetchLiveTokenWithRetry = (id: string, kind: "join" | "renew", attempts = 3) =>
  withRetry(() => fetchLiveToken(id, kind), { attempts, delayMs: 800, retryable: (e) => e instanceof LiveError && e.retryable });
