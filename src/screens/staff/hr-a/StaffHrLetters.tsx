/**
 * الخطابات الوظيفية (HR).
 * مصدر الويب: smart-school-management → routes/_authenticated/app/hr_.letters.tsx + components/hr/letters.tsx
 * مفاتيح الصلاحية: hr_letters.view | create | review | issue | comp | templates | export (caps من hr_letter_caps؛ الخادم هو الحكم).
 */
import { useTheme } from "../../../theme/ThemeProvider";
import { dk } from "../../../theme/dk";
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
import { t as tr } from "../../../i18n";

export const L_STATUS: Record<string, string> = { get requested() { return tr("wp9.587"); }, get approved() { return tr("wp9.588"); }, get returned() { return tr("wp9.589"); }, get rejected() { return tr("wp9.194"); }, get issued() { return tr("wp9.590"); }, get cancelled() { return tr("wp9.190"); }, get superseded() { return tr("wp9.591"); } };
export const L_KIND: Record<string, string> = { get employment() { return tr("wp9.592"); }, get salary() { return tr("wp9.593"); }, get experience() { return tr("wp9.594"); }, get other() { return tr("wp9.595"); } };
const EVENT: Record<string, string> = { get request() { return tr("wp9.596"); }, get resubmit() { return tr("wp9.597"); }, get "review:approve"() { return tr("wp9.598"); }, get "review:return"() { return tr("wp9.599"); }, get "review:reject"() { return tr("wp9.378"); }, get issue() { return tr("wp9.600"); }, get cancel() { return tr("wp9.217"); }, get reissue() { return tr("wp9.601"); }, get open() { return tr("wp9.602"); } };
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
  const title = view.t === "new" ? tr("wp9.603") : view.t === "tpl" ? tr("wp9.604") : view.t === "one" ? tr("wp9.605") : tr("wp9.606");
  return (
    <SSubPage title={title} subtitle={view.t === "list" ? tr("wp9.607") : undefined} onBack={view.t === "list" ? onBack : () => setView({ t: "list" })} refreshing={caps.loading} onRefresh={caps.reload}>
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
        {canCreate ? <Button title={tr("wp9.603")} onPress={onNew} /> : null}
        {k.templates_admin ? <Button title={tr("wp9.604")} variant="secondary" onPress={onTpl} /> : null}
      </StaffActions>
      {canView ? (
        <>
          <Tiles value={status} onPick={(s) => setStatus(status === s ? "" : s)} items={[{ key: "requested", label: tr("wp9.587"), n: count("requested") }, { key: "approved", label: tr("wp9.608"), n: count("approved") }, { key: "returned", label: tr("wp9.609"), n: count("returned") }, { key: "issued", label: tr("wp9.610"), n: count("issued") }]} />
          <SSearch value={q} onChange={setQ} placeholder={tr("wp9.611")} label={tr("wp9.612")} />
          <SChips label={tr("wp9.242")} value={status} onChange={setStatus} items={[{ key: "", label: tr("wp9.243") }, ...Object.entries(L_STATUS).map(([key, label]) => ({ key, label }))]} />
          <PickField label={tr("wp9.244")} value={template} onChange={setTemplate} options={[{ value: "", label: tr("wp9.245") }, ...(tpl.data ?? []).map((t) => ({ value: t.id, label: t.name }))]} />
          {k.caps.export ? <ShareText title={tr("wp9.606")} header={[tr("wp9.613"), tr("wp9.252"), tr("wp9.244"), tr("wp9.242")]} rows={rows.map((r) => [r.ref_no, r.employee, r.template, r.status])} /> : null}
          <StaffList loading={list.loading} error={list.error} rows={rows} emptyTitle={tr("wp9.614")} onRetry={list.reload} render={(r) => (
            <StaffRow key={r.id} icon={FileText} tone={TONE[r.status] ?? "muted"} title={r.employee} onPress={() => onOpen(r.id)}
              chips={[{ label: L_STATUS[r.status] ?? r.status, tone: TONE[r.status] }, ...(r.has_comp ? [{ label: tr("wp9.615"), tone: "amber" as StaffTone }] : [])]}
              lines={[`${r.template}${r.school ? ` · ${r.school}` : ""}`, tr("wp9.616", { p0: r.ref_no ? tr("wp9.1232", { p0: ltr(r.ref_no) }) : tr("wp9.1233", { p0: ltr(r.requested_at.slice(0, 10)) }) })]} />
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
    const ok = await run(async () => { id = await letterCreate(org, v.employee, template, v.purpose, v.addressee); }, tr("wp9.617"));
    if (ok && id) onDone(id);
  };
  return (
    <>
      {node}
      <FormCard title={tr("wp9.603")} actions={<SaveCancel onSave={submit} onCancel={onClose} busy={busy} saveLabel={tr("wp9.618")} disabled={!v.employee || !template} />}>
        {emps.error ? <Hint tone="danger">{tr("wp9.1166")}</Hint> : (
          <PickField label={tr("wp9.252")} value={v.employee} onChange={(x) => setV({ ...v, employee: x })} placeholder={tr("wp9.159")} options={(emps.data ?? []).map((e) => ({ value: e.id, label: `${e.full_name} (${e.employee_no})` }))} />
        )}
        <PickField label={tr("wp9.619")} value={template} onChange={(x) => setV({ ...v, template: x })} options={types.map((t) => ({ value: t.id, label: tr("wp9.51", { p0: t.name, p1: t.has_comp ? tr("wp9.1234") : "" }) }))} />
        <TextField label={tr("wp9.620")} value={v.addressee} onChangeText={(x) => setV({ ...v, addressee: x })} />
        <TextField label={tr("wp9.621")} value={v.purpose} onChangeText={(x) => setV({ ...v, purpose: x })} />
      </FormCard>
    </>
  );
}

function Detail({ id }: { id: string }) {
  const th = useTheme();
  const q = useLoad(() => letterGet(id), [id]);
  const ask = useStaffAsk();
  const { busy, run, node } = useRunner();
  const [edit, setEdit] = useState<{ purpose: string; addressee: string } | null>(null);
  if (q.loading && !q.data) return <DataState loading />;
  if (q.error || !q.data) return <DataState error onRetry={q.reload} />;
  const l = q.data;
  const act = (fn: Parameters<typeof letterAct>[0], args: Record<string, unknown>, ok: string) => run(() => letterAct(fn, { _id: l.id, ...args }), ok, () => { setEdit(null); q.reload(); });
  const withReason = async (label: string, fn: Parameters<typeof letterAct>[0], extra: Record<string, unknown>, ok: string) => { const r = await ask.askText({ title: label, label: tr("wp9.259") }); if (r) await act(fn, { ...extra, _reason: r }, ok); };
  return (
    <>
      {node}{ask.node}
      <StaffRow icon={FileText} tone={TONE[l.status] ?? "muted"} title={`${l.template} — ${l.employee}`} chips={[{ label: L_STATUS[l.status] ?? l.status, tone: TONE[l.status] }]}
        lines={[tr("wp9.622", { p0: l.school ?? "", p1: ltr(stamp(l.requested_at)), p2: l.requested_by ? tr("wp9.513", { p0: l.requested_by }) : "" })]} />
      <FormCard title={tr("wp9.623")}>
        <Line k={tr("wp9.624")} v={l.addressee} />
        <Line k={tr("wp9.621")} v={l.purpose} />
        {l.ref_no ? <Line k={tr("wp9.613")} v={`${ltr(l.ref_no)} · ${ltr(stamp(l.issued_at))}${l.issued_by ? ` · ${l.issued_by}` : ""}`} /> : null}
        {l.parent_ref ? <Line k={tr("wp9.625")} v={ltr(l.parent_ref)} /> : null}
        {l.children.length ? <Line k={tr("wp9.626")} v={l.children.map((c) => `${ltr(c.ref_no)} (${L_STATUS[c.status]})`).join(tr("wp9.144"))} /> : null}
        {l.has_comp ? <Hint tone="warn">{tr("wp9.1167")}</Hint> : null}
        {l.decision_reason ? <Hint tone={l.status === "returned" || l.status === "rejected" ? "danger" : undefined}>{tr("wp9.1168", { p0: l.decision_reason })}</Hint> : null}
        {l.cancel_reason ? <Hint>{tr("wp9.1169", { p0: l.cancel_reason })}</Hint> : null}
      </FormCard>
      {l.body ? (
        <FormCard title={tr("wp9.627")} actions={l.ref_no ? <Button title={tr("wp9.628")} variant="secondary" onPress={() => void Share.share({ message: `${l.template}\n${l.ref_no}\n\n${l.body}` })} /> : undefined}>
          <AppText color={dk(th, "#0F2A25", "fg")} style={{ fontSize: 14, lineHeight: 26 }}>{l.body}</AppText>
        </FormCard>
      ) : null}
      {l.body_hidden ? <Hint>{tr("wp9.1170")}</Hint> : null}
      {edit ? (
        <FormCard title={tr("wp9.629")} actions={<SaveCancel busy={busy} saveLabel={tr("wp9.630")} onSave={() => act("hr_letter_update", { _rev: l.rev, _purpose: edit.purpose, _addressee: edit.addressee }, tr("wp9.631"))} onCancel={() => setEdit(null)} />}>
          <TextField label={tr("wp9.620")} value={edit.addressee} onChangeText={(x) => setEdit({ ...edit, addressee: x })} />
          <TextField label={tr("wp9.621")} value={edit.purpose} onChangeText={(x) => setEdit({ ...edit, purpose: x })} />
        </FormCard>
      ) : (
        <StaffActions>
          {l.can.review ? <>
            <Button title={tr("wp9.598")} disabled={busy} onPress={() => act("hr_letter_decide", { _rev: l.rev, _decision: "approve" }, tr("wp9.632"))} />
            <Button title={tr("wp9.599")} variant="secondary" disabled={busy} onPress={() => withReason(tr("wp9.633"), "hr_letter_decide", { _rev: l.rev, _decision: "return" }, tr("wp9.634"))} />
            <Button title={tr("wp9.378")} variant="secondary" disabled={busy} onPress={() => withReason(tr("wp9.635"), "hr_letter_decide", { _rev: l.rev, _decision: "reject" }, tr("wp9.636"))} />
          </> : null}
          {l.can.issue ? <Button title={tr("wp9.637")} disabled={busy} onPress={() => act("hr_letter_issue", { _rev: l.rev }, tr("wp9.638"))} /> : null}
          {l.can.edit ? <Button title={tr("wp9.629")} variant="secondary" onPress={() => setEdit({ purpose: l.purpose ?? "", addressee: l.addressee ?? "" })} /> : null}
          {l.can.reissue ? <Button title={tr("wp9.639")} variant="secondary" disabled={busy} onPress={() => withReason(tr("wp9.640"), "hr_letter_reissue", {}, tr("wp9.641"))} /> : null}
          {l.can.cancel ? <Button title={l.status === "issued" ? tr("wp9.642") : tr("wp9.643")} variant="ghost" disabled={busy} onPress={() => withReason(l.status === "issued" ? tr("wp9.644") : tr("wp9.645"), "hr_letter_cancel", { _rev: l.rev }, tr("wp9.646"))} /> : null}
        </StaffActions>
      )}
      <EventLog title={tr("wp9.647")} rows={(l.events ?? []).map((e) => ({ at: e.at, label: EVENT[e.action] ?? e.action, by: e.by, reason: e.reason }))} />
    </>
  );
}

type TplEdit = Partial<LetterTpl> & { body: string; name: string };
function Templates({ org, k, canComp }: { org: string; k: LetterCaps; canComp: boolean }) {
  const th = useTheme();
  const list = useLoad(() => letterTemplates(org), [org]);
  const [ed, setEd] = useState<TplEdit | null>(null);
  const [pvEmp, setPvEmp] = useState("");
  const emps = useLoad(() => (ed ? hrEmployees(org, null, null, "active") : Promise.resolve([])), [org, !!ed]);
  const pv = useLoad(() => (ed && ed.body ? letterPreview(org, ed.body, pvEmp || null).catch(() => null) : Promise.resolve(null)), [org, ed?.body, pvEmp]);
  const { busy, run, node } = useRunner();
  const label = (key: string) => k.vars.find((x) => x.key === key)?.label ?? key;
  const save = () => run(() => letterTemplateSave(org, ed!.id ?? null, { name: ed!.name, kind: ed!.kind ?? "other", body: ed!.body, needs_review: ed!.needs_review ?? true, employee_request: ed!.employee_request ?? true, is_active: ed!.is_active ?? true, rev: ed!.version }), tr("wp9.648"), () => { setEd(null); list.reload(); });
  if (!ed) {
    return (
      <>
        {node}
        <Hint>{tr("wp9.1171")} {"{{ }}"}{tr("wp9.1172")}</Hint>
        <StaffActions><Button title={tr("wp9.359")} onPress={() => setEd({ name: "", body: "", kind: "employment", needs_review: true, employee_request: true, is_active: true })} /></StaffActions>
        <SSection title={tr("wp9.238")} icon={Plus} />
        <StaffList loading={list.loading} error={list.error} rows={list.data} emptyTitle={tr("wp9.364")} onRetry={list.reload} render={(t) => (
          <StaffRow key={t.id} icon={FileText} tone={t.is_active ? "mint" : "muted"} title={t.name} chips={[{ label: tr("wp9.649", { p0: t.version }) }, ...(t.has_comp ? [{ label: tr("wp9.615"), tone: "amber" as StaffTone }] : [])]}
            lines={[tr("wp9.650", { p0: L_KIND[t.kind] ?? t.kind, p1: t.needs_review ? tr("wp9.71") : tr("wp9.1235"), p2: t.employee_request ? tr("wp9.1236") : tr("wp9.1237"), p3: t.is_active ? "" : tr("wp9.1238") }), t.body == null && t.has_comp ? tr("wp9.651") : null]}>
            {t.body != null ? <StaffActions><Button title={tr("wp9.278")} variant="secondary" onPress={() => setEd({ ...t, body: t.body! })} /></StaffActions> : null}
          </StaffRow>
        )} />
      </>
    );
  }
  return (
    <>
      {node}
      <FormCard title={ed.id ? tr("wp9.358") : tr("wp9.359")} actions={<SaveCancel onSave={save} onCancel={() => setEd(null)} busy={busy} disabled={!ed.name.trim() || !ed.body.trim()} />}>
        <TextField label={tr("wp9.361")} value={ed.name} onChangeText={(x) => setEd({ ...ed, name: x })} />
        <PickField label={tr("wp9.244")} value={ed.kind ?? "other"} onChange={(x) => setEd({ ...ed, kind: x })} options={kindOpts} />
        <TextField label={tr("wp9.627")} value={ed.body} onChangeText={(x) => setEd({ ...ed, body: x })} multiline inputStyle={{ minHeight: 160 }} />
        <StaffActions>
          {k.vars.filter((x) => !x.comp || canComp).map((x) => <Button key={x.key} title={x.label} variant="secondary" onPress={() => setEd({ ...ed, body: ed.body + `{{${x.key}}}` })} />)}
        </StaffActions>
        <Toggle label={tr("wp9.652")} value={ed.needs_review ?? true} onChange={(v) => setEd({ ...ed, needs_review: v })} />
        <Toggle label={tr("wp9.653")} value={ed.employee_request ?? true} onChange={(v) => setEd({ ...ed, employee_request: v })} />
        <Toggle label={tr("wp9.432")} value={ed.is_active ?? true} onChange={(v) => setEd({ ...ed, is_active: v })} />
      </FormCard>
      <FormCard title={tr("wp9.654")}>
        <PickField label={tr("wp9.252")} value={pvEmp} onChange={setPvEmp} options={[{ value: "", label: tr("wp9.655") }, ...(emps.data ?? []).map((x) => ({ value: x.id, label: x.full_name }))]} />
        {pv.data?.unknown?.length ? <Hint tone="danger">{tr("wp9.1173", { p0: pv.data.unknown.join(tr("wp9.144")) })}</Hint> : null}
        {pv.data?.missing?.length ? <Hint tone="warn">{tr("wp9.1174", { p0: pv.data.missing.map(label).join(tr("wp9.144")) })}</Hint> : null}
        <View style={{ borderRadius: 14, backgroundColor: dk(th, "#F3F9F6", "bg"), padding: 12, minHeight: 80 }}>
          <AppText color="#0F2A25" style={{ fontSize: 13.5, lineHeight: 25 }}>{pv.data?.text ?? (pvEmp ? "" : tr("wp9.656"))}</AppText>
        </View>
      </FormCard>
    </>
  );
}
