import type { Role, SchoolPerms } from "../api/types";

/**
 * صلاحيات ws/09 (الصحة، التوجيه الطلابي، الموهوبين، الخطط العلاجية). نفس منطق الويب: الدور الافتراضي + منح المالك.
 * perms = null: لم تُحمَّل بعد، يُطبَّق افتراضي الدور فقط. الخادم (RPC) هو الحكم، وتفاصيل القدرات الدقيقة تأتي من health_today/edu_guidance_me/gt_me.
 */
const has = (p: SchoolPerms | null | undefined, k: string) => !!p?.[k];
const SECTION = ["view", "record", "manage", "export"] as const;
type HealthAct = (typeof SECTION)[number];

/** الصحة: nurse = كل الإجراءات، مدير/وكيل = عرض فقط (health.*). */
export function healthCan(role: Role, p: SchoolPerms | null | undefined, act: HealthAct): boolean {
  if (p && SECTION.some((a) => has(p, `health.${a}`))) return has(p, `health.${act}`) || (act === "view" && SECTION.some((a) => has(p, `health.${a}`)));
  if (role === "nurse") return true;
  return act === "view" && (role === "principal" || role === "vice_principal");
}

const CARE_ACTS = ["view", "record", "manage"] as const;
type CareAct = (typeof CARE_ACTS)[number];
/** student_guidance / gifted_care / remedial_plans: المفاتيح view|record|manage ممنوحة من المالك؛ المرشد منسّق افتراضيا للتوجيه والموهوبين. */
export function careCan(section: "student_guidance" | "gifted_care" | "remedial_plans", role: Role, p: SchoolPerms | null | undefined, act: CareAct): boolean {
  if (has(p, `${section}.manage`)) return true;
  if (has(p, `${section}.${act}`)) return true;
  if (act === "view" && CARE_ACTS.some((a) => has(p, `${section}.${a}`))) return true;
  if (section === "student_guidance" || section === "gifted_care") return role === "counselor";
  return false;
}

/** هل يظهر القسم لهذه الصفة (مفاتيح قائمة الويب): وجود أي مفتاح للقسم أو الدور الافتراضي. */
export function hasCareEntry(section: "health" | "student_guidance" | "gifted_care" | "remedial_plans", role: Role, p: SchoolPerms | null | undefined): boolean {
  if (section === "health") return role === "nurse" || role === "principal" || role === "vice_principal" || SECTION.some((a) => has(p, `health.${a}`));
  return CARE_ACTS.some((a) => has(p, `${section}.${a}`)) || (section === "student_guidance" ? role === "counselor" : section === "gifted_care" ? ["principal", "vice_principal", "student_affairs", "teacher", "counselor"].includes(role) : ["principal", "vice_principal", "supervisor", "teacher"].includes(role));
}
