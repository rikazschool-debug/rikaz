/** مجموعات الفصل: الشعبة/الفصل/المقرر — الطالب فيها قراءة فقط، والإرسال لولي الأمر والمعلمين. */
export const CLASS_GROUP_TYPES = ["section", "class", "course"] as const;

export function isClassGroup(kind: string | null | undefined, groupType: string | null | undefined): boolean {
  return kind === "group" && (CLASS_GROUP_TYPES as readonly string[]).includes(groupType ?? "");
}

/** هل يُمنع هذا الدور من الإرسال في محادثة المجموعة؟ (الطالب فقط، وليس ولي الأمر ولا الموظف) */
export function classGroupReadOnly(role: string | null | undefined, kind: string | null | undefined, groupType: string | null | undefined): boolean {
  return isClassGroup(kind, groupType) && role === "student";
}
