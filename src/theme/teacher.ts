/**
 * نظام تصميم شاشات المعلم (النسخة المعتمدة v4): لوحة زمردية عميقة وكهرمانية دافئة على أسطح عاجية،
 * سلّم خطوط عربي واحد، زوايا 20–28، خطوات مسافات على شبكة 4 نقاط، وظلال خفيفة.
 * كل شاشة معلم تُبنى بعد الآن تقرأ من هنا بدل كتابة ألوان أو مقاسات حرفية.
 * T وTR وTSHADOW تبقى كما هي حتى لا تتغير الشاشات الحالية.
 */
import { useTheme } from "./ThemeProvider";

export { S as T, R as TR, SHADOW as TSHADOW } from "./student";

/** لوحة المعلم: الفاتح من الماكبس المعتمد، والداكن مشتق من الزمردي نفسه بنفس التدرج. */
export type TeacherPalette = {
  /** تدرّج الترويسة: من زمردي غامق إلى أفتح */
  headerFrom: string;
  headerTo: string;
  /** الزمردي الأساسي وأخواته */
  primary: string;
  primaryPressed: string;
  onPrimary: string;
  onPrimaryMuted: string;
  onPrimarySubtle: string;
  /** بطاقة الحصة الجارية */
  hero: string;
  heroPressed: string;
  /** الأسطح: الصفحة بلون التطبيق الفاتح (أخضر باهت)، والدفء للبطاقات فقط */
  canvas: string;
  surface: string;
  surfaceTint: string;
  warm: string;
  well: string;
  /** النصوص */
  ink: string;
  text2: string;
  muted: string;
  /** الخطوط والفواصل */
  border: string;
  hairline: string;
  dashed: string;
  /** النعناعي والمؤشر */
  mint: string;
  mintStrong: string;
  emerald: string;
  trackOff: string;
  /** الكهرماني */
  amber: string;
  amberWash: string;
  amberSoft: string;
  amberInk: string;
  amberStrong: string;
  /** التنبيه والفئات */
  danger: string;
  dangerWash: string;
  dangerInk: string;
  blue: string;
  blueWash: string;
  violet: string;
  violetWash: string;
};

export const TLIGHT: TeacherPalette = {
  headerFrom: "#0B4237",
  headerTo: "#177A63",
  primary: "#0F5145",
  primaryPressed: "#0B4036",
  onPrimary: "#FFFFFF",
  onPrimaryMuted: "rgba(255,255,255,0.80)",
  onPrimarySubtle: "rgba(255,255,255,0.16)",
  hero: "#0F5B49",
  heroPressed: "#0B4A3B",
  canvas: "#F3F9F6",
  surface: "#FFFFFF",
  surfaceTint: "#F2F9F6",
  warm: "#FAF8F1",
  well: "#EFF3F0",
  ink: "#101F1A",
  text2: "#5B6B65",
  muted: "#8A9A94",
  border: "#E7E2D6",
  hairline: "#EFEBE1",
  dashed: "#D8D1C1",
  mint: "#E2ECE9",
  mintStrong: "#CFE4DC",
  emerald: "#16795F",
  trackOff: "#E2EAE4",
  amber: "#F0A93B",
  amberWash: "#FCEFD9",
  amberSoft: "#F8E3BE",
  amberInk: "#9A6C14",
  amberStrong: "#7A5312",
  danger: "#D93A3A",
  dangerWash: "#FDE7E7",
  dangerInk: "#C02A2A",
  blue: "#2563EB",
  blueWash: "#E0ECFF",
  violet: "#6B2FD0",
  violetWash: "#EDE4FA",
};

export const TDARK: TeacherPalette = {
  headerFrom: "#0A2F28",
  headerTo: "#12564A",
  primary: "#1B8570",
  primaryPressed: "#16705F",
  onPrimary: "#FFFFFF",
  onPrimaryMuted: "rgba(255,255,255,0.78)",
  onPrimarySubtle: "rgba(255,255,255,0.10)",
  hero: "#17705C",
  heroPressed: "#12604F",
  canvas: "#0E1512",
  surface: "#16211D",
  surfaceTint: "#182722",
  warm: "#1A231F",
  well: "#1E2B26",
  ink: "#E8F1EC",
  text2: "#A9BDB5",
  muted: "#7E938B",
  border: "#2A3B34",
  hairline: "#22322C",
  dashed: "#33453D",
  mint: "#16342D",
  mintStrong: "#1F4A40",
  emerald: "#2FB795",
  trackOff: "#26352F",
  amber: "#F5A524",
  amberWash: "#3A2B10",
  amberSoft: "#4A3714",
  amberInk: "#F0C173",
  amberStrong: "#F7D79A",
  danger: "#FB7185",
  dangerWash: "#3A1920",
  dangerInk: "#FDA4AF",
  blue: "#7BA7FF",
  blueWash: "#152A4A",
  violet: "#B79CFF",
  violetWash: "#2A2145",
};

/** اللوحة النشطة حسب الوضع الليلي. */
export const useTeacherTokens = (): TeacherPalette => {
  const th = useTheme();
  return th.isDark ? TDARK : TLIGHT;
};

export type TeacherWeight = "regular" | "medium" | "semibold" | "bold" | "extrabold";

/** سلّم الخطوط العربي: الحجم وارتفاع السطر والوزن (Tajawal لا يختار الوزن من fontWeight). */
export const TTYPE = {
  greet: { size: 26, line: 40, weight: "extrabold" as TeacherWeight },
  greetSub: { size: 13, line: 20, weight: "medium" as TeacherWeight },
  h1: { size: 20, line: 30, weight: "bold" as TeacherWeight },
  h2: { size: 17, line: 26, weight: "bold" as TeacherWeight },
  card: { size: 16, line: 24, weight: "bold" as TeacherWeight },
  body: { size: 14, line: 22, weight: "medium" as TeacherWeight },
  label: { size: 14, line: 22, weight: "semibold" as TeacherWeight },
  caption: { size: 12, line: 18, weight: "regular" as TeacherWeight },
  micro: { size: 11, line: 16, weight: "medium" as TeacherWeight },
  numXL: { size: 34, line: 44, weight: "extrabold" as TeacherWeight },
  numMd: { size: 22, line: 30, weight: "extrabold" as TeacherWeight },
  time: { size: 19, line: 26, weight: "bold" as TeacherWeight },
  timeSm: { size: 15, line: 22, weight: "bold" as TeacherWeight },
} as const;

export type TeacherTypeName = keyof typeof TTYPE;

/** زوايا المعلم: البطاقات الكبيرة 28، بطاقات اليوم 24، البلاطات 20، الأزرار 16. */
export const TRADIUS = { card: 28, hero: 24, tile: 20, control: 16, chip: 999 } as const;

/** خطوات المسافات على شبكة 4 نقاط. */
export const TSPACE = { xxs: 2, xs: 4, sm: 8, md: 12, lg: 16, xl: 20, xxl: 24, xxxl: 32 } as const;

/** الظلال: بطاقة خفيفة، بطاقة الحصة الجارية أعمق، وشريط سفلي عائم. */
export const TELEVATION = {
  card: { shadowColor: "#0F2A24", shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.06, shadowRadius: 10, elevation: 2 },
  hero: { shadowColor: "#0B4237", shadowOffset: { width: 0, height: 12 }, shadowOpacity: 0.22, shadowRadius: 26, elevation: 8 },
  floating: { shadowColor: "#0F2A24", shadowOffset: { width: 0, height: 8 }, shadowOpacity: 0.12, shadowRadius: 20, elevation: 6 },
} as const;
