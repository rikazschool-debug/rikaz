// Ops (ws/14): WhatsApp inbox shared labels — verbatim from web support/whatsapp.tsx + whatsapp-actions.tsx + whatsapp-transfer.tsx.
/** تنسيق وقت واتساب الموحد (wa-time.ts في الويب): ميلادي، آسيا/الرياض، بلا «Invalid Date». */
export const waWhen = (t?: string | null): string => {
  if (!t) return "";
  const d = new Date(t);
  if (Number.isNaN(d.getTime()) || d.getFullYear() > 2100) return "—";
  return d.toLocaleString("ar-SA-u-ca-gregory-nu-latn", { dateStyle: "short", timeStyle: "short", timeZone: "Asia/Riyadh" });
};
export const WA_ST: Record<string, string> = { sending: "يُرسل…", accepted: "قبِله WATI", sent: "أُرسلت", delivered: "وصلت", read: "قُرئت", replied: "رُدّ عليها", failed: "فشلت", unknown: "غير مؤكدة", received: "" };
export const WA_KIND: Record<string, string> = { image: "صورة", document: "ملف", video: "فيديو", audio: "صوت", voice: "رسالة صوتية", sticker: "ملصق" };
export const WA_ACT_ST: Record<string, string> = { pending: "قيد التنفيذ", accepted: "قبِله WATI", failed: "فشل", unknown: "غير مؤكد" };
export const WA_TR_ST: Record<string, string> = { done: "تم في WATI", failed: "فشل", unknown: "بانتظار التأكد", pending: "قيد التنفيذ" };
