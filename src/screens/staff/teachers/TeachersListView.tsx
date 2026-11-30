/** المعلمون (للأدوار بلا دليل الموارد البشرية، مثل رئيس القسم والمشرف): سجلات teachers مع الحالة وحساب الدخول وهوية الدخول.
 *  مصدر الويب: src/routes/_authenticated/app/teachers.tsx (Teachers + NidForm) + components/crud-page.tsx (CrudTable) + account-button.tsx.
 *  مفاتيح الصلاحية: people_staff.edit (أو مالك) ← تعديل/حذف/دعوة؛ people_identity.view ← أعمدة الهوية؛ people_identity.edit ← تعديل الهوية. بلا إضافة (canCreate=false كما في الويب). */
import { useTheme, type Theme } from "../../../theme/ThemeProvider";
import React, { useMemo, useState } from "react";
import { View } from "react-native";
import { SSearch, SSection } from "../../../components/student/SKit";
import { AppText, Notice, TextField } from "../../../components/ui";
import { SelectField } from "../../../components/SelectField";
import { StaffActions, StaffBtn, StaffList, StaffRow, useRunner, useStaffAsk } from "../../../components/staff/StaffKit";
import { BadgeCheck, GraduationCap } from "../../../lib/icons";
import { useLoad } from "../../../hooks/useLoad";
import { deleteTeacher, fetchDepartments, fetchIdStatus, fetchHrIdentity, fetchStaffExtra, fetchTeachers, inviteTeacher, requestTeacherAccount, saveTeacherNid, updateTeacher, type IdState, type StaffExtra, type TeacherRow } from "../../../api/staff-teachers";
import { FilterButton, FormSheet, ltr, localPhone, presenceChips, usePresenceMap } from "./parts";
import type { Role } from "../../../api/types";
import { ownsAccounts } from "../../../lib/staffCaps.teachers";
import { t as tr } from "../../../i18n";
import { lz } from "../../../i18n/lz";

const PAGE = 25;
const NONE = "__none";
const STATUS = lz([{ value: "active", label: "§w11.1210" }, { value: "inactive", label: "§w11.567" }]);
const autoDn = (n: unknown) => { const w = String(n ?? "").trim().split(/\s+/).filter(Boolean); return w.length > 1 ? `${w[0]} ${w[w.length - 1]}` : (w[0] ?? ""); };

