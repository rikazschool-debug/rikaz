import { Alert } from "react-native";
import { DELETION_DAYS, SUPPORT_EMAIL, requestAccountDeletion } from "../api/accountDeletion";

/** يعرض تأكيدًا ثم يرسل طلب حذف الحساب إلى إدارة المدرسة. لا يرمي أبدًا. */
export function confirmAccountDeletion(schoolId: string | null | undefined): void {
  if (!schoolId) {
    Alert.alert("طلب حذف الحساب", `تعذّر تحديد مدرستك. تواصل مع إدارة المدرسة أو راسلنا على ${SUPPORT_EMAIL} لطلب حذف حسابك.`);
    return;
  }
  Alert.alert(
    "طلب حذف الحساب",
    `سنرسل طلب حذف حسابك وبياناتك إلى إدارة المدرسة. تتم معالجة الطلب خلال ${DELETION_DAYS} يومًا، وقد نتواصل معك للتحقق من هويتك. للاستفسار: ${SUPPORT_EMAIL}. بعد التنفيذ لن تتمكن من الدخول.`,
    [
      { text: "إلغاء", style: "cancel" },
      {
        text: "إرسال الطلب",
        style: "destructive",
        onPress: () => {
          requestAccountDeletion(schoolId).then(
            () => Alert.alert("تم إرسال الطلب", "استلمت إدارة المدرسة طلبك وستعالجه في المدة المذكورة."),
            () => Alert.alert("تعذّر إرسال الطلب", "تحقق من الاتصال وحاول مرة أخرى."),
          );
        },
      },
    ],
  );
}
