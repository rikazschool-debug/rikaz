/**
 * الخطابات الوظيفية (HR).
 * مصدر الويب: smart-school-management → routes/_authenticated/app/hr_.letters.tsx + components/hr/letters.tsx
 * مفاتيح الصلاحية: hr_letters.view | create | review | issue | comp | templates | export (caps من hr_letter_caps؛ الخادم هو الحكم).
 */
import React, { useEffect, useState } from "react";
import { Share, View } from "react-native";
import { FileText, Plus } from "../../../lib/icons";
import { SChips, SSearch, SSection, SSubPage } from "../../../components/student/SKit";
import { AppText, TextField } from "../../../components/ui";
import { StaffActions, StaffBtn as Button, StaffList, StaffRow, useRunner, useStaffAsk, type StaffTone } from "../../../components/staff/StaffKit";
import { DataState } from "../../../components/StudentKit";
import { useAuth } from "../../../hooks/useAuth";
import { useLoad } from "../../../hooks/useLoad";
import { hrCan } from "../../../lib/staffCaps.hr-a";
import { hrEmployees, letterAct, letterCaps, letterCreate, letterGet, letterList, letterPreview, letterTemplateSave, letterTemplates, type LetterCaps, type LetterRow, type LetterTpl } from "../../../api/staff-hr-a";
import { EventLog, FormCard, HrGate, Hint, Line, PickField, SaveCancel, Tiles, Toggle, ViewOnly, ltr, stamp, ShareText } from "./kit";

export const L_STATUS: Record<string, string> = { requested: "بانتظار المراجعة", approved: "معتمد — بانتظار الإصدار", returned: "أُعيد للتعديل", rejected: "مرفوض", issued: "صادر", cancelled: "ملغى", superseded: "استُبدل بتصحيح" };
export const L_KIND: Record<string, string> = { employment: "تعريف بالعمل", salary: "تعريف بالراتب", experience: "شهادة خبرة", other: "أخرى" };
const EVENT: Record<string, string> = { request: "تقديم الطلب", resubmit: "تعديل وإعادة إرسال", "review:approve": "اعتماد", "review:return": "إرجاع للتعديل", "review:reject": "رفض", issue: "إصدار", cancel: "إلغاء", reissue: "طلب تصحيح/إعادة إصدار", open: "فتح الخطاب" };
const TONE: Record<string, StaffTone> = { issued: "mint", requested: "amber", approved: "amber", returned: "danger", rejected: "danger", cancelled: "muted", superseded: "muted" };
const kindOpts = Object.entries(L_KIND).map(([value, label]) => ({ value, label }));

type Mode = { t: "list" } | { t: "new" } | { t: "tpl" } | { t: "one"; id: string };

export const StaffHrLetters: React.FC<{ onBack: () => void }> = ({ onBack }) => {
  const { active, perms } = useAuth();
  const org = active?.orgId ?? "";
  const caps = useLoad(() => letterCaps(org), [org]);
  const [view, setView] = useState<Mode>({ t: "list" });
  const k = caps.data;
  const any = !!k && Object.values(k.caps).some(Boolean);
  const can = (a: keyof LetterCaps["caps"]) => hrCan(k?.caps[a], perms, "hr_letters", a);
  const title = view.t === "new" ? "خطاب لموظف" : view.t === "tpl" ? "قوالب الخطابات" : view.t === "one" ? "تفاصيل الخطاب" : "الخطابات";
  return (
    <SSubPage title={title} subtitle={view.t === "list" ? "طلب ← مراجعة ← إصدار برقم مرجعي" : undefined} onBack={view.t === "list" ? onBack : () => setView({ t: "list" })} refreshing={caps.loading} onRefresh={caps.reload}>
      <HrGate loading={caps.loading && !k} missing={!caps.loading && !k} error={caps.error} onRetry={caps.reload} locked={!!k && !k.enabled} forbidden={!!k && k.enabled && !any}>
        {k ? (
          view.t === "new" ? <CreateForm org={org} onDone={(id) => setView({ t: "one", id })} onClose={() => setView({ t: "list" })} />
          : view.t === "tpl" ? <Templates org={org} k={k} canComp={can("comp")} />
          : view.t === "one" ? <Detail id={view.id} />
          : <Workspace org={org} k={k} canCreate={can("create")} canView={can("view")} onOpen={(id) => setView({ t: "one", id })} onNew={() => setView({ t: "new" })} onTpl={() => setView({ t: "tpl" })} />
        ) : null}
      </HrGate>
    </SSubPage>
  );
};

