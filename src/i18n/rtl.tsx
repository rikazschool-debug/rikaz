import React from "react";
import { I18nManager } from "react-native";
import { ChevronLeft, ChevronRight, type LucideIcon } from "../lib/icons";
import { useLang } from "./index";
import { isRtlLang } from "./core";

/** اتجاه الواجهة الحالي. على الجهاز يتبع I18nManager (يسري بعد إعادة التحميل)، وعلى الويب يتبع اللغة. */
export const useIsRTL = (): boolean => { const l = useLang(); return typeof document !== "undefined" ? isRtlLang(l) : I18nManager.isRTL; };

/** أيقونات الاتجاه: ChevronLeft تعني "الأمام" في RTL. لا تنعكس الأيقونات تلقائيا في React Native، فاستعمل هذه. */
export const useDirIcons = (): { ChevronForward: LucideIcon; ChevronBack: LucideIcon } => {
  const rtl = useIsRTL();
  return rtl
    ? { ChevronForward: ChevronLeft, ChevronBack: ChevronRight }
    : { ChevronForward: ChevronRight, ChevronBack: ChevronLeft };
};
/** محاذاة النص "بداية السطر" الحالية: right في RTL وleft في LTR (بدل textAlign: "right" الثابت). */
export const useStartAlign = (): "right" | "left" => (useIsRTL() ? "right" : "left");
/** مكوّن جاهز: سهم "للأمام" (يمين في LTR، يسار في RTL). */
export const ChevronNext: React.FC<{ size?: number; color?: string }> = ({ size = 20, color }) => { const { ChevronForward: C } = useDirIcons(); return <C size={size} color={color} />; };
export const ChevronPrev: React.FC<{ size?: number; color?: string }> = ({ size = 20, color }) => { const { ChevronBack: C } = useDirIcons(); return <C size={size} color={color} />; };
