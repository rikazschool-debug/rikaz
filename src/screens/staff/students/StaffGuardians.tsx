/** أولياء الأمور (إدارة). مصدر الويب: src/routes/_authenticated/app/guardians.tsx (+ crud-page, person-card, bulk-bar, guardian-quick-add).
 *  الصلاحيات: people_family.view | people_family.edit (إضافة/تعديل/حذف/توثيق/سجل الجوال)، staff_view، pp_caps (البطاقة والوسوم والإجراءات الجماعية).
 *  الهوية والجوال كاملة لمن يدير الطلاب أو يملك التعديل، وإلا آخر 3 أرقام. الخادم هو الحكم. */
import React, { useRef, useState } from "react";
import { View } from "react-native";
import { Users } from "../../../lib/icons";
import { Notice } from "../../../components/ui";
import { SSearch, SSection, SSubPage } from "../../../components/student/SKit";
import { useChoose } from "../../../components/ChoiceSheet";
import { StaffActions, StaffBtn, StaffList, StaffRow, useRunner, useStaffAsk } from "../../../components/staff/StaffKit";
import { deleteRecord, fetchGuardians, fetchGuardianTotal, fetchOutbox, fetchTagIds, guardianReadiness, localPhone, maskTail, MSG_STATE, PAGE, resolveAllGuardianIds, type Row } from "../../../api/staff-students";
import { useAuth } from "../../../hooks/useAuth";
import { useLoad } from "../../../hooks/useLoad";
import { canEditPeople, seesFullIds } from "../../../lib/staffCaps.students";
import { BulkBar } from "./BulkBar";
import { GuardianImport } from "./GuardianImport";
import { GuardianDetailSheet, GuardianFormSheet } from "./GuardianSheets";
import { useDebounced, usePeopleAccess, usePersonTools } from "./hooks";
import { MultiPick, Pager, TagRow, Toggle, ltr } from "./kit";
import { PersonCardSheet } from "./PersonCardSheet";

const KIDS = [{ value: "0", label: "بلا أبناء" }, { value: "1", label: "ابن واحد" }, { value: "2", label: "ابنان" }, { value: "3", label: "3 أبناء" }, { value: "4", label: "4 أبناء فأكثر" }];

