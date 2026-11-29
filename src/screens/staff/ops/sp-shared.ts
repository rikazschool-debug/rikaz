// Ops (ws/14): support labels/constants — verbatim from web support.tsx / ticket-model.ts / roles.ts / handling.tsx.
import { ROLE_LABELS, type Role } from "../../../api/types";

export const SP_STATUS: Record<string, string> = {
  new: "جديدة", in_progress: "قيد المعالجة", waiting_requester: "بانتظار مقدم الطلب", waiting_internal: "بانتظار جهة داخلية",
  resolved: "تم الحل", closed: "مغلقة", cancelled: "ملغاة",
};
export const SP_PRIO: Record<string, string> = { low: "منخفضة", normal: "عادية", high: "عالية", urgent: "عاجلة" };
export const SP_TONE: Record<string, "muted" | "amber" | "mint" | "danger"> = { new: "amber", in_progress: "mint", waiting_requester: "amber", waiting_internal: "amber", resolved: "mint", closed: "muted", cancelled: "muted" };
export const SP_ACT: Record<string, string> = {
  created: "أُنشئت التذكرة", reply: "رد", reply_edited: "تصحيح رد", claim: "استلام", in_progress: "قيد المعالجة", waiting_requester: "طلب معلومات من مقدم الطلب",
  waiting_internal: "بانتظار جهة داخلية", priority: "تغيير الأولوية", category: "تغيير التصنيف", resolve: "حل", confirm: "تأكيد الحل وإغلاق", close: "إغلاق",
  reopen: "إعادة فتح", cancel: "إلغاء", file_added: "إرفاق ملف",
  assign: "إسناد المعالجة", department: "تغيير القسم الموجّه إليه", transfer: "تحويل إلى فرع آخر", escalated: "تصعيد إلى دعم المنصة", note_private: "ملاحظة خاصة", note_team: "ملاحظة الفريق",
  info_requested: "طلب إفادة", info_answered: "وصول إفادة", info_cancelled: "إلغاء طلب إفادة", follower_added: "إضافة متابع", follower_removed: "إزالة متابع", sla_breach: "تنبيه تأخير",
};
export const DEFAULT_SLA: Record<string, { response: number; resolve: number }> = { urgent: { response: 2, resolve: 8 }, high: { response: 4, resolve: 24 }, normal: { response: 8, resolve: 40 }, low: { response: 24, resolve: 80 } };
export const SP_DAYS = ["الأحد", "الاثنين", "الثلاثاء", "الأربعاء", "الخميس", "الجمعة", "السبت"];
export const SP_PAGE = 20;
export type SupportTab = "summary" | "mine" | "assigned" | "following" | "info" | "manage" | "whatsapp" | "reports";
export const SP_TAB_LABEL: Record<SupportTab, string> = { summary: "الملخص", mine: "تذاكري", assigned: "المسندة إليّ", following: "أتابعها", info: "طلبات الإفادة", manage: "التذاكر", whatsapp: "واتساب", reports: "التقارير" };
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
export const INFO_STATUS: Record<string, string> = { open: "بانتظار الإفادة", answered: "تمت الإفادة", cancelled: "أُلغي" };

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
export const topicName = (id: string) => SUPPORT_TOPICS.find((t) => t.id === id)?.name ?? id;
/** مطابق contactSchema (zod) في الويب: يعيد رسالة الخطأ الأولى أو null. */
export function contactError(v: TicketContact): string | null {
  if (v.contact_name.trim().length > 100) return "اسم صاحب التواصل لا يتجاوز 100 حرف";
  const phone = v.contact_phone.trim();
  if (phone && !/^\+?[0-9]{7,15}$/.test(phone)) return "اكتب رقم هاتف صحيحًا من 7 إلى 15 رقمًا";
  const topic = SUPPORT_TOPICS.find((t) => t.id === v.topic);
  if (v.topic && !topic) return "تصنيف غير صالح";
  if ((v.topic && !v.subtopic) || (v.subtopic && !topic?.children.some((c) => c === v.subtopic))) return "اختر تصنيفًا فرعيًا تابعًا للتصنيف الرئيسي";
  return null;
}
