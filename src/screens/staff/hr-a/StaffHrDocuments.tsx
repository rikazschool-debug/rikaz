/**
 * مستندات الموظفين (HR).
 * مصدر الويب: hr_.documents.tsx + components/hr/documents.tsx
 * مفاتيح الصلاحية: hr_documents.view | sensitive | upload | review | download | export | settings (+ types_admin) من hr_doc_caps.
 */
import React, { useEffect, useState } from "react";
import { Linking } from "react-native";
import * as DocumentPicker from "expo-document-picker";
import { FileText } from "../../../lib/icons";
import { SChips, SSearch, SSubPage } from "../../../components/student/SKit";
import { TextField } from "../../../components/ui";
import { DateField } from "../../../components/DateField";
import { StaffActions, StaffBtn as Button, StaffList, StaffRow, useRunner, useStaffAsk, type StaffTone } from "../../../components/staff/StaffKit";
import { DataState } from "../../../components/StudentKit";
import { useAuth } from "../../../hooks/useAuth";
import { useLoad } from "../../../hooks/useLoad";
import { hrCan } from "../../../lib/staffCaps.hr-a";
import { docCaps, docFileUrl, docGet, docList, docReview, docTypeSave, docTypes, docUpload, hrEmployees, type DocCaps, type DocRow, type DocType, type DocVersion } from "../../../api/staff-hr-a";
import { EventLog, FormCard, HrGate, Hint, PickField, SaveCancel, Tiles, Toggle, ViewOnly, ltr, day, ShareText } from "./kit";
import { t as tr } from "../../../i18n";

export const D_STATUS: Record<string, string> = { get missing() { return tr("wp9.367"); }, get required() { return tr("wp9.368"); }, get under_review() { return tr("wp9.369"); }, get accepted() { return tr("wp9.370"); }, get rejected() { return tr("wp9.371"); }, get expired() { return tr("wp9.372"); } };
const DV_STATUS: Record<string, string> = { get under_review() { return tr("wp9.369"); }, get accepted() { return tr("wp9.373"); }, get rejected() { return tr("wp9.374"); }, get superseded() { return tr("wp9.375"); } };
const D_EVENT: Record<string, string> = { get upload() { return tr("wp9.376"); }, get "review:accept"() { return tr("wp9.377"); }, get "review:reject"() { return tr("wp9.378"); }, get download() { return tr("wp9.379"); } };
const KIND: Record<string, string> = { get fixed() { return tr("wp9.196"); }, get open() { return tr("wp9.197"); }, get part_time() { return tr("wp9.198"); }, get temporary() { return tr("wp9.199"); } };
const TONE: Record<string, StaffTone> = { accepted: "mint", under_review: "amber", missing: "danger", rejected: "danger", expired: "danger" };

type Mode = { t: "list" } | { t: "types" } | { t: "up" } | { t: "one"; id: string };

export const StaffHrDocuments: React.FC<{ onBack: () => void }> = ({ onBack }) => {
  const { active, perms } = useAuth();
  const org = active?.orgId ?? "";
  const caps = useLoad(() => docCaps(org), [org]);
  const [mode, setMode] = useState<Mode>({ t: "list" });
  const k = caps.data;
  const can = (a: keyof DocCaps["caps"]) => hrCan(k?.caps[a], perms, "hr_documents", a);
  const title = mode.t === "types" ? tr("wp9.380") : mode.t === "up" ? tr("wp9.381") : mode.t === "one" ? tr("wp9.382") : tr("wp9.383");
  return (
    <SSubPage title={title} subtitle={mode.t === "list" ? tr("wp9.384") : undefined} onBack={mode.t === "list" ? onBack : () => setMode({ t: "list" })} refreshing={caps.loading} onRefresh={caps.reload}>
      <HrGate loading={caps.loading && !k} missing={!caps.loading && !k} error={caps.error} onRetry={caps.reload} locked={!!k && !k.enabled} forbidden={!!k && k.enabled && !(can("view") || k.types_admin)}>
        {k ? (
          mode.t === "types" ? <TypesEditor org={org} /> :
          mode.t === "up" ? <NewUpload org={org} onClose={() => setMode({ t: "list" })} /> :
          mode.t === "one" ? <Detail id={mode.id} org={org} /> :
          <Workspace org={org} k={k} canView={can("view")} canUpload={can("upload")} onOpen={(id) => setMode({ t: "one", id })} onTypes={() => setMode({ t: "types" })} onUp={() => setMode({ t: "up" })} />
        ) : null}
      </HrGate>
    </SSubPage>
  );
};

