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
import { t as tr } from "../../../i18n";
import { lz } from "../../../i18n/lazy";

const KINDS: Record<string, string> = lz({ year: "§w11.19", term: "§w11.20", stage: "§w11.21", grade: "§w11.22" });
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
    if (dup) return void (await ask.info(tr("w11.23")));
    await run(() => saveOrgCatalog(org, editing, kind, { name, stage: kind === "grade" ? stage : null }), tr("w11.24"), () => { reset(); q.reload(); });
  };
  const remove = async (r: R5Row) => {
    if (!(await ask.confirm(tr("w11.25"), tr("w11.26", { p0: r["name"] }), tr("w11.8")))) return;
    await run(() => deleteOrgCatalog(r["id"]), tr("w11.9"), () => { if (editing?.["id"] === r["id"]) reset(); q.reload(); });
  };
  const lab = (r: R5Row) => `${r["name"]}${r["stage"] ? ` · ${r["stage"]}` : ""}`;
  return (
    <>
      {node}
      <SSection title={tr("w11.27")} icon={Layers} />
      <FormCard title={tr("w11.27")} hint={tr("w11.28")}>
        <PickField label={tr("w11.29")} value={kind} options={opts(KINDS)} onChange={(v) => { setKind(v); reset(); }} />
        <TextField label={tr("w11.30")} value={name} onChangeText={setName} />
        {kind === "grade" ? <PickField label={tr("w11.31")} value={stage} placeholder={tr("w11.32")} options={stages.map((s) => ({ value: s, label: s }))} onChange={setStage} /> : null}
        <StaffActions>
          <StaffBtn title={editing ? tr("w11.33") : tr("w11.34")} disabled={busy || !name.trim() || (kind === "grade" && !stage)} onPress={() => void save()} />
          {editing ? <StaffBtn title={tr("w11.35")} variant="ghost" onPress={reset} /> : null}
        </StaffActions>
      </FormCard>
      {q.loading && !q.data ? <DataState loading /> : q.error ? <DataState error onRetry={q.reload} /> : (
        <View style={{ gap: 8 }}>
          {q.data?.base.filter((r) => r["kind"] === kind).map((r) => (
            <StaffRow key={`b${r["id"]}`} icon={Layers} tone="muted" title={lab(r)}>
              <StaffActions><StaffBtn title={tr("w11.36")} variant="secondary" onPress={() => { setEditing(null); setName(r["name"]); setStage(r["stage"] ?? ""); }} /></StaffActions>
            </StaffRow>
          ))}
          {q.data?.own.filter((r) => r["kind"] === kind).map((r) => (
            <StaffRow key={`o${r["id"]}`} icon={Layers} title={lab(r)} chips={[{ label: tr("w11.37"), tone: "mint" }]}>
              <StaffActions>
                <StaffBtn title={tr("w11.12")} variant="secondary" onPress={() => { setEditing(r); setName(r["name"]); setStage(r["stage"] ?? ""); }} />
                <StaffBtn title={tr("w11.8")} variant="ghost" disabled={busy} onPress={() => void remove(r)} />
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
  const save = () => run(() => academicAllocate(school, { kind, name, start, end, parent }), tr("w11.38"));
  return (
    <>
      <SSection title={tr("w11.39")} icon={Layers} />
      {node}
      <FormCard title={tr("w11.39")}>
        {catalog.error ? <Hint tone="danger">{tr("w11.40")}</Hint> : null}
        <PickField label={tr("w11.41")} value={kind} options={opts(KINDS, ["stage", "grade"])} onChange={(v) => { setKind(v); setName(""); setParent(""); }} />
        {needParent ? <PickField label={kind === "grade" ? tr("w11.42") : tr("w11.43")} value={parent} placeholder={tr("w11.44", { p0: kind === "grade" ? tr("w11.42") : tr("w11.43") })} options={(parents.data ?? []).map((r) => ({ value: r["id"], label: r["name"] }))} onChange={(v) => { setParent(v); setName(""); }} /> : null}
        <PickField label={tr("w11.45")} value={name} placeholder={tr("w11.46")} options={names.map((n) => ({ value: n, label: n }))} onChange={setName} />
        {kind === "year" || kind === "term" ? (
          <>
            <DateField label={tr("w11.47")} value={start} onChange={setStart} />
            <DateField label={tr("w11.48")} value={end} onChange={setEnd} />
          </>
        ) : null}
        <StaffActions><StaffBtn title={tr("w11.49")} disabled={busy || !name || (needParent && !parent) || (kind === "year" && (!start || !end))} onPress={() => void save()} /></StaffActions>
      </FormCard>
    </>
  );
}
