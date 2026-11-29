// Ops (ws/14): Maqsam calls labels — verbatim from web support/calls.tsx.
export const MQ_STATE: Record<string, string> = {
  initiated: "بدأت", in_progress: "جارية", completed: "مكتملة", busy: "مشغول", no_answer: "لم يُرد", canceled: "ملغاة", failed: "فشلت",
  aborted: "قُطعت", blocked: "محظورة", serviced: "تم الرد", abandoned: "تركها المتصل", dropped: "انقطعت", out_of_hours: "خارج الدوام",
};
export const MQ_OUTCOMES = ["تم الحل في المكالمة", "يحتاج متابعة", "طلب معاودة الاتصال", "لم يُرد", "رقم خاطئ", "تحويل إلى قسم آخر"];
export const mqDur = (s: number) => `${Math.floor((s ?? 0) / 60)}:${String((s ?? 0) % 60).padStart(2, "0")}`;
export type MqFilters = { school: string; agent: string; dir: string; kind: string; from: string; to: string; q: string; review: boolean };
export const MQ_F0: MqFilters = { school: "", agent: "", dir: "", kind: "", from: "", to: "", q: "", review: false };
