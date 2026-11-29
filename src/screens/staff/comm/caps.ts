import type { Role, SchoolPerms } from "../../../api/types";

/**
 * صلاحيات قسم التواصل (ws/05): نسخة من دوال الويب في src/lib/roles.ts
 * (canManage, canCreateGroup, canCreateGroupWith, canPublishCircularWith).
 * المفاتيح: circulars.publish، groups.create، chat_settings.view|replies|autoreply|media، notices.view|draft|send.
 * perms = null تعني لم تُحمَّل: يُطبَّق افتراضي الدور؛ ما بعد التحميل يحكمه المفتاح فقط (كما في الويب).
 * الخادم يعيد التحقق دائما.
 */
export const canManage = (role: Role) => ["platform_admin", "org_owner", "principal", "vice_principal"].includes(role);
export const canCreateGroupDefault = (role: Role) => role === "org_owner" || role === "principal";
export const canCreateGroup = (role: Role, p: SchoolPerms | null | undefined) => role === "org_owner" || (p ? !!p["groups.create"] : canCreateGroupDefault(role));
export const canPublishCircular = (role: Role, p: SchoolPerms | null | undefined) => role === "org_owner" || (p ? !!p["circulars.publish"] : canManage(role));
/** إضافة أعضاء يدويا: مالك المؤسسة أو مدير هذه المدرسة (add_group_members). */
export function canAddGroupMembers(role: Role, active: { orgId: string | null; schoolId: string | null }, g: { org_id?: string | null; school_id?: string | null }): boolean {
  return role === "org_owner" ? active.orgId === g.org_id : role === "principal" && !!g.school_id && active.schoolId === g.school_id;
}
/** أي مفتاح من ضبط المحادثات يفتح الصفحة (الخادم cs_admin يحدد ما يُسمح بتعديله). */
export const canOpenChatSettings = (p: SchoolPerms | null | undefined) => ["view", "replies", "autoreply", "media"].some((a) => !!p?.[`chat_settings.${a}`]);
/** مجموعات الاتصال الإداري التي تُعرض في تبويب «المجموعات» (الويب: بلا مجموعات المقررات والشعب والفصول). */
export const isAdminGroup = (c: { kind?: string | null; group_type?: string | null }) => c.kind === "group" && !["course", "section", "class"].includes(c.group_type ?? "");
