/** تخصيص محددات المؤسسة لهذا الفرع + القوائم الموحّدة للمجموعة (للمالك فقط كما في الويب).
 *  مصدر الويب: components/academic-allocation.tsx. الخادم: academic_allocate (RPC) وجدول org_academic_catalog (RLS). */
import React, { useState } from "react";
import { View } from "react-native";
import { SSection } from "../../../components/student/SKit";
import { TextField } from "../../../components/ui";
import { StaffActions, StaffBtn, StaffRow, useRunner, useStaffAsk } from "../../../components/staff/StaffKit";
import { DataState } from "../../../components/StudentKit";
import { DateField } from "../../../components/DateField";
import { useLoad } from "../../../hooks/useLoad";
import { Layers } from "../../../lib/icons";
import { academicAllocate, deleteOrgCatalog, fetchAllocParents, fetchCatalog, fetchCatalogSplit, saveOrgCatalog, type R5Row } from "../../../api/staff-students-r5";
import { FormCard, Hint, PickField } from "../hr-a/kit";

const KINDS: Record<string, string> = { year: "عام دراسي", term: "فصل دراسي", stage: "مرحلة", grade: "صف" };
const opts = (o: Record<string, string>, only?: string[]) => Object.entries(o).filter(([k]) => !only || only.includes(k)).map(([value, label]) => ({ value, label }));

export function AcademicCatalogEditor({ org }: { org: string }) {
  const [kind, setKind] = useState("year"); const [editing, setEditing] = useState<R5Row | null>(null); const [name, setName] = useState(""); const [stage, setStage] = useState("");
  const q = useLoad(() => fetchCatalogSplit(org), [org]);
  const { busy, run, node } = useRunner(); const ask = useStaffAsk();
  const reset = () => { setEditing(null); setName(""); setStage(""); };
  const all = [...(q.data?.base ?? []), ...(q.data?.own ?? [])];
  const stages = [...new Set(all.filter((r) => r["kind"] === "stage").map((r) => String(r["name"])))];
  const save = async () => {
    const n = name.trim().replace(/\s+/g, " ");
    const dup = all.some((r) => r["kind"] === kind && String(r["name"]).trim() === n && (kind !== "grade" || (r["stage"] ?? "") === stage) && r["id"] !== editing?.["id"]);
    if (dup) return void (await ask.info("هذا الاسم موجود مسبقًا في القائمة"));
    await run(() => saveOrgCatalog(org, editing, kind, { name, stage: kind === "grade" ? stage : null }), "تم حفظ قائمة المؤسسة؛ تخصيصات الفروع السابقة محفوظة", () => { reset(); q.reload(); });
  };
  const remove = async (r: R5Row) => {
    if (!(await ask.confirm("حذف من القوائم الموحّدة؟", `حذف «${r["name"]}» من القوائم الموحّدة؟ ما أُضيف سابقًا داخل المدارس يبقى كما هو.`, "حذف"))) return;
    await run(() => deleteOrgCatalog(r["id"]), "تم الحذف", () => { if (editing?.["id"] === r["id"]) reset(); q.reload(); });
  };
  const lab = (r: R5Row) => `${r["name"]}${r["stage"] ? ` · ${r["stage"]}` : ""}`;
  return (
    <>
      {node}
      <SSection title="القوائم الموحّدة للمجموعة" icon={Layers} />
      <FormCard title="القوائم الموحّدة للمجموعة" hint="أسماء المراحل والصفوف يضيفها مدير النظام مرة واحدة لتظهر جاهزة للاختيار في كل مدارس المجموعة.">
        <PickField label="قائمة المؤسسة" value={kind} options={opts(KINDS)} onChange={(v) => { setKind(v); reset(); }} />
        <TextField label="اسم المحدد المركزي" value={name} onChangeText={setName} />
        {kind === "grade" ? <PickField label="مرحلة الصف المركزي" value={stage} placeholder="اختر المرحلة" options={stages.map((s) => ({ value: s, label: s }))} onChange={setStage} /> : null}
        <StaffActions>
          <StaffBtn title={editing ? "حفظ التعديل" : "إضافة للمؤسسة"} disabled={busy || !name.trim() || (kind === "grade" && !stage)} onPress={() => void save()} />
          {editing ? <StaffBtn title="إلغاء التعديل" variant="ghost" onPress={reset} /> : null}
        </StaffActions>
      </FormCard>
      {q.loading && !q.data ? <DataState loading /> : q.error ? <DataState error onRetry={q.reload} /> : (
        <View style={{ gap: 8 }}>
          {q.data?.base.filter((r) => r["kind"] === kind).map((r) => (
            <StaffRow key={`b${r["id"]}`} icon={Layers} tone="muted" title={lab(r)}>
              <StaffActions><StaffBtn title="نسخة مخصصة للمؤسسة" variant="secondary" onPress={() => { setEditing(null); setName(r["name"]); setStage(r["stage"] ?? ""); }} /></StaffActions>
            </StaffRow>
          ))}
          {q.data?.own.filter((r) => r["kind"] === kind).map((r) => (
            <StaffRow key={`o${r["id"]}`} icon={Layers} title={lab(r)} chips={[{ label: "للمؤسسة", tone: "mint" }]}>
              <StaffActions>
                <StaffBtn title="تعديل" variant="secondary" onPress={() => { setEditing(r); setName(r["name"]); setStage(r["stage"] ?? ""); }} />
                <StaffBtn title="حذف" variant="ghost" disabled={busy} onPress={() => void remove(r)} />
              </StaffActions>
            </StaffRow>
          ))}
        </View>
      )}
      {ask.node}
    </>
  );
}