function Workspace({ org, k, canView, canUpload, onOpen, onTypes, onUp }: { org: string; k: DocCaps; canView: boolean; canUpload: boolean; onOpen: (id: string) => void; onTypes: () => void; onUp: () => void }) {
  const [f, setF] = useState({ q: "", school: "", type: "", status: "", expiring: "" });
  const [qd, setQd] = useState("");
  useEffect(() => { const t = setTimeout(() => setQd(f.q.trim()), 350); return () => clearTimeout(t); }, [f.q]);
  const set = (key: keyof typeof f, v: string) => setF((x) => ({ ...x, [key]: v }));
  const types = useLoad(() => docTypes(org), [org]);
  const list = useLoad(() => (canView ? docList(org, { ...f, q: qd }) : Promise.resolve([] as DocRow[])), [org, qd, f.school, f.type, f.status, f.expiring, canView]);
  const rows = list.data ?? [];
  const kpi = (s: string) => rows.filter((r) => r.status === s).length;
  const [upRow, setUpRow] = useState<DocRow | null>(null);
  return (
    <>
      {!canUpload && !k.types_admin ? <ViewOnly /> : null}
      <StaffActions>
        {k.types_admin ? <Button title={tr("wp9.385")} variant="secondary" onPress={onTypes} /> : null}
        {canUpload ? <Button title={tr("wp9.386")} onPress={onUp} /> : null}
      </StaffActions>
      {canView ? (
        <>
          <SSearch value={f.q} onChange={(v) => set("q", v)} placeholder={tr("wp9.387")} label={tr("wp9.388")} />
          <PickField label={tr("wp9.141")} value={f.school} onChange={(v) => set("school", v)} options={[{ value: "", label: tr("wp9.241") }, ...k.schools.map((s) => ({ value: s.id, label: s.name }))]} />
          <PickField label={tr("wp9.244")} value={f.type} onChange={(v) => set("type", v)} options={[{ value: "", label: tr("wp9.245") }, ...(types.data ?? []).map((s) => ({ value: s.id, label: s.name }))]} />
          <SChips label={tr("wp9.242")} value={f.status} onChange={(v) => set("status", v)} items={[{ key: "", label: tr("wp9.243") }, ...["missing", "under_review", "accepted", "rejected", "expired"].map((s) => ({ key: s, label: D_STATUS[s]! }))]} />
          <SChips label={tr("wp9.246")} value={f.expiring} onChange={(v) => set("expiring", v)} items={[{ key: "", label: tr("wp9.247") }, { key: "30", label: tr("wp9.248") }, { key: "60", label: tr("wp9.249") }, { key: "90", label: tr("wp9.250") }]} />
          {rows.length ? <Tiles value={f.status} onPick={(s) => set("status", f.status === s ? "" : s)} items={(["missing", "under_review", "rejected", "expired"] as const).map((s) => ({ key: s, label: D_STATUS[s]!, n: kpi(s), warn: true }))} /> : null}
          {upRow ? (
            <UploadForm org={org} type={(types.data ?? []).find((t) => t.id === upRow.type_id)} employeeId={upRow.employee_id} onDone={() => { setUpRow(null); list.reload(); }} onCancel={() => setUpRow(null)} />
          ) : null}
          {k.caps.export ? <ShareText title={tr("wp9.383")} header={[tr("wp9.252"), tr("wp9.389"), tr("wp9.244"), tr("wp9.242")]} rows={rows.map((r) => [r.employee, r.employee_no, r.type, r.status])} /> : null}
          <StaffList loading={list.loading} error={list.error} rows={rows} emptyTitle={tr("wp9.390")} onRetry={list.reload} render={(r) => (
            <StaffRow key={(r.id ?? "m") + r.employee_id + r.type_id} icon={FileText} tone={TONE[r.status] ?? "muted"} title={r.employee} onPress={r.id ? () => onOpen(r.id!) : undefined}
              chips={[{ label: D_STATUS[r.status] ?? r.status, tone: TONE[r.status] }, ...(r.confidential ? [{ label: tr("wp9.391"), tone: "violet" as StaffTone }] : [])]}
              lines={[`${ltr(r.employee_no)}${r.school ? ` · ${r.school}` : ""} · ${r.type}`, r.current?.expires_on ? tr("wp9.392", { p0: ltr(r.current.expires_on) }) : null]}>
              {!r.id && canUpload ? <StaffActions><Button title={tr("wp9.393")} variant="secondary" onPress={() => setUpRow(r)} /></StaffActions> : null}
            </StaffRow>
          )} />
        </>
      ) : null}
    </>
  );
}

