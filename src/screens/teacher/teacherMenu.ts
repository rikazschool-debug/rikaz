import {
  Award, BookOpen, Briefcase, CalendarDays, ClipboardCheck, ClipboardList, HeartHandshake, Library, PartyPopper, School, ShieldCheck, Sparkles, UsersRound,
  type LucideIcon,
} from "../../lib/icons";
import type { EduKind } from "../../lib/teacherData";
import { t as tr } from "../../i18n";

/** أقسام المعلم كما في قائمة المنصة (NAV_BY_ROLE.teacher + الأقسام الإضافية للمعلم). */
export type Sec = "lessons" | "homework" | "classrooms" | "tasks" | "duties" | "meetings" | "calendar" | "events" | "visits" | "collab" | EduKind;
export const SEC: Record<Sec, { label: string; hint: string; icon: LucideIcon }> = {
  lessons: { get label() { return tr("wp10.teacherMenu.1"); }, get hint() { return tr("wp10.teacherMenu.2"); }, icon: ClipboardCheck },
  homework: { get label() { return tr("wp10.teacherMenu.3"); }, get hint() { return tr("wp10.teacherMenu.4"); }, icon: ClipboardList },
  classrooms: { get label() { return tr("wp10.teacherMenu.5"); }, get hint() { return tr("wp10.teacherMenu.6"); }, icon: School },
  tasks: { get label() { return tr("wp10.teacherMenu.7"); }, get hint() { return tr("wp10.teacherMenu.8"); }, icon: Briefcase },
  duties: { get label() { return tr("wp10.teacherMenu.9"); }, get hint() { return tr("wp10.teacherMenu.10"); }, icon: ShieldCheck },
  meetings: { get label() { return tr("wp10.teacherMenu.11"); }, get hint() { return tr("wp10.teacherMenu.12"); }, icon: UsersRound },
  calendar: { get label() { return tr("wp10.teacherMenu.13"); }, get hint() { return tr("wp10.teacherMenu.14"); }, icon: CalendarDays },
  events: { get label() { return tr("wp10.teacherMenu.15"); }, get hint() { return tr("wp10.teacherMenu.16"); }, icon: PartyPopper },
  visits: { get label() { return tr("wp10.teacherMenu.17"); }, get hint() { return tr("wp10.teacherMenu.18"); }, icon: CalendarDays },
  collab: { get label() { return tr("wp10.teacherMenu.19"); }, get hint() { return tr("wp10.teacherMenu.20"); }, icon: Library },
  referral: { get label() { return tr("wp10.teacherMenu.21"); }, get hint() { return tr("wp10.teacherMenu.22"); }, icon: HeartHandshake },
  talent: { get label() { return tr("wp10.teacherMenu.23"); }, get hint() { return tr("wp10.teacherMenu.24"); }, icon: Sparkles },
  student_plan: { get label() { return tr("wp10.teacherMenu.25"); }, get hint() { return tr("wp10.teacherMenu.26"); }, icon: BookOpen },
  supervision: { get label() { return tr("wp10.teacherMenu.27"); }, get hint() { return tr("wp10.teacherMenu.28"); }, icon: Award },
};
export const QUICK: Sec[] = ["classrooms", "lessons", "homework", "duties", "meetings", "tasks"];
export const GROUPS: { title: string; keys: Sec[] }[] = [
  { get title() { return tr("wp10.teacherMenu.29"); }, keys: ["classrooms", "lessons", "homework"] },
  { get title() { return tr("wp10.teacherMenu.30"); }, keys: ["duties", "meetings", "tasks"] },
  { get title() { return tr("wp10.teacherMenu.31"); }, keys: ["calendar", "visits", "events", "collab"] },
  { get title() { return tr("wp10.teacherMenu.32"); }, keys: ["referral", "talent", "student_plan", "supervision"] },
];
