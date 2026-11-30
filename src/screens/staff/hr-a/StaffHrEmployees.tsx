/**
 * ملفات الموظفين (HR).
 * مصدر الويب: hr.tsx + components/hr/employee-sheet.tsx + lib/hr-sheet.ts + lib/hr-fields.ts + profile-fields.tsx
 * مفاتيح الصلاحية: hr_employees.view | create | edit | sensitive | export | print من hr_me (الخادم يحجب الحقول الحساسة).
 */
import React, { useEffect, useState } from "react";
import { IdCard } from "../../../lib/icons";
import { SChips, SSearch, SSection, SSubPage } from "../../../components/student/SKit";
import { TextField } from "../../../components/ui";
import { DateField } from "../../../components/DateField";
import { DocDateButton } from "./DocDateField";
import * as Print from "expo-print";
import { sheetHtml } from "./printHtml";
import { ImportEmployees } from "./ImportEmployees";
import { BulkActions, IdReadiness } from "./EmployeeTools";
import { StaffActions, StaffBtn as Button, StaffList, StaffRow, useRunner, useStaffAsk, type StaffTone } from "../../../components/staff/StaffKit";
import { DataState } from "../../../components/StudentKit";
import { useAuth } from "../../../hooks/useAuth";
import { useLoad } from "../../../hooks/useLoad";
import { hrCan } from "../../../lib/staffCaps.hr-a";
import { ROLE_LABELS } from "../../../api/types";
import { CENTRAL, HR_DIRECTOR, TPL_LABELS, hrCatSave, hrCats, hrChildren, hrCreateLogin, hrLoginRoles, hrOpenAssets, hrPrint, type LoginConflict, hrCandidates, hrDupCheck, hrEmployee, hrEmployeeAccount, hrEmployeeSave, hrEmployees, hrMe, hrOwners, hrProfile, hrProfileSave, hrSelfAccessSet, type HrAccount, type HrEmp, type HrMe } from "../../../api/staff-hr-a";
import { CAL_LABEL, GENDER, HR_FIELDS, HR_GROUPS, HR_OPTIONS, ID_TYPES, NAME_EN_MAX, OWNER_ACC, OWNER_VAL, PROFILE_FIELDS, ID_KEYS, STATUS, cleanValue, frozen, hasIqamaProfession, passportDateErr, profileForm, profilePayload, sectionKeyRows, type HrField, type Prof } from "./fields";
import { EventLog, FormCard, HrGate, Hint, Line, PickField, SaveCancel, ShareText, Toggle, ViewOnly, day, ltr, stamp } from "./kit";
import { t as tr } from "../../../i18n";

const ACT: Record<string, string> = { get self_link() { return tr("wp9.435"); }, get self_unlink() { return tr("wp9.436"); }, get self_on() { return tr("wp9.437"); }, get self_off() { return tr("wp9.438"); }, get create() { return tr("wp9.206"); }, get update() { return tr("wp9.278"); }, get end() { return tr("wp9.439"); }, get "status:ended"() { return tr("wp9.440"); }, get "status:suspended"() { return tr("wp9.441"); }, get "status:active"() { return tr("wp9.54"); } };
const roleLabel = (r: string) => (r.startsWith("tpl:") ? TPL_LABELS[r.slice(4)] ?? r.slice(4) : (ROLE_LABELS as Record<string, string>)[r] ?? r);
const LTR_KEYS = new Set(["national_id", "id_version", "passport_no", "iban", "mid_iban", "mid_id", "phone", "email", "employee_no", "name_en", "sponsor_no"]);

type Mode = { t: "list" } | { t: "add" } | { t: "import" } | { t: "print"; ids: string[] } | { t: "one"; id: string };

export const StaffHrEmployees: React.FC<{ onBack: () => void }> = ({ onBack }) => {
  const { active, perms } = useAuth();
  const org = active?.orgId ?? "";
  const me = useLoad(() => hrMe(org), [org]);
  const [mode, setMode] = useState<Mode>({ t: "list" });
  const m = me.data;
  const mm: HrMe | null = m ? { ...m, caps: { view: hrCan(m.caps.view, perms, "hr_employees", "view"), sensitive: hrCan(m.caps.sensitive, perms, "hr_employees", "sensitive"), create: hrCan(m.caps.create, perms, "hr_employees", "create"), edit: hrCan(m.caps.edit, perms, "hr_employees", "edit"), export: m.caps.export, print: m.caps.print } } : null;
  const title = mode.t === "add" ? tr("wp9.442") : mode.t === "print" ? tr("wp9.443") : mode.t === "import" ? tr("wp9.444") : mode.t === "one" ? tr("wp9.445") : tr("wp9.446");
  return (
    <SSubPage title={title} subtitle={mode.t === "list" ? tr("wp9.447") : undefined} onBack={mode.t === "list" ? onBack : () => setMode({ t: "list" })} refreshing={me.loading} onRefresh={me.reload}>
      <HrGate loading={me.loading && !m} missing={!me.loading && !m} error={me.error} onRetry={me.reload} locked={!!m && !m.enabled} forbidden={!!mm && !!m?.enabled && !mm.caps.view}>
        {mm ? (
          mode.t === "add" ? <AddEmployee org={org} m={mm} onDone={(id) => setMode({ t: "one", id })} onClose={() => setMode({ t: "list" })} /> :
          mode.t === "import" ? <ImportEmployees org={org} m={mm} onClose={() => setMode({ t: "list" })} onDone={() => {}} /> :
          mode.t === "print" ? <PrintDialog org={org} ids={mode.ids} orgName={active?.orgName ?? ""} /> :
          mode.t === "one" ? <Panel id={mode.id} org={org} m={mm} onPrint={() => setMode({ t: "print", ids: [mode.id] })} /> :
          <Workspace org={org} m={mm} onOpen={(id) => setMode({ t: "one", id })} onAdd={() => setMode({ t: "add" })} onImport={() => setMode({ t: "import" })} onPrint={(ids) => setMode({ t: "print", ids })} />
        ) : null}
      </HrGate>
    </SSubPage>
  );
};

function OpenAssets({ emp }: { emp: string }) {
  const q = useLoad(() => hrOpenAssets(emp).catch(() => []), [emp]);
  const rows = q.data ?? [];
  if (!rows.length) return null;
  return (
    <FormCard title={tr("wp9.448", { p0: rows.length })}>
      <Hint tone="warn">{tr("wp9.1137")}</Hint>
      {rows.map((c) => <Line key={c.id} k={`${c.asset}${c.serial ? ` (${c.serial})` : ""}`} v={tr("wp9.449", { p0: c.school, p1: ltr(day(c.handed_at)) })} />)}
    </FormCard>
  );
}

