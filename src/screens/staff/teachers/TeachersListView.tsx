/** المعلمون (للأدوار بلا دليل الموارد البشرية، مثل رئيس القسم والمشرف): سجلات teachers مع الحالة وحساب الدخول وهوية الدخول.
 *  مصدر الويب: src/routes/_authenticated/app/teachers.tsx (Teachers + NidForm) + components/crud-page.tsx (CrudTable) + account-button.tsx.
 *  مفاتيح الصلاحية: people_staff.edit (أو مالك) ← تعديل/حذف/دعوة؛ people_identity.view ← أعمدة الهوية؛ people_identity.edit ← تعديل الهوية. بلا إضافة (canCreate=false كما في الويب). */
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

const PAGE = 25;
const NONE = "__none";
const STATUS = [{ value: "active", label: "نشط" }, { value: "inactive", label: "موقوف" }];
const autoDn = (n: unknown) => { const w = String(n ?? "").trim().split(/\s+/).filter(Boolean); return w.length > 1 ? `${w[0]} ${w[w.length - 1]}` : (w[0] ?? ""); };

export const TeachersListView: React.FC<{ school: string; role: Role; canWrite: boolean; idView: boolean; idEdit: boolean }> = ({ school, role, canWrite, idView, idEdit }) => {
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
      <AppText color="#6B7F79" style={{ fontSize: 12.5, lineHeight: 19 }}>يدخل المعلم برقم الهوية أو الإقامة ثم رمز تحقق يصل إلى جواله المعتمد لدى الإدارة. التخصصات والأقسام إدارة تعليمية فقط.</AppText>
      {!canWrite && !idEdit ? <Notice>عرض فقط: لا تملك صلاحية تعديل الكادر.</Notice> : null}
      <SSection title="المعلمون" end={<AppText color="#6B7F79" style={{ fontSize: 12.5 }}>{list.data?.length ?? "…"}</AppText>} />
      <SSearch value={s} onChange={(v) => { setS(v); setShown(PAGE); }} placeholder="ابحث في المعلمون…" label="بحث في المعلمين" />
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
        <FilterButton label="المرحلة" options={[{ value: NONE, label: "بلا مرحلة" }, ...exVals("stages")]} value={f["x_stage"] ?? []} onChange={setFilter("x_stage")} />
        <FilterButton label="مسمى الإسناد" options={[{ value: NONE, label: "غير مسند في الموارد" }, ...exVals("assignment_title")]} value={f["x_title"] ?? []} onChange={setFilter("x_title")} />
        <FilterButton label="الحساب" options={[{ value: "yes", label: "حساب مرتبط" }, { value: "no", label: "بلا حساب" }]} value={f["x_acc"] ?? []} onChange={setFilter("x_acc")} />
        <FilterButton label="القسم" options={depts.data ?? []} value={f["department_id"] ?? []} onChange={setFilter("department_id")} />
        <FilterButton label="الحالة" options={STATUS} value={f["status"] ?? []} onChange={setFilter("status")} />
        {active ? <StaffBtn title="مسح الفلاتر" variant="ghost" onPress={() => { setF({}); setS(""); setShown(PAGE); }} /> : null}
      </View>
      <AppText color="#6B7F79" style={{ fontSize: 12.5 }}>{`${rows.length} نتيجة`}</AppText>
      <StaffList loading={list.loading} error={list.error} rows={rows.slice(0, shown)} emptyTitle={active ? "لا نتائج مطابقة" : "لا توجد سجلات"} onRetry={reload} render={(r) => {
        const e = ex(r), x = st(r), idv = hrId(r) ?? x?.national_id;
        const dn = r.display_name || r.full_name;
        const idChip = !idView ? null : !x ? { label: "…", tone: "muted" as const } : x.state === "ready" ? { label: "جاهز للدخول بالهوية", tone: "mint" as const } : { label: `${x.state === "conflict" ? "تعارض: " : "ينقص: "}${x.problem ?? ""}`, tone: (x.state === "conflict" ? "danger" : "muted") as "danger" | "muted" };
        return (
          <StaffRow key={r.id} icon={r.user_id ? BadgeCheck : GraduationCap} tone={r.status === "active" ? "mint" : "muted"} title={dn}
            lines={[r.display_name && r.display_name !== r.full_name ? r.full_name : null, `الرقم الوظيفي: ${ltr(e?.employee_no)}`, idView ? `الهوية / الإقامة: ${ltr(idv)}${hrId(r) ? " (من ملف الموارد البشرية)" : ""}` : null,
              `مسمى الإسناد: ${e?.assignment_title ?? "غير مسند في الموارد"}`, `المدرسة: ${e?.school_name ?? "—"} · المرحلة: ${e?.stages || "—"}`, `القسم: ${r.departments?.name ?? "—"}`, `الجوال: ${ltr(localPhone(r.phone) || null)}`]}
            chips={[{ label: r.status === "active" ? "نشط" : "موقوف", tone: r.status === "active" ? "mint" : "muted" }, { label: r.user_id ? "حساب مرتبط" : "بلا حساب", tone: r.user_id ? "mint" : "muted" }, ...(idChip ? [idChip] : []), ...presenceChips(presence?.get(r.id))]}>
            {canWrite || idEdit ? (
              <StaffActions>
                {idEdit ? <StaffBtn title="الهوية" variant="secondary" disabled={busy} onPress={() => setNid(r)} /> : null}
                {canWrite && !r.user_id && r.email ? <StaffBtn title={ownsAccounts(role) ? "دعوة" : "طلب حساب من المالك"} variant="secondary" disabled={busy}
                  onPress={() => void run(() => (ownsAccounts(role) ? inviteTeacher(r.email!, school) : requestTeacherAccount(r.id)), ownsAccounts(role) ? "أُنشئت الدعوة: يدخل صاحب الحساب ببريده ليرتبط حسابه" : "أُرسل طلب الحساب إلى مالك المؤسسة للمراجعة")} /> : null}
                {canWrite ? <StaffBtn title="تعديل" variant="secondary" disabled={busy} onPress={() => setEditing(r)} /> : null}
                {canWrite ? <StaffBtn title="حذف" variant="ghost" disabled={busy} onPress={async () => { if (await ask.confirm("تأكيد الحذف؟", "لن يُحذف السجل إن كان مرتبطًا بسجلات أخرى.", "حذف")) await run(() => deleteTeacher(r.id), "تم الحذف", reload); }} /> : null}
              </StaffActions>
            ) : null}
          </StaffRow>
        );
      }} />
      {rows.length > shown ? <StaffActions><StaffBtn title="عرض المزيد" variant="secondary" onPress={() => setShown((n) => n + PAGE)} /></StaffActions> : null}
      <EditSheet row={editing} depts={depts.data ?? []} busy={busy} onClose={() => setEditing(null)} onSave={(v) => run(() => updateTeacher(editing!.id, v), "تم الحفظ", () => { setEditing(null); reload(); })} />
      <NidSheet row={nid} state={nid ? st(nid) : undefined} busy={busy} onClose={() => setNid(null)} onSave={(v) => run(() => saveTeacherNid(nid!.id, v), "حُفظت الهوية", () => { setNid(null); reload(); })} />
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
    if (!v["full_name"]?.trim()) return setErr("حقل «الاسم الرسمي الكامل» مطلوب");
    setErr(null);
    const nul = (k: string) => (v[k]?.trim() ? v[k]!.trim() : null);
    void onSave({ full_name: nul("full_name"), display_name: nul("display_name"), phone: nul("phone"), email: nul("email"), specialization: nul("specialization"), department_id: nul("department_id"), status: nul("status") });
  };
  return (
    <FormSheet visible={!!row} title="تعديل" onClose={() => { if (!busy) onClose(); }}>
      <TextField label="الاسم الرسمي الكامل *" value={v["full_name"] ?? ""} onChangeText={set("full_name")} />
      <TextField label="الاسم المعروض (يُملأ تلقائيًا إن تُرك فارغًا)" value={v["display_name"] ?? ""} onChangeText={set("display_name")} />
      <TextField label="الجوال المعتمد لرمز التحقق" value={v["phone"] ?? ""} onChangeText={set("phone")} ltr keyboardType="phone-pad" />
      <TextField label="البريد (اختياري)" value={v["email"] ?? ""} onChangeText={set("email")} ltr keyboardType="email-address" autoCapitalize="none" />
      <TextField label="التخصص" value={v["specialization"] ?? ""} onChangeText={set("specialization")} />
      <SelectField label="القسم" value={v["department_id"] || null} options={depts} placeholder="— اختر —" onChange={set("department_id")} />
      <SelectField label="الحالة" value={v["status"] || null} options={STATUS} placeholder="— اختر —" onChange={set("status")} />
      {err ? <Notice tone="error">{err}</Notice> : null}
      <StaffActions><StaffBtn title={busy ? "جارٍ الحفظ…" : "حفظ"} disabled={busy} onPress={submit} /><StaffBtn title="إلغاء" variant="secondary" disabled={busy} onPress={onClose} /></StaffActions>
    </FormSheet>
  );
};

