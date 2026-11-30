import { useCallback, useSyncExternalStore } from "react";
import { I18nManager, Platform } from "react-native";
import * as SecureStore from "expo-secure-store";
import "./dict";
import { DEFAULT_LANG, getLang, isLang, isRtlLang, setLangMemory, subscribeLang, translate, type Lang, type Params } from "./core";

export * from "./core";
const KEY = "rikaz.lang";

/** يُنادى مرة عند الإقلاع قبل رسم الواجهة: يقرأ التفضيل المحفوظ ويضبط اتجاه التخطيط. */
export async function initLanguage(): Promise<Lang> {
  let l: Lang = DEFAULT_LANG;
  try { const v = await SecureStore.getItemAsync(KEY); if (isLang(v)) l = v; } catch { /* العربية افتراضيا */ }
  setLangMemory(l);
  applyDirection(l);
  return l;
}

/** يضبط RTL/LTR. يسري على الجهاز بعد إعادة تحميل التطبيق. يعيد true إذا تغيّر الاتجاه (يلزم إعادة التحميل). */
export function applyDirection(l: Lang): boolean {
  const rtl = isRtlLang(l);
  if (Platform.OS === "web") {
    if (typeof document !== "undefined") { document.documentElement.dir = rtl ? "rtl" : "ltr"; document.documentElement.lang = l; }
    return false;
  }
  try { I18nManager.allowRTL(rtl); I18nManager.forceRTL(rtl); } catch { /* لا شيء */ }
  return I18nManager.isRTL !== rtl;
}

/** يحفظ التفضيل ويغيّر اللغة. إن تغيّر الاتجاه يعيد تحميل التطبيق؛ وإن تعذّر يعيد "manual" ليطلب من المستخدم إعادة الفتح. */
export async function setLanguage(l: Lang): Promise<"done" | "reloaded" | "manual"> {
  try { await SecureStore.setItemAsync(KEY, l); } catch { /* يبقى في الذاكرة لهذه الجلسة */ }
  setLangMemory(l);
  const needsReload = applyDirection(l);
  if (!needsReload) return "done";
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const Updates = require("expo-updates") as { reloadAsync: () => Promise<void> };
    await Updates.reloadAsync();
    return "reloaded";
  } catch {
    return "manual";
  }
}

export function useLang(): Lang { return useSyncExternalStore(subscribeLang, getLang, getLang); }
/** const t = useT(); t("tabs.home"). يعيد الرسم عند تغيّر اللغة. */
export function useT() {
  const lang = useLang();
  return useCallback((key: string, params?: Params) => translate(key, params, lang), [lang]);
}
/** t بلا hook للاستعمال خارج المكوّنات (ثوابت داخل دوال، رسائل). لا يعيد الرسم وحده. */
export const t = (key: string, params?: Params) => translate(key, params);