function Children({ emp }: { emp: string }) {
  const q = useLoad(() => hrChildren(emp).catch(() => []), [emp]);
  const rows = q.data ?? [];
  if (!rows.length) return null;
  return (
    <FormCard title={tr("wp9.450", { p0: rows.length })}>
      {rows.map((k) => <Line key={k.id} k={`${k.name}${k.relationship ? ` · ${k.relationship}` : ""}`} v={tr("wp9.146", { p0: k.school, p1: k.section ? ` · ${k.section}` : "", p2: k.verified ? "" : tr("wp9.1227") })} />)}
    </FormCard>
  );
}

/** التصنيفات الوظيفية (hr_cat_list / hr_cat_save): وصف للوظيفة فقط ولا تمنح أي صلاحية. */
function Categories({ org }: { org: string }) {
  const [open, setOpen] = useState(false);
  const q = useLoad(() => hrCats(org), [org]);
  const [name, setName] = useState("");
  const [edit, setEdit] = useState<{ id: string; name: string } | null>(null);
  const { busy, run, node } = useRunner();
  const done = () => { setName(""); setEdit(null); q.reload(); };
  return (
    <>
      {node}
      <StaffActions><Button title={tr("wp9.451", { p0: q.data?.length ?? 0 })} variant="secondary" onPress={() => setOpen(!open)} /></StaffActions>
      {open ? (
        <FormCard title={tr("wp9.452")} hint={tr("wp9.453")}>
          <TextField label={tr("wp9.454")} value={name} onChangeText={setName} maxLength={60} />
          <StaffActions><Button title={tr("wp9.455")} disabled={!name.trim() || busy} onPress={() => run(() => hrCatSave(org, null, name, true), tr("wp9.456"), done)} /></StaffActions>
          {(q.data ?? []).map((c) => (
            edit?.id === c.id ? (
              <React.Fragment key={c.id}>
                <TextField label={tr("wp9.457")} value={edit.name} onChangeText={(v) => setEdit({ ...edit, name: v })} maxLength={60} />
                <SaveCancel busy={busy} disabled={!edit.name.trim()} onCancel={() => setEdit(null)} onSave={() => run(() => hrCatSave(org, c.id, edit.name, c.is_active), tr("wp9.456"), done)} />
              </React.Fragment>
            ) : (
              <StaffRow key={c.id} icon={IdCard} tone={c.is_active ? "mint" : "muted"} title={c.name} chips={[{ label: c.is_active ? tr("wp9.458") : tr("wp9.459"), tone: c.is_active ? "mint" : "muted" }]} lines={[tr("wp9.460", { p0: c.used })]}>
                <StaffActions>
                  <Button title={tr("wp9.278")} variant="secondary" onPress={() => setEdit({ id: c.id, name: c.name })} />
                  <Button title={c.is_active ? tr("wp9.461") : tr("wp9.274")} variant="ghost" disabled={busy} onPress={() => run(() => hrCatSave(org, c.id, c.name, !c.is_active), tr("wp9.456"), done)} />
                </StaffActions>
              </StaffRow>
            )
          ))}
          {!q.data?.length ? <Hint>{tr("wp9.1138")}</Hint> : null}
        </FormCard>
      ) : null}
    </>
  );
}

function Workspace({ org, m, onOpen, onAdd, onImport, onPrint }: { org: string; m: HrMe; onOpen: (id: string) => void; onAdd: () => void; onImport: () => void; onPrint: (ids: string[]) => void }) {
  const [q, setQ] = useState("");
  const [qd, setQd] = useState("");
  const [school, setSchool] = useState("");
  const [status, setStatus] = useState("active");
  useEffect(() => { const t = setTimeout(() => setQd(q.trim()), 350); return () => clearTimeout(t); }, [q]);
  const list = useLoad(() => hrEmployees(org, school || null, qd || null, status || null), [org, school, qd, status]);
  const rows = (list.data ?? []).filter((r) => status || r.status !== "archived");
  const [sel, setSel] = useState<Set<string>>(new Set());
  const [tools, setTools] = useState(false);
  const toggle = (id: string) => setSel((p) => { const n = new Set(p); n.has(id) ? n.delete(id) : n.add(id); return n; });
  const allSel = rows.length > 0 && rows.every((r) => sel.has(r.id));
  return (
    <>
      {!m.caps.create && !m.caps.edit ? <ViewOnly /> : null}
      <Hint>{m.org_wide ? tr("wp9.462") : tr("wp9.463")} {m.caps.sensitive ? "" : tr("wp9.464")}</Hint>
      {m.caps.create ? <StaffActions><Button title={tr("wp9.442")} onPress={onAdd} /><Button title={tr("wp9.465")} variant="secondary" onPress={onImport} /></StaffActions> : null}
      <StaffActions><Button title={tr("wp9.466")} variant={tools ? "secondary" : "ghost"} onPress={() => setTools(!tools)} /></StaffActions>
      {tools ? <>{m.org_wide && m.caps.edit ? <Categories org={org} /> : null}<IdReadiness org={org} school={school} onOpen={onOpen} /></> : null}
      <SSearch value={q} onChange={setQ} placeholder={tr("wp9.467")} label={tr("wp9.468")} />
      <PickField label={tr("wp9.141")} value={school} onChange={setSchool} options={[{ value: "", label: tr("wp9.241") }, ...m.schools.map((s) => ({ value: s.id, label: s.name }))]} />
      <SChips label={tr("wp9.242")} value={status} onChange={setStatus} items={[{ key: "", label: tr("wp9.243") }, ...Object.entries(STATUS).map(([key, label]) => ({ key, label }))]} />
      <SSection title={tr("wp9.469", { p0: list.loading ? "" : rows.length })} />
      {m.caps.export ? <ShareText title={tr("wp9.470")} header={[tr("wp9.140"), tr("wp9.139"), tr("wp9.471"), tr("wp9.242")]} rows={rows.map((r) => [r.employee_no, r.full_name, r.job_title, STATUS[r.status] ?? r.status])} /> : null}
      {(m.caps.edit || m.caps.print) && rows.length > 0 ? (
        <StaffActions>
          <Button title={allSel ? tr("wp9.472") : tr("wp9.473")} variant="ghost" onPress={() => setSel(allSel ? new Set() : new Set(rows.map((r) => r.id)))} />
          {m.caps.print ? <Button title={tr("wp9.474", { p0: sel.size })} variant="secondary" disabled={!sel.size} onPress={() => onPrint([...sel])} /> : null}
          {sel.size > 0 ? <Button title={tr("wp9.475", { p0: sel.size })} variant="ghost" onPress={() => setSel(new Set())} /> : null}
        </StaffActions>
      ) : null}
      {m.caps.edit && sel.size > 0 ? <BulkActions org={org} m={m} ids={[...sel]} archived={status === "archived"} onDone={() => { setSel(new Set()); list.reload(); }} /> : null}
      <StaffList loading={list.loading} error={list.error} rows={rows} emptyTitle={tr("wp9.476")} onRetry={list.reload} render={(r) => (
        <StaffRow key={r.id} icon={IdCard} tone={r.status === "active" ? "mint" : "muted"} title={r.full_name} onPress={() => onOpen(r.id)}
          chips={[{ label: STATUS[r.status] ?? r.status, tone: r.status === "active" ? "mint" : "muted" }, ...(r.has_login ? [{ label: tr("wp9.477"), tone: "blue" as StaffTone }] : []), ...(r.assignments?.some((a) => a.teacher_id) ? [{ label: tr("wp9.478"), tone: "violet" as StaffTone }] : [])]}
          lines={[tr("wp9.168", { p0: ltr(r.employee_no), p1: r.job_title || tr("wp9.1199") }), r.assignments?.map((a) => a.school).join(tr("wp9.144")) || tr("wp9.479")]}>
          {m.caps.edit || m.caps.print ? <StaffActions><Button title={sel.has(r.id) ? tr("wp9.480") : tr("wp9.481")} variant={sel.has(r.id) ? "secondary" : "ghost"} onPress={() => toggle(r.id)} /></StaffActions> : null}
        </StaffRow>
      )} />
    </>
  );
}