function UploadForm({ org, type, employeeId, documentId, initial, onDone, onCancel }: { org: string; type?: Pick<DocType, "id" | "name" | "needs_number" | "needs_expiry">; employeeId: string; documentId?: string | null; initial?: DocVersion | null; onDone: () => void; onCancel: () => void }) {
  const [v, setV] = useState({ title: initial?.title ?? "", doc_no: initial?.doc_no ?? "", issuer: initial?.issuer ?? "", issued_on: initial?.issued_on ?? "", expires_on: "" });
  const [file, setFile] = useState<{ uri: string; name: string; mime: string; size: number } | null>(null);
  const { busy, run, node } = useRunner();
  if (!type) return null;
  const pick = async () => {
    const r = await DocumentPicker.getDocumentAsync({ type: ["application/pdf", "image/*", "application/vnd.openxmlformats-officedocument.wordprocessingml.document"], copyToCacheDirectory: true });
    const a = r.canceled ? null : r.assets?.[0];
    if (a) setFile({ uri: a.uri, name: a.name, mime: a.mimeType ?? "application/octet-stream", size: a.size ?? 0 });
  };
  const ready = !!file && (!type.needs_number || !!v.doc_no.trim()) && (!type.needs_expiry || !!v.expires_on);
  return (
    <>
      {node}
      <FormCard title={tr("wp9.394", { p0: type.name })} hint={tr("wp9.395")} actions={<SaveCancel onSave={() => run(() => docUpload(org, { ...v, type_id: type.id, employee_id: employeeId, document_id: documentId ?? "" }, file!), tr("wp9.396"), onDone)} onCancel={onCancel} busy={busy} saveLabel={busy ? tr("wp9.397") : tr("wp9.398")} disabled={!ready} />}>
        <TextField label={tr("wp9.399")} value={v.title} onChangeText={(x) => setV({ ...v, title: x })} />
        <TextField label={tr("wp9.400", { p0: type.needs_number ? " *" : "" })} value={v.doc_no} onChangeText={(x) => setV({ ...v, doc_no: x })} ltr />
        <TextField label={tr("wp9.401")} value={v.issuer} onChangeText={(x) => setV({ ...v, issuer: x })} />
        <DateField label={tr("wp9.402")} value={v.issued_on} onChange={(x) => setV({ ...v, issued_on: x })} />
        <DateField label={tr("wp9.403", { p0: type.needs_expiry ? " *" : "" })} value={v.expires_on} onChange={(x) => setV({ ...v, expires_on: x })} />
        <StaffActions><Button title={file ? tr("wp9.404", { p0: file.name }) : tr("wp9.405")} variant="secondary" onPress={pick} /></StaffActions>
      </FormCard>
    </>
  );
}

function NewUpload({ org, onClose }: { org: string; onClose: () => void }) {
  const types = useLoad(() => docTypes(org), [org]);
  const emps = useLoad(() => hrEmployees(org, null, null, "active"), [org]);
  const [emp, setEmp] = useState("");
  const [type, setType] = useState("");
  const act = (types.data ?? []).filter((t) => t.is_active);
  const t = act.find((x) => x.id === type);
  return (
    <FormCard title={tr("wp9.381")} actions={emp && t ? undefined : <Button title={tr("wp9.33")} variant="secondary" onPress={onClose} />}>
      {emps.error ? <Hint>{tr("wp9.1249")}</Hint> : <PickField label={tr("wp9.252")} value={emp} onChange={setEmp} placeholder={tr("wp9.406")} options={(emps.data ?? []).map((e) => ({ value: e.id, label: `${e.full_name} — ${e.employee_no}` }))} />}
      <PickField label={tr("wp9.407")} value={type} onChange={setType} placeholder={tr("wp9.406")} options={act.map((x) => ({ value: x.id, label: x.name }))} />
      {emp && t ? <UploadForm org={org} type={t} employeeId={emp} onDone={onClose} onCancel={onClose} /> : null}
    </FormCard>
  );
}

