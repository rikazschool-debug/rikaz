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

const PAGE = 25;
const toggle = (arr: string[], v: string) => (arr.includes(v) ? arr.filter((x) => x !== v) : [...arr, v]);

/** مربع اختيار بأسلوب التطبيق (بديل input checkbox). */
const CheckRow: React.FC<{ label: string; on: boolean; onToggle: () => void; small?: boolean }> = ({ label, on, onToggle, small }) => (
  <Pressable accessibilityRole="button" accessibilityState={{ checked: on }} onPress={onToggle} style={[st.check, small && st.checkSm]}>
    <View style={[st.box, on && st.boxOn]}>{on ? <Check size={13} color="#FFFFFF" /> : null}</View>
    <AppText weight="semibold" color={T.ink} style={{ fontSize: small ? 12 : 13 }}>{label}</AppText>
  </Pressable>
);

/** التكليفات والطلبات والنماذج (مطابق admin.index): ملخص، روابط الأقسام، وتبويبات التكليفات/الطلبات/طلب جديد/النماذج. */
export const StaffAdmin: React.FC<{ onBack: () => void; initialTab?: string }> = ({ onBack, initialTab }) => {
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
    ["تكليفات اليوم", s.tasks_today, "tasks"], ["تكليفات متأخرة", s.tasks_overdue, "tasks"], ["تحتاج إجراءً مني", s.tasks_needs_action, "tasks"],
    ["طلبات جديدة واردة", s.requests_new, "requests"], ["طلباتي المفتوحة", s.requests_open_mine, "requests"],
  ];
  const tabs = [["tasks", "التكليفات"], ["requests", "الطلبات"], ["new", "طلب جديد"], ...(canViewForms(cap.role, cap.perms) ? [["forms", "النماذج"]] : [])];
  return (
    <SSubPage title="التكليفات والطلبات" subtitle={active?.schoolName} onBack={onBack} refreshing={summary.loading} onRefresh={summary.reload}>
      <View style={st.grid}>
        {tiles.map(([l, v, t]) => (
          <Pressable key={l} accessibilityRole="button" onPress={() => setTab(t)} style={st.tile}>
            <AppText weight="extrabold" color={T.ink} style={{ fontSize: 20, lineHeight: 28 }}>{summary.loading ? "…" : String(v ?? 0)}</AppText>
            <AppText color={T.text2} style={{ fontSize: 11.5, lineHeight: 16, textAlign: "center" }}>{l}</AppText>
          </Pressable>
        ))}
      </View>
      <SectionCard title="المناوبات" hint={lead ? `نقص التغطية هذا الأسبوع: ${s.duty_gaps_week ?? 0} · طلبات اعتذار: ${s.duty_changes_open ?? 0}` : `مناوباتي اليوم: ${s.duties_today_mine ?? 0}`} onPress={() => setSub("duties")} />
      <SectionCard title="الاجتماعات والقرارات" hint={`اجتماعاتي القادمة: ${s.meetings_upcoming_mine ?? 0} · قراراتي المفتوحة: ${s.decisions_open_mine ?? 0}`} onPress={() => setSub("meetings")} />
      <SectionCard title="التقويم" hint="تكليفاتي وقراراتي ومناوباتي واجتماعاتي على الشهر" onPress={() => setSub("calendar")} />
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
      <TextField label="بحث في التكليفات" placeholder="بحث بالعنوان أو الوصف" value={q} onChangeText={(v) => { setQ(v); reset(); }} />
      <FilterSelect label="النطاق" value={scope} onChange={(v) => { setScope(v); reset(); }}
        options={[{ value: "mine", label: "المسندة إليّ" }, ...(lead ? [{ value: "created", label: "التي أنشأتها" }] : []), { value: "all", label: "كل ما أستطيع رؤيته" }]} />
      <FilterSelect label="الحالة" value={status} onChange={(v) => { setStatus(v); reset(); }}
        options={[{ value: "", label: "كل الحالات" }, { value: "open", label: "المفتوحة" }, { value: "needs_action", label: "تحتاج إجراءً" }, { value: "today", label: "مستحقة اليوم" }, { value: "overdue", label: "متأخرة" },
          ...Object.entries(TASK_STATUS).map(([k, v]) => ({ value: k, label: v }))]} />
      <FilterSelect label="الأولوية" value={priority} onChange={(v) => { setPriority(v); reset(); }}
        options={[{ value: "", label: "كل الأولويات" }, ...Object.entries(PRIORITY).map(([k, v]) => ({ value: k, label: v }))]} />
      {create ? <Button title={creating ? "إغلاق" : "تكليف جديد"} variant={creating ? "secondary" : "primary"} onPress={() => setCreating((v) => !v)} /> : null}
      {creating ? <NewTask school={school} onDone={() => { setCreating(false); list.reload(); }} /> : null}
      <StaffList loading={list.loading} error={list.error} rows={list.data} emptyTitle="لا توجد تكليفات" onRetry={list.reload} render={(t) => (
        <StaffRow key={t.id} icon={ClipboardList} tone={t.status === "done" ? "mint" : "amber"} title={t.title} onPress={() => onOpen(t.id)}
          lines={[`المسؤول: ${t.assignee_name ?? "—"} · المكلِّف: ${t.assigner_name ?? "—"}${t.department ? ` · ${t.department}` : ""}`, `تاريخ بداية التكليف ⁦${t.start_date ?? "—"}⁩ · التقدم ${t.progress ?? 0}%`]}
          chips={[
            { label: TASK_STATUS[t.status] ?? t.status, tone: t.status === "done" ? "mint" : t.status === "cancelled" ? "muted" : "amber" },
            ...(t.overdue ? [{ label: "متأخر", tone: "danger" as const }] : []),
            ...(t.needs_me ? [{ label: "يحتاج إجراءً منك", tone: "amber" as const }] : []),
            ...(t.blocked ? [{ label: "عائق", tone: "danger" as const }] : []),
            ...(t.priority === "high" ? [{ label: "أولوية عالية", tone: "danger" as const }] : []),
          ]} />
      )} />
      <Pager page={page} total={total} onPage={setPage} size={PAGE} />
    </View>
  );
}