type SheetRow = { label: string; value: string; masked?: boolean; ltr?: boolean };
function buildSheet(e: HrEmp, assignments: { school: string; department: string | null; is_primary: boolean; active: boolean }[], p: Prof, acc: HrAccount | null) {
  const sens = !!e.sensitive;
  const asg = assignments.filter((a) => a.active !== false);
  const primary = asg.find((a) => a.is_primary) ?? asg[0];
  const str = (v: unknown) => (v === null || v === undefined || v === "" ? "" : String(v));
  const one = (k: string): SheetRow | null => {
    if (k === "iqama_profession" && (!p["sensitive"] || !hasIqamaProfession(p["id_type"]))) return null;
    if (k === "@schools") return { label: tr("wp9.80"), value: asg.map((a) => a.school).join(tr("wp9.144")) };
    if (k === "@manager") return { label: tr("wp9.172"), value: str(p["manager"]) ? `${str(p["manager"])}${str(p["manager_no"]) ? ` (${str(p["manager_no"])})` : ""}` : p["manager_kind"] === "owner" ? tr("wp9.102") : tr("wp9.173") };
    if (k === "@status") return { label: tr("wp9.242"), value: STATUS[e.status] ?? e.status };
    if (k === "@end_date") return e.status === "ended" ? { label: tr("wp9.482"), value: str(e.end_date), ltr: true } : null;
    const f = HR_FIELDS.find((x) => x.key === k);
    if (!f) return null;
    const src = (f.where === "base" ? e : p) as Record<string, unknown>;
    let v = str(k === "department" ? (p["department"] ?? primary?.department) : src[k]);
    if (f.sensitive && !sens && !v) return { label: f.label, value: tr("wp9.948"), masked: true };
    if (f.kind === "gender") v = GENDER[v] ?? v;
    else if (f.kind === "idtype") v = ID_TYPES[v] ?? v;
    else if (f.kind === "check") v = v === "yes" || v === "true" ? tr("wp9.483") : v ? tr("wp9.484") : "";
    else if (f.kind === "docdate" && v) { const c = str(p[`${k}_cal`]); if (c && CAL_LABEL[c]) v = `${v} (${CAL_LABEL[c]})`; }
    return { label: f.label, value: v, ltr: LTR_KEYS.has(k) || f.kind === "date" || f.kind === "docdate", masked: v.startsWith("••••") };
  };
  const out = HR_GROUPS.map((g) => ({ key: g.key as string, title: g.label, rows: (sectionKeyRows[g.key] ?? []).map(one).filter((r): r is SheetRow => !!r) }));
  const rows: SheetRow[] = [
    { label: tr("wp9.485"), value: acc ? (acc.has_login ? tr("wp9.486") : tr("wp9.487")) : e.has_login ? tr("wp9.486") : tr("wp9.487") },
    { label: tr("wp9.488"), value: (acc?.self_access ?? e.self_access) ? tr("wp9.432") : tr("wp9.489") },
  ];
  if (acc) {
    rows.push({ label: tr("wp9.490"), value: acc.roles.map((r) => tr("wp9.146", { p0: r.role === "teacher" && acc.is_teacher === false ? (acc.templates[0] ?? tr("wp9.1228")) : roleLabel(r.role), p1: r.school ? ` — ${r.school}` : "", p2: r.active ? "" : tr("wp9.1226") })).join(tr("wp9.144")) });
    if (acc.templates.length) rows.push({ label: tr("wp9.491"), value: acc.templates.join(tr("wp9.144")) });
  }
  out.push({ key: "account", title: tr("wp9.492"), rows });
  return out;
}