function Detail({ id, org }: { id: string; org: string }) {
  const q = useLoad(() => docGet(id), [id]);
  const ask = useStaffAsk();
  const { busy, run, node } = useRunner();
  const [up, setUp] = useState(false);
  if (q.loading && !q.data) return <DataState loading />;
  if (q.error || !q.data) return <DataState error onRetry={q.reload} />;
  const x = q.data;
  const pending = x.versions.find((v) => v.status === "under_review");
  const open = async (vid: string) => { try { await Linking.openURL(await docFileUrl(vid)); } catch { /* handled below */ } };
  const decide = (accept: boolean) => async () => {
    if (!pending) return;
    const r = await ask.askText({ title: accept ? tr("wp9.408", { p0: pending.version }) : tr("wp9.409"), label: accept ? tr("wp9.410") : tr("wp9.259"), required: !accept, confirm: accept ? tr("wp9.377") : tr("wp9.378") });
    if (r !== null) await run(() => docReview(pending.id, accept ? "accept" : "reject", r || null), tr("wp9.261"), q.reload);
  };
  return (
    <>
      {node}{ask.node}
      <StaffRow icon={FileText} tone={TONE[x.status] ?? "muted"} title={`${x.type} — ${x.employee}`} chips={[{ label: D_STATUS[x.status] ?? x.status, tone: TONE[x.status] }, ...(x.confidential ? [{ label: tr("wp9.391"), tone: "violet" as StaffTone }] : [])]}
        lines={[tr("wp9.146", { p0: ltr(x.employee_no), p1: x.school ? ` · ${x.school}` : "", p2: x.contract_no ? tr("wp9.1222", { p0: ltr(x.contract_no) }) : "" })]} />
      <StaffActions>
        {x.can.review && pending ? <><Button title={tr("wp9.411", { p0: pending.version })} disabled={busy} onPress={decide(true)} /><Button title={tr("wp9.378")} variant="secondary" disabled={busy} onPress={decide(false)} /></> : null}
        {x.can.upload && !pending && !up ? <Button title={tr("wp9.412")} variant="secondary" onPress={() => setUp(true)} /> : null}
      </StaffActions>
      {pending && !x.can.review ? <Hint>{tr("wp9.1134", { p0: pending.version })}</Hint> : null}
      {up ? <UploadForm org={org} type={{ id: x.type_id, name: x.type, needs_number: !!x.needs_number, needs_expiry: !!x.needs_expiry }} initial={x.latest ?? null} employeeId={x.employee_id} documentId={x.id} onDone={() => { setUp(false); q.reload(); }} onCancel={() => setUp(false)} /> : null}
      {x.versions.map((v) => (
        <StaffRow key={v.id} icon={FileText} tone="muted" title={tr("wp9.413", { p0: v.version })} chips={[{ label: DV_STATUS[v.status] ?? v.status }]}
          lines={[[v.title, v.doc_no && tr("wp9.414", { p0: ltr(v.doc_no) }), v.issuer, v.issued_on && tr("wp9.415", { p0: ltr(v.issued_on) }), v.expires_on && tr("wp9.392", { p0: ltr(v.expires_on) })].filter(Boolean).join(" · "), tr("wp9.416", { p0: v.uploaded_by ?? "—", p1: ltr(day(v.uploaded_at)), p2: v.reviewed_by ? tr("wp9.1223", { p0: v.reviewed_by }) : "" }), v.review_reason ? tr("wp9.51", { p0: v.status === "rejected" ? tr("wp9.1224") : tr("wp9.1225"), p1: v.review_reason }) : null]}>
          {x.can.download && v.has_file ? <StaffActions><Button title={v.file_name ?? tr("wp9.379")} variant="secondary" onPress={() => open(v.id)} /></StaffActions> : null}
        </StaffRow>
      ))}
      <EventLog title={tr("wp9.417")} rows={(x.events ?? []).map((e) => ({ at: e.at, label: D_EVENT[e.action] ?? e.action, by: e.by, reason: e.reason }))} />
    </>
  );
}

