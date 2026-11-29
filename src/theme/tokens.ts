/**
 * نظام تصميم ركاز للجوال.
 * الألوان منقولة من src/styles.css في منصة ركاز (قيم oklch محوّلة إلى sRGB)،
 * والخط Cairo هو خط المنصة نفسه. المقاسات تتبع شبكة 4 نقاط،
 * وأهداف اللمس 48 نقطة على الأقل (Material: 48dp، Apple: 44pt).
 */

export const COLORS = {
  primary: "#0F5145", // الزمردي المعتمد (الهوية الجديدة)
  primaryPressed: "#0B4036",
  primaryTint: "#E8F5F1",
  primaryForeground: "#FFFFFF",

  secondary: "#F1F5F9",
  secondaryForeground: "#0F172A",

  accent: "#F59E0B",
  accentForeground: "#451A03",

  background: "#F8FAFC",
  card: "#FFFFFF",
  foreground: "#0F172A",
  muted: "#F1F5F9",
  mutedForeground: "#475569",
  border: "#E2E8F0",
  inputBg: "#F8FAFC",

  destructive: "#E11D48",
  destructiveTint: "#FFF1F2",
  success: "#258651", // --success
  successTint: "#E8F5EE",
  warning: "#F59E0B",
  warningForeground: "#78350F",
  warningTint: "#FEF3C7",

  overlay: "rgba(15, 23, 42, 0.45)",
  onPrimaryMuted: "rgba(255, 255, 255, 0.78)",
  onPrimarySubtle: "rgba(255, 255, 255, 0.14)",
};

/** شبكة 4 نقاط */
export const SPACING = {
  xxs: 2,
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
  xxxl: 32,
  huge: 40,
};

/** بطاقات 20 إلى 28 حسب الهوية الجديدة؛ عناصر الإدخال 12 */
export const RADIUS = {
  sm: 8,
  md: 12,
  lg: 20,
  xl: 28,
  full: 999,
};

/** خط Tajawal (خط الماكبسات المعتمد) بأوزان منفصلة، لأن أندرويد لا يختار الوزن من fontWeight للخطوط المخصصة. لا يوجد وزن 600 في Tajawal، لذا semibold يستخدم 700. */
export const FONTS = {
  regular: "Tajawal_400Regular",
  medium: "Tajawal_500Medium",
  semibold: "Tajawal_700Bold",
  bold: "Tajawal_700Bold",
  extrabold: "Tajawal_800ExtraBold",
} as const;

/** ألوان شاشة الدخول مرتبطة بلوحة ركاز نفسها حتى تبقى الشاشات متناسقة. */
export const LOGIN_COLORS = {
  background: COLORS.background,
  surface: COLORS.card,
  surfaceLow: COLORS.muted,
  surfaceContainer: COLORS.primaryTint,
  primary: COLORS.primary,
  primaryPressed: COLORS.primaryPressed,
  primaryContainer: COLORS.primary,
  primaryTint: COLORS.primaryTint,
  secondary: COLORS.primary,
  foreground: COLORS.foreground,
  mutedForeground: COLORS.mutedForeground,
  border: COLORS.border,
  inputBackground: COLORS.inputBg,
  destructive: COLORS.destructive,
  onPrimary: COLORS.primaryForeground,
} as const;

export type FontWeightName = keyof typeof FONTS;

/** سلّم الخطوط: الحجم وارتفاع السطر (Cairo يحتاج ارتفاع سطر واسعًا للحروف العربية) */
export const TYPE = {
  display: { fontSize: 28, lineHeight: 42, weight: "extrabold" as FontWeightName },
  title: { fontSize: 22, lineHeight: 34, weight: "bold" as FontWeightName },
  headline: { fontSize: 18, lineHeight: 28, weight: "bold" as FontWeightName },
  body: { fontSize: 16, lineHeight: 26, weight: "regular" as FontWeightName },
  bodyStrong: { fontSize: 16, lineHeight: 26, weight: "semibold" as FontWeightName },
  label: { fontSize: 14, lineHeight: 22, weight: "semibold" as FontWeightName },
  caption: { fontSize: 13, lineHeight: 20, weight: "regular" as FontWeightName },
  micro: { fontSize: 12, lineHeight: 18, weight: "medium" as FontWeightName },
};

export type TypeVariant = keyof typeof TYPE;

/** أقصى تكبير للنص حتى لا تنكسر العناوين والأزرار مع إعدادات الخط الكبير */
export const FONT_SCALE = { body: 1.6, heading: 1.35, control: 1.3 };

export const TOUCH = {
  min: 48,
  hitSlop: { top: 8, bottom: 8, left: 8, right: 8 },
};

export const SHADOWS = {
  card: {
    shadowColor: "#0F172A",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 2,
  },
  raised: {
    shadowColor: "#0F172A",
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.1,
    shadowRadius: 20,
    elevation: 6,
  },
};
