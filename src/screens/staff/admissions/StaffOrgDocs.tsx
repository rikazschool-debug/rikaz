/**
 * الوثائق والعقود (للكادر الإداري).
 * مصدر الويب: src/components/org-docs/org-docs.tsx (+ archive-model.ts, form-options.ts).
 * مفاتيح الصلاحية (لكل مدرسة وللمجموعة، من od_caps): org_docs.view (عرض) · create (إضافة) · edit (تعديل ونقل للأرشيف) · download (تنزيل المرفقات).
 * عرض فقط: بلا أزرار إضافة/تعديل/حذف. الخادم هو الحكم.
 */
import React, { useEffect, useMemo, useState } from "react";
import { Linking, View } from "react-native";
import * as DocumentPicker from "expo-document-picker";
import { Archive, FileText, HeartHandshake } from "../../../lib/icons";
import { SChips, SPillTabs, SSearch, SSubPage } from "../../../components/student/SKit";
import { AppText, Notice, TextField } from "../../../components/ui";
import { DataState } from "../../../components/StudentKit";
import { DateField } from "../../../components/DateField";
import { StaffBtn as Button, StaffActions, StaffList, StaffRow, useRunner, useStaffAsk, type StaffTone } from "../../../components/staff/StaffKit";
import { fetchOdCaps, odArchive, odArchiveList, odList, odSaveContractor, odSaveDoc, orgFileUrl, uploadOdDraft, type ArchiveRecord, type Con, type Doc, type OdCaps, type PickedDoc } from "../../../api/staff-admissions";
import { useAuth } from "../../../hooks/useAuth";
import { useLoad } from "../../../hooks/useLoad";
import { odCan, odCanAll, odCanAny, odCanCreate, odCanView } from "./caps";
import { CheckRow, FormSheet, KV, ltr, PickField, TogglePill } from "./kit";

import { t as tr } from "../../../i18n";
import { lazy } from "../../../i18n/wp12lazy";
import { usePal } from "../../../theme/wp12Pal";
const STATUS: Record<string, [string, StaffTone]> = lazy(() => ({ valid: [tr("wp12.ads.166"), "mint"], expiring: [tr("wp12.ads.167"), "amber"], expired: [tr("wp12.ads.168"), "danger"], none: [tr("wp12.ads.169"), "muted"] }));
const DOCUMENT_TYPES = lazy(() => ([tr("wp12.ads.170"), tr("wp12.ads.171"), tr("wp12.ads.172"), tr("wp12.ads.173"), tr("wp12.ads.174"), tr("wp12.ads.175"), tr("wp12.ads.176"), tr("wp12.ads.177"), tr("wp12.ads.178")]), true);
const SERVICE_TYPES = lazy(() => ([tr("wp12.ads.179"), tr("wp12.ads.180"), tr("wp12.ads.181"), tr("wp12.ads.182"), tr("wp12.ads.183"), tr("wp12.ads.184"), tr("wp12.ads.178")]), true);
const ACCEPT = ["application/pdf", "image/png", "image/jpeg"];
const withSaved = (opts: readonly string[], saved?: string) => (saved && !opts.includes(saved) ? [saved, ...opts] : [...opts]);
const stat = (s: string): [string, StaffTone] => STATUS[s] ?? STATUS["none"]!;
type Tab = "docs" | "contractors" | "archive";

async function openFile(id: string): Promise<string | null> {
  const u = await orgFileUrl(id);
  if (!u) return tr("wp12.ads.185");
  await Linking.openURL(u);
  return null;
}
async function pickFiles(multiple: boolean): Promise<PickedDoc[]> {
  const r = await DocumentPicker.getDocumentAsync({ multiple, type: ACCEPT, copyToCacheDirectory: true });
  if (r.canceled) return [];
  return r.assets.map((a) => ({ uri: a.uri, name: a.name, mime: a.mimeType || "application/octet-stream", size: a.size ?? 0 }));
}