function Panel({ id, org, m, onPrint }: { id: string; org: string; m: HrMe; onPrint: () => void }) {
  const d = useLoad(() => hrEmployee(id), [id]);
  const acc = useLoad(() => (d.data?.view === "hr" ? hrEmployeeAccount(id) : Promise.resolve(null)), [id, d.data?.view]);
  const prof = useLoad(() => hrProfile(id), [id]);
  const [edit, setEdit] = useState<{ base: Record<string, string>; px: Record<string, string>; initAsg: string } | null>(null);
  const ask = useStaffAsk();
  const { busy, run, node } = useRunner();
  if (d.loading && !d.data) return <DataState loading />;
  if (d.error || !d.data) return <DataState error onRetry={d.reload} />;
  const { employee: e, assignments, can_edit, events } = d.data;
  const canEdit = can_edit && m.caps.edit;
  const start = () => {
    const px = profileForm(prof.data);
    setEdit({ px, initAsg: px["assignment_note"] ?? "", base: { full_name: e.full_name, display_name: e.display_name ?? "", job_title: e.job_title ?? "", hire_date: e.hire_date ?? "", phone: e.phone ?? "", email: e.email ?? "", gender: e.gender ?? "", status: e.status, end_date: e.end_date ?? "", ...(e.sensitive ? { national_id: e.national_id ?? "", nationality: e.nationality ?? "", birth_date: e.birth_date ?? "" } : {}) } });
  };
  const save = async () => {
    if (!edit) return;
    let reason: string | null = null;
    if ((edit.base["status"] ?? "active") !== e.status) {
      reason = await ask.askText({ title: tr("wp9.493"), label: tr("wp9.259"), confirm: tr("wp9.494") });
      if (!reason) return;
    }
    await run(async () => {
      const p: Record<string, unknown> = { ...edit.base };
      if (!e.sensitive) { delete p["national_id"]; delete p["nationality"]; delete p["birth_date"]; }
      const ph = cleanValue(HR_FIELDS.find((f) => f.key === "phone")!, String(p["phone"] ?? ""));
      if (ph.err) throw new Error(ph.err);
      p["phone"] = ph.v;
      const ex = profilePayload(edit.px, !!prof.data?.sensitive, prof.data);
      if (ex.err) throw new Error(ex.err);
      const { assignment_note, ...profile } = ex.p;
      const note = (assignment_note ?? edit.initAsg).trim();
      await hrEmployeeSave(org, id, p, reason);
      await hrProfileSave(org, id, { ...profile, ...(note === edit.initAsg.trim() ? {} : { assignment_note: note }) }, reason, true);
    }, tr("wp9.495"), () => { setEdit(null); d.reload(); prof.reload(); });
  };
  if (edit) {
    return (
      <>
        {node}{ask.node}
        <FormCard title={tr("wp9.496", { p0: e.full_name })} actions={<SaveCancel onSave={save} onCancel={() => setEdit(null)} busy={busy} />}>
          <BaseFields f={edit.base} set={(k, v) => setEdit({ ...edit, base: { ...edit.base, [k]: v } })} sensitive={!!e.sensitive} withStatus />
          <ProfFields f={edit.px} set={(k, v) => setEdit({ ...edit, px: { ...edit.px, [k]: v } })} sensitive={!!prof.data?.sensitive} org={org} self={id} />
          {edit.base["status"] === "ended" ? <Hint tone="warn">{tr("wp9.1139")}</Hint> : null}
        </FormCard>
      </>
    );
  }
  const secs = buildSheet(e, assignments, (prof.data ?? {}) as Prof, acc.data);
  return (
    <>
      {node}{ask.node}
      <StaffRow icon={IdCard} tone={e.status === "active" ? "mint" : "muted"} title={e.display_name || e.full_name} chips={[{ label: STATUS[e.status] ?? e.status }]}
        lines={[e.display_name && e.display_name !== e.full_name ? tr("wp9.497", { p0: e.full_name }) : null, ltr(e.employee_no)]} />
      <StaffActions>{canEdit && e.status !== "archived" ? <Button title={tr("wp9.498")} variant="secondary" disabled={prof.loading} onPress={start} /> : null}{m.caps.print && d.data.view === "hr" ? <Button title={tr("wp9.499")} variant="ghost" onPress={onPrint} /> : null}</StaffActions>
      {!canEdit ? <ViewOnly /> : null}
      {d.data.view === "hr" ? <SelfAccess e={e} org={org} canEdit={canEdit} onDone={d.reload} /> : null}
      <OpenAssets emp={id} />
      <Children emp={id} />
      {secs.map((s, i) => (
        <FormCard key={s.key} title={`${i + 1}. ${s.title}`}>
          {s.rows.map((r) => <Line key={r.label} k={r.label} v={r.masked && !r.value.startsWith("••••") ? <Hint>{r.value}</Hint> : r.ltr && r.value ? ltr(r.value) : r.value} />)}
        </FormCard>
      ))}
      <EventLog title={tr("wp9.500", { p0: events?.length ?? 0 })} rows={(events ?? []).map((v) => ({ at: v.at, label: tr("wp9.51", { p0: v.entity === "assignment" ? tr("wp9.1229") : "", p1: ACT[v.action] ?? v.action }), by: v.by, reason: v.reason }))} />
    </>
  );
}

function SelfAccess({ e, org, canEdit, onDone }: { e: HrEmp; org: string; canEdit: boolean; onDone: () => void }) {
  const [uid, setUid] = useState("");
  const cand = useLoad(() => (canEdit && !e.has_login ? hrCandidates(org).catch(() => null) : Promise.resolve(null)), [org, canEdit, e.has_login]);
  const ask = useStaffAsk();
  const { busy, run, node } = useRunner();
  const link = () => run(() => hrEmployeeSave(org, e.id, { full_name: e.full_name, job_title: e.job_title ?? "", hire_date: e.hire_date ?? "", phone: e.phone ?? "", email: e.email ?? "", gender: e.gender ?? "", status: e.status, end_date: e.end_date ?? "", notes: e.notes ?? "", user_id: uid }, null), tr("wp9.501"), () => { setUid(""); onDone(); });
  const toggle = async (on: boolean) => {
    let reason: string | null = null;
    if (!on) { reason = await ask.askText({ title: tr("wp9.502"), label: tr("wp9.259"), confirm: tr("wp9.260") }); if (!reason) return; }
    await run(() => hrSelfAccessSet(e.id, on, reason), on ? tr("wp9.503") : tr("wp9.504"), onDone);
  };
  return (
    <FormCard title={tr("wp9.505")}>
      {node}{ask.node}
      {!e.has_login ? (
        <>
          <Hint>{tr("wp9.1140")}</Hint>
          {canEdit && cand.data ? (
            <>
              <PickField label={tr("wp9.506")} value={uid} onChange={setUid} placeholder={tr("wp9.507")} options={cand.data.accounts.map((a) => ({ value: a.user_id, label: tr("wp9.508", { p0: a.name, p1: (a.schools ?? []).map((s) => s.name).join(tr("wp9.144")) }) }))} />
              <StaffActions><Button title={tr("wp9.509")} disabled={!uid || busy} onPress={link} /></StaffActions>
            </>
          ) : canEdit && cand.error ? <Hint>{tr("wp9.1141")}</Hint> : null}
        </>
      ) : (
        <>
          <Line k={tr("wp9.242")} v={e.self_access ? tr("wp9.432") : tr("wp9.510")} />
          {e.self_linked_at ? <Hint>{tr("wp9.1142", { p0: ltr(stamp(e.self_linked_at)) })}</Hint> : null}
          {e.self_access_at ? <Hint>{e.self_access ? tr("wp9.511") : tr("wp9.512")} {ltr(stamp(e.self_access_at))}{e.self_access_by ? tr("wp9.513", { p0: e.self_access_by }) : ""}.</Hint> : null}
          {canEdit ? <StaffActions>{e.self_access ? <Button title={tr("wp9.514")} variant="secondary" disabled={busy} onPress={() => toggle(false)} /> : <Button title={tr("wp9.515")} disabled={busy || e.status === "ended"} onPress={() => toggle(true)} />}</StaffActions> : null}
        </>
      )}
    </FormCard>
  );
}

