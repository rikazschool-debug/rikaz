/** قواعد نقية للإشعارات الفورية: بلا اعتماد على وحدات أصلية حتى يمكن اختبارها. */

/** يحوّل رابط الإشعار إلى عنوان قابل للفتح؛ يرفض أي مخطط غير https/http. */
export function notificationTarget(link: unknown, platformUrl: string): string | null {
  if (typeof link !== "string") return null;
  const value = link.trim();
  if (!value) return null;
  if (/^https?:\/\//i.test(value)) return value;
  if (value.startsWith("/") && !value.startsWith("//")) return `${platformUrl}${value}`;
  return null;
}

/** هل الخطأ يعني أن دالة الخادم غير منشورة بعد؟ (لا نعتبره عطلًا في التطبيق) */
export function isMissingRpc(error: unknown): boolean {
  if (!error || typeof error !== "object") return false;
  const e = error as { code?: unknown; message?: unknown };
  const code = typeof e.code === "string" ? e.code : "";
  const message = typeof e.message === "string" ? e.message : "";
  return code === "PGRST202" || code === "42883" || /could not find the function/i.test(message);
}

/** صيغة رمز Expo Push الصحيحة فقط تُرسل للخادم. */
export function isExpoPushToken(value: unknown): value is string {
  return typeof value === "string" && /^Expo(nent)?PushToken\[[^\]\s]+\]$/.test(value);
}
