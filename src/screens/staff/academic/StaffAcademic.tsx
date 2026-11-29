/**
 * الإعداد الأكاديمي (الهيكل الأكاديمي) للكادر الإداري.
 * مصدر الويب: smart-school-management src/routes/_authenticated/app/academic.tsx + components/org-years.tsx + staff-scopes.tsx + workspace-perms.ts.
 * مفاتيح الصلاحيات: academic_years|terms|stages|grades|sections|departments|subjects|scopes .view/.edit (perm_my_school)،
 *   الوكيل: الشعب فقط؛ المدير: الأجزاء المركزية عرضا؛ التعديل المركزي للمالك فقط كما في الويب (فيكون عرضا في التطبيق).
 * خارج النطاق (للمالك فقط في الويب): القوائم الموحدة للمجموعة، تخصيص المحددات للفرع، الرسوم الدراسية، إدخال السنوات.
 */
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

const TAB_LABEL: Record<AcademicTab, string> = { years: "السنوات والفصول", structure: "المراحل والصفوف", sections: "الشعب", subjects: "الأقسام والمقررات", scopes: "نطاق الوكلاء والمشرفين" };
const opts = (rows: Row[] | null | undefined, label = "name") => (rows ?? []).map((r) => ({ value: String(r["id"]), label: String(r[label]) }));

