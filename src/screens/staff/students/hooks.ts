import { useEffect, useState } from "react";
import { fetchPeopleRead, fetchPpCaps, fetchRowTags, fetchSchoolOrg, fetchTags, type PersonKind, type PpCaps, type Tag } from "../../../api/staff-students";
import { useAuth } from "../../../hooks/useAuth";
import { useLoad } from "../../../hooks/useLoad";
import { peopleKeyAllowed } from "../../../lib/staffCaps.students";

export function useDebounced<T>(v: T, ms = 300): T {
  const [d, setD] = useState(v);
  useEffect(() => { const t = setTimeout(() => setD(v), ms); return () => clearTimeout(t); }, [v, ms]);
  return d;
}

/** بوابة الصفحة (RequireSchool): قائمة الدور أو منحة المالك، وإلا staff_view من الخادم. */
export function usePeopleAccess(key: "students" | "guardians" | "tags") {
  const { active, perms } = useAuth();
  const school = active?.schoolId ?? "";
  const byRole = !!active && peopleKeyAllowed(key, active.role, perms);
  const read = useLoad(() => (school && !byRole && key !== "tags" ? fetchPeopleRead(school).catch(() => false) : Promise.resolve(false)), [school, byRole, key]);
  return { school, loading: !byRole && read.loading, allowed: byRole || read.data === true };
}

/** أدوات الأشخاص: pp_caps + مؤسسة المدرسة + قاموس الوسوم + وسوم كل سجل (crud-page). */
export function usePersonTools(school: string, kind: PersonKind, wantRowTags: boolean) {
  const caps = useLoad<PpCaps | null>(() => (school ? fetchPpCaps(school).catch(() => null) : Promise.resolve(null)), [school]);
  const org = useLoad(() => (school ? fetchSchoolOrg(school).catch(() => null) : Promise.resolve(null)), [school]);
  const view = !!caps.data?.view;
  const list = useLoad<Tag[]>(() => (org.data && view ? fetchTags(org.data).catch(() => []) : Promise.resolve([])), [org.data, view]);
  const kindTags = (list.data ?? []).filter((t) => t.kinds.includes(kind));
  const key = kindTags.map((t) => t.id).join();
  const rowTags = useLoad<Record<string, Tag[]>>(() => (wantRowTags && view && kindTags.length ? fetchRowTags(school, kind, kindTags).catch(() => ({})) : Promise.resolve({})), [school, kind, view, key, wantRowTags]);
  return { caps: caps.data, capsLoading: caps.loading, org: org.data, kindTags, rowTags: rowTags.data ?? {}, reloadTags: () => { list.reload(); rowTags.reload(); } };
}