export const StaffOrgDocs: React.FC<{ onBack: () => void }> = ({ onBack }) => {
  const { P } = usePal();

  const { active } = useAuth();
  const org = active?.orgId ?? "";
  const caps = useLoad(() => fetchOdCaps(org), [org]);
  const [tab, setTab] = useState<Tab>("docs");
  const c = caps.data;
  const body = !org ? <DataState empty emptyTitle={tr("wp12.ads.186")} />
    : caps.loading && !c ? <DataState loading />
    : caps.error || !c ? <DataState error onRetry={caps.reload} />
    : !odCanView(c) ? <Notice tone="info" title={tr("wp12.ads.105")}>{tr("wp12.ads.104")}</Notice>
    : (
      <>
        <AppText color={P.muted} style={{ fontSize: 12, lineHeight: 18 }}>{tr("wp12.ads.187")}</AppText>
        <SPillTabs label={tr("wp12.ads.188")} value={tab} onChange={setTab} items={[{ key: "docs", label: tr("wp12.ads.189") }, { key: "contractors", label: tr("wp12.ads.190") }, { key: "archive", label: tr("wp12.ads.191") }]} />
        {tab === "docs" ? <Docs org={org} caps={c} /> : tab === "contractors" ? <Contractors org={org} caps={c} /> : <ArchivePane org={org} />}
      </>
    );
  return <SSubPage title={tr("wp12.ads.192")} subtitle={tr("wp12.ads.193")} onBack={onBack} refreshing={caps.loading} onRefresh={caps.reload}>{body}</SSubPage>;
};

/** بحث + مدرسة + حالة (Filters في الويب). */
const Filters: React.FC<{ caps: OdCaps; q: string; setQ: (v: string) => void; school: string; setSchool: (v: string) => void; status: string; setStatus: (v: string) => void }> = ({ caps, q, setQ, school, setSchool, status, setStatus }) => (
  <>
    <SSearch value={q} onChange={setQ} placeholder={tr("wp12.ads.194")} label={tr("wp12.adm.219")} />
    <PickField label={tr("wp12.ads.195")} value={school} onChange={setSchool} options={[{ value: "", label: tr("wp12.ads.196") }, ...caps.schools.filter((s) => s.view).map((s) => ({ value: s.id, label: s.name }))]} />
    <SChips label={tr("wp12.adm.52")} value={status || "all"} onChange={(v) => setStatus(v === "all" ? "" : v)} items={[{ key: "all", label: tr("wp12.adm.53") }, ...Object.entries(STATUS).map(([k, [l]]) => ({ key: k, label: l }))]} />
  </>
);
const useDebounced = (v: string) => { const [d, setD] = useState(v); useEffect(() => { const t = setTimeout(() => setD(v), 300); return () => clearTimeout(t); }, [v]); return d; };

const Docs: React.FC<{ org: string; caps: OdCaps }> = ({ org, caps }) => {
  const [q, setQ] = useState(""); const [school, setSchool] = useState(""); const [status, setStatus] = useState("");
  const dq = useDebounced(q);
  const [edit, setEdit] = useState<Partial<Doc> | null>(null);
  const list = useLoad(() => odList<Doc>(org, "docs", dq, school, status), [org, dq, school, status]);
  const ask = useStaffAsk();
  const { busy, run, node } = useRunner();
  const err = useRunner();
  return (
    <>
      {node}{err.node}
      {odCanCreate(caps) ? <StaffActions><Button title={tr("wp12.ads.197")} onPress={() => setEdit({})} /></StaffActions> : null}
      <Filters {...{ caps, q, setQ, school, setSchool, status, setStatus }} />
      <StaffList loading={list.loading} error={list.error} rows={list.data} emptyTitle={tr("wp12.ads.198")} onRetry={list.reload} render={(d) => {
        const [sl, stn] = stat(d.status);
        return (
          <StaffRow key={d.id} icon={FileText} tone={stn} title={d.name} chips={[{ label: sl, tone: stn }]}
            lines={[`${d.kind}${d.doc_no ? tr("wp12.ads.199", { p0: ltr(d.doc_no) }) : ""}`, tr("wp12.ads.200", { p0: d.issuer ?? "—", p1: d.school ?? tr("wp12.ads.201") }), tr("wp12.ads.202", { p0: ltr(d.issued_on ?? "—"), p1: ltr(d.expires_on ?? "—") }), d.responsible ? tr("wp12.ads.203", { p0: d.responsible }) : null]}>
            <StaffActions>
              {d.file_id && odCan(caps, "download", d.school_id) ? <Button title={tr("wp12.ads.204")} variant="secondary" disabled={busy} onPress={async () => { const m = await openFile(d.file_id!); if (m) err.setMsg({ tone: "error", t: m }); }} /> : null}
              {odCan(caps, "edit", d.school_id) ? <Button title={tr("wp12.adm.95")} variant="secondary" onPress={() => setEdit(d)} /> : null}
              {odCan(caps, "edit", d.school_id) ? <Button title={tr("wp12.adm.118")} variant="ghost" disabled={busy} onPress={async () => { if (await ask.confirm(tr("wp12.ads.205", { p0: d.name }), undefined, tr("wp12.ads.206"))) await run(() => odArchive(org, "docs", d.id), tr("wp12.ads.207"), list.reload); }} /> : null}
            </StaffActions>
          </StaffRow>
        );
      }} />
      {edit ? <DocForm org={org} caps={caps} init={edit} onClose={() => setEdit(null)} onSaved={() => { setEdit(null); list.reload(); }} /> : null}
      {ask.node}
    </>
  );
};

