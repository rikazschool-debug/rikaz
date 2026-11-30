// Ops (ws/14): support labels/constants — verbatim from web support.tsx / ticket-model.ts / roles.ts / handling.tsx.
import { ROLE_LABELS, type Role } from "../../../api/types";

import { translate as tx } from "../../../i18n/core";
export const SP_STATUS: Record<string, string> = {
  get new() { return tx("ops8.60"); }, get in_progress() { return tx("ops8.61"); }, get waiting_requester() { return tx("ops8.62"); }, get waiting_internal() { return tx("ops8.63"); },
  get resolved() { return tx("ops8.64"); }, get closed() { return tx("ops8.65"); }, get cancelled() { return tx("ops8.66"); },
};
export const SP_PRIO: Record<string, string> = { get low() { return tx("ops8.19"); }, get normal() { return tx("ops8.20"); }, get high() { return tx("ops8.67"); }, get urgent() { return tx("ops8.22"); } };
export const SP_TONE: Record<string, "muted" | "amber" | "mint" | "danger"> = { new: "amber", in_progress: "mint", waiting_requester: "amber", waiting_internal: "amber", resolved: "mint", closed: "muted", cancelled: "muted" };
export const SP_ACT: Record<string, string> = {
  get created() { return tx("ops8.68"); }, get reply() { return tx("ops8.36"); }, get reply_edited() { return tx("ops8.69"); }, get claim() { return tx("ops8.70"); }, get in_progress() { return tx("ops8.61"); }, get waiting_requester() { return tx("ops8.71"); },
  get waiting_internal() { return tx("ops8.63"); }, get priority() { return tx("ops8.72"); }, get category() { return tx("ops8.73"); }, get resolve() { return tx("ops8.74"); }, get confirm() { return tx("ops8.75"); }, get close() { return tx("ops8.76"); },
  get reopen() { return tx("ops8.77"); }, get cancel() { return tx("ops8.48"); }, get file_added() { return tx("ops8.50"); },
  get assign() { return tx("ops8.78"); }, get department() { return tx("ops8.79"); }, get transfer() { return tx("ops8.80"); }, get escalated() { return tx("ops8.81"); }, get note_private() { return tx("ops8.82"); }, get note_team() { return tx("ops8.83"); },
  get info_requested() { return tx("ops8.84"); }, get info_answered() { return tx("ops8.85"); }, get info_cancelled() { return tx("ops8.86"); }, get follower_added() { return tx("ops8.87"); }, get follower_removed() { return tx("ops8.88"); }, get sla_breach() { return tx("ops8.89"); },
};
export const DEFAULT_SLA: Record<string, { response: number; resolve: number }> = { urgent: { response: 2, resolve: 8 }, high: { response: 4, resolve: 24 }, normal: { response: 8, resolve: 40 }, low: { response: 24, resolve: 80 } };
export const spDays = (): string[] => [tx("ops8.d0"), tx("ops8.d1"), tx("ops8.d2"), tx("ops8.d3"), tx("ops8.d4"), tx("ops8.d5"), tx("ops8.d6")];
export const SP_PAGE = 20;
export type SupportTab = "summary" | "mine" | "assigned" | "following" | "info" | "manage" | "whatsapp" | "reports";
export const SP_TAB_LABEL: Record<SupportTab, string> = { get summary() { return tx("ops8.90"); }, get mine() { return tx("ops8.91"); }, get assigned() { return tx("ops8.92"); }, get following() { return tx("ops8.93"); }, get info() { return tx("ops8.94"); }, get manage() { return tx("ops8.95"); }, get whatsapp() { return tx("ops8.96"); }, get reports() { return tx("ops8.97"); } };/** supportTabs من الويب (src/lib/roles.ts) — نفس المنطق. */
/** supportTabs من الويب (src/lib/roles.ts) — نفس المنطق. */
export function supportTabs(role: Role, canView = role === "org_owner" || role === "principal"): SupportTab[] {
  if (role === "platform_admin") return ["manage", "reports"];
  const staff = !["student", "guardian"].includes(role);
  if (!staff) return ["mine", "info"];
  if (canView) return ["summary", "manage", "assigned", "following", "mine", "info", "reports"];
  return ["mine", "assigned", "following", "info"];
}
export const spIsOverdue = (t: Record<string, any>): boolean => // eslint-disable-line @typescript-eslint/no-explicit-any
  !["resolved", "closed", "cancelled", "waiting_requester"].includes(t.status) &&
  ((!t.first_response_at && t.response_due && new Date(t.response_due) < new Date()) || (t.resolve_due && new Date(t.resolve_due) < new Date()));
export const spRoleLabel = (r: string | null | undefined) => (r ? ROLE_LABELS[r as Role] ?? r : "");
export const INFO_STATUS: Record<string, string> = { get open() { return tx("ops8.98"); }, get answered() { return tx("ops8.99"); }, get cancelled() { return tx("ops8.100"); } };