function Workspace({ org, k, canCreate, canView, onOpen, onNew, onTpl }: { org: string; k: LetterCaps; canCreate: boolean; canView: boolean; onOpen: (id: string) => void; onNew: () => void; onTpl: () => void }) {
  const [status, setStatus] = useState("");
  const [template, setTemplate] = useState("");
  const [q, setQ] = useState("");
  const [qd, setQd] = useState("");
  useEffect(() => { const t = setTimeout(() => setQd(q.trim()), 350); return () => clearTimeout(t); }, [q]);
  const tpl = useLoad(() => letterTemplates(org), [org]);
  const list = useLoad(() => (canView ? letterList(org, { q: qd, status, template }) : Promise.resolve([] as LetterRow[])), [org, qd, status, template, canView]);
  const rows = list.data ?? [];
  const count = (s: string) => rows.filter((r) => r.status === s).length;
  const writes = [canCreate, k.templates_admin];
  return (
    <>
      {!writes.some(Boolean) ? <ViewOnly /> : null}
      <StaffActions>
        {canCreate ? <Button title="خطاب لموظف" onPress={onNew} /> : null}
        {k.templates_admin ? <Button title="قوالب الخطابات" variant="secondary" onPress={onTpl} /> : null}
      </StaffActions>
      {canView ? (
        <>
          <Tiles value={status} onPick={(s) => setStatus(status === s ? "" : s)} items={[{ key: "requested", label: "بانتظار المراجعة", n: count("requested") }, { key: "approved", label: "بانتظار الإصدار", n: count("approved") }, { key: "returned", label: "أُعيدت للتعديل", n: count("returned") }, { key: "issued", label: "صادرة", n: count("issued") }]} />
          <SSearch value={q} onChange={setQ} placeholder="بحث بالاسم أو الرقم المرجعي" label="بحث في الخطابات" />
          <SChips label="الحالة" value={status} onChange={setStatus} items={[{ key: "", label: "كل الحالات" }, ...Object.entries(L_STATUS).map(([key, label]) => ({ key, label }))]} />
          <PickField label="النوع" value={template} onChange={setTemplate} options={[{ value: "", label: "كل الأنواع" }, ...(tpl.data ?? []).map((t) => ({ value: t.id, label: t.name }))]} />
          {k.caps.export ? <ShareText title="الخطابات" header={["الرقم المرجعي", "الموظف", "النوع", "الحالة"]} rows={rows.map((r) => [r.ref_no, r.employee, r.template, r.status])} /> : null}
          <StaffList loading={list.loading} error={list.error} rows={rows} emptyTitle="لا توجد خطابات" onRetry={list.reload} render={(r) => (
            <StaffRow key={r.id} icon={FileText} tone={TONE[r.status] ?? "muted"} title={r.employee} onPress={() => onOpen(r.id)}
              chips={[{ label: L_STATUS[r.status] ?? r.status, tone: TONE[r.status] }, ...(r.has_comp ? [{ label: "يتضمن الراتب", tone: "amber" as StaffTone }] : [])]}
              lines={[`${r.template}${r.school ? ` · ${r.school}` : ""}`, `${r.ref_no ? `الرقم المرجعي ${ltr(r.ref_no)}` : `طُلب ${ltr(r.requested_at.slice(0, 10))}`}`]} />
          )} />
        </>
      ) : null}
    </>
  );
}

