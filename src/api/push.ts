import { supabase } from "./client";
import { isMissingRpc } from "../lib/pushRules";

export type PushRegistration = "registered" | "unavailable";

/**
 * تسجيل رمز الجهاز عبر دالة الخادم register_push_token.
 * إن لم تُنشر الدالة على الخادم بعد يعود "unavailable" بدل رمي خطأ؛ أي خطأ آخر يُرمى.
 */
export async function registerPushToken(token: string, platform: string, deviceName: string | null): Promise<PushRegistration> {
  const { error } = await supabase.rpc("register_push_token" as never, { _token: token, _platform: platform, _device_name: deviceName } as never);
  if (!error) return "registered";
  if (isMissingRpc(error)) return "unavailable";
  throw error;
}

/** إلغاء تسجيل الرمز عند الخروج؛ نفس التسامح مع غياب الدالة. */
export async function unregisterPushToken(token: string): Promise<PushRegistration> {
  const { error } = await supabase.rpc("unregister_push_token" as never, { _token: token } as never);
  if (!error) return "registered";
  if (isMissingRpc(error)) return "unavailable";
  throw error;
}