export const StaffAcademic: React.FC<{ onBack: () => void }> = ({ onBack }) => {
  const { active, perms } = useAuth();
  const school = active?.schoolId ?? "";
  const role = active?.role ?? "principal";
  const caps = useMemo(() => academicCaps(role, perms), [role, perms]);
  const [tab, setTab] = useState<AcademicTab | null>(null);
  const isOwner = role === "org_owner" || role === "platform_admin";
  const sub = active?.schoolName ?? "الإعداد الأكاديمي للمدرسة";
  if (!perms) return <SSubPage title="الإعداد الأكاديمي" subtitle={sub} onBack={onBack}><DataState loading /></SSubPage>;
  const cur = tab && caps.tabs.includes(tab) ? tab : caps.tabs[0];
  if (!cur) return <SSubPage title="الإعداد الأكاديمي" subtitle={sub} onBack={onBack}><DataState empty emptyTitle="لا تملك صلاحية لهذا القسم" /></SSubPage>;
  return (
    <SSubPage title="الإعداد الأكاديمي" subtitle={sub} onBack={onBack}>
      {isOwner && active?.orgId ? <><AcademicCatalogEditor org={active.orgId} /><AcademicAllocation school={school} org={active.orgId} /></> : null}
      {caps.tabs.length > 1 ? <SChips label="أقسام الإعداد الأكاديمي" items={caps.tabs.map((k) => ({ key: k, label: TAB_LABEL[k] }))} value={cur} onChange={setTab} /> : null}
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
  const q = useLoad(() => (org ? fetchOrgYears(org) : Promise.resolve([])), [org]);
  return (
    <View style={{ gap: 10 }}>
      <SSection title="السنوات والفصول الدراسية للمجموعة" icon={CalendarDays} />
      <AppText color="#6B7F79" style={{ fontSize: 12, lineHeight: 18 }}>يحددها مدير النظام وتظهر ثابتة لكل المدارس.</AppText>
      <StaffList loading={q.loading} error={q.error} rows={q.data} emptyTitle="لا توجد سنوات دراسية بعد." onRetry={q.reload} render={(y) => (
        <SCard key={y.name}>
          <View style={st.rowHead}>
            <AppText weight="extrabold" color={T.ink} style={st.title}>{y.name}</AppText>
            {y.is_current ? <SBadge label="الحالي" tone="mint" /> : null}
          </View>
          <AppText color={T.text2} style={st.line}>{`${ltr(y.start_date)} ← ${ltr(y.end_date)}`}</AppText>
          <View style={st.wrap}>
            {y.terms?.length ? y.terms.map((t) => <SBadge key={t.name} label={`${t.name}${t.start_date ? ` (${ltr(t.start_date)} ← ${ltr(t.end_date ?? "")})` : ""}`} tone="muted" />) : <AppText color="#6B7F79" style={st.line}>لا توجد فصول</AppText>}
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
        <CrudSection title="المراحل" icon={Layers} canCreate={false} canEdit={false} canDelete={false} searchPlaceholder="ابحث بالاسم"
          load={(s) => fetchStages(school).then((r) => r.filter((x) => !s.trim() || String(x["name"]).includes(s.trim())))} deps={[school]}
          row={(r) => ({ title: r["name"], lines: [`الترتيب: ${ltr(r["sort_order"])}`] })} fields={[]} save={async () => undefined} emptyTitle="لا توجد سجلات" />
      ) : null}
      {caps.access("academic_grades") ? (
        <CrudSection title="الصفوف" icon={GraduationCap} tone="blue" canCreate={false} canEdit={false} canDelete={false} searchPlaceholder="ابحث بالاسم"
          header={stages.data?.length ? <SChips label="المرحلة" items={[{ key: "", label: "كل المراحل" }, ...opts(stages.data).map((o) => ({ key: o.value, label: o.label }))]} value={stage} onChange={setStage} /> : null}
          load={(s, p) => fetchGrades(school, stage, s, p)} deps={[school, stage]}
          row={(r) => ({ title: r["name"], lines: [`المرحلة: ${r["stages"]?.name ?? "—"}`] })} fields={[]} save={async () => undefined} emptyTitle="لا توجد سجلات" />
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
    { key: "year_id", label: "السنة", kind: "pick", required: true, resets: ["term_id"], options: () => (d?.years ?? []).map((y) => ({ value: String(y["id"]), label: formatAcademicYear(y["name"]) })) },
    { key: "term_id", label: "الفصل الدراسي", kind: "pick", required: true, options: (v) => opts((d?.terms ?? []).filter((t) => t["year_id"] === v["year_id"])), disabled: (v) => !v["year_id"], placeholder: (v) => (v["year_id"] ? undefined : "اختر السنة أولًا") },
    { key: "_stage", label: "المرحلة", kind: "pick", required: true, transient: true, resets: ["grade_id"], options: () => opts(d?.stages) },
    { key: "grade_id", label: "الصف", kind: "pick", required: true, options: (v) => opts((d?.grades ?? []).filter((g) => g["stage_id"] === v["_stage"])), disabled: (v) => !v["_stage"], placeholder: (v) => (v["_stage"] ? undefined : "اختر المرحلة أولًا") },
    { key: "name", label: "اسم الشعبة", required: true },
    { key: "capacity", label: "السعة", kind: "number", required: true },
  ];
  return (
    <CrudSection title="الشعب" icon={LayoutGrid} tone="violet" canCreate={canWrite} canEdit={canWrite} canDelete={canWrite} searchPlaceholder="ابحث باسم الشعبة"
      load={(s, p) => fetchSections(school, s, p)} deps={[school]} fields={fields} defaults={{ capacity: "30" }}
      initial={(r) => ({ year_id: r["year_id"] ?? "", term_id: r["term_id"] ?? "", _stage: r["grades"]?.stage_id ?? "", grade_id: r["grade_id"] ?? "", name: r["name"] ?? "", capacity: String(r["capacity"] ?? "") })}
      row={(r) => ({ title: r["name"], lines: [`الصف: ${r["grades"]?.name ?? "—"}`, `السنة: ${formatAcademicYear(r["academic_years"]?.name)}`, `المسجلون / السعة: ${ltr(`${r["enrollments"]?.[0]?.count ?? 0} / ${r["capacity"]}`)}`] })}
      save={(id, v) => saveRow("sections", school, id, v, { capacity: 30 })} remove={(r) => deleteRow("sections", r["id"])} emptyTitle="لا توجد سجلات" />
  );
}

/* ---------------- الأقسام والمقررات ---------------- */
function SubjectsTab({ school, caps }: { school: string; caps: ReturnType<typeof academicCaps> }) {
  const deps = useLoad(() => fetchDepartmentOptions(school), [school]);
  const [dTick, setDTick] = useState(0);
  const dw = caps.edit("academic_departments");
  const sw = caps.edit("academic_subjects");
  const subjectFields: FieldDef[] = [
    { key: "_subjectStage", label: "المرحلة", kind: "pick", transient: true, resets: ["_subjectGrade", "name"], options: () => Object.keys(SUBJECT_PRESETS).map((v) => ({ value: v, label: v })) },
    { key: "_subjectGrade", label: "الصف / المستوى", kind: "pick", transient: true, resets: ["name"], options: (v) => Object.keys(SUBJECT_PRESETS[String(v["_subjectStage"] ?? "")] ?? {}).map((g) => ({ value: g, label: g })), disabled: (v) => !v["_subjectStage"], placeholder: (v) => (v["_subjectStage"] ? "اختر الصف / المستوى" : "اختر المرحلة أولًا") },
    { key: "name", label: "المقرر", kind: "pick", required: true, options: (v) => { const n = subjectPresets(String(v["_subjectStage"] ?? ""), String(v["_subjectGrade"] ?? "")).map((x) => ({ value: x, label: x })); return !v["_subjectStage"] && v["name"] ? [{ value: String(v["name"]), label: String(v["name"]) }] : n; }, disabled: (v) => !v["_subjectStage"] || !v["_subjectGrade"], placeholder: (v) => (!v["_subjectStage"] ? "اختر المرحلة أولًا" : !v["_subjectGrade"] ? "اختر الصف أولًا" : "اختر المقرر") },
    { key: "code", label: "الرمز" },
    { key: "department_id", label: "القسم", kind: "pick", options: () => opts(deps.data) },
  ];
  return (
    <View style={{ gap: 18 }}>
      {caps.access("academic_departments") ? (
        <CrudSection title="الأقسام التعليمية" formTitle="قسم تعليمي" icon={Layers} canCreate={dw} canEdit={dw} canDelete={dw} searchPlaceholder="ابحث باسم القسم"
          load={(s, p) => fetchDepartments(school, s, p)} deps={[school, dTick]} fields={[{ key: "name", label: "اسم القسم", required: true }]}
          row={(r) => ({ title: r["name"], lines: [] })} save={async (id, v) => { await saveRow("departments", school, id, v); setDTick((x) => x + 1); deps.reload(); }}
          remove={async (r) => { await deleteRow("departments", r["id"]); setDTick((x) => x + 1); deps.reload(); }} emptyTitle="لا توجد سجلات" />
      ) : null}
      {caps.access("academic_subjects") ? (
        <CrudSection title="المقررات" formTitle="مقرر" icon={BookOpen} tone="blue" canCreate={sw} canEdit={sw} canDelete={sw} searchPlaceholder="ابحث بالاسم أو الرمز"
          load={(s, p) => fetchSubjects(school, s, p)} deps={[school]} fields={subjectFields}
          initial={(r) => ({ _subjectStage: "", _subjectGrade: "", name: r["name"] ?? "", code: r["code"] ?? "", department_id: r["department_id"] ?? "" })}
          row={(r) => ({ title: r["name"], lines: [`الرمز: ${r["code"] ? ltr(r["code"]) : "—"}`, `القسم: ${r["departments"]?.name ?? "—"}`] })}
          save={(id, v) => saveRow("subjects", school, id, v)} remove={(r) => deleteRow("subjects", r["id"])} emptyTitle="لا توجد سجلات" />
      ) : null}
    </View>
  );
}

/* ---------------- نطاق الوكلاء والمشرفين ---------------- */
function ScopesTab({ school, canWrite }: { school: string; canWrite: boolean }) {
  const q = useLoad(() => fetchScopes(school), [school]);
  return (
    <View style={{ gap: 10 }}>
      <SSection title="نطاق الوكلاء والمشرفين" icon={UserCog} />
      <AppText color="#6B7F79" style={{ fontSize: 12, lineHeight: 18 }}>تشابه الدور لا يعني تشابه النطاق: لكل وكيل أقسامه ومعلموه، ولكل مشرف معلموه المسندون إليه. يُطبَّق التغيير فورًا على الجدول والتكليفات والبيانات.</AppText>
      {!canWrite ? <Notice tone="info">عرض فقط</Notice> : null}
      {q.loading && !q.data ? <DataState loading /> : q.error || !q.data ? <DataState error onRetry={q.reload} /> : !q.data.people.length
        ? <DataState empty emptyTitle="لا يوجد وكلاء أو مشرفون نشطون في المدرسة" emptyHint="يضيف مالك المؤسسة الحسابات والأدوار من «المستخدمون والأدوار»." />
        : q.data.people.map((p) => <ScopeCard key={`${p.user_id}-${p.kind}`} school={school} p={p} depts={q.data!.depts} teachers={q.data!.teachers} canWrite={canWrite} onSaved={q.reload} />)}
    </View>
  );
}

function ScopeCard({ school, p, depts, teachers, canWrite, onSaved }: { school: string; p: ScopePerson; depts: Row[]; teachers: Row[]; canWrite: boolean; onSaved: () => void }) {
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
        <AppText weight="extrabold" color={T.ink} style={st.title}>{p.full_name}</AppText>
        <SBadge label={vice ? "وكيل" : "مشرف تربوي"} tone="muted" />
      </View>
      <AppText color={T.text2} style={st.line}>{total ? `${total} معلم ضمن النطاق` : "لا يوجد نطاق — لا يرى أي معلم"}</AppText>
      {vice ? (
        <View style={{ gap: 6, marginTop: 8 }}>
          <AppText weight="bold" color={T.ink} style={st.line}>الأقسام (كل معلمي القسم)</AppText>
          {!depts.length ? <AppText color="#6B7F79" style={st.line}>لا توجد أقسام بعد.</AppText> : <View style={st.wrap}>{depts.map((x) => <SelectChip key={x["id"]} label={x["name"]} on={d.includes(x["id"])} disabled={!canWrite} onPress={() => toggle(d, setD, x["id"])} />)}</View>}
        </View>
      ) : null}
      <View style={{ gap: 6, marginTop: 8 }}>
        <AppText weight="bold" color={T.ink} style={st.line}>{vice ? "معلمون إضافيون بالاسم" : "المعلمون المسندون"}</AppText>
        <TextField label="بحث المعلمين" value={filter} onChangeText={setFilter} placeholder="ابحث باسم المعلم" />
        <ScrollView style={{ maxHeight: 220 }} nestedScrollEnabled>
          <View style={st.wrap}>
            {shown.map((x) => {
              const inherited = vice && viaDept.has(x["id"]);
              return <SelectChip key={x["id"]} label={`${x["full_name"]}${x["status"] && x["status"] !== "active" ? " (غير نشط)" : ""}${inherited ? " — عبر القسم" : ""}`} on={inherited || t.includes(x["id"])} disabled={!canWrite || inherited} onPress={() => toggle(t, setT, x["id"])} />;
            })}
          </View>
        </ScrollView>
      </View>
      {node}
      {canWrite ? <View style={{ marginTop: 10, flexDirection: "row" }}><StaffBtn title={busy ? "جارٍ الحفظ…" : "حفظ النطاق"} disabled={!dirty || busy} onPress={() => void run(() => saveScope(school, p.user_id, p.kind, vice ? d : [], t), "حُفظ النطاق", onSaved)} /></View> : null}
    </SCard>
  );
}

const st = StyleSheet.create({
  rowHead: { flexDirection: "row", alignItems: "center", gap: 8, justifyContent: "space-between" },
  title: { fontSize: 14.5, lineHeight: 22, flex: 1 },
  line: { fontSize: 12.5, lineHeight: 19 },
  wrap: { flexDirection: "row", flexWrap: "wrap", gap: 6, marginTop: 4 },
});