/** حقول الملف الأساسي (hr_employees). */
function BaseFields({ f, set, sensitive, withStatus, only, withNo, loginPhone }: { f: Record<string, string>; set: (k: string, v: string) => void; sensitive: boolean; withStatus?: boolean; only?: string; withNo?: boolean; loginPhone?: boolean }) {
  const on = (g: string) => !only || only === g;
  const auto = (n: string) => { const w = n.trim().split(/\s+/).filter(Boolean); return w.length > 1 ? `${w[0]} ${w[w.length - 1]}` : (w[0] ?? ""); };
  const s = (k: string, v: string) => { set(k, v); if (k === "full_name" && (!f["display_name"] || f["display_name"] === auto(f["full_name"] ?? ""))) set("display_name", auto(v)); };
  const T = (k: string, label: string, extra: object = {}) => <TextField label={label} value={f[k] ?? ""} onChangeText={(v) => s(k, v)} {...extra} />;
  const nat = HR_OPTIONS["nationality"]!;
  return (
    <>
      {on("personal") ? <>
        {T("full_name", only ? tr("wp9.516") : tr("wp9.517"))}
        {T("display_name", tr("wp9.518"), { hint: tr("wp9.519") })}
        <PickField label={tr("wp9.81")} value={f["gender"] ?? ""} onChange={(v) => s("gender", v)} options={[{ value: "", label: "—" }, ...Object.entries(GENDER).map(([value, label]) => ({ value, label }))]} />
        {sensitive ? <>
          <DateField label={tr("wp9.520")} value={f["birth_date"] ?? ""} onChange={(v) => s("birth_date", v)} />
          <PickField label={tr("wp9.521")} value={f["nationality"] ?? ""} onChange={(v) => s("nationality", v)} options={[{ value: "", label: "—" }, ...nat.map((o) => ({ value: o, label: o })), ...(f["nationality"] && !nat.includes(f["nationality"]) ? [{ value: f["nationality"], label: f["nationality"] }] : [])]} />
        </> : <Hint>{tr("wp9.1143")}</Hint>}
      </> : null}
      {on("docs") ? (sensitive ? T("national_id", tr("wp9.522"), { ltr: true, keyboardType: "number-pad" }) : <Hint>{tr("wp9.1144")}</Hint>) : null}
      {on("job") ? <>
        {withNo ? T("employee_no", tr("wp9.140"), { ltr: true, hint: tr("wp9.523") }) : null}
        {T("job_title", tr("wp9.471"))}
        <DateField label={only ? tr("wp9.524") : tr("wp9.525")} value={f["hire_date"] ?? ""} onChange={(v) => s("hire_date", v)} />
      </> : null}
      {on("contact") ? <>
        {T("phone", loginPhone ? tr("wp9.526") : tr("wp9.527"), { ltr: true, keyboardType: "phone-pad", placeholder: "05xxxxxxxx" })}
        {T("email", tr("wp9.528"), { ltr: true, keyboardType: "email-address", autoCapitalize: "none" })}
      </> : null}
      {withStatus ? <>
        <PickField label={tr("wp9.242")} value={f["status"] ?? "active"} onChange={(v) => s("status", v)} options={Object.entries(STATUS).filter(([k]) => k !== "archived").map(([value, label]) => ({ value, label }))} />
        {f["status"] === "ended" ? <DateField label={tr("wp9.482")} value={f["end_date"] ?? ""} onChange={(v) => s("end_date", v)} /> : null}
      </> : null}
    </>
  );
}

/** حقول الملف الموسّع (hr_employee_profile): نفس تعريفات الويب، والمنتقي التقويمي للميلادي مع حقل نصي للهجري. */
function ProfFields({ f, set, sensitive, org, self, only }: { f: Record<string, string>; set: (k: string, v: string) => void; sensitive: boolean; org: string; self?: string; only?: string }) {
  const emps = useLoad(() => hrEmployees(org, null, null, "active"), [org]);
  const owners = useLoad(() => hrOwners(org).catch(() => []), [org]);
  const ownerEmp = new Set((owners.data ?? []).map((o) => o.employee_id).filter(Boolean));
  return (
    <>
      {HR_GROUPS.filter((g) => !only || g.key === only).map((g) => {
        const list = PROFILE_FIELDS.filter((x) => x.group === g.key && (!x.sensitive || sensitive) && !ID_KEYS.includes(x.key));
        const hidden = PROFILE_FIELDS.some((x) => x.group === g.key && x.sensitive && !sensitive);
        if (!list.length && g.key !== "job" && !hidden) return null;
        const field = (x: HrField) => {
          const off = frozen(x.key, f);
          const opts = HR_OPTIONS[x.key];
          if (x.kind === "check") return <Toggle key={x.key} label={x.label} value={f[x.key] === "yes"} onChange={(v) => set(x.key, v ? "yes" : "")} />;
          if (x.kind === "docdate") return (
            <React.Fragment key={x.key}>
              <TextField label={x.label} value={off ? "" : f[x.key] ?? ""} onChangeText={(v) => set(x.key, v)} editable={!off} ltr placeholder={off ? tr("wp9.529") : tr("wp9.530")} />
              {!off ? <DocDateButton label={x.label} value={f[x.key] ?? ""} cal={f[`${x.key}_cal`] ?? ""} onPick={(v, c) => { set(x.key, v); set(`${x.key}_cal`, c); }} /> : null}
              <PickField label={tr("wp9.531", { p0: x.label })} value={f[`${x.key}_cal`] ?? ""} onChange={(v) => set(`${x.key}_cal`, v)} options={[{ value: "", label: tr("wp9.532") }, { value: "hijri", label: tr("wp9.533") }, { value: "gregorian", label: tr("wp9.35") }]} />
              {x.key === "passport_expiry" && passportDateErr(f) ? <Hint tone="danger">{passportDateErr(f)}</Hint> : null}
            </React.Fragment>
          );
          if (opts) return <PickField key={x.key} label={x.label} value={f[x.key] ?? ""} onChange={(v) => set(x.key, v)} options={[{ value: "", label: "—" }, ...opts.map((o) => ({ value: o, label: o })), ...(f[x.key] && !opts.includes(f[x.key]!) ? [{ value: f[x.key]!, label: f[x.key]! }] : [])]} />;
          return <TextField key={x.key} label={x.label} value={off ? "" : f[x.key] ?? ""} onChangeText={(v) => set(x.key, v)} editable={!off} ltr={x.kind === "iban" || x.kind === "digits"} maxLength={x.max} placeholder={off ? tr("wp9.529") : undefined} />;
        };
        return (
          <React.Fragment key={g.key}>
            <Hint>{g.label}</Hint>
            {g.key === "docs" && sensitive ? <IdTypeFields f={f} set={set} /> : null}
            {g.key === "job" ? (
              <PickField label={tr("wp9.172")} value={f["manager_id"] ?? ""} onChange={(v) => set("manager_id", v)} options={[
                { value: "", label: tr("wp9.173") }, { value: OWNER_VAL, label: tr("wp9.534") },
                ...(owners.data ?? []).filter((o) => !o.employee_id || o.employee_id !== self).map((o) => ({ value: o.employee_id ?? `${OWNER_ACC}${o.user_id}`, label: tr("wp9.535", { p0: o.name }) })),
                ...(emps.data ?? []).filter((x) => x.id !== self && !ownerEmp.has(x.id)).map((x) => ({ value: x.id, label: `${x.display_name || x.full_name} — ${x.employee_no}` })),
              ]} />
            ) : null}
            {list.map(field)}
            {hidden ? <Hint>{tr("wp9.1145")}</Hint> : null}
          </React.Fragment>
        );
      })}
    </>
  );
}

