import { BookOpen, Calculator, ChartNoAxesColumnIncreasing, FlaskConical, Globe, Layers, Languages, Palette, Star, type LucideIcon } from "lucide-react-native";

export type SubjectStyle = { icon: LucideIcon; bg: string; fg: string };

/** أيقونة ولون المادة كما في التصاميم؛ تُستنتج من اسم المادة فقط. */
export type SubjectVariant = "home" | "homework";

/** variant "home": شاشتا الرئيسية والجدول (30/31). "homework": الواجبات والفصول (38/39). */
export function subjectStyle(name: string, variant: SubjectVariant = "home"): SubjectStyle {
  const n = name || "";
  if (variant === "homework") {
    if (/إنجليز|انجليز|english/i.test(n)) return { icon: Globe, bg: "#FDE9D3", fg: "#C46A0A" };
    if (/عرب/.test(n)) return { icon: BookOpen, bg: "#EDE4FA", fg: "#6B2FD0" };
    if (/رياض|math/i.test(n)) return { icon: Calculator, bg: "#E7EEFD", fg: "#2B4FD8" };
    if (/علوم|فيزياء|كيمياء|أحياء|احياء/.test(n)) return { icon: FlaskConical, bg: "#E3F2E9", fg: "#0F7A5A" };
  }
  if (/عرب/.test(n)) return { icon: BookOpen, bg: "#FAF2E3", fg: "#D97E0F" };
  if (/إسلام|اسلام|دين|قرآن|قران/.test(n)) return { icon: Star, bg: "#DDF1EF", fg: "#0F8B7A" };
  if (/إنجليز|انجليز|english/i.test(n)) return { icon: Globe, bg: "#EDE4FA", fg: "#6B2FD0" };
  if (/رياض|math/i.test(n)) return { icon: ChartNoAxesColumnIncreasing, bg: "#E3F1EB", fg: "#1A594E" };
  if (/علوم|فيزياء|كيمياء|أحياء|احياء/.test(n)) return { icon: FlaskConical, bg: "#E6EEFD", fg: "#2248D4" };
  if (/اجتماع|تاريخ|جغراف/.test(n)) return { icon: Globe, bg: "#FBF1CC", fg: "#A16207" };
  if (/حاسب|رقمي|تقنية/.test(n)) return { icon: Layers, bg: "#FCE4F0", fg: "#BE185D" };
  if (/فن|تربية فنية/.test(n)) return { icon: Palette, bg: "#FCE4F0", fg: "#BE185D" };
  if (/لغة|فرنس/.test(n)) return { icon: Languages, bg: "#EDE4FA", fg: "#6B2FD0" };
  return { icon: BookOpen, bg: "#E0F1EB", fg: "#0F5145" };
}
