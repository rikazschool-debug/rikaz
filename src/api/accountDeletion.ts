import { supabase } from "./client";

/** بريد الدعم المعروض للمستخدم. غيّره من هنا فقط. */
export const SUPPORT_EMAIL = "info@rikazschool.com";

/** المدة المعلنة للمستخدم لمعالجة طلب حذف الحساب (يوم). */
export const DELETION_DAYS = 30;

/**
 * يرفع طلب حذف الحساب إلى إدارة المدرسة كتذكرة دعم عبر الدالة الموجودة support_create.
 * المفتاح اليومي يمنع تكرار الطلب عند الضغط المتكرر.
 */
export async function requestAccountDeletion(schoolId: string): Promise<void> {
  const day = new Date().toISOString().slice(0, 10);
  const { error } = await supabase.rpc(
    "support_create" as never,
    {
      _scope: "school",
      _school: schoolId,
      _title: "طلب حذف الحساب",
      _body: `أطلب حذف حسابي وبياناتي الشخصية من منصة ركاز. (طلب مرسل من التطبيق، مدة المعالجة المعلنة ${DELETION_DAYS} يومًا)`,
      _priority: "normal",
      _category: null,
      _student: null,
      _client_key: `delete-account:${day}`,
    } as never,
  );
  if (error) throw error;
}