const blank: DocType = { id: "", name: "", confidential: false, needs_number: false, needs_expiry: false, employee_upload: true, required_all: false, required_kinds: [], alert_days: [], is_active: true };
function TypesEditor({ org }: { org: string }) {
  const list = useLoad(() => docTypes(org), [org]);
  const [e, setE] = useState<DocType | null>(null);
  const [days, setDays] = useState("");
  const { busy, run, node } = useRunner();
  if (!e) {
    return (
      <>
        {node}
        <Hint>{tr("wp9.1136")}</Hint>
        <StaffActions><Button title={tr("wp9.418")} onPress={() => { setE(blank); setDays(""); }} /></StaffActions>
        <StaffList loading={list.loading} error={list.error} rows={list.data} emptyTitle={tr("wp9.419")} onRetry={list.reload} render={(t) => (
          <StaffRow key={t.id} icon={FileText} tone={t.is_active === false ? "muted" : "mint"} title={tr("wp9.51", { p0: t.name, p1: t.is_active === false ? tr("wp9.1226") : "" })}
            lines={[[t.confidential && tr("wp9.391"), t.required_all ? tr("wp9.420") : t.required_kinds?.length ? tr("wp9.421", { p0: t.required_kinds.map((x) => KIND[x]).join(tr("wp9.144")) }) : tr("wp9.422"), t.needs_expiry && tr("wp9.423"), t.alert_days?.length ? tr("wp9.424", { p0: t.alert_days.join(tr("wp9.144")) }) : ""].filter(Boolean).join(" · ")]}>
            <StaffActions><Button title={tr("wp9.278")} variant="secondary" onPress={() => { setE(t); setDays((t.alert_days ?? []).join(", ")); }} /></StaffActions>
          </StaffRow>
        )} />
      </>
    );
  }
  const sv = () => run(() => docTypeSave(org, e.id || null, { ...e, alert_days: days.split(/[,،\s]+/).filter(Boolean).map(Number) }), tr("wp9.425"), () => { setE(null); list.reload(); });
  const kinds = e.required_kinds ?? [];
  return (
    <>
      {node}
      <FormCard title={e.id ? tr("wp9.426") : tr("wp9.418")} actions={<SaveCancel onSave={sv} onCancel={() => setE(null)} busy={busy} disabled={!e.name.trim()} />}>
        <TextField label={tr("wp9.427")} value={e.name} onChangeText={(x) => setE({ ...e, name: x })} />
        <Toggle label={tr("wp9.428")} value={!!e.confidential} onChange={(v) => setE({ ...e, confidential: v })} />
        <Toggle label={tr("wp9.429")} value={e.needs_number} onChange={(v) => setE({ ...e, needs_number: v })} />
        <Toggle label={tr("wp9.423")} value={e.needs_expiry} onChange={(v) => setE({ ...e, needs_expiry: v })} />
        <Toggle label={tr("wp9.430")} value={!!e.employee_upload} onChange={(v) => setE({ ...e, employee_upload: v })} />
        <Toggle label={tr("wp9.431")} value={!!e.required_all} onChange={(v) => setE({ ...e, required_all: v })} />
        {e.id ? <Toggle label={tr("wp9.432")} value={e.is_active !== false} onChange={(v) => setE({ ...e, is_active: v })} /> : null}
        {!e.required_all ? Object.entries(KIND).map(([key, label]) => (
          <Toggle key={key} label={tr("wp9.433", { p0: label })} value={kinds.includes(key)} onChange={(v) => setE({ ...e, required_kinds: v ? [...kinds, key] : kinds.filter((z) => z !== key) })} />
        )) : null}
        {e.needs_expiry ? <TextField label={tr("wp9.434")} value={days} onChangeText={setDays} ltr /> : null}
      </FormCard>
    </>
  );
}
