import "../i18n/dict";
import { translate as t } from "../i18n/core";

export type Role =
  | "platform_admin"
  | "org_owner"
  | "principal"
  | "vice_principal"
  | "dept_head"
  | "supervisor"
  | "student_affairs"
  | "teacher"
  | "guardian"
  | "student"
  | "counselor"
  | "nurse"
  | "security";

/** مطابقة لـ ROLE_LABELS في المنصة (src/lib/roles.ts) */
export const ROLE_LABELS: Record<Role, string> = {
  get platform_admin() { return t("roles.platform_admin"); },
  get org_owner() { return t("roles.org_owner"); },
  get principal() { return t("roles.principal"); },
  get vice_principal() { return t("roles.vice_principal"); },
  get dept_head() { return t("roles.dept_head"); },
  get supervisor() { return t("roles.supervisor"); },
  get student_affairs() { return t("roles.student_affairs"); },
  get teacher() { return t("roles.teacher"); },
  get guardian() { return t("roles.guardian"); },
  get student() { return t("roles.student"); },
  get counselor() { return t("roles.counselor"); },
  get nurse() { return t("roles.nurse"); },
  get security() { return t("roles.security"); },
};

export type Portal = "student" | "guardian" | "staff";

/** صفة واحدة يدخل بها الشخص: دور في مدرسة (أو في المؤسسة/المنصة). مطابقة لـ AppContext في المنصة. */
export interface AppContext {
  key: string;
  role: Role;
  orgId: string | null;
  orgName: string;
  schoolId: string | null;
  schoolName: string;
  departmentId: string | null;
  /** مسمى الصفة من قالب الصلاحيات إن وُجد (my_membership_titles) */
  title?: string;
  /** اسم الشخص لهذه الصفة إن اختلف (مثل حساب الطالب) */
  personName?: string;
}

/** صلاحيات الشخص النهائية في المدرسة النشطة كما يحسبها الخادم (perm_my_school) */
export type SchoolPerms = Record<string, boolean>;

export interface MembershipRow {
  id: string;
  role: string;
  org_id: string | null;
  school_id: string | null;
  department_id: string | null;
  organizations?: { name?: string | null } | null;
  schools?: { name?: string | null } | null;
}

export interface SchoolRow {
  id: string;
  name: string;
  org_id: string | null;
  organizations?: { name?: string | null } | null;
}
