/** الطلاب والتسكين (إدارة). مصدر الويب: src/routes/_authenticated/app/students.tsx (+ crud-page, person-card, bulk-bar, placement-history, guardian-link-panel).
 *  الصلاحيات: people_family.view | people_family.edit (التعديل/الحذف/الربط)، can_place_students (التسكين)، staff_view (قراءة لمن لا يملك القسم بدوره)،
 *  pp_caps (view/tags_assign/bulk/accounts للبطاقة والوسوم والإجراءات الجماعية). الخادم هو الحكم. */
import React, { useMemo, useRef, useState } from "react";
import { View } from "react-native";
import { GraduationCap } from "../../../lib/icons";
import { Notice } from "../../../components/ui";
import { SSearch, SSection, SSubPage } from "../../../components/student/SKit";
import { StaffActions, StaffBtn, StaffList, StaffRow, useRunner, useStaffAsk } from "../../../components/staff/StaffKit";
import { deleteRecord, emptyFilters, fetchCanPlace, fetchContractTypes, fetchOptions, fetchStudents, fetchStudentTotal, fetchTagIds, PAGE, resolveAllStudentIds, studentPresence, studentReadiness, type Row, type StudentFilters } from "../../../api/staff-students";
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
  const subtitle = useMemo(() => "ملف الطالب، ربط ولي الأمر، والتسكين في الشعبة. لا يلزم أن يكون للطالب حساب دخول.", []);

  if (acc.loading) return <SSubPage title="الطلاب والتسكين" subtitle={subtitle} onBack={onBack}><StaffList loading error={false} rows={[]} emptyTitle="" onRetry={() => undefined} render={() => null} /></SSubPage>;
  if (!active || !acc.allowed) return <SSubPage title="الطلاب والتسكين" onBack={onBack}><Notice tone="warning">لا تملك صلاحية الاطلاع على هذا القسم.</Notice></SSubPage>;
  if (matching) return <ContractMatch school={school} onClose={() => setMatching(false)} onDone={refresh} />;
  return (
    <SSubPage title="الطلاب والتسكين" subtitle={subtitle} onBack={onBack} refreshing={list.loading} onRefresh={refresh}>
      {node}
      {!w ? <Notice tone="info">عرض فقط. التعديل والحذف وربط أولياء الأمور لمن يملك صلاحية «تعديل بيانات الأسرة».</Notice> : null}
      <SSection title={`الطلاب (${total.data ?? "…"})`} end={ctCan.data === true ? <StaffBtn title="مطابقة العقود" variant="secondary" onPress={() => setMatching(true)} /> : undefined} />
      <SSearch value={input} onChange={(v) => { setInput(v); reset(); }} placeholder="اسم الطالب أو رقم هويته" label="بحث في الطلاب" />
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
        <MultiPick label="المرحلة" options={stages.data ?? []} value={f.stage} onChange={(v) => setFilter("stage", v)} />
        <MultiPick label="الصف" options={grades.data ?? []} value={f.grade} onChange={(v) => setFilter("grade", v)} />
        <MultiPick label="الشعبة" options={sections.data ?? []} value={f.section} onChange={(v) => setFilter("section", v)} />
        <MultiPick label="نوع العقد" options={contracts.data?.length ? contracts.data : [{ value: "__none", label: "لا يوجد" }]} value={f.contract} onChange={(v) => setFilter("contract", v)} />
        {showTags ? <MultiPick label="الوسوم" options={tools.kindTags.map((t) => ({ value: t.id, label: t.name + (t.active ? "" : " (معطل)") }))} value={tagF} onChange={(v) => { setTagF(v); reset(); }} empty="لا توجد وسوم بعد — أضفها من قسم «الوسوم»" /> : null}
      </View>
      {filtering ? <StaffActions><StaffBtn title="مسح الفلاتر" variant="ghost" onPress={() => { setInput(""); setF(emptyFilters); setTagF([]); reset(); }} /></StaffActions> : null}
      {canSelect && (sel.size > 0 || selAll) && caps ? (
        <BulkBar kind="student" school={school} caps={caps} tags={tools.kindTags} canPlace={placeCan.data === true} count={sel.size} all={selAll} total={count} pageCount={rows.length}
          names={(id) => names.current.get(id)} onPage={() => { setSelAll(false); setSel((x) => new Set([...x, ...rows.map((r) => r["id"])])); }} onAll={() => setSelAll(true)}
          onClear={() => { setSel(new Set()); setSelAll(false); }} resolveIds={resolveIds} onDone={() => { reset(); refresh(); }} />
      ) : null}
      <StaffList loading={list.loading || (tagF.length > 0 && tagIds.loading)} error={list.error} rows={rows} emptyTitle={filtering || (total.data ?? 0) > 0 ? "لا نتائج مطابقة" : "لا توجد سجلات"} onRetry={list.reload} render={(r) => {
        const e = (r["enrollments"] as Row[] | undefined)?.find((x) => x["status"] === "active");
        const kids = (r["student_guardians"] as Row[] | undefined)?.length ?? 0;
        const miss = studentReadiness(r);
        const noContract = !r["contract_year"] && !r["contract_status"] && !r["contract_type"];
        return (
          <StaffRow key={r["id"]} icon={GraduationCap} tone="blue" title={r["display_name"] || r["full_name"]} onPress={showTags ? () => setOpenId(r["id"]) : undefined}
            lines={[
              r["display_name"] && r["display_name"] !== r["full_name"] ? r["full_name"] : null,
              `الهوية: ${ltr(r["national_id"])} · C\u2011Smart ${ltr(r["csmart_no"])}`,
              e ? `${e["sections"]?.grades?.name} / شعبة ${e["sections"]?.name}` : "غير مسكّن",
              miss.length ? `ينقص: ${miss.join("، ")}` : "جاهز للدخول",
              noContract ? "لا يوجد عقد" : `العقد: ${r["contract_year"] ?? "—"} · ${[r["contract_status"], r["contract_type"]].filter(Boolean).join(" · ") || "—"}`,
            ]}
            chips={[{ label: `أولياء الأمور: ${kids}`, tone: kids ? "mint" : "danger" }, { label: studentPresence(r["status"]), tone: "muted" }, ...(miss.length ? [] : [{ label: "جاهز", tone: "mint" as const }])]}>
            {showTags ? <TagRow tags={tools.rowTags[r["id"]] ?? []} /> : null}
            {canSelect ? <Toggle label="تحديد" on={isSel(r["id"])} onChange={() => toggle(r["id"])} /> : null}
            <StaffActions>
              <StaffBtn title="ولي الأمر والحساب" variant="secondary" onPress={() => setViewing(r)} />
              {placeCan.data ? <StaffBtn title="تسكين" variant="secondary" onPress={() => setPlacing(r)} /> : null}
              {w ? <StaffBtn title="أولياء الأمر المرتبطون" variant="secondary" onPress={() => setLinking(r)} /> : null}
              {w ? <StaffBtn title="تعديل" variant="secondary" onPress={() => setEditing(r)} /> : null}
              {w ? <StaffBtn title="حذف" variant="ghost" disabled={busy} onPress={async () => { if (await ask.confirm("تأكيد الحذف؟", "لن يُحذف السجل إن كان مرتبطًا بسجلات أخرى.", "حذف")) await run(() => deleteRecord("students", r["id"]), "تم الحذف", refresh); }} /> : null}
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
