import { openNotificationLink } from "./inAppLink";
import { Platform } from "react-native";
import * as Device from "expo-device";
import * as Notifications from "expo-notifications";
import * as SecureStore from "expo-secure-store";
import Constants from "expo-constants";
import { Linking } from "react-native";
import { registerPushToken, unregisterPushToken } from "../api/push";
import { CONFIG } from "../config";
import { isExpoPushToken, notificationTarget } from "./pushRules";
import { t as tg } from "../i18n/pure";

const TOKEN_KEY = "rikaz.pushToken";
const CHANNEL_ID = "default";

let handlerSet = false;

/** يُظهر الإشعار والتطبيق مفتوح أيضًا. */
function ensureHandler() {
  if (handlerSet) return;
  handlerSet = true;
  Notifications.setNotificationHandler({
    handleNotification: async () => ({ shouldShowBanner: true, shouldShowList: true, shouldPlaySound: true, shouldSetBadge: false }),
  });
}

async function ensureChannel() {
  if (Platform.OS !== "android") return;
  await Notifications.setNotificationChannelAsync(CHANNEL_ID, {
    name: tg("common.notifications"),
    importance: Notifications.AndroidImportance.HIGH,
    vibrationPattern: [0, 250, 250, 250],
    lightColor: "#006560",
  });
}

function projectId(): string | null {
  const extra = Constants.expoConfig?.extra as { eas?: { projectId?: string } } | undefined;
  return extra?.eas?.projectId ?? Constants.easConfig?.projectId ?? null;
}

async function readStored(): Promise<string | null> {
  try {
    return await SecureStore.getItemAsync(TOKEN_KEY);
  } catch {
    return null;
  }
}

/**
 * يطلب الإذن ويسجّل رمز الجهاز على الخادم. لا يرمي أبدًا: الإشعارات الفورية ميزة إضافية
 * ولا يجوز أن تعطّل الدخول. يعيد true عند التسجيل الفعلي.
 */
export async function registerForPush(): Promise<boolean> {
  try {
    if (Platform.OS === "web" || !Device.isDevice) return false;
    ensureHandler();
    await ensureChannel();
    let { status } = await Notifications.getPermissionsAsync();
    if (status !== "granted") status = (await Notifications.requestPermissionsAsync()).status;
    if (status !== "granted") return false;
    const id = projectId();
    if (!id) return false;
    const { data } = await Notifications.getExpoPushTokenAsync({ projectId: id });
    if (!isExpoPushToken(data)) return false;
    const result = await registerPushToken(data, Platform.OS, Device.deviceName ?? Device.modelName ?? null);
    if (result !== "registered") return false;
    try {
      await SecureStore.setItemAsync(TOKEN_KEY, data);
    } catch {
      // التخزين اختياري
    }
    return true;
  } catch {
    return false;
  }
}

/** عند الخروج: يلغي تسجيل الرمز المحفوظ (قبل إنهاء الجلسة)، ولا يعطّل الخروج عند الفشل. */
export async function unregisterForPush(): Promise<void> {
  try {
    const token = await readStored();
    if (!token) return;
    await unregisterPushToken(token);
    await SecureStore.deleteItemAsync(TOKEN_KEY);
  } catch {
    // لا شيء
  }
}

/** الضغط على الإشعار يفتح رابطه (https أو مسار داخل المنصة فقط). يعيد دالة الإلغاء. */
export function listenForNotificationTaps(): () => void {
  if (Platform.OS === "web") return () => {};
  const sub = Notifications.addNotificationResponseReceivedListener((response) => {
    const data = response.notification.request.content.data as { link?: unknown } | undefined;
    openNotificationLink(data?.link);
  });
  return () => sub.remove();
}