export const TeachersListView: React.FC<{ school: string; role: Role; canWrite: boolean; idView: boolean; idEdit: boolean }> = ({ school, role, canWrite, idView, idEdit }) => {
  const th = useTheme(); 
  const list = useLoad(() => fetchTeachers(school), [school]);
  const extra = useLoad(() => fetchStaffExtra(school), [school]);
  const ids = useLoad(() => (idView ? fetchIdStatus(school) : Promise.resolve(new Map<string, IdState>())), [school, idView]);
  const hrIds = useLoad(() => (idView ? fetchHrIdentity(school) : Promise.resolve(new Map<string, string | null>())), [school, idView]);
  const depts = useLoad(() => fetchDepartments(school), [school]);
  const presence = usePresenceMap(school);
  const [s, setS] = useState("");
  const [f, setF] = useState<Record<string, string[]>>({});
  const [shown, setShown] = useState(PAGE);
  const [editing, setEditing] = useState<TeacherRow | null>(null);
  const [nid, setNid] = useState<TeacherRow | null>(null);
  const { busy, run, node } = useRunner();
  const ask = useStaffAsk();
  const ex = (r: TeacherRow): StaffExtra | undefined => extra.data?.get(r.id);
  const st = (r: TeacherRow) => ids.data?.get(r.id);
  const hrId = (r: TeacherRow) => { const e = ex(r)?.employee_id; return e ? hrIds.data?.get(e) : st(r)?.hr_national_id; };
  const exVals = (k: "assignment_title" | "stages") => [...new Set([...(extra.data?.values() ?? [])].flatMap((x) => (x[k] ?? "").split("، ")).filter(Boolean))].sort().map((v) => ({ value: v, label: v }));
  const setFilter = (k: string) => (v: string[]) => { setF((o) => ({ ...o, [k]: v })); setShown(PAGE); };
  const rows = useMemo(() => {
    const term = s.trim().replace(/[,()*%\\]/g, " ").trim();
    const exm = (r: TeacherRow, k: "assignment_title" | "stages", v: string) => { const val = extra.data?.get(r.id)?.[k] ?? ""; return v === NONE ? !val : val.split("، ").includes(v); };
    return (list.data ?? []).filter((r) =>
      (!term || [r.full_name, r.display_name, r.email, r.phone, r.specialization].some((x) => (x ?? "").toLowerCase().includes(term.toLowerCase())))
      && (!f["x_stage"]?.[0] || exm(r, "stages", f["x_stage"][0]))
      && (!f["x_title"]?.[0] || exm(r, "assignment_title", f["x_title"][0]))
      && (!f["x_acc"]?.[0] || (f["x_acc"][0] === "yes") === !!r.user_id)
      && (!f["department_id"]?.[0] || r.department_id === f["department_id"][0])
      && (!f["status"]?.[0] || r.status === f["status"][0]));
  }, [list.data, s, f, extra.data]);
  const reload = () => { list.reload(); extra.reload(); ids.reload(); hrIds.reload(); };
  const active = Object.values(f).some((v) => v.length) || !!s.trim();
  return (
    <>
      {node}
      <AppText color={th.x.subtitle} style={{ fontSize: 12.5, lineHeight: 19 }}>{tr("w11.1211")}</AppText>
      {!canWrite && !idEdit ? <Notice>{tr("w11.1212")}</Notice> : null}
      <SSection title={tr("w11.1213")} end={<AppText color={th.x.subtitle} style={{ fontSize: 12.5 }}>{list.data?.length ?? "…"}</AppText>} />
      <SSearch value={s} onChange={(v) => { setS(v); setShown(PAGE); }} placeholder={tr("w11.1214")} label={tr("w11.1215")} />
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
        <FilterButton label={tr("w11.42")} options={[{ value: NONE, label: tr("w11.1216") }, ...exVals("stages")]} value={f["x_stage"] ?? []} onChange={setFilter("x_stage")} />
        <FilterButton label={tr("w11.1217")} options={[{ value: NONE, label: tr("w11.1218") }, ...exVals("assignment_title")]} value={f["x_title"] ?? []} onChange={setFilter("x_title")} />
        <FilterButton label={tr("w11.1219")} options={[{ value: "yes", label: tr("w11.1220") }, { value: "no", label: tr("w11.1221") }]} value={f["x_acc"] ?? []} onChange={setFilter("x_acc")} />
        <FilterButton label={tr("w11.126")} options={depts.data ?? []} value={f["department_id"] ?? []} onChange={setFilter("department_id")} />
        <FilterButton label={tr("w11.223")} options={STATUS} value={f["status"] ?? []} onChange={setFilter("status")} />
        {active ? <StaffBtn title={tr("w11.1222")} variant="ghost" onPress={() => { setF({}); setS(""); setShown(PAGE); }} /> : null}
      </View>
      <AppText color={th.x.subtitle} style={{ fontSize: 12.5 }}>{rows.length === 1 ? tr("w11.1252") : tr("w11.1223", { length: rows.length })}</AppText>
      <StaffList loading={list.loading} error={list.error} rows={rows.slice(0, shown)} emptyTitle={active ? tr("w11.1190") : tr("w11.106")} onRetry={reload} render={(r) => {
        const e = ex(r), x = st(r), idv = hrId(r) ?? x?.national_id;
        const dn = r.display_name || r.full_name;
        const idChip = !idView ? null : !x ? { label: "…", tone: "muted" as const } : x.state === "ready" ? { label: tr("w11.1224"), tone: "mint" as const } : { label: `${x.state === "conflict" ? tr("w11.1225") : tr("w11.1226")}${x.problem ?? ""}`, tone: (x.state === "conflict" ? "danger" : "muted") as "danger" | "muted" };
        return (
          <StaffRow key={r.id} icon={r.user_id ? BadgeCheck : GraduationCap} tone={r.status === "active" ? "mint" : "muted"} title={dn}
            lines={[r.display_name && r.display_name !== r.full_name ? r.full_name : null, tr("w11.1192", { p0: ltr(e?.employee_no) }), idView ? tr("w11.1227", { p0: ltr(idv), p1: hrId(r) ? tr("w11.1228") : "" }) : null,
              tr("w11.1229", { p0: e?.assignment_title ?? tr("w11.1218") }), tr("w11.1230", { p0: e?.school_name ?? "—", p1: e?.stages || "—" }), tr("w11.135", { p0: r.departments?.name ?? "—" }), tr("w11.1194", { p0: ltr(localPhone(r.phone) || null) })]}
            chips={[{ label: r.status === "active" ? tr("w11.1210") : tr("w11.567"), tone: r.status === "active" ? "mint" : "muted" }, { label: r.user_id ? tr("w11.1220") : tr("w11.1221"), tone: r.user_id ? "mint" : "muted" }, ...(idChip ? [idChip] : []), ...presenceChips(presence?.get(r.id))]}>
            {canWrite || idEdit ? (
              <StaffActions>
                {idEdit ? <StaffBtn title={tr("w11.1231")} variant="secondary" disabled={busy} onPress={() => setNid(r)} /> : null}
                {canWrite && !r.user_id && r.email ? <StaffBtn title={ownsAccounts(role) ? tr("w11.1232") : tr("w11.1233")} variant="secondary" disabled={busy}
                  onPress={() => void run(() => (ownsAccounts(role) ? inviteTeacher(r.email!, school) : requestTeacherAccount(r.id)), ownsAccounts(role) ? tr("w11.1234") : tr("w11.1235"))} /> : null}
                {canWrite ? <StaffBtn title={tr("w11.12")} variant="secondary" disabled={busy} onPress={() => setEditing(r)} /> : null}
                {canWrite ? <StaffBtn title={tr("w11.8")} variant="ghost" disabled={busy} onPress={async () => { if (await ask.confirm(tr("w11.6"), tr("w11.7"), tr("w11.8"))) await run(() => deleteTeacher(r.id), tr("w11.9"), reload); }} /> : null}
              </StaffActions>
            ) : null}
          </StaffRow>
        );
      }} />
      {rows.length > shown ? <StaffActions><StaffBtn title={tr("w11.13")} variant="secondary" onPress={() => setShown((n) => n + PAGE)} /></StaffActions> : null}
      <EditSheet row={editing} depts={depts.data ?? []} busy={busy} onClose={() => setEditing(null)} onSave={(v) => run(() => updateTeacher(editing!.id, v), tr("w11.5"), () => { setEditing(null); reload(); })} />
      <NidSheet row={nid} state={nid ? st(nid) : undefined} busy={busy} onClose={() => setNid(null)} onSave={(v) => run(() => saveTeacherNid(nid!.id, v), tr("w11.1236"), () => { setNid(null); reload(); })} />
      {ask.node}
    </>
  );
};