function IdTypeFields({ f, set }: { f: Record<string, string>; set: (k: string, v: string) => void }) {
  const none = f["id_type"] === "none";
  return (
    <>
      <PickField label={tr("wp9.536")} value={f["id_type"] ?? ""} onChange={(v) => { set("id_type", v); if (v === "none") set("id_version", ""); }} options={[{ value: "", label: "—" }, ...Object.entries(ID_TYPES).map(([value, label]) => ({ value, label }))]} />
      <TextField label={tr("wp9.537")} value={f["id_version"] ?? ""} onChangeText={(v) => set("id_version", v)} ltr editable={!none} placeholder={none ? tr("wp9.538") : undefined} />
      {hasIqamaProfession(f["id_type"]) ? <TextField label={tr("wp9.539")} value={f["iqama_profession"] ?? ""} onChangeText={(v) => set("iqama_profession", v)} maxLength={300} /> : null}
    </>
  );
}

const EMPTY = { employee_no: "", full_name: "", display_name: "", user_id: "", school_id: "", teacher_id: "", job_title: "", hire_date: "", phone: "", email: "", gender: "", national_id: "", nationality: "", birth_date: "" };
const GROUP_TABS = [...HR_GROUPS.map((g) => g.label), tr("wp9.492"), tr("wp9.540")];
const CONFLICT: Record<string, string> = {
  get bad_id() { return tr("wp9.541"); }, get bad_phone() { return tr("wp9.542"); },
  get hr_file() { return tr("wp9.543"); }, get teacher() { return tr("wp9.544"); }, get guardian() { return tr("wp9.545"); },
  get owner() { return tr("wp9.546"); }, get other_org() { return tr("wp9.547"); }, get phone_used() { return tr("wp9.548"); },
};

