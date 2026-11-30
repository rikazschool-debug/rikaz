import { useMemo } from "react";
import { useTheme, type Theme } from "./ThemeProvider";
import { dk } from "./dk";
import type { StudentSet } from "./palettes";

/**
 * ألوان شاشات الإدارة والقبول والحضور والتعاون (WP12) التي كانت مكتوبة حرفيًا.
 * الفاتح = القيم الحرفية السابقة بلا أي تغيير. الداكن مشتق من لوحة الداكن في palettes.ts.
 */
export type P12 = {
  green: string; greenFill: string; surface: string; onFill: string; muted: string; ink: string; chipText: string;
  border: string; borderTile: string; borderStrong: string; chipBg: string; chipOn: string; softBg: string; pickOn: string;
  danger: string; dangerWash: string; amberText: string; amberWash: string; icon: string; iconSoft: string; placeholder: string; backdrop: string;
};
const LIGHT_P: P12 = {
  green: "#0F5145", greenFill: "#0F5145", surface: "#FFFFFF", onFill: "#FFFFFF", muted: "#6B7F79", ink: "#0F2A25", chipText: "#34544C",
  border: "#E3EFE9", borderTile: "#D6ECE3", borderStrong: "#9DBBB1", chipBg: "#E8F3EE", chipOn: "#E6F3EE", softBg: "#F3F9F6", pickOn: "#DDF1EB",
  danger: "#C0392B", dangerWash: "#FCEAE8", amberText: "#B45309", amberWash: "#FFF4E0", icon: "#4E6760", iconSoft: "#7C908A", placeholder: "#8A9697", backdrop: "rgba(15,42,37,0.45)",
};
const ROLE: Record<keyof P12, "bg" | "fg" | "line"> = {
  green: "fg", greenFill: "bg", surface: "bg", onFill: "fg", muted: "fg", ink: "fg", chipText: "fg",
  border: "line", borderTile: "line", borderStrong: "line", chipBg: "bg", chipOn: "bg", softBg: "bg", pickOn: "bg",
  danger: "fg", dangerWash: "bg", amberText: "fg", amberWash: "bg", icon: "fg", iconSoft: "fg", placeholder: "fg", backdrop: "bg",
};
/** الداكن: رموز اللوحة حيث يوجد رمز مطابق، وغيرها عبر dk() المشتق من اللون الحرفي. */
function darkP(th: Theme): P12 {
  const o = {} as P12;
  for (const k of Object.keys(LIGHT_P) as (keyof P12)[]) o[k] = dk(th, LIGHT_P[k], ROLE[k]);
  o.surface = th.s.surface; o.ink = th.x.title; o.muted = th.x.subtitle; o.green = th.x.link; o.greenFill = th.s.primary;
  o.onFill = th.s.onPrimary; o.chipText = th.x.chipOff; o.border = th.s.border; o.backdrop = th.c.overlay;
  return o;
}
export type Pal = { T: StudentSet; P: P12; isDark: boolean };
/** T = لوحة الطالب/المعلم الحالية (useTheme().s)، P = ألوان WP12. */
export function usePal(): Pal {
  const th = useTheme();
  return useMemo(() => ({ T: th.s, P: th.isDark ? darkP(th) : LIGHT_P, isDark: th.isDark }), [th]);
}
