// Ops (ws/14): Maqsam calls labels — verbatim from web support/calls.tsx.
import { t } from "../../../i18n";

/** خريطة عرض مترجمة عند الوصول (القيم مفاتيح mq.st.*). */
const tg = <T extends Record<string, string>>(m: T, prefix: string): T => {
  const o = {} as T;
  for (const k of Object.keys(m)) Object.defineProperty(o, k, { get: () => t(`${prefix}${k}`), enumerable: true });
  return o;
};

export const MQ_STATE: Record<string, string> = tg({
  initiated: "", in_progress: "", completed: "", busy: "", no_answer: "", canceled: "", failed: "",
  aborted: "", blocked: "", serviced: "", abandoned: "", dropped: "", out_of_hours: "",
}, "mq.st.");
/** نتائج المكالمة: قيم تُحفظ في الخادم كما هي (بيانات)، تبقى عربية مطابقة للويب. */
export const MQ_OUTCOMES = ["تم الحل في المكالمة", "يحتاج متابعة", "طلب معاودة الاتصال", "لم يُرد", "رقم خاطئ", "تحويل إلى قسم آخر"];
/** النتيجة تُحفظ عربية كما في الويب؛ الترجمة للعرض فقط. */
const MQ_OUTCOME_KEYS: Record<string, string> = { "تم الحل في المكالمة": "fix.mq.1", "يحتاج متابعة": "fix.mq.2", "طلب معاودة الاتصال": "fix.mq.3", "لم يُرد": "fix.mq.4", "رقم خاطئ": "fix.mq.5", "تحويل إلى قسم آخر": "fix.mq.6" };
export const mqOutcomeLabel = (s: string) => (MQ_OUTCOME_KEYS[s] ? t(MQ_OUTCOME_KEYS[s]) : s);
export const mqDur = (s: number) => `${Math.floor((s ?? 0) / 60)}:${String((s ?? 0) % 60).padStart(2, "0")}`;
export type MqFilters = { school: string; agent: string; dir: string; kind: string; from: string; to: string; q: string; review: boolean };
export const MQ_F0: MqFilters = { school: "", agent: "", dir: "", kind: "", from: "", to: "", q: "", review: false };