/** نموذج التعديل: نفس حقول الويب بالترتيب؛ الاسم المعروض يتبع الاسم الأول والأخير حتى يُعدَّل يدويا. */
const EditSheet: React.FC<{ row: TeacherRow | null; depts: { value: string; label: string }[]; busy: boolean; onClose: () => void; onSave: (v: Record<string, unknown>) => Promise<boolean> }> = ({ row, depts, busy, onClose, onSave }) => {
  const [v, setV] = useState<Record<string, string>>({});
  const [touched, setTouched] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  React.useEffect(() => {
    if (!row) return;
    const dn = row.display_name || autoDn(row.full_name);
    setV({ full_name: row.full_name ?? "", display_name: dn, phone: row.phone ?? "", email: row.email ?? "", specialization: row.specialization ?? "", department_id: row.department_id ?? "", status: row.status ?? "active" });
    setTouched(!!row.display_name && row.display_name !== autoDn(row.full_name)); setErr(null);
  }, [row?.id]); // eslint-disable-line react-hooks/exhaustive-deps
  const set = (k: string) => (x: string) => { if (k === "display_name") setTouched(true); setV((o) => ({ ...o, [k]: x, ...(k === "full_name" && !touched ? { display_name: autoDn(x) } : {}) })); };
  const submit = () => {
    if (!v["full_name"]?.trim()) return setErr(tr("w11.1237"));
    setErr(null);
    const nul = (k: string) => (v[k]?.trim() ? v[k]!.trim() : null);
    void onSave({ full_name: nul("full_name"), display_name: nul("display_name"), phone: nul("phone"), email: nul("email"), specialization: nul("specialization"), department_id: nul("department_id"), status: nul("status") });
  };
  return (
    <FormSheet visible={!!row} title={tr("w11.12")} onClose={() => { if (!busy) onClose(); }}>
      <TextField label={tr("w11.1238")} value={v["full_name"] ?? ""} onChangeText={set("full_name")} />
      <TextField label={tr("w11.1239")} value={v["display_name"] ?? ""} onChangeText={set("display_name")} />
      <TextField label={tr("w11.1240")} value={v["phone"] ?? ""} onChangeText={set("phone")} ltr keyboardType="phone-pad" />
      <TextField label={tr("w11.1241")} value={v["email"] ?? ""} onChangeText={set("email")} ltr keyboardType="email-address" autoCapitalize="none" />
      <TextField label={tr("w11.1242")} value={v["specialization"] ?? ""} onChangeText={set("specialization")} />
      <SelectField label={tr("w11.126")} value={v["department_id"] || null} options={depts} placeholder={tr("w11.528")} onChange={set("department_id")} />
      <SelectField label={tr("w11.223")} value={v["status"] || null} options={STATUS} placeholder={tr("w11.528")} onChange={set("status")} />
      {err ? <Notice tone="error">{err}</Notice> : null}
      <StaffActions><StaffBtn title={busy ? tr("w11.16") : tr("w11.17")} disabled={busy} onPress={submit} /><StaffBtn title={tr("w11.18")} variant="secondary" disabled={busy} onPress={onClose} /></StaffActions>
    </FormSheet>
  );
};

