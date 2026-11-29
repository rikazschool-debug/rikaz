/** تسميات القبول والتسجيل (نفس components/admissions/shared.ts في الويب). */
export const STATUS: Record<string, string> = {
  new: "جديد", received: "تم الاستلام", following: "جارٍ المتابعة", incomplete: "غير مكتمل/بانتظار بيانات", evaluating: "قيد التقييم",
  waitlist: "قائمة انتظار", accepted: "مقبول", rejected: "غير مقبول", withdrawn: "منسحب", closed: "مغلق",
};
export const CHANNEL: Record<string, string> = { call: "اتصال", whatsapp: "واتساب", sms: "رسالة نصية", email: "بريد", visit: "زيارة", other: "أخرى" };
export const OUTCOME: Record<string, string> = { reached: "تم التواصل", no_answer: "لم يرد", wrong_number: "رقم غير صحيح", callback: "طلب معاودة الاتصال", other: "أخرى" };
export const ACTION: Record<string, string> = { create: "إنشاء الطلب", status: "تغيير الحالة", contact: "تواصل", note: "ملاحظة داخلية", follow: "موعد متابعة", decide: "قرار", reopen: "إعادة فتح", assign: "إسناد", transfer: "تحويل فرع", edit: "تعديل بيانات", link: "ربط بسجل طالب", unlink: "فك الربط" };
