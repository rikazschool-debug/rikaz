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
import { StaffActions, StaffBtn as Button, StaffList, StaffRow, useRunner, useStaffAsk, type StaffTone } from "../../../components/staff/StaffKit";
import { DataState } from "../../../components/StudentKit";
import { useAuth } from "../../../hooks/useAuth";
import { useLoad } from "../../../hooks/useLoad";
import { hrCan } from "../../../lib/staffCaps.hr-a";
import { ROLE_LABELS } from "../../../api/types";
import { hrCandidates, hrDupCheck, hrEmployee, hrEmployeeAccount, hrEmployeeSave, hrEmployees, hrMe, hrOwners, hrProfile, hrProfileSave, hrSelfAccessSet, type HrAccount, type HrEmp, type HrMe } from "../../../api/staff-hr-a";
import { CAL_LABEL, GENDER, HR_FIELDS, HR_GROUPS, HR_OPTIONS, ID_TYPES, MASKED, NAME_EN_MAX, OWNER_ACC, OWNER_VAL, PROFILE_FIELDS, ID_KEYS, STATUS, cleanValue, frozen, hasIqamaProfession, passportDateErr, profileForm, profilePayload, sectionKeyRows, type HrField, type Prof } from "./fields";
import { EventLog, FormCard, HrGate, Hint, Line, PickField, SaveCancel, Toggle, ViewOnly, ltr, stamp } from "./kit";

const ACT: Record<string, string> = { self_link: "ربط بحساب", self_unlink: "فك الربط بالحساب", self_on: "تفعيل الوصول للملف", self_off: "إيقاف الوصول للملف", create: "إنشاء", update: "تعديل", end: "إنهاء تعيين", "status:ended": "إنهاء الخدمة", "status:suspended": "إيقاف مؤقت", "status:active": "إعادة للعمل" };
const roleLabel = (r: string) => (ROLE_LABELS as Record<string, string>)[r] ?? r;
const LTR_KEYS = new Set(["national_id", "id_version", "passport_no", "iban", "mid_iban", "mid_id", "phone", "email", "employee_no", "name_en", "sponsor_no"]);

type Mode = { t: "list" } | { t: "add" } | { t: "one"; id: string };

export const StaffHrEmployees: React.FC<{ onBack: () => void }> = ({ onBack }) => {
  const { active, perms } = useAuth();
  const org = active?.orgId ?? "";
  const me = useLoad(() => hrMe(org), [org]);
  const [mode, setMode] = useState<Mode>({ t: "list" });
  const m = me.data;
  const mm: HrMe | null = m ? { ...m, caps: { view: hrCan(m.caps.view, perms, "hr_employees", "view"), sensitive: hrCan(m.caps.sensitive, perms, "hr_employees", "sensitive"), create: hrCan(m.caps.create, perms, "hr_employees", "create"), edit: hrCan(m.caps.edit, perms, "hr_employees", "edit"), export: m.caps.export, print: m.caps.print } } : null;
  const title = mode.t === "add" ? "إضافة موظف" : mode.t === "one" ? "ملف الموظف" : "الموارد البشرية";
  return (
    <SSubPage title={title} subtitle={mode.t === "list" ? "ملفات الموظفين وتعييناتهم" : undefined} onBack={mode.t === "list" ? onBack : () => setMode({ t: "list" })} refreshing={me.loading} onRefresh={me.reload}>
      <HrGate loading={me.loading && !m} error={me.error} onRetry={me.reload} locked={!!m && !m.enabled} forbidden={!!mm && !!m?.enabled && !mm.caps.view}>
        {mm ? (
          mode.t === "add" ? <AddEmployee org={org} m={mm} onDone={(id) => setMode({ t: "one", id })} onClose={() => setMode({ t: "list" })} /> :
          mode.t === "one" ? <Panel id={mode.id} org={org} m={mm} /> :
          <Workspace org={org} m={mm} onOpen={(id) => setMode({ t: "one", id })} onAdd={() => setMode({ t: "add" })} />
        ) : null}
      </HrGate>
    </SSubPage>
  );
};

