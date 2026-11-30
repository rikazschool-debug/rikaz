import type { Theme } from "./ThemeProvider";

const rgb = (h: string) => { const n = parseInt(h.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
const full = (h: string) => (h.length === 4 ? "#" + [...h.slice(1)].map((c) => c + c).join("") : h);
const hex = (a: number[]) => "#" + a.map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, "0")).join("");
const mix = (base: string, top: string, k: number) => { const b = rgb(full(base)), t = rgb(full(top)); return hex(b.map((v, i) => v + (t[i]! - v) * k)); };
const lum = (h: string) => { const [r, g, b] = rgb(full(h)); return (0.299 * r + 0.587 * g + 0.114 * b) / 255; };

/** لون ثابت كُتب حرفيًا: في الفاتح كما هو تمامًا، وفي الداكن مشتق (خلفية: مزج خفيف فوق سطح الداكن، نص: تفتيح، خط: مزج فوق حدود الداكن). */
export function dk(th: Theme, color: string, role: "bg" | "fg" | "line"): string {
  if (!th.isDark) return color;
  if (role === "bg") return mix("#13241F", full(color), lum(color) > 0.85 ? 0.1 : 0.22);
  if (role === "line") return mix("#27443D", full(color), 0.25);
  return lum(color) < 0.6 ? mix(full(color), "#FFFFFF", 0.45) : color;
}
