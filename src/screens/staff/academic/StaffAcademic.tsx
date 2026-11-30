/**
 * الإعداد الأكاديمي (الهيكل الأكاديمي) للكادر الإداري.
 * مصدر الويب: smart-school-management src/routes/_authenticated/app/academic.tsx + components/org-years.tsx + staff-scopes.tsx + workspace-perms.ts.
 * مفاتيح الصلاحيات: academic_years|terms|stages|grades|sections|departments|subjects|scopes .view/.edit (perm_my_school)،
 *   الوكيل: الشعب فقط؛ المدير: الأجزاء المركزية عرضا؛ التعديل المركزي للمالك فقط كما في الويب (فيكون عرضا في التطبيق).
 * خارج النطاق (للمالك فقط في الويب): القوائم الموحدة للمجموعة، تخصيص المحددات للفرع، الرسوم الدراسية، إدخال السنوات.
 */
import { useTheme, type Theme } from "../../../theme/ThemeProvider";
import React, { useMemo, useState } from "react";
import { ScrollView, StyleSheet, View } from "react-native";
import { BookOpen, CalendarDays, GraduationCap, Layers, LayoutGrid, UserCog } from "../../../lib/icons";
import { SBadge, SCard, SChips, SSection, SSubPage } from "../../../components/student/SKit";
import { DataState } from "../../../components/StudentKit";
import { AppText, Notice, TextField } from "../../../components/ui";
import { StaffBtn, StaffList, useRunner } from "../../../components/staff/StaffKit";
import { useAuth } from "../../../hooks/useAuth";
import { useLoad } from "../../../hooks/useLoad";
import { academicCaps, type AcademicTab } from "../../../lib/staffCaps.academic";
import { deleteRow, fetchDepartmentOptions, fetchDepartments, fetchGradeOptions, fetchGrades, fetchOrgYears, fetchScopes, fetchSections, fetchStageOptions, fetchStages, fetchSubjects, fetchTermOptions, fetchYearOptions, saveRow, saveScope, type Row, type ScopePerson } from "../../../api/staff-academic";
import { AcademicAllocation, AcademicCatalogEditor } from "./AcademicAllocation";
import { CrudSection, SelectChip, type FieldDef } from "./AKit";
import { formatAcademicYear, ltr } from "./academicData";
import { SUBJECT_PRESETS, subjectPresets } from "./subjectPresets";
import { T } from "../../../theme/teacher";
import { t as tr } from "../../../i18n";
import { lz } from "../../../i18n/lazy";

const TAB_LABEL: Record<AcademicTab, string> = lz({ years: "§w11.89", structure: "§w11.90", sections: "§w11.91", subjects: "§w11.92", scopes: "§w11.93" });
const opts = (rows: Row[] | null | undefined, label = "name") => (rows ?? []).map((r) => ({ value: String(r["id"]), label: String(r[label]) }));

export const StaffAcademic: React.FC<{ onBack: () => void }> = ({ onBack }) => {
  const { active, perms } = useAuth();
  const school = active?.schoolId ?? "";
  const role = active?.role ?? "principal";
  const caps = useMemo(() => academicCaps(role, perms), [role, perms]);
  const [tab, setTab] = useState<AcademicTab | null>(null);
  const isOwner = role === "org_owner" || role === "platform_admin";
  const sub = active?.schoolName ?? tr("w11.94");
  if (!perms) return <SSubPage title={tr("w11.95")} subtitle={sub} onBack={onBack}><DataState loading /></SSubPage>;
  const cur = tab && caps.tabs.includes(tab) ? tab : caps.tabs[0];
  if (!cur) return <SSubPage title={tr("w11.95")} subtitle={sub} onBack={onBack}><DataState empty emptyTitle={tr("w11.96")} /></SSubPage>;
  return (
    <SSubPage title={tr("w11.95")} subtitle={sub} onBack={onBack}>
      {isOwner && active?.orgId ? <><AcademicCatalogEditor org={active.orgId} /><AcademicAllocation school={school} org={active.orgId} /></> : null}
      {caps.tabs.length > 1 ? <SChips label={tr("w11.97")} items={caps.tabs.map((k) => ({ key: k, label: TAB_LABEL[k] }))} value={cur} onChange={setTab} /> : null}
      {cur === "years" ? <YearsTab org={active?.orgId ?? null} /> : null}
      {cur === "structure" ? <StructureTab school={school} caps={caps} /> : null}
      {cur === "sections" ? <SectionsTab school={school} caps={caps} /> : null}
      {cur === "subjects" ? <SubjectsTab school={school} caps={caps} /> : null}
      {cur === "scopes" ? <ScopesTab school={school} canWrite={caps.edit("academic_scopes")} /> : null}
    </SSubPage>
  );
};

