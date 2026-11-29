import { PermissionsAndroid, Platform } from "react-native";
import * as SecureStore from "expo-secure-store";

const ASKED_KEY = "rikaz.permsAsked.v1";

/**
 * يطلب أذونات الإشعارات والميكروفون والكاميرا والموقع مباشرة (دون نافذة شرح) مرة واحدة بعد أول دخول.
 * لا يرمي أبدًا ولا يمنع استخدام التطبيق عند الرفض.
 */
export async function requestStartupPermissions(): Promise<void> {
  try {
    if (Platform.OS !== "android") return;
    if ((await SecureStore.getItemAsync(ASKED_KEY)) === "1") return;
    const P = PermissionsAndroid.PERMISSIONS;
    // الإشعارات تُطلب في registerForPush؛ نطلبها هنا أيضًا إن لم تكن ممنوحة
    const list = [P.POST_NOTIFICATIONS, P.RECORD_AUDIO, P.CAMERA, P.ACCESS_FINE_LOCATION].filter(Boolean);
    for (const p of list) {
      try {
        const has = await PermissionsAndroid.check(p);
        if (!has) await PermissionsAndroid.request(p);
      } catch {
        // نتابع مع الإذن التالي
      }
    }
    await SecureStore.setItemAsync(ASKED_KEY, "1");
  } catch {
    // اختياري
  }
}