function Workspace({ org, m, onOpen, onAdd }: { org: string; m: HrMe; onOpen: (id: string) => void; onAdd: () => void }) {
  const [q, setQ] = useState("");
  const [qd, setQd] = useState("");
  const [school, setSchool] = useState("");
  const [status, setStatus] = useState("active");
  useEffect(() => { const t = setTimeout(() => setQd(q.trim()), 350); return () => clearTimeout(t); }, [q]);
  const list = useLoad(() => hrEmployees(org, school || null, qd || null, status || null), [org, school, qd, status]);
  const rows = (list.data ?? []).filter((r) => status || r.status !== "archived");
  return (
    <>
      {!m.caps.create && !m.caps.edit ? <ViewOnly /> : null}
      <Hint>{m.org_wide ? "نطاقك: المؤسسة كاملة." : "نطاقك: موظفو المدارس المصرح لك بها حسب تعييناتهم الحالية."} {m.caps.sensitive ? "" : "رقم الهوية يظهر مختصرًا لأن البيانات الحساسة صلاحية مستقلة."}</Hint>
      {m.caps.create ? <StaffActions><Button title="إضافة موظف" onPress={onAdd} /></StaffActions> : null}
      <SSearch value={q} onChange={setQ} placeholder="الاسم أو الرقم الوظيفي أو الوظيفة" label="بحث في الموظفين" />
      <PickField label="المدرسة" value={school} onChange={setSchool} options={[{ value: "", label: "كل المدارس" }, ...m.schools.map((s) => ({ value: s.id, label: s.name }))]} />
      <SChips label="الحالة" value={status} onChange={setStatus} items={[{ key: "", label: "كل الحالات" }, ...Object.entries(STATUS).map(([key, label]) => ({ key, label }))]} />
      <SSection title={`ملفات الموظفين ${list.loading ? "" : rows.length}`} />
      <StaffList loading={list.loading} error={list.error} rows={rows} emptyTitle="لا يوجد موظفون مطابقون" onRetry={list.reload} render={(r) => (
        <StaffRow key={r.id} icon={IdCard} tone={r.status === "active" ? "mint" : "muted"} title={r.full_name} onPress={() => onOpen(r.id)}
          chips={[{ label: STATUS[r.status] ?? r.status, tone: r.status === "active" ? "mint" : "muted" }, ...(r.has_login ? [{ label: "حساب دخول", tone: "blue" as StaffTone }] : []), ...(r.assignments?.some((a) => a.teacher_id) ? [{ label: "سجل معلم", tone: "violet" as StaffTone }] : [])]}
          lines={[`${ltr(r.employee_no)} · ${r.job_title || "بلا مسمى"}`, r.assignments?.map((a) => a.school).join("، ") || "بلا تعيين حالي"]} />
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
    if (k === "@schools") return { label: "الفرع", value: asg.map((a) => a.school).join("، ") };
    if (k === "@manager") return { label: "المسؤول المباشر", value: str(p["manager"]) ? `${str(p["manager"])}${str(p["manager_no"]) ? ` (${str(p["manager_no"])})` : ""}` : p["manager_kind"] === "owner" ? "مدير النظام" : "الموارد البشرية (افتراضي)" };
    if (k === "@status") return { label: "الحالة", value: STATUS[e.status] ?? e.status };
    if (k === "@end_date") return e.status === "ended" ? { label: "تاريخ انتهاء الخدمة", value: str(e.end_date), ltr: true } : null;
    const f = HR_FIELDS.find((x) => x.key === k);
    if (!f) return null;
    const src = (f.where === "base" ? e : p) as Record<string, unknown>;
    let v = str(k === "department" ? (p["department"] ?? primary?.department) : src[k]);
    if (f.sensitive && !sens && !v) return { label: f.label, value: MASKED, masked: true };
    if (f.kind === "gender") v = GENDER[v] ?? v;
    else if (f.kind === "idtype") v = ID_TYPES[v] ?? v;
    else if (f.kind === "check") v = v === "yes" || v === "true" ? "نعم" : v ? "لا" : "";
    else if (f.kind === "docdate" && v) { const c = str(p[`${k}_cal`]); if (c && CAL_LABEL[c]) v = `${v} (${CAL_LABEL[c]})`; }
    return { label: f.label, value: v, ltr: LTR_KEYS.has(k) || f.kind === "date" || f.kind === "docdate", masked: v.startsWith("••••") };
  };
  const out = HR_GROUPS.map((g) => ({ key: g.key as string, title: g.label, rows: (sectionKeyRows[g.key] ?? []).map(one).filter((r): r is SheetRow => !!r) }));
  const rows: SheetRow[] = [
    { label: "حساب الدخول", value: acc ? (acc.has_login ? "مرتبط" : "لا يوجد حساب مرتبط") : e.has_login ? "مرتبط" : "لا يوجد حساب مرتبط" },
    { label: "الوصول إلى «ملفي الوظيفي»", value: (acc?.self_access ?? e.self_access) ? "مفعّل" : "غير مفعّل" },
  ];
  if (acc) {
    rows.push({ label: "الأدوار", value: acc.roles.map((r) => `${r.role === "teacher" && acc.is_teacher === false ? (acc.templates[0] ?? "موظف إداري") : roleLabel(r.role)}${r.school ? ` — ${r.school}` : ""}${r.active ? "" : " (موقوف)"}`).join("، ") });
    if (acc.templates.length) rows.push({ label: "قوالب الصلاحيات", value: acc.templates.join("، ") });
  }
  out.push({ key: "account", title: "الحساب والصلاحيات", rows });
  return out;
}

function Panel({ id, org, m }: { id: string; org: string; m: HrMe }) {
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
      reason = await ask.askText({ title: "سبب تغيير حالة الموظف", label: "السبب", confirm: "حفظ" });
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
    }, "حُفظت التعديلات", () => { setEdit(null); d.reload(); prof.reload(); });
  };
  if (edit) {
    return (
      <>
        {node}{ask.node}
        <FormCard title={`تعديل ملف ${e.full_name}`} actions={<SaveCancel onSave={save} onCancel={() => setEdit(null)} busy={busy} />}>
          <BaseFields f={edit.base} set={(k, v) => setEdit({ ...edit, base: { ...edit.base, [k]: v } })} sensitive={!!e.sensitive} withStatus />
          <ProfFields f={edit.px} set={(k, v) => setEdit({ ...edit, px: { ...edit.px, [k]: v } })} sensitive={!!prof.data?.sensitive} org={org} self={id} />
          {edit.base["status"] === "ended" ? <Hint tone="warn">إنهاء الخدمة لا يوقف حساب الدخول تلقائيًا؛ يصل تنبيه للمالك لمراجعة الحساب والعضويات.</Hint> : null}
        </FormCard>
      </>
    );
  }
  const secs = buildSheet(e, assignments, (prof.data ?? {}) as Prof, acc.data);
  return (
    <>
      {node}{ask.node}
      <StaffRow icon={IdCard} tone={e.status === "active" ? "mint" : "muted"} title={e.display_name || e.full_name} chips={[{ label: STATUS[e.status] ?? e.status }]}
        lines={[e.display_name && e.display_name !== e.full_name ? `الاسم الرسمي: ${e.full_name}` : null, ltr(e.employee_no)]} />
      <StaffActions>{canEdit && e.status !== "archived" ? <Button title="تعديل الملف" variant="secondary" disabled={prof.loading} onPress={start} /> : null}</StaffActions>
      {!canEdit ? <ViewOnly /> : null}
      {d.data.view === "hr" ? <SelfAccess e={e} org={org} canEdit={canEdit} onDone={d.reload} /> : null}
      {secs.map((s, i) => (
        <FormCard key={s.key} title={`${i + 1}. ${s.title}`}>
          {s.rows.map((r) => <Line key={r.label} k={r.label} v={r.masked && !r.value.startsWith("••••") ? <Hint>{r.value}</Hint> : r.ltr && r.value ? ltr(r.value) : r.value} />)}
        </FormCard>
      ))}
      <EventLog title={`سجل التغييرات (${events?.length ?? 0})`} rows={(events ?? []).map((v) => ({ at: v.at, label: `${v.entity === "assignment" ? "تعيين: " : ""}${ACT[v.action] ?? v.action}`, by: v.by, reason: v.reason }))} />
    </>
  );
}

