/** الطلاب والتسكين (إدارة). مصدر الويب: src/routes/_authenticated/app/students.tsx (+ crud-page, person-card, bulk-bar, placement-history, guardian-link-panel).
 *  الصلاحيات: people_family.view | people_family.edit (التعديل/الحذف/الربط)، can_place_students (التسكين)، staff_view (قراءة لمن لا يملك القسم بدوره)،
 *  pp_caps (view/tags_assign/bulk/accounts للبطاقة والوسوم والإجراءات الجماعية). الخادم هو الحكم. */
import React, { useMemo, useRef, useState } from "react";
import { View } from "react-native";
import { GraduationCap } from "../../../lib/icons";
import { Notice } from "../../../components/ui";
import { SSearch, SSection, SSubPage } from "../../../components/student/SKit";
import { StaffActions, StaffBtn, StaffList, StaffRow, useRunner, useStaffAsk } from "../../../components/staff/StaffKit";
import { deleteRecord, emptyFilters, fetchCanPlace, fetchContractTypes, fetchOptions, fetchStudents, fetchStudentTotal, fetchTagIds, PAGE, resolveAllStudentIds, type Row, type StudentFilters } from "../../../api/staff-students";
import { useAuth } from "../../../hooks/useAuth";
import { useLoad } from "../../../hooks/useLoad";
import { canEditPeople } from "../../../lib/staffCaps.students";
import { BulkBar } from "./BulkBar";
import { ContractMatch } from "./ContractMatch";
import { fetchCtCan } from "../../../api/staff-students-r5";
import { useDebounced, usePeopleAccess, usePersonTools } from "./hooks";
import { MultiPick, Pager, TagRow, Toggle, ltr } from "./kit";
import { PersonCardSheet } from "./PersonCardSheet";
import { GuardianLinksSheet, LinkAddSheet, PlaceSheet, StudentEditSheet } from "./StudentSheets";

