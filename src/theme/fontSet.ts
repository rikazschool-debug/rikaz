import { createContext, useContext } from "react";
import { FONTS } from "./tokens";

/** مجموعة الخطوط النشطة: Tajawal في كل الشاشات (خط الماكبسات المعتمد). أبقينا الاسم READEX حتى لا تتغير imports الشاشات. */
export type FontSet = Record<keyof typeof FONTS, string>;
export const READEX: FontSet = {
  regular: "Tajawal_400Regular",
  medium: "Tajawal_500Medium",
  semibold: "Tajawal_700Bold",
  bold: "Tajawal_700Bold",
  extrabold: "Tajawal_800ExtraBold",
};
export const FontSetContext = createContext<FontSet>(FONTS);
export const useFontSet = () => useContext(FontSetContext);