// ---- تصنيفات التواصل (ticket-model.ts) ----
export const SUPPORT_TOPICS = [
  { id: "academic", get name() { return tx("ops8.101"); }, children: ["الاستفسار عن مستوى الطالب الأكاديمي أو السلوكي", "طلب مقابلة مع المعلم/المرشد", "السؤال عن الواجبات أو المشاريع", "الاعتراض على درجة أو تقييم", "طلب حصص تقوية أو متابعة خاصة"] },
  { id: "attendance", get name() { return tx("ops8.107"); }, children: ["الاستفسار عن تأخر أو غياب الطالب", "طلب خروج مبكر", "إشعار بغياب (ظرف صحي/عائلي)", "الاستفسار عن سياسة الغياب والتأخير"] },
  { id: "finance", get name() { return tx("ops8.112"); }, children: ["الاستفسار عن الرسوم ومواعيد السداد", "طلب تقسيط أو تأجيل الدفع", "الاستفسار عن خصومات أو منح", "شكوى بخصوص فاتورة"] },
  { id: "transport", get name() { return tx("ops8.117"); }, children: ["السؤال عن أوقات وخطوط الحافلة", "الإبلاغ عن تأخير أو مشكلة بالسائق", "طلب تغيير مكان النزول/الركوب"] },
  { id: "activities", get name() { return tx("ops8.121"); }, children: ["الاستفسار عن الأنشطة اللاصفية", "السؤال عن الرحلات المدرسية", "طلب مشاركة الطالب في نشاط", "طلب إعفاء الطالب من نشاط"] },
  { id: "health", get name() { return tx("ops8.126"); }, children: ["الإبلاغ عن حالة صحية للطالب", "طلب إذن لإعطاء دواء", "الاستفسار عن الإسعافات أو التأمين", "الإبلاغ عن إصابة أو حادث"] },
  { id: "administrative", get name() { return tx("ops8.131"); }, children: ["طلب شهادة أو تعريف رسمي", "الاستفسار عن النقل أو التحويل", "طلب تسجيل/قبول لأشقاء", "تحديث بيانات ولي الأمر أو الطالب"] },
  { id: "complaints", get name() { return tx("ops8.136"); }, children: ["شكوى من معلم أو إداري", "شكوى من تعامل الطلاب الآخرين (تنمر، مضايقة)", "ملاحظات عامة عن بيئة المدرسة أو الخدمات"] },
] as const;
export type TicketContact = { contact_name: string; contact_phone: string; topic: string; subtopic: string };
export const EMPTY_CONTACT: TicketContact = { contact_name: "", contact_phone: "", topic: "", subtopic: "" };
/** قيم التصنيف الفرعي تُحفظ عربية كما في الويب؛ الترجمة للعرض فقط. */
const SUB_KEYS: Record<string, string> = {"الاستفسار عن مستوى الطالب الأكاديمي أو السلوكي": "ops8.102", "طلب مقابلة مع المعلم/المرشد": "ops8.103", "السؤال عن الواجبات أو المشاريع": "ops8.104", "الاعتراض على درجة أو تقييم": "ops8.105", "طلب حصص تقوية أو متابعة خاصة": "ops8.106", "الاستفسار عن تأخر أو غياب الطالب": "ops8.108", "طلب خروج مبكر": "ops8.109", "إشعار بغياب (ظرف صحي/عائلي)": "ops8.110", "الاستفسار عن سياسة الغياب والتأخير": "ops8.111", "الاستفسار عن الرسوم ومواعيد السداد": "ops8.113", "طلب تقسيط أو تأجيل الدفع": "ops8.114", "الاستفسار عن خصومات أو منح": "ops8.115", "شكوى بخصوص فاتورة": "ops8.116", "السؤال عن أوقات وخطوط الحافلة": "ops8.118", "الإبلاغ عن تأخير أو مشكلة بالسائق": "ops8.119", "طلب تغيير مكان النزول/الركوب": "ops8.120", "الاستفسار عن الأنشطة اللاصفية": "ops8.122", "السؤال عن الرحلات المدرسية": "ops8.123", "طلب مشاركة الطالب في نشاط": "ops8.124", "طلب إعفاء الطالب من نشاط": "ops8.125", "الإبلاغ عن حالة صحية للطالب": "ops8.127", "طلب إذن لإعطاء دواء": "ops8.128", "الاستفسار عن الإسعافات أو التأمين": "ops8.129", "الإبلاغ عن إصابة أو حادث": "ops8.130", "طلب شهادة أو تعريف رسمي": "ops8.132", "الاستفسار عن النقل أو التحويل": "ops8.133", "طلب تسجيل/قبول لأشقاء": "ops8.134", "تحديث بيانات ولي الأمر أو الطالب": "ops8.135", "شكوى من معلم أو إداري": "ops8.137", "شكوى من تعامل الطلاب الآخرين (تنمر، مضايقة)": "ops8.138", "ملاحظات عامة عن بيئة المدرسة أو الخدمات": "ops8.139"};
export const subLabel = (s: string) => (SUB_KEYS[s] ? tx(SUB_KEYS[s]) : s);
export const topicName = (id: string) => SUPPORT_TOPICS.find((t) => t.id === id)?.name ?? id;/** مطابق contactSchema (zod) في الويب: يعيد رسالة الخطأ الأولى أو null. */
/** مطابق contactSchema (zod) في الويب: يعيد رسالة الخطأ الأولى أو null. */
export function contactError(v: TicketContact): string | null {
  if (v.contact_name.trim().length > 100) return tx("ops8.140");
  const phone = v.contact_phone.trim();
  if (phone && !/^\+?[0-9]{7,15}$/.test(phone)) return tx("ops8.141");
  const topic = SUPPORT_TOPICS.find((t) => t.id === v.topic);
  if (v.topic && !topic) return tx("ops8.142");
  if ((v.topic && !v.subtopic) || (v.subtopic && !topic?.children.some((c) => c === v.subtopic))) return tx("ops8.143");
  return null;
}