/** NidForm: رقم الهوية أو الإقامة (10 خانات)، واعتماد هوية ملف الموارد البشرية إن اختلفت. */
const NidSheet: React.FC<{ row: TeacherRow | null; state: IdState | undefined; busy: boolean; onClose: () => void; onSave: (v: string) => Promise<boolean> }> = ({ row, state, busy, onClose, onSave }) => {
  const [v, setV] = useState("");
  React.useEffect(() => { if (row) setV(state?.national_id ?? ""); }, [row?.id]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <FormSheet visible={!!row} title={`هوية ${row?.full_name ?? ""}`} onClose={() => { if (!busy) onClose(); }}>
      <TextField label="رقم الهوية أو الإقامة" value={v} onChangeText={setV} ltr keyboardType="number-pad" maxLength={10} />
      {state?.hr_national_id && state.hr_national_id !== state.national_id ? (
        <Notice>ملف الموارد البشرية لنفس الحساب يحمل الهوية {ltr(state.hr_national_id)}
          {"  "}<AppText weight="bold" color="#0F5145" onPress={() => { if (!busy) void onSave(state.hr_national_id!); }}>اعتمدها</AppText></Notice>
      ) : null}
      {state?.state === "conflict" ? <Notice tone="error">{state.problem}</Notice> : null}
      <AppText color="#6B7F79" style={{ fontSize: 12, lineHeight: 18 }}>تُرفض الهوية إن كانت مسجلة لحساب شخص آخر. الحساب الحالي والربط اليدوي لا يتغيران.</AppText>
      <StaffActions><StaffBtn title={busy ? "جارٍ الحفظ…" : "حفظ"} disabled={busy} onPress={() => void onSave(v)} /><StaffBtn title="إلغاء" variant="secondary" disabled={busy} onPress={onClose} /></StaffActions>
    </FormSheet>
  );
};