/* ---------- تكليف جديد ---------- */
function NewTask({ school, onDone }: { school: string; onDone: () => void }) {
  const [clientId] = useState(newKey);
  const [d, setD] = useState({ title: "", description: "", assignee: "", start_date: "", priority: "normal", proof_required: "", needs_confirmation: false, participants: [] as string[] });
  const { busy, run, node } = useRunner();
  const save = async () => {
    if (!d.title.trim() || !d.assignee || !d.start_date) return;
    if (await run(() => createTask(school, d, clientId), "أُرسل التكليف وأُشعر المسؤول")) onDone();
  };
  return (
    <View style={st.panel}>
      {node}
      <TextField label="العنوان" value={d.title} onChangeText={(v) => setD({ ...d, title: v })} />
      <TextField label="الوصف" value={d.description} onChangeText={(v) => setD({ ...d, description: v })} multiline />
      <PeoplePick purpose="task" school={school} label="المسؤول الأساسي" single value={d.assignee ? [d.assignee] : []}
        onChange={(v) => setD({ ...d, assignee: v[0] ?? "", participants: d.participants.filter((x) => x !== v[0]) })} />
      <DateField label="تاريخ بداية التكليف" value={d.start_date} onChange={(v) => setD({ ...d, start_date: v })} />
      <SelectField label="الأولوية" value={d.priority} onChange={(v) => setD({ ...d, priority: v })} options={Object.entries(PRIORITY).map(([k, v]) => ({ value: k, label: v }))} />
      <TextField label="الإثبات المطلوب (اختياري)" value={d.proof_required} onChangeText={(v) => setD({ ...d, proof_required: v })} />
      <PeoplePick purpose="task" school={school} label="مشاركون (اختياري)" exclude={d.assignee ? [d.assignee] : []} value={d.participants} onChange={(v) => setD({ ...d, participants: v })} />
      <CheckRow label="يتطلب تأكيد الإنجاز مني" on={d.needs_confirmation} onToggle={() => setD({ ...d, needs_confirmation: !d.needs_confirmation })} />
      <Button title={busy ? "جارٍ الإرسال…" : "إرسال التكليف"} disabled={busy || !d.title.trim() || !d.assignee || !d.start_date} onPress={() => void save()} />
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
      <TextField label="بحث في الطلبات" placeholder="بحث باسم النموذج" value={q} onChangeText={(v) => { setQ(v); reset(); }} />
      <FilterSelect label="النطاق" value={scope} onChange={(v) => { setScope(v); reset(); }}
        options={[{ value: "mine", label: "طلباتي" }, { value: "handling", label: "الواردة إليّ" }, { value: "all", label: "الكل" }]} />
      <FilterSelect label="الحالة" value={status} onChange={(v) => { setStatus(v); reset(); }}
        options={[{ value: "", label: "كل الحالات" }, { value: "open", label: "المفتوحة" }, ...Object.entries(REQ_STATUS).map(([k, v]) => ({ value: k, label: v }))]} />
      <StaffList loading={list.loading} error={list.error} rows={list.data} emptyTitle="لا توجد طلبات" onRetry={list.reload} render={(r) => (
        <StaffRow key={r.id} icon={Inbox} tone={r.status === "completed" ? "mint" : r.status === "rejected" ? "danger" : "blue"} title={`${r.form_name} · إصدار ${r.form_version}`} onPress={() => onOpen(r.id)}
          lines={[`مقدم الطلب: ${r.submitted_by ?? "—"} · المسؤول: ${r.handler ?? "—"}`]}
          chips={[
            { label: REQ_STATUS[r.status] ?? r.status, tone: r.status === "completed" ? "mint" : r.status === "rejected" ? "danger" : "amber" },
            ...(r.handling && ["submitted", "in_progress"].includes(r.status) ? [{ label: "بانتظار معالجتك", tone: "amber" as const }] : []),
          ]} />
      )} />
      <Pager page={page} total={total} onPage={setPage} size={PAGE} />
    </View>
  );
}

