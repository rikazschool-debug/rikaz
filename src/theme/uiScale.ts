import { StyleSheet, type StyleProp, type TextStyle } from "react-native";

/**
 * مقياس واجهة موحّد: الأحجام في التصميم المعتمد كبيرة على الجهاز الفعلي، فنصغّر النص والمسافات
 * من نقطة واحدة بدل تعديل كل شاشة. الأرقام هنا هي المرجع الوحيد.
 */
export const TEXT_SCALE = 0.80; // حجم الخط وارتفاع السطر
export const SPACE_SCALE = 0.86; // الحشو (padding) والهوامش (margin) والفجوات (gap)
/** سقف تكبير النص بحسب إعداد خط الجهاز، حتى لا يضخّم الواجهة */
export const MAX_FONT_MULT = 1.1;
const MIN_FONT = 11;
/** تصغير إضافي للحشو العمودي الكبير (>= 10) وللحد الأدنى للارتفاع (>= 56) مع إبقاء 44 كحد أدنى للّمس. */
export const VPAD_EXTRA = 0.82;
export const MINH_SCALE = 0.8;
const VPAD_KEYS = new Set(["paddingVertical", "paddingTop", "paddingBottom"]);

const half = (n: number) => Math.round(n * 2) / 2;

/** يصغّر fontSize وlineHeight في نمط نص واحد (يفرد المصفوفات أولاً). */
export function scaleText(style: StyleProp<TextStyle>): TextStyle {
  const f = (StyleSheet.flatten(style) ?? {}) as TextStyle;
  const out: TextStyle = { ...f };
  if (typeof f.fontSize === "number") out.fontSize = Math.max(MIN_FONT, half(f.fontSize * TEXT_SCALE));
  if (typeof f.lineHeight === "number") out.lineHeight = half(f.lineHeight * TEXT_SCALE);
  if (typeof f.letterSpacing === "number") out.letterSpacing = f.letterSpacing * TEXT_SCALE;
  return out;
}

const SPACE_KEYS = new Set([
  "padding", "paddingTop", "paddingBottom", "paddingLeft", "paddingRight", "paddingHorizontal", "paddingVertical", "paddingStart", "paddingEnd",
  "margin", "marginTop", "marginBottom", "marginLeft", "marginRight", "marginHorizontal", "marginVertical", "marginStart", "marginEnd",
  "gap", "rowGap", "columnGap",
]);

let installed = false;
/** يلفّ StyleSheet.create ليصغّر الحشو والهوامش والفجوات في كل الأنماط المعرّفة بعده. يُستدعى مرة واحدة قبل أي شاشة. */
export function installSpacingScale(): void {
  if (installed) return;
  installed = true;
  const orig = StyleSheet.create.bind(StyleSheet);
  (StyleSheet as unknown as { create: (s: Record<string, unknown>) => unknown }).create = (styles) => {
    const next: Record<string, unknown> = {};
    for (const [name, st] of Object.entries(styles)) {
      if (st && typeof st === "object") {
        const o: Record<string, unknown> = { ...(st as Record<string, unknown>) };
        for (const k of Object.keys(o)) {
          const v = o[k];
          if (typeof v !== "number") continue;
          if (SPACE_KEYS.has(k)) o[k] = half(v * SPACE_SCALE * (VPAD_KEYS.has(k) && v >= 10 ? VPAD_EXTRA : 1));
          else if (k === "minHeight" && v >= 56 && v <= 170) o[k] = Math.max(44, half(v * MINH_SCALE));
        }
        next[name] = o;
      } else next[name] = st;
    }
    return orig(next as never);
  };
}