const DocForm: React.FC<{ org: string; caps: OdCaps; init: Partial<Doc>; onClose: () => void; onSaved: () => void }> = ({ org, caps, init, onClose, onSaved }) => {
  const { P } = usePal();

  const action = init.id ? "edit" : "create";
  const scopes = [...(caps.owner || caps.group[action] ? [{ value: "", label: tr("wp12.ads.208") }] : []), ...caps.schools.filter((s) => caps.owner || s[action]).map((s) => ({ value: s.id, label: s.name }))];
  const [f, setF] = useState({ kind: init.kind ?? "", name: init.name ?? "", doc_no: init.doc_no ?? "", issuer: init.issuer ?? "", issued_on: init.issued_on ?? "", expires_on: init.expires_on ?? "", school_id: init.id ? (init.school_id ?? "") : (scopes[0]?.value ?? "") });
  const [file, setFile] = useState<PickedDoc | null>(null);
  const [tried, setTried] = useState(false);
  const { busy, run, node } = useRunner();
  const problems = [...(!f.kind ? [tr("wp12.ads.209")] : []), ...(f.name.trim().length < 2 ? [tr("wp12.ads.210")] : [])];
  const set = (k: keyof typeof f) => (v: string) => setF((p) => ({ ...p, [k]: v }));
  const save = () => { setTried(true); if (problems.length) return; void run(async () => {
    const fid = file ? await uploadOdDraft(org, f.school_id || null, file) : null;
    await odSaveDoc(org, { ...f, id: init.id ?? null, file_id: fid ?? init.file_id ?? null, issued_on: f.issued_on || null, expires_on: f.expires_on || null });
  }, tr("wp12.ads.211"), onSaved); };
  return (
    <FormSheet visible title={init.id ? tr("wp12.ads.212") : tr("wp12.ads.213")} onClose={onClose}>
      {node}
      <PickField label={tr("wp12.ads.214")} value={f.kind} onChange={set("kind")} placeholder={tr("wp12.ads.209")} options={withSaved(DOCUMENT_TYPES, init.kind).map((k) => ({ value: k, label: k }))} />
      <TextField label={tr("wp12.ads.215")} value={f.name} onChangeText={set("name")} />
      <TextField label={tr("wp12.ads.216")} value={f.doc_no} onChangeText={set("doc_no")} ltr />
      <TextField label={tr("wp12.ads.217")} value={f.issuer} onChangeText={set("issuer")} />
      <DateField label={tr("wp12.ads.218")} value={f.issued_on} onChange={set("issued_on")} />
      <DateField label={tr("wp12.ads.219")} value={f.expires_on} onChange={set("expires_on")} />
      <PickField label={tr("wp12.adm.48")} value={f.school_id} onChange={set("school_id")} options={scopes} />
      <View style={{ gap: 6 }}>
        <AppText weight="bold" style={{ fontSize: 13 }}>{tr("wp12.ads.220")}</AppText>
        <StaffActions>
          <Button title={file ? tr("wp12.ads.221") : tr("wp12.ads.222")} variant="secondary" onPress={async () => { const r = await pickFiles(false); if (r[0]) setFile(r[0]); }} />
          {file ? <Button title={tr("wp12.adm.267")} variant="ghost" onPress={() => setFile(null)} /> : null}
        </StaffActions>
        <AppText color={P.muted} style={{ fontSize: 12 }}>{file ? file.name : init.file_name ? tr("wp12.ads.223", { p0: init.file_name }) : tr("wp12.ads.224")}</AppText>
      </View>
      {tried && problems.length ? <Notice tone="error">{problems.join(tr("wp12.adm.94"))}</Notice> : null}
      <StaffActions><Button title={busy ? tr("wp12.adm.350") : tr("wp12.adm.120")} disabled={busy} onPress={save} /><Button title={tr("wp12.adm.121")} variant="secondary" onPress={onClose} /></StaffActions>
    </FormSheet>
  );
};

