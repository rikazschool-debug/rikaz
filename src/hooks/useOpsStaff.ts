import { useEffect, useState } from "react";
import { fetchAdMe, fetchMtMe, fetchPcMe, hasTeacherRow, type MtMe } from "../api/ops";
import { grantKeys, type StaffKey } from "../lib/staffNav";
import { useAuth } from "./useAuth";

export type OpsState = { loading: boolean; opsOnly: boolean; central: boolean; title: string | null; keys: StaffKey[] };
const NONE: OpsState = { loading: false, opsOnly: false, central: false, title: null, keys: [] };

const hasKind = (m: MtMe | null, k: "school" | "bus") => !!m?.enabled && !!m.caps && Object.values(m.caps[k]).some((s) => s.length > 0);
function opsTitle(m: MtMe | null): string {
  const c = m?.caps;
  if (!c) return "موظف تشغيل وصيانة";
  if (c.school.execute.length) return "مدير صيانة المدارس";
  if (c.bus.execute.length) return "مدير صيانة الباصات";
  if (c.school.follow.length && c.bus.follow.length) return "مسؤول متابعة الصيانة";
  if (c.school.follow.length) return "مسؤول متابعة صيانة المدارس";
  if (c.bus.follow.length) return "مسؤول متابعة صيانة الباصات";
  if (c.bus.fleet.length) return "مسؤول حركة النقل";
  return "موظف تشغيل وصيانة";
}

/** حسابات التشغيل في الويب (useOpsStaff): عضوية teacher بلا سجل معلم تأخذ لوحتها وقائمتها من القدرات (mt_me/pc_me/ad_me + منح المالك)،
 *  والإدارة المركزية (teacher بلا مدرسة) للموارد البشرية. غير ذلك يبقى معلما. الخادم يعيد التحقق في كل إجراء. */
export function useOpsStaff(): OpsState {
  const { active, session, perms } = useAuth();
  const user = session?.user?.id;
  const org = active?.orgId ?? null;
  const school = active?.schoolId ?? null;
  const isTeacher = active?.role === "teacher";
  const [st, setSt] = useState<OpsState>(isTeacher ? { ...NONE, loading: true } : NONE);
  useEffect(() => {
    let alive = true;
    if (!isTeacher || !user) { setSt(NONE); return; }
    if (!school) { setSt({ loading: false, opsOnly: true, central: true, title: "الإدارة المركزية — الموارد البشرية", keys: ["hr", "hr_training", "my_hr"] }); return; }
    if (!org) { setSt(NONE); return; }
    setSt({ ...NONE, loading: true });
    void Promise.all([hasTeacherRow(school, user), fetchMtMe(org), fetchPcMe(org), fetchAdMe(org)]).then(([teach, mt, pc, ad]) => {
      if (!alive) return;
      const hasMt = hasKind(mt, "school") || hasKind(mt, "bus") || !!mt?.caps?.bus.fleet.length;
      const hasPc = !!pc?.enabled && !!pc.caps && Object.keys(pc.caps).length > 0 && (pc.caps as Record<string, unknown>)["view"] != null && (pc.caps as Record<string, unknown>)["view"] !== false;
      const hasAd = !!ad?.enabled && !!ad.caps && ((ad.caps["view"]?.length ?? 0) > 0 || (ad.caps["view_branch"]?.length ?? 0) > 0 || !!ad.org_level);
      const asst = !!(perms?.["school_schedule.view"] || perms?.["attendance.view"] || perms?.["attendance.record"]);
      const cs = !!perms?.["customer_service.handle"];
      const ops = hasMt || hasPc || hasAd || asst || cs;
      if (teach || !ops) { setSt(NONE); return; }
      const keys = new Set<StaffKey>(["my_hr", ...grantKeys(perms)]);
      if (hasKind(mt, "school")) keys.add("maintenance");
      if (hasKind(mt, "bus")) keys.add("bus_maintenance");
      if (hasMt) keys.add("operations");
      if (mt?.caps?.bus.fleet.length) keys.add("transport");
      if (hasPc) keys.add("procurement");
      if (hasAd) keys.add("admissions");
      if (cs) keys.add("support");
      const jobs = [hasKind(mt, "school") || hasKind(mt, "bus") ? opsTitle(mt) : null, hasPc ? "مسؤول المشتريات" : null, hasAd ? "مسؤول القبول والتسجيل" : null, asst ? "مساعد إداري" : null, cs ? "مسؤول خدمة العملاء" : null].filter(Boolean) as string[];
      const title = jobs.length > 1 ? "عملي" : jobs[0] ?? "موظف تشغيل";
      setSt({ loading: false, opsOnly: true, central: false, title: active?.title ?? title, keys: [...keys] });
    }).catch(() => alive && setSt(NONE));
    return () => { alive = false; };
  }, [isTeacher, user, org, school, perms, active?.title]);
  return st;
}
