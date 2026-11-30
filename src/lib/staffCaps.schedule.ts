import type { Role, SchoolPerms } from "../api/types";
import { t as tg } from "../i18n/pure";

/**
 * صلاحيات الجدول المدرسي للكادر (ws/04). مصدر الويب: src/lib/roles.ts (canEditSchedule/scheduleTabs/scheduleLabel)
 * + routes/app/schedule.tsx + components/schedule/settings-tab.tsx. الخادم يعيد التحقق في كل إجراء.
 * المفاتيح: school_schedule.view، schedule_drafts.{view,create,edit,generate,publish,revise}،
 * schedule_{day,rooms,loads,availability,requirements,sub_policy}.{view,edit}، bt_schedule.view.
 * perms = null: لم تُحمَّل بعد؛ يُطبَّق افتراضي الدور (المدير كامل، غيره عرض).
 */
type P = SchoolPerms | null | undefined;
const has = (p: P, k: string) => !!p?.[k];
const anyKey = (p: P, keys: readonly string[]) => keys.some((k) => p?.[k] === true);

/** web canManageAcademic/canEditSchedule: platform_admin, org_owner, principal. */
export const isScheduleManagerRole = (role: Role | string) => ["platform_admin", "org_owner", "principal"].includes(role);

export const DRAFT_ACTIONS = ["view", "create", "edit", "generate", "publish", "revise"] as const;
export type DraftAction = (typeof DRAFT_ACTIONS)[number];
export const SETTING_KEYS = ["schedule_day", "schedule_rooms", "schedule_loads", "schedule_availability", "schedule_requirements", "schedule_sub_policy"] as const;
export type SettingKey = (typeof SETTING_KEYS)[number];
export type ScheduleTab = "timetable" | "subs" | "settings";

/** تبويب البدلاء: المدير والوكيل (web scheduleTabs). */
export const canSeeSubs = (role: Role | string) => isScheduleManagerRole(role) || role === "vice_principal";
/** أي مفتاح إعدادات (view|edit) يُظهر تبويب «الإعدادات». */
export function canSeeSettings(role: Role | string, p: P): boolean {
  return p ? SETTING_KEYS.some((k) => anyKey(p, [`${k}.view`, `${k}.edit`])) : isScheduleManagerRole(role);
}
/** محرر الجدول (مسودات/توليد/نشر) بدل العارض. */
export function isDraftEditor(role: Role | string, p: P): boolean {
  return p ? anyKey(p, DRAFT_ACTIONS.map((a) => `schedule_drafts.${a}`)) : isScheduleManagerRole(role);
}
/** web: can(action) = permissions["schedule_drafts.<action>"]. */
export const canDraft = (role: Role | string, p: P, action: DraftAction): boolean => (p ? has(p, `schedule_drafts.${action}`) : isScheduleManagerRole(role));
export const canSettingView = (role: Role | string, p: P, key: SettingKey): boolean => (p ? anyKey(p, [`${key}.view`, `${key}.edit`]) : isScheduleManagerRole(role));
export const canSettingEdit = (role: Role | string, p: P, key: SettingKey): boolean => (p ? has(p, `${key}.edit`) : isScheduleManagerRole(role));
/** منحة school_schedule.view تعرض الجدول المنشور كاملا للقراءة فقط. */
export const sawWholeSchedule = (role: Role | string, p: P) => role !== "student" && role !== "guardian" && has(p, "school_schedule.view");
/** تبويبات الصفحة بنفس ترتيب الويب. */
export function scheduleTabsFor(role: Role | string, p: P): ScheduleTab[] {
  return ["timetable", ...(canSeeSubs(role) ? (["subs"] as const) : []), ...(canSeeSettings(role, p) ? (["settings"] as const) : [])];
}
/** عنوان الصفحة: «الجدول المدرسي» للمدير والوكيل ومن يملك عرض كامل أو محرر، وإلا «جدولي». */
export const scheduleTitle = (role: Role | string, p: P) => (isScheduleManagerRole(role) || role === "vice_principal" || sawWholeSchedule(role, p) ? tg("title.schoolSchedule") : tg("tabs.schedule"));