const Contractors: React.FC<{ org: string; caps: OdCaps }> = ({ org, caps }) => {
  const [q, setQ] = useState(""); const [school, setSchool] = useState(""); const [status, setStatus] = useState("");
  const dq = useDebounced(q);
  const [edit, setEdit] = useState<Partial<Con> | null>(null);
  const list = useLoad(() => odList<Con>(org, "contractors", dq, school, status), [org, dq, school, status]);
  const ask = useStaffAsk();
  const { busy, run, node } = useRunner();
  const err = useRunner();
  return (
    <>
      {node}{err.node}
      {odCanCreate(caps) && !edit ? <StaffActions><Button title={tr("wp12.ads.225")} onPress={() => setEdit({})} /></StaffActions> : null}
      <Filters {...{ caps, q, setQ, school, setSchool, status, setStatus }} />
      <StaffList loading={list.loading} error={list.error} rows={list.data} emptyTitle={tr("wp12.ads.226")} onRetry={list.reload} render={(c) => {
        const [sl, stn] = stat(c.status);
        const canEdit = odCanAll(caps, "edit", c.school_ids);
        return (
          <StaffRow key={c.id} icon={HeartHandshake} tone={stn} title={c.name} chips={[{ label: sl, tone: stn }, ...(c.community_partner ? [{ label: tr("wp12.ads.227"), tone: "violet" as StaffTone }] : [])]}
            lines={[c.service, c.contact_name ? tr("wp12.ads.203", { p0: c.contact_name }) : null, c.phone ? tr("wp12.ads.228", { p0: ltr(c.phone) }) : null, c.email ? tr("wp12.ads.229", { p0: ltr(c.email) }) : null, tr("wp12.ads.230", { p0: ltr(c.starts_on ?? "—"), p1: ltr(c.ends_on ?? "—") }), tr("wp12.ads.231", { p0: c.schools.join(tr("wp12.adm.94")) || "—" })]}>
            {c.files.length > 0 || canEdit ? (
              <StaffActions>
                {odCanAny(caps, "download", c.school_ids) ? c.files.map((f) => <Button key={f.id} title={f.name} variant="secondary" onPress={async () => { const m = await openFile(f.id); if (m) err.setMsg({ tone: "error", t: m }); }} />) : null}
                {canEdit ? <Button title={tr("wp12.adm.95")} variant="secondary" onPress={() => setEdit(c)} /> : null}
                {canEdit ? <Button title={tr("wp12.adm.118")} variant="ghost" disabled={busy} onPress={async () => { if (await ask.confirm(tr("wp12.ads.205", { p0: c.name }), undefined, tr("wp12.ads.206"))) await run(() => odArchive(org, "contractors", c.id), tr("wp12.ads.207"), list.reload); }} /> : null}
              </StaffActions>
            ) : null}
          </StaffRow>
        );
      }} />
      {edit ? <ConForm org={org} caps={caps} init={edit} onClose={() => setEdit(null)} onSaved={() => { setEdit(null); list.reload(); }} /> : null}
      {ask.node}
    </>
  );
};