export function AcademicAllocation({ school, org }: { school: string; org: string }) {
  const [kind, setKind] = useState("stage"); const [name, setName] = useState(""); const [parent, setParent] = useState(""); const [start, setStart] = useState(""); const [end, setEnd] = useState("");
  const { busy, run, node } = useRunner();
  const catalog = useLoad(() => fetchCatalog(org), [org]);
  const parents = useLoad(() => fetchAllocParents(school, kind), [school, kind]);
  const stage = parents.data?.find((r) => r["id"] === parent)?.["name"];
  const names = [...new Set((catalog.data ?? []).filter((r) => r["kind"] === kind && (kind !== "grade" || r["stage"] === stage)).map((r) => r["name"] as string))];
  const needParent = kind === "grade" || kind === "term";
  const save = () => run(() => academicAllocate(school, { kind, name, start, end, parent }), "تم تخصيص المحدد للفرع");
  return (
    <>
      <SSection title="تخصيص محددات المؤسسة لهذا الفرع" icon={Layers} />
      {node}
      <FormCard title="تخصيص محددات المؤسسة لهذا الفرع">
        {catalog.error ? <Hint tone="danger">تعذّر تحميل القوائم الموحّدة.</Hint> : null}
        <PickField label="نوع المحدد" value={kind} options={opts(KINDS, ["stage", "grade"])} onChange={(v) => { setKind(v); setName(""); setParent(""); }} />
        {needParent ? <PickField label={kind === "grade" ? "المرحلة" : "العام"} value={parent} placeholder={`اختر ${kind === "grade" ? "المرحلة" : "العام"}`} options={(parents.data ?? []).map((r) => ({ value: r["id"], label: r["name"] }))} onChange={(v) => { setParent(v); setName(""); }} /> : null}
        <PickField label="المحدد" value={name} placeholder="اختر المحدد" options={names.map((n) => ({ value: n, label: n }))} onChange={setName} />
        {kind === "year" || kind === "term" ? (
          <>
            <DateField label="تاريخ البداية" value={start} onChange={setStart} />
            <DateField label="تاريخ النهاية" value={end} onChange={setEnd} />
          </>
        ) : null}
        <StaffActions><StaffBtn title="تخصيص للفرع" disabled={busy || !name || (needParent && !parent) || (kind === "year" && (!start || !end))} onPress={() => void save()} /></StaffActions>
      </FormCard>
    </>
  );
}