function AddEmployee({ org, m, onDone, onClose }: { org: string; m: HrMe; onDone: (id: string) => void; onClose: () => void }) {
  const cand = useLoad(() => hrCandidates(org), [org]);
  const schools = m.schools.filter((s) => s.create);
  const [f, setF] = useState({ ...EMPTY, school_id: schools.length === 1 ? schools[0]!.id : "" });
  const [px, setPx] = useState<Record<string, string>>(() => profileForm({ sensitive: m.caps.sensitive }));
  const [tab, setTab] = useState(0);
  const [mode, setMode] = useState<"new" | "link">("new");
  const [base, setBase] = useState("");
  const [conflicts, setConflicts] = useState<LoginConflict[]>([]);
  const { busy, run, node } = useRunner();
  const set = (k: string, v: string) => setF((x) => ({ ...x, [k]: v }));
  const central = f.school_id === CENTRAL;
  const roles = useLoad(() => (f.school_id ? hrLoginRoles(org, central ? null : f.school_id) : Promise.resolve([] as string[])), [org, f.school_id]);
  const noId = px["id_type"] === "none";
  const localPhone = (v: string) => { const c = cleanValue(HR_FIELDS.find((x) => x.key === "phone")!, v); return c.err ? "" : String(c.v ?? ""); };
  const setP = (k: string, v: string) => setPx((x) => ({ ...x, [k]: v }));
  const sens = m.caps.sensitive;
  const teachers = (cand.data?.teachers ?? []).filter((t) => t.school_id === f.school_id && (!t.user_id || t.user_id === f.user_id));
  const err = (fn: () => void) => { try { fn(); return ""; } catch (e) { return (e as Error).message; } };
  const pErr = err(() => { const r = profilePayload(px, sens); if (r.err) throw new Error(r.err); });
  const phoneErr = f.phone ? err(() => { const c = cleanValue(HR_FIELDS.find((x) => x.key === "phone")!, f.phone); if (c.err) throw new Error(c.err); }) : "";
  const missing: { t: number; msg: string }[] = [
    ...(!f.full_name.trim() ? [{ t: 0, msg: tr("wp9.516") }] : []),
    ...((px["name_en"] ?? "").length > NAME_EN_MAX ? [{ t: 0, msg: tr("wp9.549", { p0: NAME_EN_MAX }) }] : []),
    ...(pErr ? [{ t: 1, msg: pErr }] : []),
    ...(!f.school_id ? [{ t: 2, msg: tr("wp9.80") }] : []),
    ...(phoneErr ? [{ t: 4, msg: phoneErr }] : []),
    ...(mode === "new" && !noId ? [
      ...(!m.caps.sensitive ? [{ t: 6, msg: tr("wp9.550") }] : []),
      ...(m.caps.sensitive && !/^[12]\d{9}$/.test(f.national_id.replace(/\D/g, "")) ? [{ t: 1, msg: tr("wp9.551") }] : []),
      ...(!localPhone(f.phone) ? [{ t: 4, msg: tr("wp9.552") }] : []),
      ...(!base ? [{ t: 6, msg: tr("wp9.553") }] : []),
    ] : []),
    ...(mode === "new" && noId && central ? [{ t: 2, msg: tr("wp9.554") }] : []),
  ];
  const nid = f.national_id.replace(/\D/g, "");
  const dup = useLoad(() => (tab === 7 && (f.employee_no.trim() || nid) ? hrDupCheck(org, f.employee_no.trim() || null, nid || null) : Promise.resolve(null)), [org, tab, f.employee_no, nid]);
  const dupBad = !!(dup.data?.no_used || dup.data?.nid_used);
  const ready = !missing.length && !dupBad && !dup.loading && !dup.error;
  const submit = async () => {
    let id = "";
    setConflicts([]);
    const ok = await run(async () => {
      const ex = profilePayload(px, sens);
      if (ex.err) throw new Error(ex.err);
      if (mode === "new" && !noId) {
        const p = Object.fromEntries(Object.entries({ ...f, user_id: "", teacher_id: "", school_id: central ? "" : f.school_id, ...(f.phone ? { phone: localPhone(f.phone) } : {}) }).filter(([, v]) => v !== "")) as Record<string, string>;
        const r = await hrCreateLogin(org, base, p, null);
        if (r.conflicts?.length) { setConflicts(r.conflicts); throw new Error(tr("wp9.555")); }
        id = r.employeeId ?? "";
        if (id) await hrProfileSave(org, id, ex.p, null);
        return;
      }
      const b: Record<string, unknown> = Object.fromEntries(Object.entries({ ...f, school_id: central ? "" : f.school_id }).filter(([, v]) => v !== ""));
      if (f.phone) b["phone"] = localPhone(f.phone);
      id = await hrEmployeeSave(org, null, b, null);
      await hrProfileSave(org, id, ex.p, null);
    }, mode === "new" && !noId ? tr("wp9.556") : tr("wp9.557"));
    if (ok && id) onDone(id);
  };
  const pickAccount = (uid: string) => {
    const a = cand.data?.accounts.find((x) => x.user_id === uid);
    const t = (cand.data?.teachers ?? []).find((x) => x.user_id === uid);
    const sch = t?.school_id ?? a?.schools?.find((s) => schools.some((x) => x.id === s.id))?.id ?? f.school_id;
    setF((x) => ({ ...x, user_id: uid, full_name: a?.name && a.name !== "—" ? a.name : x.full_name, school_id: sch, teacher_id: t && t.school_id === sch ? t.teacher_id : "", job_title: x.job_title || (t ? (t.specialization ? tr("wp9.558", { p0: t.specialization }) : tr("wp9.559")) : "") }));
  };
  const pickTeacher = (tid: string) => {
    const t = (cand.data?.teachers ?? []).find((x) => x.teacher_id === tid);
    setF((x) => ({ ...x, teacher_id: tid, ...(t ? { school_id: t.school_id, full_name: x.full_name || t.name, job_title: x.job_title || (t.specialization ? tr("wp9.558", { p0: t.specialization }) : tr("wp9.559")), ...(t.user_id ? { user_id: t.user_id } : {}) } : {}) }));
  };
  if (cand.loading && !cand.data) return <DataState loading />;
  if (cand.error) return <DataState error onRetry={cand.reload} />;
  const accName = cand.data?.accounts.find((x) => x.user_id === f.user_id)?.name;
  const schoolName = schools.find((s) => s.id === f.school_id)?.name ?? "";
  return (
    <>
      {node}
      <SChips label={tr("wp9.560")} value={String(tab)} onChange={(v) => setTab(Number(v))} items={GROUP_TABS.map((t, i) => ({ key: String(i), label: `${i + 1}. ${t}`, count: missing.filter((x) => x.t === i).length }))} />
      <FormCard title={GROUP_TABS[tab]!}>
        {tab === 0 ? <><BaseFields only="personal" f={f} set={set} sensitive={sens} /><ProfFields only="personal" f={px} set={setP} sensitive={sens} org={org} /></> : null}
        {tab === 1 ? <><BaseFields only="docs" f={f} set={set} sensitive={sens} /><ProfFields only="docs" f={px} set={setP} sensitive={sens} org={org} /></> : null}
        {tab === 2 ? (
          <>
            <PickField label={tr("wp9.80")} value={f.school_id} onChange={(v) => { setF((x) => ({ ...x, school_id: v, teacher_id: "" })); setBase(""); }} placeholder={tr("wp9.66")} options={[...schools.map((s) => ({ value: s.id, label: s.name })), ...(m.owner && mode === "new" ? [{ value: CENTRAL, label: tr("wp9.166") }] : [])]} />
            {central ? <Hint>{tr("wp9.1146")}</Hint> : null}
            <BaseFields only="job" withNo f={f} set={set} sensitive={sens} />
            <ProfFields only="job" f={px} set={setP} sensitive={sens} org={org} />
          </>
        ) : null}
        {tab === 3 ? <ProfFields only="qual" f={px} set={setP} sensitive={sens} org={org} /> : null}
        {tab === 4 ? <BaseFields only="contact" f={f} set={set} sensitive={sens} /> : null}
        {tab === 5 ? <ProfFields only="pay" f={px} set={setP} sensitive={sens} org={org} /> : null}
        {tab === 6 ? (
          <>
            <PickField label={tr("wp9.561")} value={mode} onChange={(v) => { setMode(v as "new" | "link"); setConflicts([]); setBase(""); setF((x) => ({ ...x, user_id: "", teacher_id: "", school_id: v === "link" && x.school_id === CENTRAL ? "" : x.school_id })); }} options={[{ value: "new", label: tr("wp9.562") }, { value: "link", label: tr("wp9.563") }]} />
            <Hint>{mode === "new" ? tr("wp9.564") : tr("wp9.565")}</Hint>
            {mode === "new" ? (
              <>
                {!sens ? <Hint tone="warn">{tr("wp9.1147")}</Hint> : null}
                {noId ? <Hint tone="warn">{tr("wp9.1148")}</Hint> : null}
                <PickField label={tr("wp9.553")} value={base} placeholder={f.school_id ? tr("wp9.176") : tr("wp9.566")} onChange={(v) => { setBase(v); if (!f.job_title) set("job_title", roleLabel(v)); }} options={(roles.data ?? []).map((r) => ({ value: r, label: roleLabel(r) }))} />
                <Hint>{tr("wp9.1149")}</Hint>
              </>
            ) : null}
            {mode === "link" ? <><PickField label={tr("wp9.567")} value={f.user_id} onChange={(v) => (v ? pickAccount(v) : set("user_id", ""))} options={[{ value: "", label: tr("wp9.568") }, ...(cand.data?.accounts ?? []).map((a) => ({ value: a.user_id, label: tr("wp9.508", { p0: a.name, p1: (a.schools ?? []).map((s) => s.name).join(tr("wp9.144")) }) }))]} />
            <PickField label={tr("wp9.569")} value={f.teacher_id} onChange={(v) => (v ? pickTeacher(v) : set("teacher_id", ""))} options={[{ value: "", label: tr("wp9.570") }, ...teachers.map((t) => ({ value: t.teacher_id, label: tr("wp9.146", { p0: t.name, p1: t.specialization ? ` — ${t.specialization}` : "", p2: t.user_id ? tr("wp9.1230") : "" }) }))]} />
            </> : null}
            {mode === "link" ? <Hint>{tr("wp9.1150")}</Hint> : null}
          </>
        ) : null}
        {tab === 7 ? (
          <>
            <Line k={tr("wp9.516")} v={f.full_name} />
            <Line k={tr("wp9.571")} v={px["name_en"]} />
            <Line k={tr("wp9.80")} v={schoolName} />
            <Line k={tr("wp9.471")} v={f.job_title} />
            <Line k={tr("wp9.140")} v={f.employee_no || tr("wp9.572")} />
            <Line k={tr("wp9.524")} v={f.hire_date} />
            <Line k={tr("wp9.561")} v={mode === "new" ? (noId ? tr("wp9.573") : tr("wp9.574")) : f.user_id ? tr("wp9.575", { p0: accName ?? "" }) : tr("wp9.568")} />
            {mode === "new" && !noId ? <><Line k={tr("wp9.553")} v={base ? roleLabel(base) : ""} /><Line k={tr("wp9.576")} v={ltr(localPhone(f.phone))} /></> : null}
            <Hint>{tr("wp9.1151")}</Hint>
            {missing.length ? missing.map((x, i) => <Hint key={i} tone="danger">• {x.msg} — {GROUP_TABS[x.t]}</Hint>) : <Hint>{tr("wp9.1152")}</Hint>}
            <Hint>{tr("wp9.1153")}</Hint>
            {!f.employee_no.trim() && !nid ? <Hint>{tr("wp9.1154")}</Hint>
              : dup.loading ? <Hint>{tr("wp9.1155")}</Hint> : dup.error ? <Hint tone="danger">{tr("wp9.1156")}</Hint> : (
                <>
                  {f.employee_no.trim() ? (dup.data?.no_used ? <StaffActions><Hint tone="danger">{tr("wp9.1157")}</Hint><Button title={tr("wp9.577")} variant="ghost" onPress={() => onDone(dup.data!.no_emp!)} /></StaffActions> : <Hint>{tr("wp9.1158")}</Hint>) : null}
                  {nid ? (dup.data?.nid_used ? <StaffActions><Hint tone="danger">{tr("wp9.1159")}</Hint><Button title={tr("wp9.577")} variant="ghost" onPress={() => onDone(dup.data!.nid_emp!)} /></StaffActions> : <Hint>{tr("wp9.1160")}</Hint>) : null}
                </>
              )}
          </>
        ) : null}
        {conflicts.length > 0 ? (
          <>
            <Hint tone="danger">{tr("wp9.1161")}</Hint>
            {conflicts.map((c, i) => (
              <StaffActions key={i}><Hint tone="danger">• {CONFLICT[c.kind] ?? c.kind}</Hint>{c.employee_id ? <Button title={tr("wp9.577")} variant="ghost" onPress={() => onDone(c.employee_id!)} /> : null}</StaffActions>
            ))}
            <Hint>{tr("wp9.1162")}</Hint>
          </>
        ) : null}
      </FormCard>
      <StaffActions>
        {tab > 0 ? <Button title={tr("wp9.578")} variant="secondary" onPress={() => setTab(tab - 1)} /> : null}
        {tab < 7 ? <Button title={tr("wp9.579")} onPress={() => setTab(tab + 1)} /> : <Button title={busy ? "…" : mode === "new" && !noId ? tr("wp9.580") : tr("wp9.581")} disabled={!ready || busy} onPress={submit} />}
        <Button title={tr("wp9.217")} variant="ghost" onPress={onClose} />
      </StaffActions>
    </>
  );
}

