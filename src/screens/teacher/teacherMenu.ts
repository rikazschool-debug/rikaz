import {
  Award, BookOpen, Briefcase, CalendarDays, ClipboardCheck, ClipboardList, HeartHandshake, Library, PartyPopper, School, ShieldCheck, Sparkles, UsersRound,
  type LucideIcon,
} from "../../lib/icons";
import type { EduKind } from "../../lib/teacherData";

/** أقسام المعلم كما في قائمة المنصة (NAV_BY_ROLE.teacher + الأقسام الإضافية للمعلم). */
export type Sec = "lessons" | "homework" | "classrooms" | "tasks" | "duties" | "meetings" | "calendar" | "events" | "visits" | "collab" | EduKind;
export const SEC: Record<Sec, { label: string; hint: string; icon: LucideIcon }> = {
  lessons: { label: "تحضير الحصص", hint: "رصد حضور الطلاب", icon: ClipboardCheck },
  homework: { label: "الواجبات والاختبارات", hint: "التقييمات والتصحيح", icon: ClipboardList },
  classrooms: { label: "الفصول الرقمية", hint: "شعب المواد والمنشورات", icon: School },
  tasks: { label: "التكليفات", hint: "مهام ولجان مدرسية", icon: Briefcase },
  duties: { label: "المناوبات", hint: "جدول المناوبة والتوثيق", icon: ShieldCheck },
  meetings: { label: "الاجتماعات", hint: "مجالس القسم والإدارة", icon: UsersRound },
  calendar: { label: "تقويم الأنشطة", hint: "تكليفاتي ومناوباتي واجتماعاتي", icon: CalendarDays },
  events: { label: "الأنشطة والفعاليات", hint: "المعارض والمسابقات", icon: PartyPopper },
  visits: { label: "الزيارات العائلية", hint: "مواعيد أولياء الأمور", icon: CalendarDays },
  collab: { label: "مجتمعات التعلم", hint: "التعاون وتبادل الخبرات", icon: Library },
  referral: { label: "التوجيه الطلابي", hint: "الحالات والدعم", icon: HeartHandshake },
  talent: { label: "رعاية الموهوبين", hint: "المشاريع والابتكار", icon: Sparkles },
  student_plan: { label: "الخطط العلاجية", hint: "دعم التحصيل الدراسي", icon: BookOpen },
  supervision: { label: "الإشراف التربوي", hint: "التطوير المهني", icon: Award },
};
export const QUICK: Sec[] = ["classrooms", "lessons", "homework", "duties", "meetings", "tasks"];
export const GROUPS: { title: string; keys: Sec[] }[] = [
  { title: "التدريس والحصص", keys: ["classrooms", "lessons", "homework"] },
  { title: "المهام المدرسية", keys: ["duties", "meetings", "tasks"] },
  { title: "الأنشطة والمجتمع", keys: ["calendar", "visits", "events", "collab"] },
  { title: "المتابعة والرعاية الطلابية", keys: ["referral", "talent", "student_plan", "supervision"] },
];