/* ---------------- السنوات والفصول (للمجموعة، عرض فقط لغير المالك) ---------------- */
function YearsTab({ org }: { org: string | null }) {
  const th = useTheme(); const st = useMemo(() => mk_st(th), [th]); 
  const q = useLoad(() => (org ? fetchOrgYears(org) : Promise.resolve([])), [org]);
  return (
    <View style={{ gap: 10 }}>
      <SSection title={tr("w11.98")} icon={CalendarDays} />
      <AppText color={th.x.subtitle} style={{ fontSize: 12, lineHeight: 18 }}>{tr("w11.99")}</AppText>
      <StaffList loading={q.loading} error={q.error} rows={q.data} emptyTitle={tr("w11.100")} onRetry={q.reload} render={(y) => (
        <SCard key={y.name}>
          <View style={st.rowHead}>
            <AppText weight="extrabold" color={th.s.ink} style={st.title}>{y.name}</AppText>
            {y.is_current ? <SBadge label={tr("w11.101")} tone="mint" /> : null}
          </View>
          <AppText color={th.s.text2} style={st.line}>{`${ltr(y.start_date)} ← ${ltr(y.end_date)}`}</AppText>
          <View style={st.wrap}>
            {y.terms?.length ? y.terms.map((t) => <SBadge key={t.name} label={`${t.name}${t.start_date ? ` (${ltr(t.start_date)} ← ${ltr(t.end_date ?? "")})` : ""}`} tone="muted" />) : <AppText color={th.x.subtitle} style={st.line}>{tr("w11.102")}</AppText>}
          </View>
        </SCard>
      )} />
    </View>
  );
}

/* ---------------- المراحل والصفوف ---------------- */
function StructureTab({ school, caps }: { school: string; caps: ReturnType<typeof academicCaps> }) {
  const [stage, setStage] = useState("");
  const stages = useLoad(() => fetchStageOptions(school), [school]);
  return (
    <View style={{ gap: 18 }}>
      {caps.access("academic_stages") ? (
        <CrudSection title={tr("w11.103")} icon={Layers} canCreate={false} canEdit={false} canDelete={false} searchPlaceholder={tr("w11.104")}
          load={(s) => fetchStages(school).then((r) => r.filter((x) => !s.trim() || String(x["name"]).includes(s.trim())))} deps={[school]}
          row={(r) => ({ title: r["name"], lines: [tr("w11.105", { p0: ltr(r["sort_order"]) })] })} fields={[]} save={async () => undefined} emptyTitle={tr("w11.106")} />
      ) : null}
      {caps.access("academic_grades") ? (
        <CrudSection title={tr("w11.107")} icon={GraduationCap} tone="blue" canCreate={false} canEdit={false} canDelete={false} searchPlaceholder={tr("w11.104")}
          header={stages.data?.length ? <SChips label={tr("w11.42")} items={[{ key: "", label: tr("w11.108") }, ...opts(stages.data).map((o) => ({ key: o.value, label: o.label }))]} value={stage} onChange={setStage} /> : null}
          load={(s, p) => fetchGrades(school, stage, s, p)} deps={[school, stage]}
          row={(r) => ({ title: r["name"], lines: [tr("w11.109", { p0: r["stages"]?.name ?? "—" })] })} fields={[]} save={async () => undefined} emptyTitle={tr("w11.106")} />
      ) : null}
    </View>
  );
}

