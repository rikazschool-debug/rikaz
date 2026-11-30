/**
 * منتقي الأشخاص (بديل PeoplePicker في الويب لغرض "group"): بحث من الخادم بأوائل حروف الاسم مع تصفية بالفئة والقسم والفرع.
 * الخادم (people_pick / people_pick_facets) يحدد من يظهر حسب الغرض والنطاق؛ لا يُحدَّد أحد إلا بالنقر.
 * مصدر الويب: src/components/people-picker.tsx.
 */
/**
 * منتقي الأشخاص (بديل PeoplePicker في الويب لغرض "group"): بحث من الخادم بأوائل حروف الاسم مع تصفية بالفئة والقسم والفرع.
 * الخادم (people_pick / people_pick_facets) يحدد من يظهر حسب الغرض والنطاق؛ لا يُحدَّد أحد إلا بالنقر.
 * مصدر الويب: src/components/people-picker.tsx.
 */
import React, { useEffect, useRef, useState } from "react";
import { Pressable, View } from "react-native";
import { Check, ChevronDown, X } from "../../../lib/icons";
import { AppText, TextField } from "../../../components/ui";
import { SelectField } from "../../../components/SelectField";
import { StaffBtn } from "../../../components/staff/StaffKit";
import { T } from "../../../theme/teacher";
import { ROLE_AR, peoplePick, peoplePickByIds, peoplePickFacets, type Person, type PickScope } from "../../../api/staff-comm";
import { Sheet } from "./common";
import { t as tt } from "../../../i18n";

import { useTheme, type Theme } from "../../../theme/ThemeProvider";
import { dk } from "../../../theme/dk";
import { useStartAlign } from "../../../i18n/rtl";
const rolesLabel = (rs: string[]) => rs.map((r) => ROLE_AR[r] ?? r).join(tt("ppick.1"));

export const usePeopleNames = (scope: PickScope, ids: string[]) => {
  const [map, setMap] = useState<Record<string, Person>>({});
  const key = [...new Set(ids)].sort().join(",");
  useEffect(() => {
    const need = ids.filter((i) => !map[i]);
    if (!need.length || (!scope.school && !scope.org)) return;
    let alive = true;
    peoplePickByIds(scope, need).then((r) => alive && setMap((m) => ({ ...m, ...Object.fromEntries(r.map((p) => [p.user_id, p])) })), () => undefined);
    return () => { alive = false; };
  }, [key, scope.school, scope.org, scope.purpose]); // eslint-disable-line react-hooks/exhaustive-deps
  return { map, remember: (ps: Person[]) => setMap((m) => ({ ...m, ...Object.fromEntries(ps.map((p) => [p.user_id, p])) })) };
};