import { studentPresenceL, studentReadinessL } from "./kit";
import { tr } from "../../../i18n/tr";
export const StaffStudents: React.FC<{ onBack: () => void }> = ({ onBack }) => {
  const { perms, active } = useAuth();
  const acc = usePeopleAccess("students");
  const school = acc.school;
  const w = canEditPeople(perms);
  const tools = usePersonTools(school, "student", true);
  const placeCan = useLoad(() => (school ? fetchCanPlace(school).catch(() => false) : Promise.resolve(false)), [school]);
  const ctCan = useLoad(() => (school ? fetchCtCan(school).catch(() => false) : Promise.resolve(false)), [school]);
  const [matching, setMatching] = useState(false);
  const [input, setInput] = useState("");
  const search = useDebounced(input);
  const [f, setF] = useState<StudentFilters>(emptyFilters);
  const [tagF, setTagF] = useState<string[]>([]);
  const [page, setPage] = useState(0);
  const [openId, setOpenId] = useState<string | null>(null);
  const [editing, setEditing] = useState<Row | null>(null);
  const [placing, setPlacing] = useState<Row | null>(null);
  const [viewing, setViewing] = useState<Row | null>(null);
  const [linking, setLinking] = useState<Row | null>(null);
  const [sel, setSel] = useState<Set<string>>(new Set());
  const [selAll, setSelAll] = useState(false);
  const names = useRef(new Map<string, string>());
  const ask = useStaffAsk();
  const { busy, run, node } = useRunner();
  const fkey = JSON.stringify(f);
  const reset = () => { setPage(0); setSel(new Set()); setSelAll(false); };
  const setFilter = (k: keyof StudentFilters, v: string[]) => { setF((x) => {
    const n = { ...x, [k]: v };
    if (k === "stage") { n.grade = []; n.section = []; } if (k === "grade") n.section = [];
    return n;
  }); reset(); };

  const stages = useLoad(() => (school ? fetchOptions("stages", school) : Promise.resolve([])), [school]);
  const grades = useLoad(() => (school ? fetchOptions("grades", school, f.stage.length ? { column: "stage_id", values: f.stage } : undefined) : Promise.resolve([])), [school, f.stage.join()]);
  const sections = useLoad(() => (school ? fetchOptions("sections", school, f.grade.length ? { column: "grade_id", values: f.grade } : undefined) : Promise.resolve([])), [school, f.grade.join()]);
  const contracts = useLoad(() => (school ? fetchContractTypes(school).catch(() => []) : Promise.resolve([])), [school]);
  const tagIds = useLoad<string[] | null>(async () => { if (!tagF.length) return null; const s = new Set<string>(); for (const t of tagF) for (const id of await fetchTagIds(school, "student", t)) s.add(id); return [...s]; }, [school, tagF.join()]);
  const total = useLoad(() => (school ? fetchStudentTotal(school) : Promise.resolve(0)), [school]);
  const list = useLoad(() => (school && !(tagF.length && tagIds.loading) ? fetchStudents(school, { search, f, tagIds: tagIds.data, page }) : Promise.resolve(null)), [school, search, fkey, page, tagIds.data, tagIds.loading]);
  const rows = list.data?.rows ?? [];
  for (const r of rows) names.current.set(r["id"], r["display_name"] || r["full_name"] || "");
  const count = list.data?.count ?? 0;
  const caps = tools.caps;
  const canSelect = !!caps && (caps.bulk || caps.export || caps.tags_assign || caps.accounts || placeCan.data === true);
  const showTags = !!caps?.view;
  const filtering = !!search || Object.values(f).some((v) => v.length) || tagF.length > 0;
  const refresh = () => { list.reload(); total.reload(); tools.reloadTags(); };
  const resolveIds = async () => {
    if (!selAll) return [...sel];
    const all = await resolveAllStudentIds(school, { search, f, tagIds: tagIds.data });
    for (const r of all) names.current.set(r.id, r.name);
    return all.map((r) => r.id);
  };
  const isSel = (id: string) => selAll || sel.has(id);
  const toggle = (id: string) => { if (selAll) { setSelAll(false); setSel(new Set(rows.map((r) => r["id"]).filter((x) => x !== id))); return; } setSel((x) => { const n = new Set(x); if (n.has(id)) n.delete(id); else n.add(id); return n; }); };
  const subtitle = useMemo(() => tr("wp5.StaffStudents.1"), []);

  if (acc.loading) return <SSubPage title={tr("wp5.StaffStudents.2")} subtitle={subtitle} onBack={onBack}><StaffList loading error={false} rows={[]} emptyTitle="" onRetry={() => undefined} render={() => null} /></SSubPage>;
  if (!active || !acc.allowed) return <SSubPage title={tr("wp5.StaffStudents.2")} onBack={onBack}><Notice tone="warning">{tr("wp5.StaffStudents.3")}</Notice></SSubPage>;
  if (matching) return <ContractMatch school={school} onClose={() => setMatching(false)} onDone={refresh} />;
  return (
    <SSubPage title={tr("wp5.StaffStudents.2")} subtitle={subtitle} onBack={onBack} refreshing={list.loading} onRefresh={refresh}>
      {node}
      {!w ? <Notice tone="info">{tr("wp5.StaffStudents.4")}</Notice> : null}
      <SSection title={tr("wp5.StaffStudents.5", { v0: total.data ?? "…" })} end={ctCan.data === true ? <StaffBtn title={tr("wp5.StaffStudents.6")} variant="secondary" onPress={() => setMatching(true)} /> : undefined} />
      <SSearch value={input} onChange={(v) => { setInput(v); reset(); }} placeholder={tr("wp5.StaffStudents.7")} label={tr("wp5.StaffStudents.8")} />
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
        <MultiPick label={tr("wp5.StaffStudents.9")} options={stages.data ?? []} value={f.stage} onChange={(v) => setFilter("stage", v)} />
        <MultiPick label={tr("wp5.StaffStudents.10")} options={grades.data ?? []} value={f.grade} onChange={(v) => setFilter("grade", v)} />
        <MultiPick label={tr("wp5.StaffStudents.11")} options={sections.data ?? []} value={f.section} onChange={(v) => setFilter("section", v)} />
        <MultiPick label={tr("wp5.StaffStudents.12")} options={contracts.data?.length ? contracts.data : [{ value: "__none", label: tr("wp5.StaffStudents.13") }]} value={f.contract} onChange={(v) => setFilter("contract", v)} />
        {showTags ? <MultiPick label={tr("wp5.StaffStudents.14")} options={tools.kindTags.map((t) => ({ value: t.id, label: t.name + (t.active ? "" : tr("wp5.StaffStudents.15")) }))} value={tagF} onChange={(v) => { setTagF(v); reset(); }} empty={tr("wp5.StaffStudents.16")} /> : null}
      </View>
      {filtering ? <StaffActions><StaffBtn title={tr("wp5.StaffStudents.17")} variant="ghost" onPress={() => { setInput(""); setF(emptyFilters); setTagF([]); reset(); }} /></StaffActions> : null}
      {canSelect && (sel.size > 0 || selAll) && caps ? (
        <BulkBar kind="student" school={school} caps={caps} tags={tools.kindTags} canPlace={placeCan.data === true} count={sel.size} all={selAll} total={count} pageCount={rows.length}
          names={(id) => names.current.get(id)} onPage={() => { setSelAll(false); setSel((x) => new Set([...x, ...rows.map((r) => r["id"])])); }} onAll={() => setSelAll(true)}
          onClear={() => { setSel(new Set()); setSelAll(false); }} resolveIds={resolveIds} onDone={() => { reset(); refresh(); }} />
      ) : null}
      <StaffList loading={list.loading || (tagF.length > 0 && tagIds.loading)} error={list.error} rows={rows} emptyTitle={filtering || (total.data ?? 0) > 0 ? tr("wp5.StaffStudents.18") : tr("wp5.StaffStudents.19")} onRetry={list.reload} render={(r) => {
        const e = (r["enrollments"] as Row[] | undefined)?.find((x) => x["status"] === "active");
        const kids = (r["student_guardians"] as Row[] | undefined)?.length ?? 0;
        const miss = studentReadinessL(r);
        const noContract = !r["contract_year"] && !r["contract_status"] && !r["contract_type"];
        return (
          <StaffRow key={r["id"]} icon={GraduationCap} tone="blue" title={r["display_name"] || r["full_name"]} onPress={showTags ? () => setOpenId(r["id"]) : undefined}
            lines={[
              r["display_name"] && r["display_name"] !== r["full_name"] ? r["full_name"] : null,
              tr("wp5.StaffStudents.29", { v0: ltr(r["national_id"]), v1: ltr(r["csmart_no"]) }),
              e ? tr("wp5.StaffStudents.30", { name: e["sections"]?.grades?.name, name2: e["sections"]?.name }) : tr("wp5.StaffStudents.31"),
              miss.length ? tr("wp5.StaffStudents.33", { v0: miss.join(tr("wp5.StaffStudents.32")) }) : tr("wp5.StaffStudents.34"),
              noContract ? tr("wp5.StaffStudents.35") : tr("wp5.StaffStudents.36", { v0: r["contract_year"] ?? "—", v1: [r["contract_status"], r["contract_type"]].filter(Boolean).join(" · ") || "—" }),
            ]}
            chips={[{ label: tr("wp5.StaffStudents.37", { kids }), tone: kids ? "mint" : "danger" }, { label: studentPresenceL(r["status"]), tone: "muted" }, ...(miss.length ? [] : [{ label: tr("wp5.StaffStudents.38"), tone: "mint" as const }])]}>
            {showTags ? <TagRow tags={tools.rowTags[r["id"]] ?? []} /> : null}
            {canSelect ? <Toggle label={tr("wp5.StaffStudents.20")} on={isSel(r["id"])} onChange={() => toggle(r["id"])} /> : null}
            <StaffActions>
              <StaffBtn title={tr("wp5.StaffStudents.21")} variant="secondary" onPress={() => setViewing(r)} />
              {placeCan.data ? <StaffBtn title={tr("wp5.StaffStudents.22")} variant="secondary" onPress={() => setPlacing(r)} /> : null}
              {w ? <StaffBtn title={tr("wp5.StaffStudents.23")} variant="secondary" onPress={() => setLinking(r)} /> : null}
              {w ? <StaffBtn title={tr("wp5.StaffStudents.24")} variant="secondary" onPress={() => setEditing(r)} /> : null}
              {w ? <StaffBtn title={tr("wp5.StaffStudents.25")} variant="ghost" disabled={busy} onPress={async () => { if (await ask.confirm(tr("wp5.StaffStudents.26"), tr("wp5.StaffStudents.27"), tr("wp5.StaffStudents.25"))) await run(() => deleteRecord("students", r["id"]), tr("wp5.StaffStudents.28"), refresh); }} /> : null}
            </StaffActions>
          </StaffRow>
        );
      }} />
      <Pager page={page} count={count} size={PAGE} onPage={(p) => { setPage(p); }} />
      <PersonCardSheet kind="student" id={openId} tags={tools.kindTags} onClose={() => setOpenId(null)} onChanged={refresh} />
      <StudentEditSheet row={editing} tags={tools.kindTags} rowTags={editing ? tools.rowTags[editing["id"]] ?? [] : []} canTag={!!caps?.tags_assign} onClose={() => setEditing(null)} onSaved={refresh} onTagChanged={tools.reloadTags} />
      <PlaceSheet row={placing} school={school} onClose={() => setPlacing(null)} onDone={refresh} />
      <GuardianLinksSheet row={viewing} canWrite={w} onClose={() => setViewing(null)} onChanged={refresh} />
      <LinkAddSheet row={linking} school={school} onClose={() => setLinking(null)} onChanged={refresh} />
      {ask.node}
    </SSubPage>
  );
};