function SelfAccess({ e, org, canEdit, onDone }: { e: HrEmp; org: string; canEdit: boolean; onDone: () => void }) {
  const [uid, setUid] = useState("");
  const cand = useLoad(() => (canEdit && !e.has_login ? hrCandidates(org).catch(() => null) : Promise.resolve(null)), [org, canEdit, e.has_login]);
  const ask = useStaffAsk();
  const { busy, run, node } = useRunner();
  const link = () => run(() => hrEmployeeSave(org, e.id, { full_name: e.full_name, job_title: e.job_title ?? "", hire_date: e.hire_date ?? "", phone: e.phone ?? "", email: e.email ?? "", gender: e.gender ?? "", status: e.status, end_date: e.end_date ?? "", notes: e.notes ?? "", user_id: uid }, null), "رُبط الملف بالحساب. الوصول ما زال غير مفعّل.", () => { setUid(""); onDone(); });
  const toggle = async (on: boolean) => {
    let reason: string | null = null;
    if (!on) { reason = await ask.askText({ title: "سبب إيقاف وصول الموظف إلى ملفه", label: "السبب", confirm: "إيقاف" }); if (!reason) return; }
    await run(() => hrSelfAccessSet(e.id, on, reason), on ? "فُعّل وصول الموظف إلى ملفه" : "أُوقف وصول الموظف إلى ملفه", onDone);
  };
  return (
    <FormCard title="وصول الموظف إلى «ملفي الوظيفي»">
      {node}{ask.node}
      {!e.has_login ? (
        <>
          <Hint>الملف غير مرتبط بحساب. اربطه بحساب الموظف الحالي، ثم فعّل الوصول في خطوة منفصلة.</Hint>
          {canEdit && cand.data ? (
            <>
              <PickField label="الحساب" value={uid} onChange={setUid} placeholder="اختر الحساب…" options={cand.data.accounts.map((a) => ({ value: a.user_id, label: `${a.name} — ${(a.schools ?? []).map((s) => s.name).join("، ")}` }))} />
              <StaffActions><Button title="ربط بالحساب" disabled={!uid || busy} onPress={link} /></StaffActions>
            </>
          ) : canEdit && cand.error ? <Hint>ربط الحسابات يحتاج صلاحية إنشاء ملفات الموظفين.</Hint> : null}
        </>
      ) : (
        <>
          <Line k="الحالة" v={e.self_access ? "مفعّل" : "مرتبط — غير مفعّل"} />
          {e.self_linked_at ? <Hint>رُبط {ltr(stamp(e.self_linked_at))}.</Hint> : null}
          {e.self_access_at ? <Hint>{e.self_access ? "فُعّل" : "آخر تغيير"} {ltr(stamp(e.self_access_at))}{e.self_access_by ? ` بواسطة ${e.self_access_by}` : ""}.</Hint> : null}
          {canEdit ? <StaffActions>{e.self_access ? <Button title="إيقاف الوصول" variant="secondary" disabled={busy} onPress={() => toggle(false)} /> : <Button title="تفعيل الوصول" disabled={busy || e.status === "ended"} onPress={() => toggle(true)} />}</StaffActions> : null}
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
        {T("full_name", only ? "الاسم باللغة العربية" : "الاسم الرسمي الكامل")}
        {T("display_name", "الاسم المعروض", { hint: "يُملأ تلقائيًا بالاسم الأول والأخير" })}
        <PickField label="الجنس" value={f["gender"] ?? ""} onChange={(v) => s("gender", v)} options={[{ value: "", label: "—" }, ...Object.entries(GENDER).map(([value, label]) => ({ value, label }))]} />
        {sensitive ? <>
          <DateField label="تاريخ الميلاد" value={f["birth_date"] ?? ""} onChange={(v) => s("birth_date", v)} />
          <PickField label="الجنسية" value={f["nationality"] ?? ""} onChange={(v) => s("nationality", v)} options={[{ value: "", label: "—" }, ...nat.map((o) => ({ value: o, label: o })), ...(f["nationality"] && !nat.includes(f["nationality"]) ? [{ value: f["nationality"], label: f["nationality"] }] : [])]} />
        </> : <Hint>الجنسية وتاريخ الميلاد تحتاج صلاحية «البيانات الحساسة».</Hint>}
      </> : null}
      {on("docs") ? (sensitive ? T("national_id", "رقم الهوية / الإقامة", { ltr: true, keyboardType: "number-pad" }) : <Hint>نوع الهوية ورقمها تحتاج صلاحية «البيانات الحساسة».</Hint>) : null}
      {on("job") ? <>
        {withNo ? T("employee_no", "الرقم الوظيفي", { ltr: true, hint: "اتركه فارغًا ليُولَّد تلقائيًا" }) : null}
        {T("job_title", "المسمى الوظيفي")}
        <DateField label={only ? "تاريخ الالتحاق" : "تاريخ المباشرة"} value={f["hire_date"] ?? ""} onChange={(v) => s("hire_date", v)} />
      </> : null}
      {on("contact") ? <>
        {T("phone", loginPhone ? "رقم الجوال المعتمد للدخول" : "الجوال", { ltr: true, keyboardType: "phone-pad", placeholder: "05xxxxxxxx" })}
        {T("email", "البريد الإلكتروني", { ltr: true, keyboardType: "email-address", autoCapitalize: "none" })}
      </> : null}
      {withStatus ? <>
        <PickField label="الحالة" value={f["status"] ?? "active"} onChange={(v) => s("status", v)} options={Object.entries(STATUS).filter(([k]) => k !== "archived").map(([value, label]) => ({ value, label }))} />
        {f["status"] === "ended" ? <DateField label="تاريخ انتهاء الخدمة" value={f["end_date"] ?? ""} onChange={(v) => s("end_date", v)} /> : null}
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
              <TextField label={x.label} value={off ? "" : f[x.key] ?? ""} onChangeText={(v) => set(x.key, v)} editable={!off} ltr placeholder={off ? "غير مطلوب" : "1447-05-10 أو 2027-01-31"} />
              {!off ? <DateField label={`${x.label} (اختيار ميلادي)`} value={/^\d{4}-\d{2}-\d{2}$/.test(f[x.key] ?? "") && (f[`${x.key}_cal`] || "gregorian") === "gregorian" ? f[x.key]! : ""} onChange={(v) => { set(x.key, v); set(`${x.key}_cal`, "gregorian"); }} /> : null}
              <PickField label={`تقويم ${x.label}`} value={f[`${x.key}_cal`] ?? ""} onChange={(v) => set(`${x.key}_cal`, v)} options={[{ value: "", label: "تلقائي" }, { value: "hijri", label: "هجري" }, { value: "gregorian", label: "ميلادي" }]} />
              {x.key === "passport_expiry" && passportDateErr(f) ? <Hint tone="danger">{passportDateErr(f)}</Hint> : null}
            </React.Fragment>
          );
          if (opts) return <PickField key={x.key} label={x.label} value={f[x.key] ?? ""} onChange={(v) => set(x.key, v)} options={[{ value: "", label: "—" }, ...opts.map((o) => ({ value: o, label: o })), ...(f[x.key] && !opts.includes(f[x.key]!) ? [{ value: f[x.key]!, label: f[x.key]! }] : [])]} />;
          return <TextField key={x.key} label={x.label} value={off ? "" : f[x.key] ?? ""} onChangeText={(v) => set(x.key, v)} editable={!off} ltr={x.kind === "iban" || x.kind === "digits"} maxLength={x.max} placeholder={off ? "غير مطلوب" : undefined} />;
        };
        return (
          <React.Fragment key={g.key}>
            <Hint>{g.label}</Hint>
            {g.key === "docs" && sensitive ? <IdTypeFields f={f} set={set} /> : null}
            {g.key === "job" ? (
              <PickField label="المسؤول المباشر" value={f["manager_id"] ?? ""} onChange={(v) => set("manager_id", v)} options={[
                { value: "", label: "الموارد البشرية (افتراضي)" }, { value: OWNER_VAL, label: "مدير النظام (أي مالك، بدل الموارد البشرية)" },
                ...(owners.data ?? []).filter((o) => !o.employee_id || o.employee_id !== self).map((o) => ({ value: o.employee_id ?? `${OWNER_ACC}${o.user_id}`, label: `حساب المالك: ${o.name}` })),
                ...(emps.data ?? []).filter((x) => x.id !== self && !ownerEmp.has(x.id)).map((x) => ({ value: x.id, label: `${x.display_name || x.full_name} — ${x.employee_no}` })),
              ]} />
            ) : null}
            {list.map(field)}
            {hidden ? <Hint>بيانات هذا القسم الحساسة تحتاج صلاحية «البيانات الحساسة».</Hint> : null}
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
      <PickField label="نوع الهوية" value={f["id_type"] ?? ""} onChange={(v) => { set("id_type", v); if (v === "none") set("id_version", ""); }} options={[{ value: "", label: "—" }, ...Object.entries(ID_TYPES).map(([value, label]) => ({ value, label }))]} />
      <TextField label="رقم النسخة" value={f["id_version"] ?? ""} onChangeText={(v) => set("id_version", v)} ltr editable={!none} placeholder={none ? "لا يوجد" : undefined} />
      {hasIqamaProfession(f["id_type"]) ? <TextField label="المهنة في الإقامة" value={f["iqama_profession"] ?? ""} onChangeText={(v) => set("iqama_profession", v)} maxLength={300} /> : null}
    </>
  );
}

const EMPTY = { employee_no: "", full_name: "", display_name: "", user_id: "", school_id: "", teacher_id: "", job_title: "", hire_date: "", phone: "", email: "", gender: "", national_id: "", nationality: "", birth_date: "" };
const GROUP_TABS = [...HR_GROUPS.map((g) => g.label), "الحساب والصلاحيات", "المراجعة والتأكيد"];
const CONFLICT_NOTE = "إنشاء حساب دخول جديد للموظف غير متاح في التطبيق (يتم من نسخة الويب). يمكن حفظ الملف بلا حساب أو ربطه بحساب موجود.";

function AddEmployee({ org, m, onDone, onClose }: { org: string; m: HrMe; onDone: (id: string) => void; onClose: () => void }) {
  const cand = useLoad(() => hrCandidates(org), [org]);
  const schools = m.schools.filter((s) => s.create);
  const [f, setF] = useState({ ...EMPTY, school_id: schools.length === 1 ? schools[0]!.id : "" });
  const [px, setPx] = useState<Record<string, string>>(() => profileForm({ sensitive: m.caps.sensitive }));
  const [tab, setTab] = useState(0);
  const { busy, run, node } = useRunner();
  const set = (k: string, v: string) => setF((x) => ({ ...x, [k]: v }));
  const setP = (k: string, v: string) => setPx((x) => ({ ...x, [k]: v }));
  const sens = m.caps.sensitive;
  const teachers = (cand.data?.teachers ?? []).filter((t) => t.school_id === f.school_id && (!t.user_id || t.user_id === f.user_id));
  const err = (fn: () => void) => { try { fn(); return ""; } catch (e) { return (e as Error).message; } };
  const pErr = err(() => { const r = profilePayload(px, sens); if (r.err) throw new Error(r.err); });
  const phoneErr = f.phone ? err(() => { const c = cleanValue(HR_FIELDS.find((x) => x.key === "phone")!, f.phone); if (c.err) throw new Error(c.err); }) : "";
  const missing: { t: number; msg: string }[] = [
    ...(!f.full_name.trim() ? [{ t: 0, msg: "الاسم باللغة العربية" }] : []),
    ...((px["name_en"] ?? "").length > NAME_EN_MAX ? [{ t: 0, msg: `الاسم بالإنجليزية لا يزيد عن ${NAME_EN_MAX} خانة` }] : []),
    ...(pErr ? [{ t: 1, msg: pErr }] : []),
    ...(!f.school_id ? [{ t: 2, msg: "الفرع" }] : []),
    ...(phoneErr ? [{ t: 4, msg: phoneErr }] : []),
  ];
  const nid = f.national_id.replace(/\D/g, "");
  const dup = useLoad(() => (tab === 7 && (f.employee_no.trim() || nid) ? hrDupCheck(org, f.employee_no.trim() || null, nid || null) : Promise.resolve(null)), [org, tab, f.employee_no, nid]);
  const dupBad = !!(dup.data?.no_used || dup.data?.nid_used);
  const ready = !missing.length && !dupBad && !dup.loading && !dup.error;
  const submit = async () => {
    let id = "";
    const ok = await run(async () => {
      const ex = profilePayload(px, sens);
      if (ex.err) throw new Error(ex.err);
      const base: Record<string, unknown> = Object.fromEntries(Object.entries(f).filter(([, v]) => v !== ""));
      if (f.phone) base["phone"] = cleanValue(HR_FIELDS.find((x) => x.key === "phone")!, f.phone).v;
      id = await hrEmployeeSave(org, null, base, null);
      await hrProfileSave(org, id, ex.p, null);
    }, "أُضيف ملف الموظف");
    if (ok && id) onDone(id);
  };
  const pickAccount = (uid: string) => {
    const a = cand.data?.accounts.find((x) => x.user_id === uid);
    const t = (cand.data?.teachers ?? []).find((x) => x.user_id === uid);
    const sch = t?.school_id ?? a?.schools?.find((s) => schools.some((x) => x.id === s.id))?.id ?? f.school_id;
    setF((x) => ({ ...x, user_id: uid, full_name: a?.name && a.name !== "—" ? a.name : x.full_name, school_id: sch, teacher_id: t && t.school_id === sch ? t.teacher_id : "", job_title: x.job_title || (t ? (t.specialization ? `معلم ${t.specialization}` : "معلم") : "") }));
  };
  const pickTeacher = (tid: string) => {
    const t = (cand.data?.teachers ?? []).find((x) => x.teacher_id === tid);
    setF((x) => ({ ...x, teacher_id: tid, ...(t ? { school_id: t.school_id, full_name: x.full_name || t.name, job_title: x.job_title || (t.specialization ? `معلم ${t.specialization}` : "معلم"), ...(t.user_id ? { user_id: t.user_id } : {}) } : {}) }));
  };
  if (cand.loading && !cand.data) return <DataState loading />;
  if (cand.error) return <DataState error onRetry={cand.reload} />;
  const accName = cand.data?.accounts.find((x) => x.user_id === f.user_id)?.name;
  const schoolName = schools.find((s) => s.id === f.school_id)?.name ?? "";
  return (
    <>
      {node}
      <SChips label="أقسام بيانات الموظف" value={String(tab)} onChange={(v) => setTab(Number(v))} items={GROUP_TABS.map((t, i) => ({ key: String(i), label: `${i + 1}. ${t}`, count: missing.filter((x) => x.t === i).length }))} />
      <FormCard title={GROUP_TABS[tab]!}>
        {tab === 0 ? <><BaseFields only="personal" f={f} set={set} sensitive={sens} /><ProfFields only="personal" f={px} set={setP} sensitive={sens} org={org} /></> : null}
        {tab === 1 ? <><BaseFields only="docs" f={f} set={set} sensitive={sens} /><ProfFields only="docs" f={px} set={setP} sensitive={sens} org={org} /></> : null}
        {tab === 2 ? (
          <>
            <PickField label="الفرع" value={f.school_id} onChange={(v) => setF((x) => ({ ...x, school_id: v, teacher_id: "" }))} placeholder="اختر الفرع" options={schools.map((s) => ({ value: s.id, label: s.name }))} />
            <BaseFields only="job" withNo f={f} set={set} sensitive={sens} />
            <ProfFields only="job" f={px} set={setP} sensitive={sens} org={org} />
          </>
        ) : null}
        {tab === 3 ? <ProfFields only="qual" f={px} set={setP} sensitive={sens} org={org} /> : null}
        {tab === 4 ? <BaseFields only="contact" f={f} set={set} sensitive={sens} /> : null}
        {tab === 5 ? <ProfFields only="pay" f={px} set={setP} sensitive={sens} org={org} /> : null}
        {tab === 6 ? (
          <>
            <Hint>{CONFLICT_NOTE}</Hint>
            <PickField label="الحساب الموجود" value={f.user_id} onChange={(v) => (v ? pickAccount(v) : set("user_id", ""))} options={[{ value: "", label: "بلا حساب دخول" }, ...(cand.data?.accounts ?? []).map((a) => ({ value: a.user_id, label: `${a.name} — ${(a.schools ?? []).map((s) => s.name).join("، ")}` }))]} />
            <PickField label="ربط بسجل معلم موجود في الفرع (اختياري)" value={f.teacher_id} onChange={(v) => (v ? pickTeacher(v) : set("teacher_id", ""))} options={[{ value: "", label: "ليس معلمًا / لا ربط" }, ...teachers.map((t) => ({ value: t.teacher_id, label: `${t.name}${t.specialization ? ` — ${t.specialization}` : ""}${t.user_id ? " (له حساب)" : ""}` }))]} />
            <Hint>يبقى الملف الأكاديمي للمعلم كما هو؛ الربط يضيف الملف الوظيفي فقط.</Hint>
          </>
        ) : null}
        {tab === 7 ? (
          <>
            <Line k="الاسم باللغة العربية" v={f.full_name} />
            <Line k="الاسم باللغة الإنجليزية" v={px["name_en"]} />
            <Line k="الفرع" v={schoolName} />
            <Line k="المسمى الوظيفي" v={f.job_title} />
            <Line k="الرقم الوظيفي" v={f.employee_no || "يُولَّد تلقائيًا"} />
            <Line k="تاريخ الالتحاق" v={f.hire_date} />
            <Line k="نوع الحساب" v={f.user_id ? `ربط بحساب: ${accName ?? ""}` : "بلا حساب دخول"} />
            <Hint>التحقق من اكتمال الحقول الإلزامية</Hint>
            {missing.length ? missing.map((x, i) => <Hint key={i} tone="danger">• {x.msg} — {GROUP_TABS[x.t]}</Hint>) : <Hint>الحقول الإلزامية مكتملة.</Hint>}
            <Hint>التحقق من عدم تكرار الرقم الوظيفي أو رقم الهوية</Hint>
            {!f.employee_no.trim() && !nid ? <Hint>لا يوجد رقم وظيفي أو رقم هوية للتحقق (الرقم الوظيفي يُولَّد تلقائيًا).</Hint>
              : dup.loading ? <Hint>جارٍ التحقق…</Hint> : dup.error ? <Hint tone="danger">تعذّر التحقق</Hint> : (
                <>
                  {f.employee_no.trim() ? (dup.data?.no_used ? <StaffActions><Hint tone="danger">الرقم الوظيفي مستخدم لموظف آخر</Hint><Button title="فتح الملف الموجود" variant="ghost" onPress={() => onDone(dup.data!.no_emp!)} /></StaffActions> : <Hint>الرقم الوظيفي غير مكرر.</Hint>) : null}
                  {nid ? (dup.data?.nid_used ? <StaffActions><Hint tone="danger">رقم الهوية مسجل لموظف آخر في المؤسسة</Hint><Button title="فتح الملف الموجود" variant="ghost" onPress={() => onDone(dup.data!.nid_emp!)} /></StaffActions> : <Hint>رقم الهوية غير مكرر في المؤسسة.</Hint>) : null}
                </>
              )}
          </>
        ) : null}
      </FormCard>
      <StaffActions>
        {tab > 0 ? <Button title="السابق" variant="secondary" onPress={() => setTab(tab - 1)} /> : null}
        {tab < 7 ? <Button title="التالي" onPress={() => setTab(tab + 1)} /> : <Button title={busy ? "…" : "حفظ بيانات الموظف"} disabled={!ready || busy} onPress={submit} />}
        <Button title="إلغاء" variant="ghost" onPress={onClose} />
      </StaffActions>
    </>
  );
}
