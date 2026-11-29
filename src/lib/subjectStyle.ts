import { BookOpen, Calculator, FlaskConical, Globe, Layers, Languages, Palette, Star, type LucideIcon } from "lucide-react-native";

export type SubjectStyle = { icon: LucideIcon; bg: string; fg: string };

/** أيقونة ولون المادة كما في التصاميم؛ تُستنتج من اسم المادة فقط. */
export function subjectStyle(name: string): SubjectStyle {
  const n = name || "";
  if (/عرب/.test(n)) return { icon: BookOpen, bg: "#EDE4FA", fg: "#6B2FD0" };
  if (/إسلام|اسلام|دين|قرآن|قران/.test(n)) return { icon: Star, bg: "#DDF1EF", fg: "#0F8B7A" };
  if (/إنجليز|انجليز|english/i.test(n)) return { icon: Globe, bg: "#EDE4FA", fg: "#6B2FD0" };
  if (/رياض|math/i.test(n)) return { icon: Calculator, bg: "#E7EEFD", fg: "#2B4FD8" };
  if (/علوم|فيزياء|كيمياء|أحياء|احياء/.test(n)) return { icon: FlaskConical, bg: "#E3F2E9", fg: "#0F7A5A" };
  if (/اجتماع|تاريخ|جغراف/.test(n)) return { icon: Globe, bg: "#FBF1CC", fg: "#A16207" };
  if (/حاسب|رقمي|تقنية/.test(n)) return { icon: Layers, bg: "#FCE4F0", fg: "#BE185D" };
  if (/فن|تربية فنية/.test(n)) return { icon: Palette, bg: "#FCE4F0", fg: "#BE185D" };
  if (/لغة|فرنس/.test(n)) return { icon: Languages, bg: "#EDE4FA", fg: "#6B2FD0" };
  return { icon: BookOpen, bg: "#E0F1EB", fg: "#0F5145" };
}
