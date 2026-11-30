// Ops (ws/14): support labels/constants — verbatim from web support.tsx / ticket-model.ts / roles.ts / handling.tsx.
import { ROLE_LABELS, type Role } from "../../../api/types";
import { t } from "../../../i18n";

/** خريطة عرض مترجمة عند الوصول (القيم مفاتيح sp.*). */
const tg = <T extends Record<string, string>>(m: T, prefix: string): T => {
  const o = {} as T;
  for (const k of Object.keys(m)) Object.defineProperty(o, k, { get: () => t(`${prefix}${k}`), enumerable: true });
  return o;
};

/** مصفوفة أيام مترجمة عند الوصول من مفتاح مفصول بفواصل. */
const arr7 = (key: string): string[] => {
  const a = new Array(7);
  for (let i = 0; i < 7; i++) Object.defineProperty(a, i, { get: () => t(key).split(",")[i], enumerable: true });
  return a as string[];
};

export const SP_STATUS: Record<string, string> = tg({new: "", in_progress: "", waiting_requester: "", waiting_internal: "", resolved: "", closed: "", cancelled: ""}, "sp.st.");
export const SP_PRIO: Record<string, string> = tg({ low: "", normal: "", high: "", urgent: "" }, "sp.prio.");
export const SP_TONE: Record<string, "muted" | "amber" | "mint" | "danger"> = { new: "amber", in_progress: "mint", waiting_requester: "amber", waiting_internal: "amber", resolved: "mint", closed: "muted", cancelled: "muted" };
export const SP_ACT: Record<string, string> = tg({created: "", reply: "", reply_edited: "", claim: "", in_progress: "", waiting_requester: "", waiting_internal: "", priority: "", category: "", resolve: "", confirm: "", close: "", reopen: "", cancel: "", file_added: "", assign: "", department: "", transfer: "", escalated: "", note_private: "", note_team: "", info_requested: "", info_answered: "", info_cancelled: "", follower_added: "", follower_removed: "", sla_breach: ""}, "sp.act.");
export const DEFAULT_SLA: Record<string, { response: number; resolve: number }> = { urgent: { response: 2, resolve: 8 }, high: { response: 4, resolve: 24 }, normal: { response: 8, resolve: 40 }, low: { response: 24, resolve: 80 } };
export const SP_DAYS: string[] = arr7("sp.days");
export const SP_PAGE = 20;
export type SupportTab = "summary" | "mine" | "assigned" | "following" | "info" | "manage" | "whatsapp" | "reports";
export const SP_TAB_LABEL: Record<SupportTab, string> = tg({ summary: "", mine: "", assigned: "", following: "", info: "", manage: "", whatsapp: "", reports: "" }, "sp.tab.");
/** supportTabs من الويب (src/lib/roles.ts) — نفس المنطق. */
export function supportTabs(role: Role, canView = role === "org_owner" || role === "principal"): SupportTab[] {
  if (role === "platform_admin") return ["manage", "reports"];
  const staff = !["student", "guardian"].includes(role);
  if (!staff) return ["mine", "info"];
  if (canView) return ["summary", "manage", "assigned", "following", "mine", "info", "reports"];
  return ["mine", "assigned", "following", "info"];
}
export const spIsOverdue = (tk: Record<string, any>): boolean => // eslint-disable-line @typescript-eslint/no-explicit-any
  !["resolved", "closed", "cancelled", "waiting_requester"].includes(tk.status) &&
  ((!tk.first_response_at && tk.response_due && new Date(tk.response_due) < new Date()) || (tk.resolve_due && new Date(tk.resolve_due) < new Date()));
export const spRoleLabel = (r: string | null | undefined) => (r ? ROLE_LABELS[r as Role] ?? r : "");
export const INFO_STATUS: Record<string, string> = tg({ open: "", answered: "", cancelled: "" }, "sp.info.");

// ---- تصنيفات التواصل (ticket-model.ts) ----
export const SUPPORT_TOPICS = [
  { id: "academic", name: "شؤون أكاديمية", children: ["الاستفسار عن مستوى الطالب الأكاديمي أو السلوكي", "طلب مقابلة مع المعلم/المرشد", "السؤال عن الواجبات أو المشاريع", "الاعتراض على درجة أو تقييم", "طلب حصص تقوية أو متابعة خاصة"] },
  { id: "attendance", name: "الحضور والانصراف", children: ["الاستفسار عن تأخر أو غياب الطالب", "طلب خروج مبكر", "إشعار بغياب (ظرف صحي/عائلي)", "الاستفسار عن سياسة الغياب والتأخير"] },
  { id: "finance", name: "المالية", children: ["الاستفسار عن الرسوم ومواعيد السداد", "طلب تقسيط أو تأجيل الدفع", "الاستفسار عن خصومات أو منح", "شكوى بخصوص فاتورة"] },
  { id: "transport", name: "النقل والمواصلات", children: ["السؤال عن أوقات وخطوط الحافلة", "الإبلاغ عن تأخير أو مشكلة بالسائق", "طلب تغيير مكان النزول/الركوب"] },
  { id: "activities", name: "الأنشطة", children: ["الاستفسار عن الأنشطة اللاصفية", "السؤال عن الرحلات المدرسية", "طلب مشاركة الطالب في نشاط", "طلب إعفاء الطالب من نشاط"] },
  { id: "health", name: "الصحة والسلامة", children: ["الإبلاغ عن حالة صحية للطالب", "طلب إذن لإعطاء دواء", "الاستفسار عن الإسعافات أو التأمين", "الإبلاغ عن إصابة أو حادث"] },
  { id: "administrative", name: "إجراءات رسمية وإدارية", children: ["طلب شهادة أو تعريف رسمي", "الاستفسار عن النقل أو التحويل", "طلب تسجيل/قبول لأشقاء", "تحديث بيانات ولي الأمر أو الطالب"] },
  { id: "complaints", name: "الشكاوى والملاحظات", children: ["شكوى من معلم أو إداري", "شكوى من تعامل الطلاب الآخرين (تنمر، مضايقة)", "ملاحظات عامة عن بيئة المدرسة أو الخدمات"] },
] as const;
export type TicketContact = { contact_name: string; contact_phone: string; topic: string; subtopic: string };
export const EMPTY_CONTACT: TicketContact = { contact_name: "", contact_phone: "", topic: "", subtopic: "" };
export const topicName = (id: string) => SUPPORT_TOPICS.find((tp) => tp.id === id)?.name ?? id;
/** مطابق contactSchema (zod) في الويب: يعيد رسالة الخطأ الأولى أو null. */
export function contactError(v: TicketContact): string | null {
  if (v.contact_name.trim().length > 100) return t("sp.errName");
  const phone = v.contact_phone.trim();
  if (phone && !/^\+?[0-9]{7,15}$/.test(phone)) return t("sp.errPhone");
  const topic = SUPPORT_TOPICS.find((tp) => tp.id === v.topic);
  if (v.topic && !topic) return t("sp.errTopic");
  if ((v.topic && !v.subtopic) || (v.subtopic && !topic?.children.some((c) => c === v.subtopic))) return t("sp.errSubtopic");
  return null;
}