function CreateForm({ org, onDone, onClose }: { org: string; onDone: (id: string) => void; onClose: () => void }) {
  const tpl = useLoad(() => letterTemplates(org), [org]);
  const emps = useLoad(() => hrEmployees(org, null, null, "active"), [org]);
  const [v, setV] = useState({ employee: "", template: "", purpose: "", addressee: "" });
  const { busy, run, node } = useRunner();
  const types = (tpl.data ?? []).filter((t) => t.is_active);
  const template = v.template || types[0]?.id || "";
  const submit = async () => {
    if (!v.employee || !template) return;
    let id = "";
    const ok = await run(async () => { id = await letterCreate(org, v.employee, template, v.purpose, v.addressee); }, "أُنشئ طلب الخطاب");
    if (ok && id) onDone(id);
  };
  return (
    <>
      {node}
      <FormCard title="خطاب لموظف" actions={<SaveCancel onSave={submit} onCancel={onClose} busy={busy} saveLabel="إنشاء الطلب" disabled={!v.employee || !template} />}>
        {emps.error ? <Hint tone="danger">تعذّر تحميل الموظفين. اختيار الموظف يحتاج صلاحية عرض ملفات الموظفين.</Hint> : (
          <PickField label="الموظف" value={v.employee} onChange={(x) => setV({ ...v, employee: x })} placeholder="— اختر —" options={(emps.data ?? []).map((e) => ({ value: e.id, label: `${e.full_name} (${e.employee_no})` }))} />
        )}
        <PickField label="نوع الخطاب" value={template} onChange={(x) => setV({ ...v, template: x })} options={types.map((t) => ({ value: t.id, label: `${t.name}${t.has_comp ? " (يتضمن الراتب)" : ""}` }))} />
        <TextField label="الجهة الموجه إليها" value={v.addressee} onChangeText={(x) => setV({ ...v, addressee: x })} />
        <TextField label="الغرض" value={v.purpose} onChangeText={(x) => setV({ ...v, purpose: x })} />
      </FormCard>
    </>
  );
}

