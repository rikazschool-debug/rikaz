import { useEffect, useMemo, useState } from "react";
import { fetchAdMe, fetchMtMe, fetchPcMe } from "../api/ops";
import { auMe, mqCaps } from "../api/staff-ops";
import { applyCapKeys, isPcRole, type StaffCapState } from "../lib/staffCaps.visibility";
import type { StaffKey } from "../lib/staffNav";
import { useAuth } from "./useAuth";
import { useRefreshTick } from "./useRefreshTick";

const SLOW_MS = 12000;
/** استدعاء قدرة: عند الفشل أو البطء يعيد null (لا يُخفى شيء). */
const safe = <T,>(p: Promise<T | null>): Promise<T | null> => Promise.race([p.catch(() => null), new Promise<null>((r) => setTimeout(() => r(null), SLOW_MS))]);

/** قدرات الخادم التي تقرر ظهور المشتريات والصيانة والباصات والقبول والأتمتة والمكالمات (نفس استدعاءات Shell في الويب).
 *  لا يحجب الواجهة: القائمة الحالية تظهر فورا ثم تُعدَّل عند وصول كل قدرة؛ الفشل يُبقي القائمة (fail open). */
export function useStaffCaps(): { caps: StaffCapState; apply: (keys: StaffKey[]) => StaffKey[] } {
  const { active, perms } = useAuth();
  const org = active?.orgId ?? null;
  const role = active?.role ?? "principal";
  const on = isPcRole(role, org);
  const [caps, setCaps] = useState<StaffCapState>({});
  const tick = useRefreshTick();
  // تغيّر الجهة أو الصلاحيات: ابدأ من «غير معروف». التحديث الدوري (tick) لا يصفّر ولا يستبدل قدرة معروفة بفشل (null).
  useEffect(() => { setCaps({}); }, [on, org]);
  useEffect(() => {
    let alive = true;
    if (!on || !org) return;
    const put = (patch: StaffCapState) => { if (!alive) return; const keep = Object.fromEntries(Object.entries(patch).filter(([, v]) => v != null)); if (Object.keys(keep).length) setCaps((o) => ({ ...o, ...keep })); };
    void safe(fetchPcMe(org)).then((pc) => put({ pc }));
    void safe(fetchMtMe(org)).then((mt) => put({ mt }));
    void safe(fetchAdMe(org)).then((ad) => put({ ad }));
    void safe(auMe(org)).then((au) => put({ au }));
    void safe(mqCaps(org)).then((mq) => put({ mq }));
    return () => { alive = false; };
  }, [on, org, perms, tick]);
  const apply = useMemo(() => (keys: StaffKey[]) => applyCapKeys(keys, role, org, caps), [role, org, caps]);
  return { caps, apply };
}