const ConForm: React.FC<{ org: string; caps: OdCaps; init: Partial<Con>; onClose: () => void; onSaved: () => void }> = ({ org, caps, init, onClose, onSaved }) => {
  const { P } = usePal();

  const action = init.id ? "edit" : "create";
  const [f, setF] = useState({ name: init.name ?? "", service: init.service ?? "", contact_name: init.contact_name ?? "", phone: init.phone ?? "", email: init.email ?? "", starts_on: init.starts_on ?? "", ends_on: init.ends_on ?? "", notes: init.notes ?? "" });
  const [partner, setPartner] = useState(!!init.community_partner);
  const [schools, setSchools] = useState<string[]>(init.school_ids ?? []);
  const [files, setFiles] = useState<PickedDoc[]>([]);
  const [tried, setTried] = useState(false);
  const { busy, run, node } = useRunner();
  const problems = [
    ...(f.name.trim().length < 2 ? [tr("wp12.ads.232")] : []), ...(f.service.trim().length < 2 ? [tr("wp12.ads.233")] : []), ...(!schools.length ? [tr("wp12.ads.234")] : []),
    ...(f.starts_on && f.ends_on && f.ends_on < f.starts_on ? [tr("wp12.ads.235")] : []),
  ];
  const set = (k: keyof typeof f) => (v: string) => setF((p) => ({ ...p, [k]: v }));
  const pickable = caps.schools.filter((s) => caps.owner || s[action]);
  const save = () => { setTried(true); if (problems.length) return; void run(async () => {
    const ids = [...(init.files ?? []).map((x) => x.id)];
    for (const file of files) ids.push(await uploadOdDraft(org, schools[0] ?? null, file));
    await odSaveContractor(org, { ...f, id: init.id ?? null, school_ids: schools, file_ids: ids, community_partner: partner, starts_on: f.starts_on || null, ends_on: f.ends_on || null });
  }, tr("wp12.ads.236"), onSaved); };
  return (
    <FormSheet visible title={init.id ? tr("wp12.ads.237") : tr("wp12.ads.238")} onClose={onClose}>
      {node}
      <AppText color={P.muted} style={{ fontSize: 12 }}>{tr("wp12.ads.239")}</AppText>
      <TextField label={tr("wp12.ads.240")} value={f.name} onChangeText={set("name")} placeholder={tr("wp12.ads.241")} />
      <PickField label={tr("wp12.ads.242")} value={f.service} onChange={set("service")} placeholder={tr("wp12.ads.233")} options={withSaved(SERVICE_TYPES, init.service).map((k) => ({ value: k, label: k }))} />
      <TextField label={tr("wp12.ads.243")} value={f.contact_name} onChangeText={set("contact_name")} />
      <TextField label={tr("wp12.ads.8")} value={f.phone} onChangeText={set("phone")} keyboardType="phone-pad" ltr placeholder="05xxxxxxxx" />
      <TextField label={tr("wp12.ads.9")} value={f.email} onChangeText={set("email")} keyboardType="email-address" autoCapitalize="none" ltr placeholder="name@example.com" />
      <DateField label={tr("wp12.ads.244")} value={f.starts_on} onChange={set("starts_on")} />
      <DateField label={tr("wp12.ads.245")} value={f.ends_on} onChange={set("ends_on")} min={f.starts_on || undefined} />
      <View style={{ gap: 6 }}>
        <AppText weight="bold" style={{ fontSize: 13 }}>{tr("wp12.ads.246")}</AppText>
        <StaffActions>
          <Button title={tr("wp12.ads.247")} variant="secondary" onPress={async () => { const r = await pickFiles(true); if (r.length) setFiles(r); }} />
          {files.length ? <Button title={tr("wp12.adm.267")} variant="ghost" onPress={() => setFiles([])} /> : null}
        </StaffActions>
        <AppText color={P.muted} style={{ fontSize: 12 }}>{files.length ? files.map((x) => x.name).join(tr("wp12.adm.94")) : tr("wp12.ads.248")}</AppText>
        {init.files?.length ? <AppText color={P.muted} style={{ fontSize: 12 }}>{tr("wp12.ads.223", { p0: init.files.map((x) => x.name).join(tr("wp12.adm.94")) })}</AppText> : null}
      </View>
      <AppText weight="bold" style={{ fontSize: 13 }}>{tr("wp12.ads.249")}</AppText>
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>{pickable.map((s) => <TogglePill key={s.id} label={s.name} on={schools.includes(s.id)} onPress={() => setSchools(schools.includes(s.id) ? schools.filter((x) => x !== s.id) : [...schools, s.id])} />)}</View>
      <TextField label={tr("wp12.ads.250")} value={f.notes} onChangeText={set("notes")} multiline />
      <CheckRow label={tr("wp12.ads.227")} on={partner} onChange={setPartner} />
      {tried && problems.length ? <Notice tone="error">{problems.join(tr("wp12.adm.94"))}</Notice> : null}
      <StaffActions><Button title={busy ? tr("wp12.adm.350") : tr("wp12.adm.120")} disabled={busy} onPress={save} /><Button title={tr("wp12.adm.121")} variant="secondary" onPress={onClose} /></StaffActions>
    </FormSheet>
  );
};