/* ---------------- الشعب ---------------- */
function SectionsTab({ school, caps }: { school: string; caps: ReturnType<typeof academicCaps> }) {
  const ref = useLoad(async () => {
    const [years, terms, stages, grades] = await Promise.all([fetchYearOptions(school), fetchTermOptions(school), fetchStageOptions(school), fetchGradeOptions(school)]);
    return { years, terms, stages, grades };
  }, [school]);
  const d = ref.data;
  const canWrite = caps.edit("academic_sections");
  const fields: FieldDef[] = [
    { key: "year_id", label: tr("w11.110"), kind: "pick", required: true, resets: ["term_id"], options: () => (d?.years ?? []).map((y) => ({ value: String(y["id"]), label: formatAcademicYear(y["name"]) })) },
    { key: "term_id", label: tr("w11.111"), kind: "pick", required: true, options: (v) => opts((d?.terms ?? []).filter((t) => t["year_id"] === v["year_id"])), disabled: (v) => !v["year_id"], placeholder: (v) => (v["year_id"] ? undefined : tr("w11.112")) },
    { key: "_stage", label: tr("w11.42"), kind: "pick", required: true, transient: true, resets: ["grade_id"], options: () => opts(d?.stages) },
    { key: "grade_id", label: tr("w11.113"), kind: "pick", required: true, options: (v) => opts((d?.grades ?? []).filter((g) => g["stage_id"] === v["_stage"])), disabled: (v) => !v["_stage"], placeholder: (v) => (v["_stage"] ? undefined : tr("w11.114")) },
    { key: "name", label: tr("w11.115"), required: true },
    { key: "capacity", label: tr("w11.116"), kind: "number", required: true },
  ];
  return (
    <CrudSection title={tr("w11.91")} icon={LayoutGrid} tone="violet" canCreate={canWrite} canEdit={canWrite} canDelete={canWrite} searchPlaceholder={tr("w11.117")}
      load={(s, p) => fetchSections(school, s, p)} deps={[school]} fields={fields} defaults={{ capacity: "30" }}
      initial={(r) => ({ year_id: r["year_id"] ?? "", term_id: r["term_id"] ?? "", _stage: r["grades"]?.stage_id ?? "", grade_id: r["grade_id"] ?? "", name: r["name"] ?? "", capacity: String(r["capacity"] ?? "") })}
      row={(r) => ({ title: r["name"], lines: [tr("w11.118", { p0: r["grades"]?.name ?? "—" }), tr("w11.119", { p0: formatAcademicYear(r["academic_years"]?.name) }), tr("w11.120", { p0: ltr(`${r["enrollments"]?.[0]?.count ?? 0} / ${r["capacity"]}`) })] })}
      save={(id, v) => saveRow("sections", school, id, v, { capacity: 30 })} remove={(r) => deleteRow("sections", r["id"])} emptyTitle={tr("w11.106")} />
  );
}