export const PeoplePick: React.FC<{ label: string; scope: PickScope; value: string[]; onChange: (v: string[]) => void; single?: boolean; exclude?: string[]; names?: ReturnType<typeof usePeopleNames> }> = ({ label, scope, value, onChange, single, exclude = [], names }) => { const th = useTheme(); const sa = useStartAlign(); const T = th.s; 
  const own = usePeopleNames(scope, value);
  const nm = names ?? own;
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");
  const [dq, setDq] = useState("");
  const [role, setRole] = useState("");
  const [dept, setDept] = useState("");
  const [branch, setBranch] = useState("");
  const [rows, setRows] = useState<Person[] | null>(null);
  const [err, setErr] = useState(false);
  const [facets, setFacets] = useState<{ kind: string; id: string; label: string }[]>([]);
  const tm = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => { if (tm.current) clearTimeout(tm.current); tm.current = setTimeout(() => setDq(q.trim()), 250); return () => { if (tm.current) clearTimeout(tm.current); }; }, [q]);
  useEffect(() => { setRole(""); setDept(""); setBranch(""); }, [scope.purpose, scope.school, scope.org]);
  useEffect(() => { if (open && (scope.school || scope.org)) peoplePickFacets(scope).then(setFacets, () => setFacets([])); }, [open, scope.purpose, scope.school, scope.org]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (!open || (!scope.school && !scope.org)) return;
    let alive = true;
    setErr(false);
    peoplePick(scope, dq, role, dept, branch).then((r) => { if (alive) { setRows(r); nm.remember(r); } }, () => alive && setErr(true));
    return () => { alive = false; };
  }, [open, dq, role, dept, branch, scope.purpose, scope.school, scope.org]); // eslint-disable-line react-hooks/exhaustive-deps
  const roles = facets.filter((f) => f.kind === "role");
  const depts = facets.filter((f) => f.kind === "dept");
  const branches = facets.filter((f) => f.kind === "branch");
  const shown = (rows ?? []).filter((p) => !exclude.includes(p.user_id));
  const toggle = (id: string) => { if (single) { onChange([id]); setOpen(false); } else onChange(value.includes(id) ? value.filter((x) => x !== id) : [...value, id]); };
  const selected = value.map((u) => ({ id: u, p: nm.map[u] }));
  return (
    <View style={{ gap: 6 }}>
      <AppText variant="label">{label}</AppText>
      <Pressable accessibilityRole="button" accessibilityLabel={`${label}: ${value.length ? tt("ppick.2", { length: value.length }) : tt("ppick.3")}`} onPress={() => setOpen(true)} style={{ flexDirection: "row", alignItems: "center", gap: 8, minHeight: 44, borderRadius: 14, borderWidth: 1, borderColor: dk(th, "#E2E8F0", "line"), backgroundColor: (th.isDark ? th.s.surface : "#FFFFFF"), paddingHorizontal: 12 }}>
        <AppText weight="semibold" color={value.length ? T.ink : dk(th, "#8A9697", "fg")} style={{ flex: 1, fontSize: 14, textAlign: sa }}>{value.length ? tt("ppick.2", { length: value.length }) : tt("ppick.4")}</AppText>
        <ChevronDown size={18} color={(th.isDark ? th.x.link : "#0F5145")} />
      </Pressable>
      {selected.length ? (
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
          {selected.map(({ id, p }) => (
            <Pressable key={id} accessibilityRole="button" accessibilityLabel={tt("ppick.5", { v0: p?.full_name ?? "" })} onPress={() => onChange(value.filter((x) => x !== id))} style={{ flexDirection: "row", alignItems: "center", gap: 4, backgroundColor: dk(th, "#E6F3EE", "bg"), borderRadius: 999, paddingHorizontal: 10, minHeight: 30 }}>
              <AppText color={(th.isDark ? th.x.link : "#0F5145")} style={{ fontSize: 12, lineHeight: 18 }}>{p ? `${p.full_name}${p.school_name ? ` · ${p.school_name}` : ""}` : "…"}</AppText>
              <X size={12} color={(th.isDark ? th.x.link : "#0F5145")} />
            </Pressable>
          ))}
        </View>
      ) : null}
      <Sheet visible={open} title={label} onClose={() => setOpen(false)} footer={!single ? <View style={{ flexDirection: "row", gap: 8, paddingTop: 6 }}><StaffBtn title={tt("ppick.6", { length: value.length })} onPress={() => setOpen(false)} />{value.length ? <StaffBtn title={tt("ppick.7")} variant="ghost" onPress={() => onChange([])} /> : null}</View> : undefined}>
        <View style={{ gap: 8 }}>
          <TextField label={tt("ppick.8")} value={q} onChangeText={setQ} placeholder={tt("ppick.9")} />
          {roles.length ? <SelectField label={tt("ppick.10")} value={role} onChange={setRole} options={[{ value: "", label: tt("ppick.11") }, ...roles.map((r) => ({ value: r.id, label: ROLE_AR[r.id] ?? r.label }))]} /> : null}
          {depts.length ? <SelectField label={tt("ppick.12")} value={dept} onChange={setDept} options={[{ value: "", label: tt("ppick.13") }, ...depts.map((r) => ({ value: r.id, label: r.label }))]} /> : null}
          {branches.length > 1 ? <SelectField label={tt("ppick.14")} value={branch} onChange={setBranch} options={[{ value: "", label: tt("ppick.15") }, ...branches.map((r) => ({ value: r.id, label: r.label }))]} /> : null}
          {err ? <AppText color={dk(th, "#B3261E", "fg")} style={{ fontSize: 13, textAlign: "center" }}>{tt("ppick.16")}</AppText> : rows === null ? <AppText color={T.text2} style={{ fontSize: 13, textAlign: "center", padding: 10 }}>{tt("ppick.17")}</AppText> : !shown.length ? <AppText color={T.text2} style={{ fontSize: 13, textAlign: "center", padding: 10 }}>{tt("ppick.18")}</AppText> : shown.map((p) => {
            const on = value.includes(p.user_id);
            return (
              <Pressable key={p.user_id} accessibilityRole={single ? "radio" : "checkbox"} accessibilityState={{ checked: on }} accessibilityLabel={p.full_name} onPress={() => toggle(p.user_id)} style={{ flexDirection: "row", alignItems: "center", gap: 10, minHeight: 46, paddingHorizontal: 8, paddingVertical: 6, borderRadius: 12, backgroundColor: on ? dk(th, "#EAF6F1", "bg") : undefined }}>
                <View style={{ width: 22, height: 22, borderRadius: single ? 11 : 7, borderWidth: 1.5, borderColor: on ? dk(th, "#0F5145", "line") : dk(th, "#B7C9C2", "line"), backgroundColor: on ? dk(th, "#0F5145", "bg") : (th.isDark ? th.s.surface : "#FFFFFF"), alignItems: "center", justifyContent: "center" }}>{on ? <Check size={14} color={dk(th, "#FFFFFF", "fg")} /> : null}</View>
                <View style={{ flex: 1 }}>
                  <AppText weight={on ? "bold" : "medium"} color={T.ink} style={{ fontSize: 13.5, lineHeight: 21, textAlign: sa }}>{p.full_name}</AppText>
                  <AppText color={T.text2} style={{ fontSize: 11.5, lineHeight: 17, textAlign: sa }}>{`${rolesLabel(p.roles ?? [])}${p.dept_name ? ` • ${p.dept_name}` : ""}${p.job_title ? ` • ${p.job_title}` : ""}${branches.length > 1 ? ` • ${p.school_name}` : ""}`}</AppText>
                </View>
              </Pressable>
            );
          })}
        </View>
      </Sheet>
    </View>
  );
};