const archDay = (r: ArchiveRecord) => new Intl.DateTimeFormat("sv-SE", { timeZone: "Asia/Riyadh", dateStyle: "short" }).format(new Date(r.archived_at));
const archCat = (r: ArchiveRecord) => (r.record_type === "docs" ? r.kind : r.service);
const archType = (r: ArchiveRecord) => (r.record_type === "docs" ? tr("wp12.ads.251") : tr("wp12.ads.252"));
function archDetails(r: ArchiveRecord): [string, string | null][] {
  if (r.record_type === "docs") return [[tr("wp12.adm.48"), r.school ?? tr("wp12.ads.201")], [tr("wp12.ads.253"), r.doc_no], [tr("wp12.ads.254"), r.issuer], [tr("wp12.ads.218"), r.issued_on], [tr("wp12.ads.219"), r.expires_on], [tr("wp12.adm.457"), r.file_name]];
  return [[tr("wp12.ads.255"), r.schools.join(tr("wp12.adm.94"))], [tr("wp12.ads.20"), r.contact_name], [tr("wp12.ads.8"), r.phone], [tr("wp12.ads.9"), r.email], [tr("wp12.ads.256"), r.starts_on], [tr("wp12.ads.257"), r.ends_on], [tr("wp12.ads.227"), r.community_partner ? tr("wp12.adm.222") : tr("wp12.adm.223")], [tr("wp12.ads.258"), r.notes], [tr("wp12.adm.457"), r.files.map((f) => f.name).join(tr("wp12.adm.94"))]];
}

const ArchivePane: React.FC<{ org: string }> = ({ org }) => {
  const [filters, setFilters] = useState({ type: "", category: "", from: "", to: "" });
  const [openId, setOpenId] = useState<string | null>(null);
  const list = useLoad(() => odArchiveList(org), [org]);
  const err = useRunner();
  const records = list.data ?? [];
  const categories = useMemo(() => [...new Set(records.filter((r) => !filters.type || r.record_type === filters.type).map(archCat))].sort((a, b) => a.localeCompare(b, "ar")), [records, filters.type]);
  const rows = records.filter((r) => (!filters.type || r.record_type === filters.type) && (!filters.category || archCat(r) === filters.category) && (!filters.from || archDay(r) >= filters.from) && (!filters.to || archDay(r) <= filters.to));
  return (
    <>
      {err.node}
      <PickField label={tr("wp12.adm.251")} value={filters.type} onChange={(v) => setFilters({ ...filters, type: v, category: "" })} options={[{ value: "", label: tr("wp12.adm.83") }, { value: "docs", label: tr("wp12.ads.259") }, { value: "contractors", label: tr("wp12.ads.190") }]} />
      <PickField label={tr("wp12.ads.260")} value={filters.category} onChange={(v) => setFilters({ ...filters, category: v })} options={[{ value: "", label: tr("wp12.ads.261") }, ...categories.map((c) => ({ value: c, label: c }))]} />
      <DateField label={tr("wp12.ads.262")} value={filters.from} onChange={(v) => setFilters({ ...filters, from: v })} />
      <DateField label={tr("wp12.ads.263")} value={filters.to} onChange={(v) => setFilters({ ...filters, to: v })} min={filters.from || undefined} />
      <StaffList loading={list.loading} error={list.error} rows={rows} emptyTitle={records.length ? tr("wp12.ads.264") : tr("wp12.ads.265")} onRetry={list.reload} render={(r) => {
        const key = `${r.record_type}:${r.id}`;
        const files = r.record_type === "docs" ? (r.file_id ? [{ id: r.file_id, name: r.file_name ?? tr("wp12.ads.266") }] : []) : r.files;
        const [sl, stn] = stat(r.status);
        const on = openId === key;
        return (
          <StaffRow key={key} icon={Archive} tone="muted" title={r.name} chips={[{ label: sl, tone: stn }]} lines={[`${archType(r)} · ${archCat(r)} · ${ltr(archDay(r))}`]} onPress={() => setOpenId(on ? null : key)}>
            {on ? (
              <View style={{ gap: 2 }}>
                {archDetails(r).map(([k, v]) => <KV key={k} k={k} v={v || "—"} />)}
                {r.can_download && files.length ? <StaffActions>{files.map((f) => <Button key={f.id} title={f.name} variant="secondary" onPress={async () => { const m = await openFile(f.id); if (m) err.setMsg({ tone: "error", t: m }); }} />)}</StaffActions> : null}
              </View>
            ) : null}
          </StaffRow>
        );
      }} />
    </>
  );
};


/** للمعاينة في harness فقط. */
export const PREVIEW_PARTS = { Contractors, ArchivePane, DocForm, ConForm };
