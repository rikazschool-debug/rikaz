import { COLORS } from "./tokens";
import { S } from "./student";

/** الوضع الفاتح = القيم الحالية بلا أي تغيير. الداكن مشتق من الزمردي (#0F5145) بنفس التدرج الهرمي. */
export type Scheme = "light" | "dark";
export type ColorSet = { [K in keyof typeof COLORS]: string };
export type StudentSet = { [K in keyof typeof S]: string };

export const LIGHT_C: ColorSet = { ...COLORS };
export const LIGHT_S: StudentSet = { ...S };

export const DARK_C: ColorSet = {
  ...COLORS,
  primary: "#1B8570", primaryPressed: "#16705F", primaryTint: "#16342D", primaryForeground: "#FFFFFF",
  secondary: "#1A2E28", secondaryForeground: "#E6F2EE",
  accent: "#F5A524", accentForeground: "#FDE7B8",
  background: "#0B1512", card: "#13241F", foreground: "#E6F2EE", muted: "#1A2E28", mutedForeground: "#A3BAB3",
  border: "#27443D", inputBg: "#0F1D19",
  destructive: "#FB7185", destructiveTint: "#3A1920", success: "#4ADE9A", successTint: "#143528",
  warning: "#F5A524", warningForeground: "#FCD9A0", warningTint: "#3A2B10",
  overlay: "rgba(0, 0, 0, 0.6)", onPrimaryMuted: "rgba(255,255,255,0.78)", onPrimarySubtle: "rgba(255,255,255,0.08)",
};

export const DARK_S: StudentSet = {
  ...S,
  primary: "#1B8570", primaryPressed: "#16705F", onPrimary: "#FFFFFF", onPrimaryMuted: "rgba(255,255,255,0.78)", onPrimarySubtle: "rgba(255,255,255,0.08)",
  secondary: "#3CC4AA", mint: "#16342D", mintStrong: "#1F4A40",
  amber: "#F5A524", amberWash: "#3A2B10", amberText: "#F7C26B",
  canvas: "#0B1512", surface: "#13241F", well: "#1A2E28", ink: "#E6F2EE", text2: "#A3BAB3", muted: "#7C938C", tabOff: "#8CA39C",
  border: "#27443D", hairline: "#1D332D", danger: "#FB7185", dangerWash: "#3A1920", dangerBorder: "#5A2430",
  blueWash: "#152A4A", blue: "#7BA7FF",
};

/** ألوان مساعدة للشريط العلوي والبطاقات التي كانت مكتوبة حرفيًا (نصوص الزمردي الداكن وأسطح بيضاء). */
export type Extras = { barSurface: string; barInactive: string; title: string; subtitle: string; glass: string; hairlineSoft: string; fillText: string; link: string; chipOff: string; bubbleMine: string; bubbleMineText: string; bubbleOther: string; bubbleOtherText: string };
export const LIGHT_X: Extras = { barSurface: "#FFFFFF", barInactive: "#7C908A", title: "#0F2A25", subtitle: "#6B7F79", glass: "#FFFFFF", hairlineSoft: "#E6EFEA", fillText: "#FFFFFF", link: "#0F5145", chipOff: "#5B6F69", bubbleMine: "#0F5145", bubbleMineText: "#FFFFFF", bubbleOther: "#FFFFFF", bubbleOtherText: "#0F2A25" };
export const DARK_X: Extras = { barSurface: "#13241F", barInactive: "#8CA39C", title: "#E6F2EE", subtitle: "#9DB4AD", glass: "#13241F", hairlineSoft: "#1D332D", fillText: "#FFFFFF", link: "#3CC4AA", chipOff: "#9DB4AD", bubbleMine: "#1F8A76", bubbleMineText: "#FFFFFF", bubbleOther: "#1A2E28", bubbleOtherText: "#E6F2EE" };

const lighten = (hex: string, k: number) => {
  const n = parseInt(hex.slice(1), 16);
  const f = (v: number) => Math.round(v + (255 - v) * k).toString(16).padStart(2, "0");
  return `#${f((n >> 16) & 255)}${f((n >> 8) & 255)}${f(n & 255)}`;
};
/** زوج (خلفية، لون) لألوان الفئات: الفاتح كما هو، والداكن شفافية خفيفة من لون الفئة فوق السطح مع تفتيح اللون. */
export const tintPair = (dark: boolean, bg: string, fg: string): { bg: string; fg: string } =>
  dark ? { bg: `${fg}2E`, fg: lighten(fg, 0.4) } : { bg, fg };