/* ---------------- الأقسام والمقررات ---------------- */
function SubjectsTab({ school, caps }: { school: string; caps: ReturnType<typeof academicCaps> }) {
  const deps = useLoad(() => fetchDepartmentOptions(school), [school]);
  const [dTick, setDTick] = useState(0);
  const dw = caps.edit("academic_departments");
  const sw = caps.edit("academic_subjects");
  const subjectFields: FieldDef[] = [
    { key: "_subjectStage", label: tr("w11.42"), kind: "pick", transient: true, resets: ["_subjectGrade", "name"], options: () => Object.keys(SUBJECT_PRESETS).map((v) => ({ value: v, label: v })) },
    { key: "_subjectGrade", label: tr("w11.121"), kind: "pick", transient: true, resets: ["name"], options: (v) => Object.keys(SUBJECT_PRESETS[String(v["_subjectStage"] ?? "")] ?? {}).map((g) => ({ value: g, label: g })), disabled: (v) => !v["_subjectStage"], placeholder: (v) => (v["_subjectStage"] ? tr("w11.122") : tr("w11.114")) },
    { key: "name", label: tr("w11.74"), kind: "pick", required: true, options: (v) => { const n = subjectPresets(String(v["_subjectStage"] ?? ""), String(v["_subjectGrade"] ?? "")).map((x) => ({ value: x, label: x })); return !v["_subjectStage"] && v["name"] ? [{ value: String(v["name"]), label: String(v["name"]) }] : n; }, disabled: (v) => !v["_subjectStage"] || !v["_subjectGrade"], placeholder: (v) => (!v["_subjectStage"] ? tr("w11.114") : !v["_subjectGrade"] ? tr("w11.123") : tr("w11.124")) },
    { key: "code", label: tr("w11.125") },
    { key: "department_id", label: tr("w11.126"), kind: "pick", options: () => opts(deps.data) },
  ];
  return (
    <View style={{ gap: 18 }}>
      {caps.access("academic_departments") ? (
        <CrudSection title={tr("w11.127")} formTitle={tr("w11.128")} icon={Layers} canCreate={dw} canEdit={dw} canDelete={dw} searchPlaceholder={tr("w11.129")}
          load={(s, p) => fetchDepartments(school, s, p)} deps={[school, dTick]} fields={[{ key: "name", label: tr("w11.130"), required: true }]}
          row={(r) => ({ title: r["name"], lines: [] })} save={async (id, v) => { await saveRow("departments", school, id, v); setDTick((x) => x + 1); deps.reload(); }}
          remove={async (r) => { await deleteRow("departments", r["id"]); setDTick((x) => x + 1); deps.reload(); }} emptyTitle={tr("w11.106")} />
      ) : null}
      {caps.access("academic_subjects") ? (
        <CrudSection title={tr("w11.131")} formTitle={tr("w11.132")} icon={BookOpen} tone="blue" canCreate={sw} canEdit={sw} canDelete={sw} searchPlaceholder={tr("w11.133")}
          load={(s, p) => fetchSubjects(school, s, p)} deps={[school]} fields={subjectFields}
          initial={(r) => ({ _subjectStage: "", _subjectGrade: "", name: r["name"] ?? "", code: r["code"] ?? "", department_id: r["department_id"] ?? "" })}
          row={(r) => ({ title: r["name"], lines: [tr("w11.134", { p0: r["code"] ? ltr(r["code"]) : "—" }), tr("w11.135", { p0: r["departments"]?.name ?? "—" })] })}
          save={(id, v) => saveRow("subjects", school, id, v)} remove={(r) => deleteRow("subjects", r["id"])} emptyTitle={tr("w11.106")} />
      ) : null}
    </View>
  );
}

/* ---------------- نطاق الوكلاء والمشرفين ---------------- */
function ScopesTab({ school, canWrite }: { school: string; canWrite: boolean }) {
  const th = useTheme(); 
  const q = useLoad(() => fetchScopes(school), [school]);
  return (
    <View style={{ gap: 10 }}>
      <SSection title={tr("w11.93")} icon={UserCog} />
      <AppText color={th.x.subtitle} style={{ fontSize: 12, lineHeight: 18 }}>{tr("w11.136")}</AppText>
      {!canWrite ? <Notice tone="info">{tr("w11.11")}</Notice> : null}
      {q.loading && !q.data ? <DataState loading /> : q.error || !q.data ? <DataState error onRetry={q.reload} /> : !q.data.people.length
        ? <DataState empty emptyTitle={tr("w11.137")} emptyHint={tr("w11.138")} />
        : q.data.people.map((p) => <ScopeCard key={`${p.user_id}-${p.kind}`} school={school} p={p} depts={q.data!.depts} teachers={q.data!.teachers} canWrite={canWrite} onSaved={q.reload} />)}
    </View>
  );
}

