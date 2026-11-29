import type { Role, SchoolPerms } from "../api/types";
import { staffKeys, type StaffKey } from "./staffNav";

/** صلاحيات قسم الطلاب/أولياء الأمور/الوسوم (web: students.tsx, guardians.tsx, tags.tsx). مفاتيح: people_family.view | people_family.edit | people.view.
 *  الاطلاع: قائمة الدور + منح المالك (people_family.view|edit للطلاب وأولياء الأمور، people.view للوسوم) أو staff_view من الخادم.
 *  التعديل: people_family.edit فقط (المدير والوكيل عرض فقط في الويب). الخادم يعيد التحقق دائما. */
const has = (p: SchoolPerms | null | undefined, k: string) => !!p?.[k];
export const canEditPeople = (p: SchoolPerms | null | undefined) => has(p, "people_family.edit");
/** هل يظهر القسم لهذه الصفة بالدور أو بمنحة المالك (قبل staff_view). */
export const peopleKeyAllowed = (key: Extract<StaffKey, "students" | "guardians" | "tags">, role: Role, p: SchoolPerms | null | undefined) => staffKeys(role, p).includes(key);
/** الهوية والجوال كاملة لمن يدير الطلاب (canManageStudents) أو يملك التعديل؛ غيرهم يرون آخر الأرقام. */
export const seesFullIds = (role: Role, p: SchoolPerms | null | undefined) => canEditPeople(p) || ["principal", "vice_principal", "student_affairs"].includes(role);