/* ---------- طلب جديد ---------- */
function NewRequestTab({ school, role, onOpen }: { school: string; role: string; onOpen: (id: string) => void }) {
  const forms = useLoad(() => fetchActiveForms(school, role), [school, role]);
  const { busy, run, node } = useRunner();
  const start = async (id: string) => {
    let created: { id: string } | null = null;
    await run(async () => { created = await saveRequest(null, id, {}, null); }, "أُنشئت مسودة الطلب");
    if (created) onOpen((created as { id: string }).id);
  };
  return (
    <View style={{ gap: 12 }}>
      {node}
      <StaffList loading={forms.loading} error={forms.error} rows={forms.data} emptyTitle="لا توجد نماذج متاحة لك" onRetry={forms.reload} render={(f) => (
        <StaffRow key={f.id} icon={FileText} tone="violet" title={f.name} lines={[f.description]}>
          <StaffActions>
            <Button title="بدء طلب" disabled={busy} onPress={() => void start(f.id)} />
          </StaffActions>
        </StaffRow>
      )} />
      {!forms.loading && !forms.error && !forms.data?.length ? <AppText color={T.text2} style={{ fontSize: 12.5 }}>يفعّل مدير المدرسة النماذج ويحدد من يستطيع استخدامها.</AppText> : null}
    </View>
  );
}

/* ---------- النماذج ---------- */
function FormsTab({ school, canWrite }: { school: string; canWrite: boolean }) {
  const list = useLoad(() => fetchForms(school), [school]);
  const [editing, setEditing] = useState<AdmForm | null>(null);
  const { busy, run, node } = useRunner();
  if (editing) return <FormEditor school={school} form={editing} onClose={() => { setEditing(null); list.reload(); }} />;
  return (
    <View style={{ gap: 12 }}>
      {node}
      {canWrite ? <Button title="نموذج جديد" onPress={() => setEditing({} as AdmForm)} /> : null}
      <StaffList loading={list.loading} error={list.error} rows={list.data} emptyTitle="لا توجد نماذج" onRetry={list.reload} render={(f) => (
        <StaffRow key={f.id} icon={FileText} tone={f.status === "active" ? "mint" : "muted"} title={`${f.name} · إصدار ${f.version}`}
          lines={[(f.audience ?? []).map((a) => STAFF_ROLES[a] ?? a).join("، ")]}
          chips={[{ label: FORM_STATUS[f.status] ?? f.status, tone: f.status === "active" ? "mint" : "muted" }]}>
          {canWrite ? (
            <StaffActions>
              <Button title={f.status === "draft" ? "تعديل" : "إصدار جديد"} variant="secondary" onPress={() => setEditing(f)} />
              {f.status !== "active" ? <Button title="تفعيل" variant="secondary" disabled={busy} onPress={() => void run(() => setFormStatus(f.id, "active"), "فُعّل النموذج", list.reload)} /> : null}
              {f.status === "active" ? <Button title="أرشفة" variant="secondary" disabled={busy} onPress={() => void run(() => setFormStatus(f.id, "archived"), "أُرشف النموذج", list.reload)} /> : null}
            </StaffActions>
          ) : null}
        </StaffRow>
      )} />
      {!list.loading && !list.data?.length && !list.error ? <AppText color={T.text2} style={{ fontSize: 12.5 }}>أنشئ نموذجًا وحدد حقوله ومن يستقبله.</AppText> : null}
    </View>
  );
}

