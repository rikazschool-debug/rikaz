import { Alert } from "react-native";
import { DELETION_DAYS, SUPPORT_EMAIL, requestAccountDeletion } from "../api/accountDeletion";
import { t as tg } from "../i18n/pure";

/** يعرض تأكيدًا ثم يرسل طلب حذف الحساب إلى إدارة المدرسة. لا يرمي أبدًا. */
export function confirmAccountDeletion(schoolId: string | null | undefined): void {
  if (!schoolId) {
    Alert.alert(tg("del.title"), tg("del.noSchool", { email: SUPPORT_EMAIL }));
    return;
  }
  Alert.alert(
    tg("del.title"),
    tg("del.body", { days: DELETION_DAYS, email: SUPPORT_EMAIL }),
    [
      { text: tg("common.cancel"), style: "cancel" },
      {
        text: tg("del.send"),
        style: "destructive",
        onPress: () => {
          requestAccountDeletion(schoolId).then(
            () => Alert.alert(tg("del.sentTitle"), tg("del.sent")),
            () => Alert.alert(tg("del.failTitle"), tg("del.fail")),
          );
        },
      },
    ],
  );
}