function Detail({ id }: { id: string }) {
  const q = useLoad(() => letterGet(id), [id]);
  const ask = useStaffAsk();
  const { busy, run, node } = useRunner();
  const [edit, setEdit] = useState<{ purpose: string; addressee: string } | null>(null);
  if (q.loading && !q.data) return <DataState loading />;
  if (q.error || !q.data) return <DataState error onRetry={q.reload} />;
  const l = q.data;
  const act = (fn: Parameters<typeof letterAct>[0], args: Record<string, unknown>, ok: string) => run(() => letterAct(fn, { _id: l.id, ...args }), ok, () => { setEdit(null); q.reload(); });
  const withReason = async (label: string, fn: Parameters<typeof letterAct>[0], extra: Record<string, unknown>, ok: string) => { const r = await ask.askText({ title: label, label: "السبب" }); if (r) await act(fn, { ...extra, _reason: r }, ok); };
  return (
    <>
      {node}{ask.node}
      <StaffRow icon={FileText} tone={TONE[l.status] ?? "muted"} title={`${l.template} — ${l.employee}`} chips={[{ label: L_STATUS[l.status] ?? l.status, tone: TONE[l.status] }]}
        lines={[`${l.school ?? ""} · طُلب ${ltr(stamp(l.requested_at))}${l.requested_by ? ` بواسطة ${l.requested_by}` : ""}`]} />
      <FormCard title="البيانات">
        <Line k="الجهة" v={l.addressee} />
        <Line k="الغرض" v={l.purpose} />
        {l.ref_no ? <Line k="الرقم المرجعي" v={`${ltr(l.ref_no)} · ${ltr(stamp(l.issued_at))}${l.issued_by ? ` · ${l.issued_by}` : ""}`} /> : null}
        {l.parent_ref ? <Line k="تصحيح للخطاب" v={ltr(l.parent_ref)} /> : null}
        {l.children.length ? <Line k="تصحيحات" v={l.children.map((c) => `${ltr(c.ref_no)} (${L_STATUS[c.status]})`).join("، ")} /> : null}
        {l.has_comp ? <Hint tone="warn">يتضمن الراتب — يظهر لصاحب الخطاب ولمن يملك صلاحيته فقط</Hint> : null}
        {l.decision_reason ? <Hint tone={l.status === "returned" || l.status === "rejected" ? "danger" : undefined}>سبب القرار: {l.decision_reason}</Hint> : null}
        {l.cancel_reason ? <Hint>سبب الإلغاء: {l.cancel_reason}</Hint> : null}
      </FormCard>
      {l.body ? (
        <FormCard title="نص الخطاب" actions={l.ref_no ? <Button title="مشاركة النص" variant="secondary" onPress={() => void Share.share({ message: `${l.template}\n${l.ref_no}\n\n${l.body}` })} /> : undefined}>
          <AppText color="#0F2A25" style={{ fontSize: 14, lineHeight: 26 }}>{l.body}</AppText>
        </FormCard>
      ) : null}
      {l.body_hidden ? <Hint>نص هذا الخطاب يتضمن الراتب ولا تملك صلاحية عرضه.</Hint> : null}
      {edit ? (
        <FormCard title="تعديل الطلب" actions={<SaveCancel busy={busy} saveLabel="حفظ وإعادة الإرسال" onSave={() => act("hr_letter_update", { _rev: l.rev, _purpose: edit.purpose, _addressee: edit.addressee }, "أُعيد إرسال الطلب")} onCancel={() => setEdit(null)} />}>
          <TextField label="الجهة الموجه إليها" value={edit.addressee} onChangeText={(x) => setEdit({ ...edit, addressee: x })} />
          <TextField label="الغرض" value={edit.purpose} onChangeText={(x) => setEdit({ ...edit, purpose: x })} />
        </FormCard>
      ) : (
        <StaffActions>
          {l.can.review ? <>
            <Button title="اعتماد" disabled={busy} onPress={() => act("hr_letter_decide", { _rev: l.rev, _decision: "approve" }, "اعتُمد الطلب")} />
            <Button title="إرجاع للتعديل" variant="secondary" disabled={busy} onPress={() => withReason("سبب الإرجاع للتعديل", "hr_letter_decide", { _rev: l.rev, _decision: "return" }, "أُعيد الطلب")} />
            <Button title="رفض" variant="secondary" disabled={busy} onPress={() => withReason("سبب الرفض", "hr_letter_decide", { _rev: l.rev, _decision: "reject" }, "رُفض الطلب")} />
          </> : null}
          {l.can.issue ? <Button title="إصدار الخطاب" disabled={busy} onPress={() => act("hr_letter_issue", { _rev: l.rev }, "صدر الخطاب")} /> : null}
          {l.can.edit ? <Button title="تعديل الطلب" variant="secondary" onPress={() => setEdit({ purpose: l.purpose ?? "", addressee: l.addressee ?? "" })} /> : null}
          {l.can.reissue ? <Button title="تصحيح / إعادة إصدار" variant="secondary" disabled={busy} onPress={() => withReason("سبب التصحيح أو إعادة الإصدار", "hr_letter_reissue", {}, "أُنشئ طلب تصحيح مرتبط بالأصل")} /> : null}
          {l.can.cancel ? <Button title={l.status === "issued" ? "إلغاء الخطاب" : "إلغاء الطلب"} variant="ghost" disabled={busy} onPress={() => withReason(l.status === "issued" ? "سبب إلغاء الخطاب الصادر" : "سبب إلغاء الطلب", "hr_letter_cancel", { _rev: l.rev }, "أُلغي")} /> : null}
        </StaffActions>
      )}
      <EventLog title="السجل" rows={(l.events ?? []).map((e) => ({ at: e.at, label: EVENT[e.action] ?? e.action, by: e.by, reason: e.reason }))} />
    </>
  );
}

