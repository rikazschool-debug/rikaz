import { useEffect, useState } from "react";
import { fetchMyEmployment } from "../api/hr";
import { evtCaps } from "../api/staff-events";
import { fetchPeopleRead } from "../api/staff-students";
import { eventsFromCaps, myHrFromResult, NO_SERVER_NAV, type ServerNav } from "../lib/staffCaps.serverNav";
import type { StaffKey } from "../lib/staffNav";
import { useAuth } from "./useAuth";
import { useRefreshTick } from "./useRefreshTick";

/** قدرات الخادم للقائمة (evt_caps، staff_view، hr_my_employment) كما في Shell بالويب. فشل أو بطء أي استدعاء يبقى null ولا يُخفي قسمًا.
 *  `have`: المفاتيح الموجودة أصلا؛ لا نستدعي ما لا يضيف شيئا (الويب يستدعي events لغير المدير/الوكيل فقط). */
export function useServerNav(have: StaffKey[]): ServerNav {
  const { active } = useAuth();
  const org = active?.orgId ?? null;
  const school = active?.schoolId ?? null;
  const role = active?.role ?? "";
  const staff = !!org && !["org_owner", "platform_admin", "student", "guardian"].includes(role);
  const wantEvents = staff && !have.includes("events") && !["principal", "vice_principal"].includes(role);
  const wantPeople = staff && !!school && !(have.includes("students") && have.includes("guardians"));
  const [s, setS] = useState<ServerNav>(NO_SERVER_NAV);
  const tick = useRefreshTick();
  useEffect(() => { setS(NO_SERVER_NAV); }, [staff, org, school]);
  useEffect(() => {
    let alive = true;
    if (!staff || !org) return;
    const set = (p: Partial<ServerNav>) => { if (alive) setS((x) => ({ ...x, ...p })); };
    if (wantEvents) void evtCaps(org).then((c) => set({ events: eventsFromCaps(c) }), () => undefined);
    if (wantPeople && school) void fetchPeopleRead(school).then((v) => set({ people: v }), () => undefined);
    void fetchMyEmployment(org).then((r) => set({ myHr: myHrFromResult(r) }), () => undefined);
    return () => { alive = false; };
  }, [staff, org, school, wantEvents, wantPeople, tick]);
  return s;
}
