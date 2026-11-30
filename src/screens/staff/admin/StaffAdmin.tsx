import React, { useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { Check, ClipboardList, FileText, Inbox } from "../../../lib/icons";
import { SSection, SSubPage } from "../../../components/student/SKit";
import { AppText, Notice, TextField } from "../../../components/ui";
import { SelectField } from "../../../components/SelectField";
import { DateField } from "../../../components/DateField";
import { StaffBtn as Button, StaffActions, StaffList, StaffRow, useRunner, useStaffAsk } from "../../../components/staff/StaffKit";
import { useAuth } from "../../../hooks/useAuth";
import { useStaffCan } from "../../../hooks/useStaffCan";
import { useLoad } from "../../../hooks/useLoad";
import { newKey } from "../../../api/family";
import {
  canCreateTask, canEditForms, canViewForms,
} from "../../../lib/staffCaps.admin";
import {
  FIELD_TYPES, FORM_STATUS, PRIORITY, REQ_STATUS, STAFF_ROLES, TASK_STATUS, createTask, fetchActiveForms, fetchAdmSummary, fetchForms, fetchRequests, fetchTasks,
  isLead, saveForm, saveRequest, setFormStatus,
  type AdmForm, type FormField, type FormInput,
} from "../../../api/staff-admin";
import { AdmTabs, Pager, PeoplePick, SectionCard, FilterSelect } from "./kit";
import { StaffTaskDetail } from "./TaskDetail";
import { StaffRequestDetail } from "./RequestDetail";
import { StaffDuties } from "./StaffDuties";
import { StaffMeetings } from "./StaffMeetings";
import { TeacherCalendar } from "../../teacher/TeacherCalendar";
import { T } from "../../../theme/teacher";

import { t as tr } from "../../../i18n";
import { usePal, type Pal } from "../../../theme/wp12Pal";
const PAGE = 25;
const toggle = (arr: string[], v: string) => (arr.includes(v) ? arr.filter((x) => x !== v) : [...arr, v]);

/** مربع اختيار بأسلوب التطبيق (بديل input checkbox). */
const CheckRow: React.FC<{ label: string; on: boolean; onToggle: () => void; small?: boolean }> = ({ label, on, onToggle, small }) => { const { T, P } = usePal(); const st = use_st(); return (
  <Pressable accessibilityRole="button" accessibilityState={{ checked: on }} onPress={onToggle} style={[st.check, small && st.checkSm]}>
    <View style={[st.box, on && st.boxOn]}>{on ? <Check size={13} color={P.onFill} /> : null}</View>
    <AppText weight="semibold" color={T.ink} style={{ fontSize: small ? 12 : 13 }}>{label}</AppText>
  </Pressable>
); };

/** التكليفات والطلبات والنماذج (مطابق admin.index): ملخص، روابط الأقسام، وتبويبات التكليفات/الطلبات/طلب جديد/النماذج. */
export const StaffAdmin: React.FC<{ onBack: () => void; initialTab?: string }> = ({ onBack, initialTab }) => {
  const { T } = usePal(); const st = use_st();

  const { active } = useAuth();
  const cap = useStaffCan();
  const school = active?.schoolId ?? "";
  const lead = isLead(cap.role);
  const [sub, setSub] = useState<"" | "duties" | "meetings" | "calendar">("");
  const [tab, setTab] = useState(initialTab ?? "tasks");
  const [taskId, setTaskId] = useState<string | null>(null);
  const [reqId, setReqId] = useState<string | null>(null);
  const summary = useLoad(() => fetchAdmSummary(school), [school]);
  const s = summary.data ?? {};
  if (sub === "duties") return <StaffDuties onBack={() => setSub("")} />;
  if (sub === "meetings") return <StaffMeetings onBack={() => setSub("")} />;
  if (sub === "calendar") return <TeacherCalendar onBack={() => setSub("")} />;
  if (taskId) return <StaffTaskDetail id={taskId} onBack={() => setTaskId(null)} />;
  if (reqId) return <StaffRequestDetail id={reqId} onBack={() => setReqId(null)} />;
  const tiles: [string, number | undefined, string][] = [
    [tr("wp12.adm.29"), s.tasks_today, "tasks"], [tr("wp12.adm.30"), s.tasks_overdue, "tasks"], [tr("wp12.adm.31"), s.tasks_needs_action, "tasks"],
    [tr("wp12.adm.32"), s.requests_new, "requests"], [tr("wp12.adm.33"), s.requests_open_mine, "requests"],
  ];
  const tabs = [["tasks", tr("wp12.adm.34")], ["requests", tr("wp12.adm.35")], ["new", tr("wp12.adm.36")], ...(canViewForms(cap.role, cap.perms) ? [["forms", tr("wp12.adm.37")]] : [])];
  return (
    <SSubPage title={tr("wp12.adm.38")} subtitle={active?.schoolName} onBack={onBack} refreshing={summary.loading} onRefresh={summary.reload}>
      <View style={st.grid}>
        {tiles.map(([l, v, t]) => (
          <Pressable key={l} accessibilityRole="button" onPress={() => setTab(t)} style={st.tile}>
            <AppText weight="extrabold" color={T.ink} style={{ fontSize: 20, lineHeight: 28 }}>{summary.loading ? "…" : String(v ?? 0)}</AppText>
            <AppText color={T.text2} style={{ fontSize: 11.5, lineHeight: 16, textAlign: "center" }}>{l}</AppText>
          </Pressable>
        ))}
      </View>
      <SectionCard title={tr("wp12.adm.39")} hint={lead ? tr("wp12.adm.40", { p0: s.duty_gaps_week ?? 0, p1: s.duty_changes_open ?? 0 }) : tr("wp12.adm.41", { p0: s.duties_today_mine ?? 0 })} onPress={() => setSub("duties")} />
      <SectionCard title={tr("wp12.adm.42")} hint={tr("wp12.adm.43", { p0: s.meetings_upcoming_mine ?? 0, p1: s.decisions_open_mine ?? 0 })} onPress={() => setSub("meetings")} />
      <SectionCard title={tr("wp12.adm.44")} hint={tr("wp12.adm.45")} onPress={() => setSub("calendar")} />
      <AdmTabs tabs={tabs} tab={tab} onPick={setTab} />
      {tab === "tasks" ? <TasksTab school={school} onOpen={setTaskId} /> : null}
      {tab === "requests" ? <RequestsTab school={school} principal={cap.role === "principal"} onOpen={setReqId} /> : null}
      {tab === "new" ? <NewRequestTab school={school} role={cap.role} onOpen={setReqId} /> : null}
      {tab === "forms" && canViewForms(cap.role, cap.perms) ? <FormsTab school={school} canWrite={canEditForms(cap.role, cap.perms)} /> : null}
    </SSubPage>
  );
};

/* ---------- تبويب التكليفات ---------- */
function TasksTab({ school, onOpen }: { school: string; onOpen: (id: string) => void }) {
  const cap = useStaffCan();
  const create = canCreateTask(cap.role, cap.perms);
  const lead = isLead(cap.role);
  const [scope, setScope] = useState(lead ? "all" : "mine");
  const [status, setStatus] = useState("open");
  const [priority, setPriority] = useState("");
  const [q, setQ] = useState("");
  const [page, setPage] = useState(0);
  const [creating, setCreating] = useState(false);
  const list = useLoad(() => fetchTasks(school, { scope, status, priority, q, page }), [school, scope, status, priority, q, page]);
  const total = Number(list.data?.[0]?.total ?? 0);
  const reset = () => setPage(0);
  return (
    <View style={{ gap: 12 }}>
      <TextField label={tr("wp12.adm.46")} placeholder={tr("wp12.adm.47")} value={q} onChangeText={(v) => { setQ(v); reset(); }} />
      <FilterSelect label={tr("wp12.adm.48")} value={scope} onChange={(v) => { setScope(v); reset(); }}
        options={[{ value: "mine", label: tr("wp12.adm.49") }, ...(lead ? [{ value: "created", label: tr("wp12.adm.50") }] : []), { value: "all", label: tr("wp12.adm.51") }]} />
      <FilterSelect label={tr("wp12.adm.52")} value={status} onChange={(v) => { setStatus(v); reset(); }}
        options={[{ value: "", label: tr("wp12.adm.53") }, { value: "open", label: tr("wp12.adm.54") }, { value: "needs_action", label: tr("wp12.adm.55") }, { value: "today", label: tr("wp12.adm.56") }, { value: "overdue", label: tr("wp12.adm.57") },
          ...Object.entries(TASK_STATUS).map(([k, v]) => ({ value: k, label: v }))]} />
      <FilterSelect label={tr("wp12.adm.58")} value={priority} onChange={(v) => { setPriority(v); reset(); }}
        options={[{ value: "", label: tr("wp12.adm.59") }, ...Object.entries(PRIORITY).map(([k, v]) => ({ value: k, label: v }))]} />
      {create ? <Button title={creating ? tr("wp12.adm.60") : tr("wp12.adm.61")} variant={creating ? "secondary" : "primary"} onPress={() => setCreating((v) => !v)} /> : null}
      {creating ? <NewTask school={school} onDone={() => { setCreating(false); list.reload(); }} /> : null}
      <StaffList loading={list.loading} error={list.error} rows={list.data} emptyTitle={tr("wp12.adm.62")} onRetry={list.reload} render={(t) => (
        <StaffRow key={t.id} icon={ClipboardList} tone={t.status === "done" ? "mint" : "amber"} title={t.title} onPress={() => onOpen(t.id)}
          lines={[tr("wp12.adm.63", { p0: t.assignee_name ?? "—", p1: t.assigner_name ?? "—", p2: t.department ? ` · ${t.department}` : "" }), tr("wp12.adm.64", { p0: t.start_date ?? "—", p1: t.progress ?? 0 })]}
          chips={[
            { label: TASK_STATUS[t.status] ?? t.status, tone: t.status === "done" ? "mint" : t.status === "cancelled" ? "muted" : "amber" },
            ...(t.overdue ? [{ label: tr("wp12.adm.65"), tone: "danger" as const }] : []),
            ...(t.needs_me ? [{ label: tr("wp12.adm.66"), tone: "amber" as const }] : []),
            ...(t.blocked ? [{ label: tr("wp12.adm.67"), tone: "danger" as const }] : []),
            ...(t.priority === "high" ? [{ label: tr("wp12.adm.68"), tone: "danger" as const }] : []),
          ]} />
      )} />
      <Pager page={page} total={total} onPage={setPage} size={PAGE} />
    </View>
  );
}

/* ---------- تكليف جديد ---------- */
function NewTask({ school, onDone }: { school: string; onDone: () => void }) {
  const st = use_st();

  const [clientId] = useState(newKey);
  const [d, setD] = useState({ title: "", description: "", assignee: "", start_date: "", priority: "normal", proof_required: "", needs_confirmation: false, participants: [] as string[] });
  const { busy, run, node } = useRunner();
  const save = async () => {
    if (!d.title.trim() || !d.assignee || !d.start_date) return;
    if (await run(() => createTask(school, d, clientId), tr("wp12.adm.69"))) onDone();
  };
  return (
    <View style={st.panel}>
      {node}
      <TextField label={tr("wp12.adm.70")} value={d.title} onChangeText={(v) => setD({ ...d, title: v })} />
      <TextField label={tr("wp12.adm.71")} value={d.description} onChangeText={(v) => setD({ ...d, description: v })} multiline />
      <PeoplePick purpose="task" school={school} label={tr("wp12.adm.72")} single value={d.assignee ? [d.assignee] : []}
        onChange={(v) => setD({ ...d, assignee: v[0] ?? "", participants: d.participants.filter((x) => x !== v[0]) })} />
      <DateField label={tr("wp12.adm.73")} value={d.start_date} onChange={(v) => setD({ ...d, start_date: v })} />
      <SelectField label={tr("wp12.adm.58")} value={d.priority} onChange={(v) => setD({ ...d, priority: v })} options={Object.entries(PRIORITY).map(([k, v]) => ({ value: k, label: v }))} />
      <TextField label={tr("wp12.adm.74")} value={d.proof_required} onChangeText={(v) => setD({ ...d, proof_required: v })} />
      <PeoplePick purpose="task" school={school} label={tr("wp12.adm.75")} exclude={d.assignee ? [d.assignee] : []} value={d.participants} onChange={(v) => setD({ ...d, participants: v })} />
      <CheckRow label={tr("wp12.adm.76")} on={d.needs_confirmation} onToggle={() => setD({ ...d, needs_confirmation: !d.needs_confirmation })} />
      <Button title={busy ? tr("wp12.adm.77") : tr("wp12.adm.78")} disabled={busy || !d.title.trim() || !d.assignee || !d.start_date} onPress={() => void save()} />
    </View>
  );
}

/* ---------- تبويب الطلبات ---------- */
function RequestsTab({ school, principal, onOpen }: { school: string; principal: boolean; onOpen: (id: string) => void }) {
  const [scope, setScope] = useState(principal ? "all" : "mine");
  const [status, setStatus] = useState("");
  const [q, setQ] = useState("");
  const [page, setPage] = useState(0);
  const list = useLoad(() => fetchRequests(school, { scope, status, q, page }), [school, scope, status, q, page]);
  const total = Number(list.data?.[0]?.total ?? 0);
  const reset = () => setPage(0);
  return (
    <View style={{ gap: 12 }}>
      <TextField label={tr("wp12.adm.79")} placeholder={tr("wp12.adm.80")} value={q} onChangeText={(v) => { setQ(v); reset(); }} />
      <FilterSelect label={tr("wp12.adm.48")} value={scope} onChange={(v) => { setScope(v); reset(); }}
        options={[{ value: "mine", label: tr("wp12.adm.81") }, { value: "handling", label: tr("wp12.adm.82") }, { value: "all", label: tr("wp12.adm.83") }]} />
      <FilterSelect label={tr("wp12.adm.52")} value={status} onChange={(v) => { setStatus(v); reset(); }}
        options={[{ value: "", label: tr("wp12.adm.53") }, { value: "open", label: tr("wp12.adm.54") }, ...Object.entries(REQ_STATUS).map(([k, v]) => ({ value: k, label: v }))]} />
      <StaffList loading={list.loading} error={list.error} rows={list.data} emptyTitle={tr("wp12.adm.84")} onRetry={list.reload} render={(r) => (
        <StaffRow key={r.id} icon={Inbox} tone={r.status === "completed" ? "mint" : r.status === "rejected" ? "danger" : "blue"} title={tr("wp12.adm.85", { p0: r.form_name, p1: r.form_version })} onPress={() => onOpen(r.id)}
          lines={[tr("wp12.adm.86", { p0: r.submitted_by ?? "—", p1: r.handler ?? "—" })]}
          chips={[
            { label: REQ_STATUS[r.status] ?? r.status, tone: r.status === "completed" ? "mint" : r.status === "rejected" ? "danger" : "amber" },
            ...(r.handling && ["submitted", "in_progress"].includes(r.status) ? [{ label: tr("wp12.adm.87"), tone: "amber" as const }] : []),
          ]} />
      )} />
      <Pager page={page} total={total} onPage={setPage} size={PAGE} />
    </View>
  );
}

/* ---------- طلب جديد ---------- */
function NewRequestTab({ school, role, onOpen }: { school: string; role: string; onOpen: (id: string) => void }) {
  const { T } = usePal();

  const forms = useLoad(() => fetchActiveForms(school, role), [school, role]);
  const { busy, run, node } = useRunner();
  const start = async (id: string) => {
    let created: { id: string } | null = null;
    await run(async () => { created = await saveRequest(null, id, {}, null); }, tr("wp12.adm.88"));
    if (created) onOpen((created as { id: string }).id);
  };
  return (
    <View style={{ gap: 12 }}>
      {node}
      <StaffList loading={forms.loading} error={forms.error} rows={forms.data} emptyTitle={tr("wp12.adm.89")} onRetry={forms.reload} render={(f) => (
        <StaffRow key={f.id} icon={FileText} tone="violet" title={f.name} lines={[f.description]}>
          <StaffActions>
            <Button title={tr("wp12.adm.90")} disabled={busy} onPress={() => void start(f.id)} />
          </StaffActions>
        </StaffRow>
      )} />
      {!forms.loading && !forms.error && !forms.data?.length ? <AppText color={T.text2} style={{ fontSize: 12.5 }}>{tr("wp12.adm.91")}</AppText> : null}
    </View>
  );
}

/* ---------- النماذج ---------- */
function FormsTab({ school, canWrite }: { school: string; canWrite: boolean }) {
  const { T } = usePal();

  const list = useLoad(() => fetchForms(school), [school]);
  const [editing, setEditing] = useState<AdmForm | null>(null);
  const { busy, run, node } = useRunner();
  if (editing) return <FormEditor school={school} form={editing} onClose={() => { setEditing(null); list.reload(); }} />;
  return (
    <View style={{ gap: 12 }}>
      {node}
      {canWrite ? <Button title={tr("wp12.adm.92")} onPress={() => setEditing({} as AdmForm)} /> : null}
      <StaffList loading={list.loading} error={list.error} rows={list.data} emptyTitle={tr("wp12.adm.93")} onRetry={list.reload} render={(f) => (
        <StaffRow key={f.id} icon={FileText} tone={f.status === "active" ? "mint" : "muted"} title={tr("wp12.adm.85", { p0: f.name, p1: f.version })}
          lines={[(f.audience ?? []).map((a) => STAFF_ROLES[a] ?? a).join(tr("wp12.adm.94"))]}
          chips={[{ label: FORM_STATUS[f.status] ?? f.status, tone: f.status === "active" ? "mint" : "muted" }]}>
          {canWrite ? (
            <StaffActions>
              <Button title={f.status === "draft" ? tr("wp12.adm.95") : tr("wp12.adm.96")} variant="secondary" onPress={() => setEditing(f)} />
              {f.status !== "active" ? <Button title={tr("wp12.adm.97")} variant="secondary" disabled={busy} onPress={() => void run(() => setFormStatus(f.id, "active"), tr("wp12.adm.98"), list.reload)} /> : null}
              {f.status === "active" ? <Button title={tr("wp12.adm.99")} variant="secondary" disabled={busy} onPress={() => void run(() => setFormStatus(f.id, "archived"), tr("wp12.adm.100"), list.reload)} /> : null}
            </StaffActions>
          ) : null}
        </StaffRow>
      )} />
      {!list.loading && !list.data?.length && !list.error ? <AppText color={T.text2} style={{ fontSize: 12.5 }}>{tr("wp12.adm.101")}</AppText> : null}
    </View>
  );
}

/* ---------- محرر النموذج ---------- */
function FormEditor({ school, form, onClose }: { school: string; form: AdmForm; onClose: () => void }) {
  const { T, P } = usePal(); const st = use_st();

  const [d, setD] = useState<FormInput>({
    name: form.name ?? "", description: form.description ?? "", purpose: form.purpose ?? "", handler_user: form.handler_user ?? "",
    audience: (form.audience as string[] | undefined) ?? ["teacher"],
    allow_files: (form.allow_files as boolean | undefined) ?? true,
    fields: ((form.fields as FormField[] | undefined) ?? [{ label: "", type: "text", required: true, options: [] }]).map((f) => ({ ...f, options: f.options ?? [] })),
  });
  const { busy, run, node } = useRunner();
  const ask = useStaffAsk();
  const setField = (i: number, p: Partial<FormField>) => setD({ ...d, fields: d.fields.map((f, j) => (j === i ? { ...f, ...p } : f)) });
  const save = async () => {
    if (await run(() => saveForm(form.id ?? null, school, d), form.id && form.status !== "draft" ? tr("wp12.adm.102") : tr("wp12.adm.103"))) onClose();
  };
  const editOptions = async (i: number) => {
    const v = await ask.askText({ title: tr("wp12.adm.104"), label: tr("wp12.adm.105"), message: tr("wp12.adm.106") });
    if (v !== null) setField(i, { options: v.split(/[,،]/).map((x) => x.trim()).filter(Boolean) });
  };
  return (
    <View style={st.panel}>
      {node}
      {form.id && form.status !== "draft" ? <Notice tone="info">{tr("wp12.adm.107")}</Notice> : null}
      <TextField label={tr("wp12.adm.108")} value={d.name} onChangeText={(v) => setD({ ...d, name: v })} />
      <PeoplePick purpose="admin_form_handler" school={school} label={tr("wp12.adm.109")} single value={d.handler_user ? [d.handler_user] : []} onChange={(ids) => setD({ ...d, handler_user: ids[0] ?? "" })} />
      <TextField label={tr("wp12.adm.71")} value={d.description} onChangeText={(v) => setD({ ...d, description: v })} multiline />
      <AppText variant="label" color={T.ink}>{tr("wp12.adm.110")}</AppText>
      <View style={st.checkWrap}>
        {Object.entries(STAFF_ROLES).map(([k, v]) => (
          <CheckRow key={k} small label={v} on={d.audience.includes(k)} onToggle={() => setD({ ...d, audience: toggle(d.audience, k) })} />
        ))}
      </View>
      <CheckRow label={tr("wp12.adm.111")} on={d.allow_files} onToggle={() => setD({ ...d, allow_files: !d.allow_files })} />
      <SSection title={tr("wp12.adm.112")} />
      {d.fields.map((f, i) => (
        <View key={i} style={st.fieldCard}>
          <TextField label={tr("wp12.adm.113", { p0: i + 1 })} value={f.label} onChangeText={(v) => setField(i, { label: v })} />
          <SelectField label={tr("wp12.adm.114")} value={f.type} onChange={(v) => setField(i, { type: v })} options={Object.entries(FIELD_TYPES).map(([k, v]) => ({ value: k, label: v }))} />
          {f.type === "choice" ? (
            <Pressable accessibilityRole="button" onPress={() => void editOptions(i)} style={st.optBtn}>
              <AppText weight="semibold" color={P.green} style={{ fontSize: 12.5 }}>{f.options.length ? tr("wp12.adm.115", { p0: f.options.join(tr("wp12.adm.94")) }) : tr("wp12.adm.116")}</AppText>
            </Pressable>
          ) : null}
          <View style={st.fieldFoot}>
            <CheckRow small label={tr("wp12.adm.117")} on={f.required} onToggle={() => setField(i, { required: !f.required })} />
            <Button title={tr("wp12.adm.118")} variant="ghost" onPress={() => setD({ ...d, fields: d.fields.filter((_, j) => j !== i) })} />
          </View>
        </View>
      ))}
      <Button title={tr("wp12.adm.119")} variant="secondary" onPress={() => setD({ ...d, fields: [...d.fields, { label: "", type: "text", required: false, options: [] }] })} />
      <StaffActions>
        <Button title={tr("wp12.adm.120")} disabled={busy} onPress={() => void save()} />
        <Button title={tr("wp12.adm.121")} variant="secondary" onPress={onClose} />
      </StaffActions>
    </View>
  );
}

const mk_st = ({ T, P }: Pal) => StyleSheet.create({
  grid: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  tile: { width: "31%", flexGrow: 1, backgroundColor: P.surface, borderRadius: 16, paddingVertical: 10, alignItems: "center", gap: 2, borderWidth: 1, borderColor: P.borderTile },
  panel: { backgroundColor: P.surface, borderRadius: 16, padding: 12, gap: 10, borderWidth: 1, borderColor: P.border },
  check: { flexDirection: "row", alignItems: "center", gap: 8, minHeight: 36 },
  checkSm: { minHeight: 30 },
  box: { width: 20, height: 20, borderRadius: 6, borderWidth: 1.5, borderColor: P.borderStrong, alignItems: "center", justifyContent: "center", backgroundColor: P.surface },
  boxOn: { backgroundColor: P.greenFill, borderColor: P.greenFill },
  checkWrap: { flexDirection: "row", flexWrap: "wrap", gap: 4, rowGap: 0 },
  fieldCard: { borderWidth: 1, borderColor: P.border, borderRadius: 14, padding: 10, gap: 8 },
  fieldFoot: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  optBtn: { minHeight: 36, justifyContent: "center", backgroundColor: P.chipBg, borderRadius: 10, paddingHorizontal: 10 },
});
const use_st = () => { const pal = usePal(); return React.useMemo(() => mk_st(pal), [pal]); };