/** NidForm: رقم الهوية أو الإقامة (10 خانات)، واعتماد هوية ملف الموارد البشرية إن اختلفت. */
const NidSheet: React.FC<{ row: TeacherRow | null; state: IdState | undefined; busy: boolean; onClose: () => void; onSave: (v: string) => Promise<boolean> }> = ({ row, state, busy, onClose, onSave }) => {
  const th = useTheme(); 
  const [v, setV] = useState("");
  React.useEffect(() => { if (row) setV(state?.national_id ?? ""); }, [row?.id]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <FormSheet visible={!!row} title={tr("w11.1243", { p0: row?.full_name ?? "" })} onClose={() => { if (!busy) onClose(); }}>
      <TextField label={tr("w11.1244")} value={v} onChangeText={setV} ltr keyboardType="number-pad" maxLength={10} />
      {state?.hr_national_id && state.hr_national_id !== state.national_id ? (
        <Notice>{tr("w11.1245")} {ltr(state.hr_national_id)}
          {"  "}<AppText weight="bold" color={th.x.link} onPress={() => { if (!busy) void onSave(state.hr_national_id!); }}>{tr("w11.1246")}</AppText></Notice>
      ) : null}
      {state?.state === "conflict" ? <Notice tone="error">{state.problem}</Notice> : null}
      <AppText color={th.x.subtitle} style={{ fontSize: 12, lineHeight: 18 }}>{tr("w11.1247")}</AppText>
      <StaffActions><StaffBtn title={busy ? tr("w11.16") : tr("w11.17")} disabled={busy} onPress={() => void onSave(v)} /><StaffBtn title={tr("w11.18")} variant="secondary" disabled={busy} onPress={onClose} /></StaffActions>
    </FormSheet>
  );
};