/** معاينة ثم طباعة النظام (expo-print): الخادم يتحقق من العرض والطباعة ونطاق الفرع لكل موظف ويسجل الطباعة. */
function PrintDialog({ org, ids, orgName }: { org: string; ids: string[]; orgName: string }) {
  const q = useLoad(() => hrPrint(org, ids), [org, ids.join(",")]);
  const { busy, run, node } = useRunner();
  const items = q.data?.items ?? [];
  const pages = items.map((it) => ({
    name: it.employee.display_name || it.employee.full_name, no: it.employee.employee_no,
    secs: buildSheet(it.employee, (it.assignments ?? []) as never, (it.profile ?? {}) as Prof, it.account ?? null),
  }));
  if (q.loading && !q.data) return <DataState loading />;
  if (q.error || !q.data) return <DataState error onRetry={q.reload} />;
  return (
    <>
      {node}
      <FormCard title={tr("wp9.582", { p0: ids.length > 1 ? tr("wp9.1231") : "" })} hint={tr("wp9.583")}>
        <Hint>{items.length} {tr("wp9.1163")}</Hint>
        {q.data.refused ? <Hint tone="warn">{tr("wp9.1164", { p0: q.data.refused })}</Hint> : null}
        {pages.map((p) => (
          <StaffRow key={p.no} icon={IdCard} title={p.name} lines={[ltr(p.no), tr("wp9.584", { p0: p.secs.length })]} />
        ))}
        <StaffActions><Button title={busy ? "…" : tr("wp9.585")} disabled={!items.length || busy} onPress={() => run(() => Print.printAsync({ html: sheetHtml(pages, { org: orgName }) }), tr("wp9.586"))} /></StaffActions>
      </FormCard>
    </>
  );
}
