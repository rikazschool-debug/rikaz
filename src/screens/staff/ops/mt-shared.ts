// Ops (ws/14): maintenance labels/constants — verbatim from web src/components/maintenance/shared.ts + requests.tsx.
import type { MtKind } from "../../../api/staff-ops";

export const KIND_LABEL: Record<MtKind, string> = { school: "صيانة المدارس", bus: "صيانة الباصات" };
export const MT_TITLES: Record<MtKind, { title: string; desc: string; eyebrow: string }> = {
  school: { title: "إدارة صيانة المباني", eyebrow: "إدارة صيانة المباني", desc: "طلبات صيانة مباني المدارس ومتابعتها حتى اعتماد الإنجاز؛ ما تراه محدد بصلاحياتك وفروعك." },
  bus: { title: "إدارة تشغيل وصيانة الباصات", eyebrow: "النقل المدرسي وصيانة المركبات", desc: "سجلات الباصات وحالة تشغيلها وطلبات صيانتها حتى الفحص والعودة للخدمة." },
};
export const STATUS: Record<string, string> = {
  new: "جديد", awaiting_assign: "بانتظار الإسناد", assigned: "مسند وبانتظار الاستلام", clarify: "مطلوب توضيح", scheduled: "زيارة مجدولة",
  in_progress: "قيد التنفيذ", waiting_parts: "بانتظار قطع أو جهة خارجية", awaiting_approval: "بانتظار تأكيد المتابعة", closed: "مغلق بإنجاز معتمد",
  returned: "معاد للاستكمال", cancelled: "ملغى بسبب",
};
export const STATUS_TONE: Record<string, "amber" | "primary" | "muted"> = {
  awaiting_assign: "amber", clarify: "amber", returned: "amber", awaiting_approval: "primary", closed: "primary", cancelled: "muted",
};
export const PRIORITY: Record<string, string> = { low: "منخفضة", normal: "عادية", high: "مرتفعة", urgent: "عاجلة" };
export const BUS_STATUS: Record<string, string> = { available: "متاح للخدمة", stopped: "متوقف للصيانة", inspection: "بانتظار فحص" };
export const BUS_TONE: Record<string, "mint" | "danger" | "amber"> = { available: "mint", stopped: "danger", inspection: "amber" };
export const EVENT: Record<string, string> = {
  create: "إنشاء الطلب", parts: "اقتراح بنود شراء", need: "إنشاء احتياج شراء مرتبط", auto_assign: "إسناد تلقائي", assign: "إسناد", reassign: "إعادة إسناد", claim: "استلام الطلب", accept: "استلام الطلب",
  decline: "اعتذار عن الإسناد", clarify: "طلب توضيح", clarified: "توضيح من مقدم الطلب", reply: "رد", note: "ملاحظة داخلية", schedule: "تحديد موعد الزيارة",
  reschedule: "إعادة جدولة", progress: "تحديث التقدم", waiting: "بانتظار قطع أو جهة خارجية", submit_completion: "طلب اعتماد الإنجاز", approve: "اعتماد الإنجاز وإغلاق",
  return: "إعادة للاستكمال", reopen: "قبول إعادة الفتح (دورة جديدة)", reopen_request: "طلب إعادة فتح", bus_received: "استلام الباص", reopen_reject: "رفض إعادة الفتح", cancel: "إلغاء", cost: "تحديث التكلفة التقديرية", file: "إرفاق ملف",
};
export const PLACE_TYPES = ["فصل", "مكتب", "دورة مياه", "معمل", "ممر", "ساحة", "مستودع", "أخرى"];
export const DOC: Record<string, string> = { valid: "ساري", soon: "قارب على الانتهاء", expired: "منتهٍ" };
/** سجلات القائمة: للمتابع فقط (FOLLOW_LOGS) أو للمدير/المنفذ (MGR_LOGS) — كما في الويب. */
export const FOLLOW_LOGS: [string, string, string][] = [["current", "الطلبات الحالية", "new,awaiting_assign,assigned,in_progress,scheduled,clarify,waiting_parts,returned,awaiting_approval"], ["review", "بانتظار تأكيدي", "awaiting_approval"], ["past", "الطلبات السابقة", "closed,cancelled"]];
export const MGR_LOGS: [string, string, string][] = [["", "كل الطلبات", ""], ["new", "الطلبات الجديدة", "new,awaiting_assign,assigned"], ["work", "قيد المعالجة", "in_progress,scheduled,clarify,waiting_parts,returned"], ["review", "بانتظار تأكيد المتابعة", "awaiting_approval"], ["done", "الطلبات المكتملة", "closed"]];
export const NEED_STATUS: Record<string, string> = { draft: "مسودة لدى المدير", awaiting_assignment: "بانتظار إسناد مسؤول المشتريات", in_progress: "قيد الشراء", closed: "مكتمل", closed_partial: "مغلق جزئيًا", cancelled: "ملغى" };
export const MT_PAGE = 25;