export const StaffGuardians: React.FC<{ onBack: () => void }> = ({ onBack }) => {
  const { perms, active } = useAuth();
  const acc = usePeopleAccess("guardians");
  const school = acc.school;
  const w = canEditPeople(perms);
  const full = !!active && seesFullIds(active.role, perms);
  const tools = usePersonTools(school, "guardian", true);
  const [importing, setImporting] = useState(false);
  const [input, setInput] = useState(""); const search = useDebounced(input);
  const [kids, setKids] = useState(""); const [tagF, setTagF] = useState<string[]>([]);
  const [page, setPage] = useState(0);
  const [openId, setOpenId] = useState<string | null>(null);
  const [viewing, setViewing] = useState<Row | null>(null);
  const [form, setForm] = useState<{ row: Row | null } | null>(null);
  const [sel, setSel] = useState<Set<string>>(new Set()); const [selAll, setSelAll] = useState(false);
  const names = useRef(new Map<string, string>());
  const ask = useStaffAsk(); const { busy, run, node } = useRunner(); const [choose, chooseNode] = useChoose();
  const reset = () => { setPage(0); setSel(new Set()); setSelAll(false); };
  const total = useLoad(() => (school ? fetchGuardianTotal(school) : Promise.resolve(0)), [school]);
  const outbox = useLoad(() => (school ? fetchOutbox(school) : Promise.resolve({} as Record<string, string>)), [school]);
  const tagIds = useLoad<string[] | null>(async () => { if (!tagF.length) return null; const s = new Set<string>(); for (const t of tagF) for (const id of await fetchTagIds(school, "guardian", t)) s.add(id); return [...s]; }, [school, tagF.join()]);
  const list = useLoad(() => (school && !(tagF.length && tagIds.loading) ? fetchGuardians(school, { search, kids, tagIds: tagIds.data, page }) : Promise.resolve(null)), [school, search, kids, page, tagIds.data, tagIds.loading]);
  const rows = list.data?.rows ?? []; const count = list.data?.count ?? 0;
  for (const r of rows) names.current.set(r["id"], r["display_name"] || r["full_name"] || "");
  const caps = tools.caps; const showTags = !!caps?.view;
  const canSelect = !!caps && (caps.bulk || caps.export || caps.tags_assign || caps.accounts);
  const filtering = !!search || !!kids;
  const refresh = () => { list.reload(); total.reload(); tools.reloadTags(); outbox.reload(); };
  const id = (v: string | null) => (v ? (full ? v : maskTail(v)) : "—");
  const ph = (v: string | null) => (v ? (full ? localPhone(v) : maskTail(localPhone(v))) : "—");
  const resolveIds = async () => {
    if (!selAll) return [...sel];
    const all = await resolveAllGuardianIds(school, { search, kids, tagIds: tagIds.data });
    for (const r of all) names.current.set(r.id, r.name);
    return all.map((r) => r.id);
  };
  const isSel = (x: string) => selAll || sel.has(x);
  const toggle = (x: string) => { if (selAll) { setSelAll(false); setSel(new Set(rows.map((r) => r["id"]).filter((y) => y !== x))); return; } setSel((s) => { const n = new Set(s); if (n.has(x)) n.delete(x); else n.add(x); return n; }); };
  const subtitle = "سجل واحد لكل ولي أمر يجمع أبناءه. الجوال المعتمد هنا هو الذي يُرسل إليه رمز الدخول، وكل تغيير عليه يُسجّل.";
  if (acc.loading) return <SSubPage title="أولياء الأمور" subtitle={subtitle} onBack={onBack}><StaffList loading error={false} rows={[]} emptyTitle="" onRetry={() => undefined} render={() => null} /></SSubPage>;
  if (!active || !acc.allowed) return <SSubPage title="أولياء الأمور" onBack={onBack}><Notice tone="warning">لا تملك صلاحية الاطلاع على هذا القسم.</Notice></SSubPage>;
  if (importing) return <GuardianImport school={school} onClose={() => setImporting(false)} onDone={refresh} />;
  return (
    <SSubPage title="أولياء الأمور" subtitle={subtitle} onBack={onBack} refreshing={list.loading} onRefresh={refresh}>
      {node}
      {!w ? <Notice tone="info">عرض فقط. الإضافة والتعديل والحذف والتوثيق لمن يملك صلاحية «تعديل بيانات الأسرة».</Notice> : null}
      <SSection title={`أولياء الأمور (${total.data ?? "…"})`} end={w ? <View style={{ flexDirection: "row", gap: 8 }}><StaffBtn title="استيراد أولياء الأمور والعلاقات" variant="secondary" onPress={() => setImporting(true)} /><StaffBtn title="إضافة" onPress={() => setForm({ row: null })} /></View> : undefined} />
      <SSearch value={input} onChange={(v) => { setInput(v); reset(); }} placeholder="ابحث في أولياء الأمور…" label="بحث في أولياء الأمور" />
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
        <StaffBtn title={`عدد الأبناء: ${KIDS.find((k) => k.value === kids)?.label ?? "الكل"}`} variant="secondary" onPress={() => choose("عدد الأبناء", ["", ...KIDS.map((k) => k.value)], (v) => { setKids(v); reset(); }, (v) => (v ? KIDS.find((k) => k.value === v)!.label : "الكل"), kids)} />
        {showTags ? <MultiPick label="الوسوم" options={tools.kindTags.map((t) => ({ value: t.id, label: t.name + (t.active ? "" : " (معطل)") }))} value={tagF} onChange={(v) => { setTagF(v); reset(); }} empty="لا توجد وسوم بعد — أضفها من قسم «الوسوم»" /> : null}
        {filtering || tagF.length ? <StaffBtn title="مسح الفلاتر" variant="ghost" onPress={() => { setInput(""); setKids(""); setTagF([]); reset(); }} /> : null}
      </View>
      {canSelect && (sel.size > 0 || selAll) && caps ? (
        <BulkBar kind="guardian" school={school} caps={caps} tags={tools.kindTags} canPlace={false} count={sel.size} all={selAll} total={count} pageCount={rows.length} names={(x) => names.current.get(x)}
          onPage={() => { setSelAll(false); setSel((x) => new Set([...x, ...rows.map((r) => r["id"])])); }} onAll={() => setSelAll(true)} onClear={() => { setSel(new Set()); setSelAll(false); }} resolveIds={resolveIds} onDone={() => { reset(); refresh(); }} />
      ) : null}
      <StaffList loading={list.loading || (tagF.length > 0 && tagIds.loading)} error={list.error} rows={rows} emptyTitle={filtering || tagF.length || (total.data ?? 0) > 0 ? "لا نتائج مطابقة" : "لا توجد سجلات"} onRetry={list.reload} render={(r) => {
        const l = (r["student_guardians"] ?? []) as Row[]; const v = l.filter((x) => x["verified"]).length; const miss = guardianReadiness(r);
        return (
          <StaffRow key={r["id"]} icon={Users} tone="danger" title={r["display_name"] || r["full_name"]} onPress={() => setViewing(r)}
            lines={[r["display_name"] && r["display_name"] !== r["full_name"] ? r["full_name"] : null, `الهوية: ${ltr(id(r["national_id"]))}`, `الجوال: ${ltr(ph(r["phone"]))}`, `الأبناء: ${l.length}${l.length > v ? ` (${l.length - v} بانتظار التوثيق)` : ""}`, `إشعار التجهيز: ${MSG_STATE[outbox.data?.[r["id"]] ?? ""] ?? "—"}`, miss.length ? `ينقص: ${miss.join("، ")}` : "جاهز للدخول"]}
            chips={[{ label: r["user_id"] ? "مرتبط" : "بلا حساب", tone: r["user_id"] ? "mint" : "muted" }, ...(miss.length ? [] : [{ label: "جاهز", tone: "mint" as const }])]}>
            {showTags ? <TagRow tags={tools.rowTags[r["id"]] ?? []} /> : null}
            {canSelect ? <Toggle label="تحديد" on={isSel(r["id"])} onChange={() => toggle(r["id"])} /> : null}
            <StaffActions>
              {showTags ? <StaffBtn title="البطاقة" variant="secondary" onPress={() => setOpenId(r["id"])} /> : null}
              {w ? <StaffBtn title="تعديل" variant="secondary" onPress={() => setForm({ row: r })} /> : null}
              {w ? <StaffBtn title="حذف" variant="ghost" disabled={busy} onPress={async () => { if (await ask.confirm("تأكيد الحذف؟", "لن يُحذف السجل إن كان مرتبطًا بسجلات أخرى.", "حذف")) await run(() => deleteRecord("guardians", r["id"]), "تم الحذف", refresh); }} /> : null}
            </StaffActions>
          </StaffRow>
        );
      }} />
      <Pager page={page} count={count} size={PAGE} onPage={setPage} />
      <PersonCardSheet kind="guardian" id={openId} tags={tools.kindTags} onClose={() => setOpenId(null)} onChanged={refresh} />
      <GuardianDetailSheet row={viewing} canManage={w} onClose={() => setViewing(null)} onChanged={refresh} />
      <GuardianFormSheet open={!!form} row={form?.row ?? null} school={school} tags={tools.kindTags} rowTags={form?.row ? tools.rowTags[form.row["id"]] ?? [] : []} canTag={!!caps?.tags_assign} onClose={() => setForm(null)} onSaved={refresh} onTagChanged={tools.reloadTags} />
      {ask.node}{chooseNode}
    </SSubPage>
  );
};