/* ---------- محرر النموذج ---------- */
function FormEditor({ school, form, onClose }: { school: string; form: AdmForm; onClose: () => void }) {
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
    if (await run(() => saveForm(form.id ?? null, school, d), form.id && form.status !== "draft" ? "أُنشئ إصدار جديد كمسودة" : "حُفظ النموذج")) onClose();
  };
  const editOptions = async (i: number) => {
    const v = await ask.askText({ title: "خيارات الحقل", label: "الخيارات مفصولة بفاصلة", message: "مثال: خيار أول، خيار ثانٍ" });
    if (v !== null) setField(i, { options: v.split(/[,،]/).map((x) => x.trim()).filter(Boolean) });
  };
  return (
    <View style={st.panel}>
      {node}
      {form.id && form.status !== "draft" ? <Notice tone="info">النموذج مفعل؛ الحفظ ينشئ إصدارًا جديدًا ولا يغيّر الطلبات السابقة.</Notice> : null}
      <TextField label="اسم النموذج" value={d.name} onChangeText={(v) => setD({ ...d, name: v })} />
      <PeoplePick purpose="admin_form_handler" school={school} label="المسؤول عن الاستقبال" single value={d.handler_user ? [d.handler_user] : []} onChange={(ids) => setD({ ...d, handler_user: ids[0] ?? "" })} />
      <TextField label="الوصف" value={d.description} onChangeText={(v) => setD({ ...d, description: v })} multiline />
      <AppText variant="label" color={T.ink}>من يستطيع التقديم</AppText>
      <View style={st.checkWrap}>
        {Object.entries(STAFF_ROLES).map(([k, v]) => (
          <CheckRow key={k} small label={v} on={d.audience.includes(k)} onToggle={() => setD({ ...d, audience: toggle(d.audience, k) })} />
        ))}
      </View>
      <CheckRow label="السماح بإرفاق ملفات مع الطلب" on={d.allow_files} onToggle={() => setD({ ...d, allow_files: !d.allow_files })} />
      <SSection title="الحقول" />
      {d.fields.map((f, i) => (
        <View key={i} style={st.fieldCard}>
          <TextField label={`اسم الحقل ${i + 1}`} value={f.label} onChangeText={(v) => setField(i, { label: v })} />
          <SelectField label="نوع الحقل" value={f.type} onChange={(v) => setField(i, { type: v })} options={Object.entries(FIELD_TYPES).map(([k, v]) => ({ value: k, label: v }))} />
          {f.type === "choice" ? (
            <Pressable accessibilityRole="button" onPress={() => void editOptions(i)} style={st.optBtn}>
              <AppText weight="semibold" color="#0F5145" style={{ fontSize: 12.5 }}>{f.options.length ? `الخيارات: ${f.options.join("، ")}` : "تحديد الخيارات"}</AppText>
            </Pressable>
          ) : null}
          <View style={st.fieldFoot}>
            <CheckRow small label="إلزامي" on={f.required} onToggle={() => setField(i, { required: !f.required })} />
            <Button title="حذف" variant="ghost" onPress={() => setD({ ...d, fields: d.fields.filter((_, j) => j !== i) })} />
          </View>
        </View>
      ))}
      <Button title="إضافة حقل" variant="secondary" onPress={() => setD({ ...d, fields: [...d.fields, { label: "", type: "text", required: false, options: [] }] })} />
      <StaffActions>
        <Button title="حفظ" disabled={busy} onPress={() => void save()} />
        <Button title="إلغاء" variant="secondary" onPress={onClose} />
      </StaffActions>
    </View>
  );
}

const st = StyleSheet.create({
  grid: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  tile: { width: "31%", flexGrow: 1, backgroundColor: "#FFFFFF", borderRadius: 16, paddingVertical: 10, alignItems: "center", gap: 2, borderWidth: 1, borderColor: "#D6ECE3" },
  panel: { backgroundColor: "#FFFFFF", borderRadius: 16, padding: 12, gap: 10, borderWidth: 1, borderColor: "#E3EFE9" },
  check: { flexDirection: "row", alignItems: "center", gap: 8, minHeight: 36 },
  checkSm: { minHeight: 30 },
  box: { width: 20, height: 20, borderRadius: 6, borderWidth: 1.5, borderColor: "#9DBBB1", alignItems: "center", justifyContent: "center", backgroundColor: "#FFFFFF" },
  boxOn: { backgroundColor: "#0F5145", borderColor: "#0F5145" },
  checkWrap: { flexDirection: "row", flexWrap: "wrap", gap: 4, rowGap: 0 },
  fieldCard: { borderWidth: 1, borderColor: "#E3EFE9", borderRadius: 14, padding: 10, gap: 8 },
  fieldFoot: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  optBtn: { minHeight: 36, justifyContent: "center", backgroundColor: "#EAF6F1", borderRadius: 10, paddingHorizontal: 10 },
});