type TplEdit = Partial<LetterTpl> & { body: string; name: string };
function Templates({ org, k, canComp }: { org: string; k: LetterCaps; canComp: boolean }) {
  const list = useLoad(() => letterTemplates(org), [org]);
  const [ed, setEd] = useState<TplEdit | null>(null);
  const [pvEmp, setPvEmp] = useState("");
  const emps = useLoad(() => (ed ? hrEmployees(org, null, null, "active") : Promise.resolve([])), [org, !!ed]);
  const pv = useLoad(() => (ed && ed.body ? letterPreview(org, ed.body, pvEmp || null).catch(() => null) : Promise.resolve(null)), [org, ed?.body, pvEmp]);
  const { busy, run, node } = useRunner();
  const label = (key: string) => k.vars.find((x) => x.key === key)?.label ?? key;
  const save = () => run(() => letterTemplateSave(org, ed!.id ?? null, { name: ed!.name, kind: ed!.kind ?? "other", body: ed!.body, needs_review: ed!.needs_review ?? true, employee_request: ed!.employee_request ?? true, is_active: ed!.is_active ?? true, rev: ed!.version }), "حُفظ القالب (إصدار جديد عند تغيير النص)", () => { setEd(null); list.reload(); });
  if (!ed) {
    return (
      <>
        {node}
        <Hint>النص عربي عادي مع متغيرات معروفة فقط بين {"{{ }}"}. تعديل النص يُنشئ إصدارًا جديدًا، والخطابات الصادرة تحتفظ بنصها.</Hint>
        <StaffActions><Button title="قالب جديد" onPress={() => setEd({ name: "", body: "", kind: "employment", needs_review: true, employee_request: true, is_active: true })} /></StaffActions>
        <SSection title="القوالب" icon={Plus} />
        <StaffList loading={list.loading} error={list.error} rows={list.data} emptyTitle="لا توجد قوالب" onRetry={list.reload} render={(t) => (
          <StaffRow key={t.id} icon={FileText} tone={t.is_active ? "mint" : "muted"} title={t.name} chips={[{ label: `إصدار ${t.version}` }, ...(t.has_comp ? [{ label: "يتضمن الراتب", tone: "amber" as StaffTone }] : [])]}
            lines={[`${L_KIND[t.kind] ?? t.kind} · ${t.needs_review ? "يحتاج مراجعة" : "إصدار مباشر"} · ${t.employee_request ? "يطلبه الموظف" : "بطلب من الموارد فقط"}${t.is_active ? "" : " · موقوف"}`, t.body == null && t.has_comp ? "النص مخفي: يتضمن الراتب." : null]}>
            {t.body != null ? <StaffActions><Button title="تعديل" variant="secondary" onPress={() => setEd({ ...t, body: t.body! })} /></StaffActions> : null}
          </StaffRow>
        )} />
      </>
    );
  }
  return (
    <>
      {node}
      <FormCard title={ed.id ? "تعديل القالب" : "قالب جديد"} actions={<SaveCancel onSave={save} onCancel={() => setEd(null)} busy={busy} disabled={!ed.name.trim() || !ed.body.trim()} />}>
        <TextField label="اسم القالب" value={ed.name} onChangeText={(x) => setEd({ ...ed, name: x })} />
        <PickField label="النوع" value={ed.kind ?? "other"} onChange={(x) => setEd({ ...ed, kind: x })} options={kindOpts} />
        <TextField label="نص الخطاب" value={ed.body} onChangeText={(x) => setEd({ ...ed, body: x })} multiline inputStyle={{ minHeight: 160 }} />
        <StaffActions>
          {k.vars.filter((x) => !x.comp || canComp).map((x) => <Button key={x.key} title={x.label} variant="secondary" onPress={() => setEd({ ...ed, body: ed.body + `{{${x.key}}}` })} />)}
        </StaffActions>
        <Toggle label="يحتاج مراجعة واعتمادًا قبل الإصدار" value={ed.needs_review ?? true} onChange={(v) => setEd({ ...ed, needs_review: v })} />
        <Toggle label="يستطيع الموظف طلبه من خدماتي الوظيفية" value={ed.employee_request ?? true} onChange={(v) => setEd({ ...ed, employee_request: v })} />
        <Toggle label="مفعّل" value={ed.is_active ?? true} onChange={(v) => setEd({ ...ed, is_active: v })} />
      </FormCard>
      <FormCard title="معاينة ببيانات موظف">
        <PickField label="الموظف" value={pvEmp} onChange={setPvEmp} options={[{ value: "", label: "— بدون موظف —" }, ...(emps.data ?? []).map((x) => ({ value: x.id, label: x.full_name }))]} />
        {pv.data?.unknown?.length ? <Hint tone="danger">متغيرات غير معروفة: {pv.data.unknown.join("، ")}</Hint> : null}
        {pv.data?.missing?.length ? <Hint tone="warn">بيانات ناقصة لهذا الموظف: {pv.data.missing.map(label).join("، ")} — يُمنع الإصدار حتى تُستكمل.</Hint> : null}
        <View style={{ borderRadius: 14, backgroundColor: "#F3F9F6", padding: 12, minHeight: 80 }}>
          <AppText color="#0F2A25" style={{ fontSize: 13.5, lineHeight: 25 }}>{pv.data?.text ?? (pvEmp ? "" : "اختر موظفًا لمعاينة النص بالقيم المصرح لك بها.")}</AppText>
        </View>
      </FormCard>
    </>
  );
}