function ScopeCard({ school, p, depts, teachers, canWrite, onSaved }: { school: string; p: ScopePerson; depts: Row[]; teachers: Row[]; canWrite: boolean; onSaved: () => void }) {
  const th = useTheme(); const st = useMemo(() => mk_st(th), [th]); 
  const vice = p.kind === "vice";
  const [d, setD] = useState<string[]>(p.departments ?? []);
  const [t, setT] = useState<string[]>(p.teachers ?? []);
  const [filter, setFilter] = useState("");
  const { busy, run, node } = useRunner();
  const viaDept = useMemo(() => new Set(teachers.filter((x) => x["department_id"] && d.includes(x["department_id"])).map((x) => x["id"] as string)), [teachers, d]);
  const shown = teachers.filter((x) => !filter.trim() || String(x["full_name"]).includes(filter.trim()));
  const key = (a: string[]) => JSON.stringify([...a].sort());
  const dirty = key(d) !== key(p.departments ?? []) || key(t) !== key(p.teachers ?? []);
  const total = new Set([...viaDept, ...t]).size;
  const toggle = (arr: string[], set: (v: string[]) => void, id: string) => set(arr.includes(id) ? arr.filter((x) => x !== id) : [...arr, id]);
  return (
    <SCard>
      <View style={st.rowHead}>
        <AppText weight="extrabold" color={th.s.ink} style={st.title}>{p.full_name}</AppText>
        <SBadge label={vice ? tr("w11.139") : tr("w11.140")} tone="muted" />
      </View>
      <AppText color={th.s.text2} style={st.line}>{total ? tr("w11.141", { total }) : tr("w11.142")}</AppText>
      {vice ? (
        <View style={{ gap: 6, marginTop: 8 }}>
          <AppText weight="bold" color={th.s.ink} style={st.line}>{tr("w11.143")}</AppText>
          {!depts.length ? <AppText color={th.x.subtitle} style={st.line}>{tr("w11.144")}</AppText> : <View style={st.wrap}>{depts.map((x) => <SelectChip key={x["id"]} label={x["name"]} on={d.includes(x["id"])} disabled={!canWrite} onPress={() => toggle(d, setD, x["id"])} />)}</View>}
        </View>
      ) : null}
      <View style={{ gap: 6, marginTop: 8 }}>
        <AppText weight="bold" color={th.s.ink} style={st.line}>{vice ? tr("w11.145") : tr("w11.146")}</AppText>
        <TextField label={tr("w11.147")} value={filter} onChangeText={setFilter} placeholder={tr("w11.148")} />
        <ScrollView style={{ maxHeight: 220 }} nestedScrollEnabled>
          <View style={st.wrap}>
            {shown.map((x) => {
              const inherited = vice && viaDept.has(x["id"]);
              return <SelectChip key={x["id"]} label={`${x["full_name"]}${x["status"] && x["status"] !== "active" ? tr("w11.149") : ""}${inherited ? tr("w11.150") : ""}`} on={inherited || t.includes(x["id"])} disabled={!canWrite || inherited} onPress={() => toggle(t, setT, x["id"])} />;
            })}
          </View>
        </ScrollView>
      </View>
      {node}
      {canWrite ? <View style={{ marginTop: 10, flexDirection: "row" }}><StaffBtn title={busy ? tr("w11.16") : tr("w11.151")} disabled={!dirty || busy} onPress={() => void run(() => saveScope(school, p.user_id, p.kind, vice ? d : [], t), tr("w11.152"), onSaved)} /></View> : null}
    </SCard>
  );
}

const mk_st = (th: Theme) => StyleSheet.create({
  rowHead: { flexDirection: "row", alignItems: "center", gap: 8, justifyContent: "space-between" },
  title: { fontSize: 14.5, lineHeight: 22, flex: 1 },
  line: { fontSize: 12.5, lineHeight: 19 },
  wrap: { flexDirection: "row", flexWrap: "wrap", gap: 6, marginTop: 4 },
});

