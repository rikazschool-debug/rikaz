/**
 * العقود (HR).
 * مصدر الويب: hr_.contracts.tsx + components/hr/contracts-shared.ts + version-card.tsx
 * مفاتيح الصلاحية: hr_contracts.view | draft | approve | comp_view | comp_edit | export (+ templates_admin) من hr_contract_caps.
 */
import React, { useEffect, useState } from "react";
import { FileText } from "../../../lib/icons";
import { SChips, SSearch, SSection, SSubPage } from "../../../components/student/SKit";
import { TextField } from "../../../components/ui";
import { DateField } from "../../../components/DateField";
import { StaffActions, StaffBtn as Button, StaffList, StaffRow, useRunner, useStaffAsk, type StaffTone } from "../../../components/staff/StaffKit";
import { DataState } from "../../../components/StudentKit";
import { useAuth } from "../../../hooks/useAuth";
import { useLoad } from "../../../hooks/useLoad";
import { hrCan } from "../../../lib/staffCaps.hr-a";
import { contractApprover, contractCaps, contractEnd, contractGet, contractIssue, contractList, contractPaperAck, contractSave, contractTemplateSave, contractTemplates, contractWithdraw, hrEmployees, hrSettings, hrSettingsAlerts, hrSettingsSave, type CCaps, type CDetail, type CompLine, type CRow, type CVersion } from "../../../api/staff-hr-a";
import { EventLog, FormCard, HrGate, Hint, Line, PickField, SaveCancel, Tiles, Toggle, ViewOnly, ltr, ridayh, stamp, ShareText } from "./kit";

export const C_STATUS: Record<string, string> = { draft: "مسودة", pending: "بانتظار إقرار الموظف", active: "ساري", terminated: "منتهٍ بالإنهاء", cancelled: "ملغى" };
const V_STATUS: Record<string, string> = { draft: "مسودة", issued: "صادر بانتظار الإقرار", accepted: "مقبول (ساري)", superseded: "سابق (استُبدل)", rejected: "مرفوض", withdrawn: "مسحوب" };
const KIND: Record<string, string> = { fixed: "محدد المدة", open: "غير محدد المدة", part_time: "دوام جزئي", temporary: "مؤقت" };
const COMP_KIND: Record<string, string> = { basic: "أساسي", allowance: "بدل", benefit: "استحقاق تعاقدي" };
const PERIOD: Record<string, string> = { monthly: "شهري", annual: "سنوي", one_time: "مرة واحدة" };
const EVENT: Record<string, string> = { create: "إنشاء", renewal: "إنشاء تجديد", edit_draft: "تعديل مسودة", redraft: "مسودة جديدة بعد رفض/سحب", amend_draft: "مسودة تعديل", issue: "اعتماد وإصدار", withdraw: "سحب إصدار", "ack:accept": "قبول الموظف", "ack:reject": "رفض الموظف", "ack:accept:paper": "إقرار ورقي بالقبول", "ack:reject:paper": "إقرار ورقي بالرفض", cancel: "إلغاء", terminate: "إنهاء" };
const money = (l: { amount: string | number; currency: string }) => `${Number(l.amount).toLocaleString("ar-SA-u-nu-latn", { maximumFractionDigits: 2 })} ${l.currency}`;
const opts = (m: Record<string, string>, all?: string) => [...(all ? [{ value: "", label: all }] : []), ...Object.entries(m).map(([value, label]) => ({ value, label }))];

type Mode = { t: "list" } | { t: "tpl" } | { t: "new" } | { t: "renew"; id: string } | { t: "edit"; id: string } | { t: "one"; id: string };

export const StaffHrContracts: React.FC<{ onBack: () => void }> = ({ onBack }) => {
  const { active, perms } = useAuth();
  const org = active?.orgId ?? "";
  const caps = useLoad(() => contractCaps(org), [org]);
  const [mode, setMode] = useState<Mode>({ t: "list" });
  const k = caps.data;
  const can = (a: keyof CCaps["caps"]) => hrCan(k?.caps[a], perms, "hr_contracts", a);
  const kk: CCaps | null = k ? { ...k, caps: Object.fromEntries(Object.keys(k.caps).map((a) => [a, can(a as keyof CCaps["caps"])])) as CCaps["caps"] } : null;
  const title = mode.t === "tpl" ? "قوالب نصوص العقود" : mode.t === "new" ? "عقد جديد" : mode.t === "renew" ? "تجديد العقد" : mode.t === "edit" ? "تعديل العقد" : mode.t === "one" ? "تفاصيل العقد" : "العقود";
  const home = () => setMode({ t: "list" });
  return (
    <SSubPage title={title} subtitle={mode.t === "list" ? "أي تعديل أو تجديد ينشئ إصدارًا جديدًا يقرّه الموظف" : undefined} onBack={mode.t === "list" ? onBack : home} refreshing={caps.loading} onRefresh={caps.reload}>
      <HrGate loading={caps.loading && !k} missing={!caps.loading && !k} error={caps.error} onRetry={caps.reload} locked={!!k && !k.enabled} forbidden={!!kk && !!k?.enabled && !kk.caps.view}>
        {kk ? (
          mode.t === "tpl" ? <Templates org={org} admin={kk.templates_admin} /> :
          mode.t === "new" ? <ContractForm org={org} k={kk} onDone={(id) => setMode({ t: "one", id })} onClose={home} /> :
          mode.t === "renew" ? <ContractForm org={org} k={kk} renewOf={mode.id} onDone={(id) => setMode({ t: "one", id })} onClose={() => setMode({ t: "one", id: mode.id })} /> :
          mode.t === "edit" ? <EditLoader org={org} k={kk} id={mode.id} onClose={() => setMode({ t: "one", id: mode.id })} /> :
          mode.t === "one" ? <Detail id={mode.id} onEdit={() => setMode({ t: "edit", id: mode.id })} onRenew={() => setMode({ t: "renew", id: mode.id })} onOpen={(id) => setMode({ t: "one", id })} /> :
          <Workspace org={org} k={kk} onOpen={(id) => setMode({ t: "one", id })} onNew={() => setMode({ t: "new" })} onTpl={() => setMode({ t: "tpl" })} />
        ) : null}
      </HrGate>
    </SSubPage>
  );
};

function statusChips(r: CRow): { label: string; tone?: StaffTone }[] {
  const c: { label: string; tone?: StaffTone }[] = [{ label: r.expired ? (r.renewed ? "انتهت مدته — مُجدَّد" : "منتهي المدة دون تجديد") : C_STATUS[r.status] ?? r.status, tone: r.status === "active" && !r.expired ? "mint" : r.status === "pending" || (r.expired && !r.renewed) ? "amber" : "muted" }];
  if (r.renewed && !r.expired) c.push({ label: "له تجديد مقبول متصل", tone: "mint" });
  if (r.renewal_gap != null) c.push({ label: `تجديد مقبول بفجوة ${r.renewal_gap} يومًا`, tone: "amber" });
  if (r.renewal_pending && !r.renewed) c.push({ label: "تجديد قيد الإعداد/الإقرار", tone: "blue" });
  if (r.status === "active" && !r.expired && r.days_left !== null && r.days_left <= 60) c.push({ label: `ينتهي بعد ${r.days_left} يومًا`, tone: "amber" });
  if (r.in_force !== null && r.pending_version) c.push({ label: "تعديل بانتظار الإقرار", tone: "blue" });
  if (r.draft_version && r.in_force !== null) c.push({ label: "مسودة تعديل", tone: "blue" });
  return c;
}

function Workspace({ org, k, onOpen, onNew, onTpl }: { org: string; k: CCaps; onOpen: (id: string) => void; onNew: () => void; onTpl: () => void }) {
  const [f, setF] = useState({ q: "", school: "", status: "", kind: "", expiring: "" });
  const [qd, setQd] = useState("");
  useEffect(() => { const t = setTimeout(() => setQd(f.q.trim()), 350); return () => clearTimeout(t); }, [f.q]);
  const set = (key: keyof typeof f, v: string) => setF((x) => ({ ...x, [key]: v }));
  const all = useLoad(() => contractList(org, {}), [org]);
  const list = useLoad(() => contractList(org, { ...f, q: qd }), [org, qd, f.school, f.status, f.kind, f.expiring]);
  const rows = list.data ?? [];
  const a = all.data ?? [];
  const live = (r: CRow) => r.status === "active" && !r.expired;
  const kpi = [
    { key: "active", label: "سارية", n: a.filter(live).length, pick: { status: "active", expiring: "" } },
    { key: "e30", label: "تنتهي خلال 30 يومًا", n: a.filter((r) => live(r) && r.days_left !== null && r.days_left <= 30).length, pick: { status: "", expiring: "30" }, warn: true },
    { key: "e60", label: "تنتهي خلال 60 يومًا", n: a.filter((r) => live(r) && r.days_left !== null && r.days_left <= 60).length, pick: { status: "", expiring: "60" } },
    { key: "exp", label: "انتهت مدتها ولم تُجدَّد أو تُنهَ", n: a.filter((r) => r.expired && !r.renewed).length, pick: { status: "active", expiring: "" }, warn: true },
    { key: "pending", label: "بانتظار إقرار الموظف", n: a.filter((r) => r.status === "pending" || (r.in_force !== null && r.pending_version)).length, pick: { status: "pending", expiring: "" } },
    { key: "draft", label: "مسودات", n: a.filter((r) => r.status === "draft" || r.draft_version).length, pick: { status: "draft", expiring: "" } },
  ];
  const showPay = rows.some((r) => r.basic);
  return (
    <>
      {!k.caps.draft && !k.templates_admin ? <ViewOnly /> : null}
      <StaffActions>
        {(k.templates_admin || k.caps.draft) ? <Button title="القوالب" variant="secondary" onPress={onTpl} /> : null}
        {k.caps.draft ? <Button title="عقد جديد" onPress={onNew} /> : null}
      </StaffActions>
      {a.length ? (
        <>
          <AlertSettings org={org} />
          <Tiles items={kpi} onPick={(key) => setF((x) => ({ ...x, ...kpi.find((z) => z.key === key)!.pick }))} />
        </>
      ) : null}
      <SSearch value={f.q} onChange={(v) => set("q", v)} placeholder="بحث بالاسم أو الرقم الوظيفي أو رقم العقد" label="بحث في العقود" />
      <PickField label="المدرسة" value={f.school} onChange={(v) => set("school", v)} options={[{ value: "", label: "كل المدارس" }, ...k.schools.map((s) => ({ value: s.id, label: s.name }))]} />
      <SChips label="الحالة" value={f.status} onChange={(v) => set("status", v)} items={[{ key: "", label: "كل الحالات" }, ...Object.entries(C_STATUS).map(([key, label]) => ({ key, label }))]} />
      <SChips label="النوع" value={f.kind} onChange={(v) => set("kind", v)} items={[{ key: "", label: "كل الأنواع" }, ...Object.entries(KIND).map(([key, label]) => ({ key, label }))]} />
      <SChips label="قرب الانتهاء" value={f.expiring} onChange={(v) => set("expiring", v)} items={[{ key: "", label: "كل التواريخ" }, { key: "30", label: "خلال 30 يومًا" }, { key: "60", label: "خلال 60 يومًا" }, { key: "90", label: "خلال 90 يومًا" }]} />
      {k.caps.export ? <ShareText title="العقود" header={["رقم العقد", "الموظف", "المدرسة", "الحالة", "من", "إلى"]} rows={rows.map((r) => [r.contract_no, r.employee, r.school, C_STATUS[r.status] ?? r.status, r.start_date, r.end_date])} /> : null}
      <StaffList loading={list.loading} error={list.error} rows={rows} emptyTitle="لا توجد عقود مطابقة" onRetry={list.reload} render={(r) => (
        <StaffRow key={r.id} icon={FileText} tone={r.status === "active" && !r.expired ? "mint" : r.status === "pending" ? "amber" : "muted"} title={r.employee} onPress={() => onOpen(r.id)} chips={statusChips(r)}
          lines={[`${r.school} · ${KIND[r.kind] ?? r.kind} · ${ltr(r.contract_no)}`, `${ltr(r.start_date)} ← ${r.end_date ? ltr(r.end_date) : "غير محددة"}`, showPay && r.basic ? `الأساسي ${money(r.basic)} ${PERIOD[r.basic.period] ?? ""}` : null]} />
      )} />
    </>
  );
}

function AlertSettings({ org }: { org: string }) {
  const q = useLoad(() => hrSettings(org), [org]);
  const ask = useStaffAsk();
  const { busy, run, node } = useRunner();
  const [edit, setEdit] = useState<{ days: string; emp: boolean } | null>(null);
  const [log, setLog] = useState(false);
  const s = q.data;
  if (!s) return null;
  const days = s.contract_alert_days.join("، ");
  const decide = async () => {
    if (s.active) { const r = await ask.askText({ title: "سبب إيقاف تنبيهات انتهاء العقود", label: "السبب", confirm: "إيقاف" }); if (r) await run(() => hrSettingsAlerts(org, false, r), "سُجّل القرار", q.reload); }
    else if (await ask.confirm(`تفعيل تنبيهات انتهاء العقود بالمواعيد ${days} يومًا؟`)) await run(() => hrSettingsAlerts(org, true, null), "سُجّل القرار", q.reload);
  };
  const save = () => {
    if (!edit) return;
    const d = edit.days.split(/[,،\s]+/).filter(Boolean).map(Number);
    if (d.some((x) => !Number.isInteger(x))) return void run(() => Promise.reject(new Error("أدخل أرقامًا صحيحة")), "");
    void run(() => hrSettingsSave(org, d, edit.emp), "حُفظت إعدادات التنبيه", () => { setEdit(null); q.reload(); });
  };
  return (
    <FormCard title={s.active ? "التنبيهات مفعّلة" : "التنبيهات غير مفعّلة — لا يُرسل شيء"}>
      {node}{ask.node}
      {s.decided_at ? <Hint>{s.source === "migrated" ? "تفعيل موروث من الترحيل (لم يقرره المالك صراحة بعد): " : "قرار صريح: "}{s.decided_by ?? "—"} · {ltr(stamp(s.decided_at))}{s.decision_reason ? ` · ${s.decision_reason}` : ""}</Hint> : null}
      {s.auto_runs?.length ? <Hint>آخر تشغيل تلقائي: {s.auto_runs.map((r) => `${r.job.includes("doc") ? "المستندات" : "العقود"} ${ridayh(r.at)} — ${r.status === "succeeded" ? "نجح" : "فشل"}`).join(" · ")}</Hint> : null}
      {edit ? (
        <>
          <TextField label="أيام التنبيه قبل الانتهاء (مفصولة بفاصلة، من 1 إلى 365)" value={edit.days} onChangeText={(x) => setEdit({ ...edit, days: x })} ltr />
          <Toggle label="تنبيه الموظف نفسه بانتهاء عقده" value={edit.emp} onChange={(v) => setEdit({ ...edit, emp: v })} />
          <StaffActions><SaveCancel onSave={save} onCancel={() => setEdit(null)} busy={busy} /></StaffActions>
        </>
      ) : (
        <>
          <Hint>تنبيه انتهاء العقود: قبل الانتهاء بـ {days} يومًا، ثم عند الانتهاء دون تجديد ساري. يصل لمعدّي العقود ومعتمديها في المدرسة والمالك{s.notify_employee ? "، وللموظف نفسه" : "، ولا يصل للموظف"}. لا يتضمن التنبيه أي مبالغ.</Hint>
          {!s.reviewed ? <Hint tone="warn">هذه مواعيد مقترحة فقط وليست سياسة معتمدة. راجعها واحفظها أولًا، ثم فعّل التنبيهات بقرار مستقل.</Hint> : <Hint>آخر تعديل: {s.updated_by ?? "—"} · {ltr(stamp(s.updated_at))}</Hint>}
          <Hint>موعد تشغيل الفحص التقني: {ltr(s.job_time)} — منفصل عن مهلات التنبيه.</Hint>
          {log ? s.history.map((h, i) => <Hint key={i}>{ltr(stamp(h.at))} · {h.by ?? "—"} · {h.action === "contract_alerts_on" ? "تفعيل" : h.action === "contract_alerts_off" ? "إيقاف" : "تعديل المواعيد"}{h.reason ? ` — ${h.reason}` : ""}</Hint>) : null}
          <StaffActions>
            {s.can_edit ? <Button title={s.active ? "إيقاف التنبيهات" : "تفعيل التنبيهات"} variant={s.active ? "secondary" : "primary"} disabled={busy || (!s.active && !s.reviewed)} onPress={decide} /> : null}
            {s.can_edit ? <Button title={s.reviewed ? "تعديل" : "مراجعة واعتماد المواعيد"} variant="secondary" onPress={() => setEdit({ days: s.contract_alert_days.join(", "), emp: s.notify_employee })} /> : null}
            {s.history.length ? <Button title={log ? "إخفاء سجل القرارات" : "سجل القرارات"} variant="ghost" onPress={() => setLog(!log)} /> : null}
          </StaffActions>
        </>
      )}
    </FormCard>
  );
}

function VersionCard({ v, current }: { v: CVersion; current: boolean }) {
  const x = v.data;
  return (
    <FormCard title={`الإصدار ${v.version}${current ? " (الساري)" : ""} — ${V_STATUS[v.status] ?? v.status}`}>
      <Line k="يسري من" v={ltr(v.effective_from)} />
      <Line k="النوع" v={KIND[x.kind]} />
      <Line k="الوظيفة" v={x.job_title} />
      <Line k="البداية" v={ltr(x.start_date)} />
      <Line k="النهاية" v={x.end_date ? ltr(x.end_date) : "غير محددة"} />
      <Line k="فترة التجربة" v={x.probation_days ? `${x.probation_days} يومًا` : null} />
      <Line k="القالب" v={x.template_name ? `${x.template_name} (نسخة ${x.template_version})` : null} />
      {x.probation_terms ? <Line k="شروط التجربة" v={x.probation_terms} /> : null}
      {x.terms ? <Line k="شروط العمل" v={x.terms} /> : null}
      {x.body ? <Line k="نص العقد" v={x.body} /> : null}
      {v.comp_hidden ? <Hint>بنود التعويض مخفية (تحتاج صلاحية عرض التعويض).</Hint> : !(x.comp ?? []).length ? <Hint>لا توجد بنود تعويض.</Hint> : (x.comp ?? []).map((l, i) => <Line key={i} k={`${COMP_KIND[l.kind]} · ${PERIOD[l.period]}`} v={`${l.label}: ${ltr(money(l))}`} />)}
      <Hint>{[v.created_by && `أعدّه: ${v.created_by}`, v.issued_by && `اعتمده: ${v.issued_by}`, v.ack_at && `${v.status === "rejected" ? "رُفض" : "أُقر"} ${v.ack_source === "paper" ? "ورقيًا عبر " + (v.ack_by ?? "") : "من الموظف"}`, v.reason && `سبب التعديل: ${v.reason}`, v.ack_reason && `ملاحظة الإقرار: ${v.ack_reason}`].filter(Boolean).join(" · ")}</Hint>
      <Hint>الإقرار هنا إقرار داخلي في ركاز، وليس توقيعًا إلكترونيًا موثقًا من جهة خارجية.</Hint>
    </FormCard>
  );
}

function Detail({ id, onEdit, onRenew, onOpen }: { id: string; onEdit: () => void; onRenew: () => void; onOpen: (id: string) => void }) {
  const d = useLoad(() => contractGet(id), [id]);
  const ap = useLoad(() => contractApprover(id).catch(() => null), [id]);
  const ask = useStaffAsk();
  const { busy, run, node } = useRunner();
  const [endDate, setEndDate] = useState<string | null>(null);
  if (d.loading && !d.data) return <DataState loading />;
  if (d.error || !d.data) return <DataState error onRetry={d.reload} />;
  const { contract: c, versions: vs } = d.data;
  const can = d.data.can ?? { draft: false, approve: false, comp_view: false, comp_edit: false };
  const draft = vs.find((v) => v.status === "draft");
  const issued = vs.find((v) => v.status === "issued");
  const go = (fn: () => Promise<unknown>) => run(fn, "تم", d.reload);
  const issue = async (v: CVersion) => {
    const pay = v.comp_hidden ? "" : `\nالتعويض: ${(v.data.comp ?? []).map((l) => `${l.label} ${money(l)} ${PERIOD[l.period]}`).join("، ") || "بلا بنود"}`;
    const msg = `اعتماد وإصدار الإصدار ${v.version} من العقد ${c.contract_no} للموظف ${c.employee}؟\nالنوع: ${KIND[v.data.kind]} · من ${v.data.start_date} إلى ${v.data.end_date ?? "غير محددة"}${v.version > 1 ? ` · يسري التعديل من ${v.effective_from}` : ""}${pay}\nبعد الإصدار لا يُعدَّل هذا الإصدار، ويُرسل للموظف لإقراره.`;
    if (await ask.confirm("اعتماد وإصدار", msg, "اعتماد وإصدار")) await go(() => contractIssue(id, v.version));
  };
  const withdraw = async (v: CVersion) => { const r = await ask.askText({ title: `سبب سحب الإصدار ${v.version}`, label: "السبب", confirm: "سحب" }); if (r) await go(() => contractWithdraw(id, v.version, r)); };
  const paper = async (v: CVersion, decision: "accept" | "reject") => {
    const r = await ask.askText({ title: decision === "accept" ? "مرجع الإقرار الورقي بالقبول (رقم النسخة الموقعة ومكان حفظها)" : "سبب الرفض ومرجعه", label: "المرجع", confirm: "تسجيل" });
    if (r) await go(() => contractPaperAck(id, v.version, decision, r));
  };
  const end = async (action: "cancel" | "terminate", date: string | null) => {
    const r = await ask.askText({ title: action === "cancel" ? "سبب إلغاء العقد (لا يُحذف، يبقى في السجل)" : "سبب إنهاء العقد", label: "السبب", confirm: action === "cancel" ? "إلغاء العقد" : "إنهاء العقد" });
    if (r) { setEndDate(null); await go(() => contractEnd(id, action, date, r)); }
  };
  return (
    <>
      {node}{ask.node}
      <StaffRow icon={FileText} tone="mint" title={`العقد ${ltr(c.contract_no)} — ${c.employee ?? ""}`} chips={[{ label: C_STATUS[c.status] ?? c.status }]}
        lines={[`${ltr(c.employee_no)} · ${c.school}${c.in_force ? ` · الإصدار الساري ${c.in_force}` : ""}${c.parent_no ? ` · تجديد للعقد ${ltr(c.parent_no)}` : ""}${c.has_login === false ? " · الموظف بلا حساب دخول" : ""}`, c.ended_on ? `${c.status === "cancelled" ? "أُلغي" : "أُنهي"} في ${ltr(c.ended_on)} — ${c.end_reason ?? ""}` : null]} />
      {endDate !== null ? (
        <FormCard title="إنهاء العقد" actions={<SaveCancel onSave={() => end("terminate", endDate)} onCancel={() => setEndDate(null)} saveLabel="متابعة" disabled={!endDate} />}>
          <DateField label="تاريخ الإنهاء" value={endDate} onChange={setEndDate} />
        </FormCard>
      ) : (
        <StaffActions>
          {can.draft && !["terminated", "cancelled"].includes(c.status) && !issued ? <Button title={draft ? "تعديل المسودة" : c.in_force ? "تعديل العقد (إصدار جديد)" : "مسودة جديدة"} variant="secondary" disabled={busy} onPress={onEdit} /> : null}
          {can.approve && draft && !ap.data?.me_blocked ? <Button title={`مراجعة واعتماد الإصدار ${draft.version}`} disabled={busy} onPress={() => issue(draft)} /> : null}
          {can.approve && draft ? <Button title="تجاهل المسودة" variant="ghost" disabled={busy} onPress={() => withdraw(draft)} /> : null}
          {can.approve && issued ? <Button title={`سحب الإصدار ${issued.version}`} variant="secondary" disabled={busy} onPress={() => withdraw(issued)} /> : null}
          {can.approve && issued && c.has_login === false ? <><Button title="تسجيل قبول ورقي" disabled={busy} onPress={() => paper(issued, "accept")} /><Button title="تسجيل رفض ورقي" variant="secondary" disabled={busy} onPress={() => paper(issued, "reject")} /></> : null}
          {can.draft && c.status === "active" ? <Button title="تجديد" variant="secondary" disabled={busy} onPress={onRenew} /> : null}
          {can.approve && c.in_force === null && c.status !== "cancelled" ? <Button title="إلغاء العقد" variant="ghost" disabled={busy} onPress={() => end("cancel", null)} /> : null}
          {can.approve && c.status === "active" ? <Button title="إنهاء العقد" variant="ghost" disabled={busy} onPress={() => setEndDate("")} /> : null}
        </StaffActions>
      )}
      {draft && ap.data?.draft && ap.data.other_approver === false ? <Hint tone="warn">المسودة تنتظر تعيين معتمد: لا يوجد من يملك صلاحية الاعتماد غير معدّ المسودة أو الموظف نفسه. امنح صلاحية «مراجعة العقود واعتماد إصدارها» لشخص آخر من الصلاحيات.</Hint> : null}
      {draft && ap.data?.me_blocked && ap.data.other_approver ? <Hint>أنت أعددت هذه المسودة أو عدّلتها، فيعتمدها شخص آخر.</Hint> : null}
      {issued && c.has_login ? <Hint tone="warn">الإصدار {issued.version} بانتظار قبول الموظف أو رفضه من «ملفي الوظيفي».</Hint> : null}
      <SSection title="الإصدارات" />
      {!can.comp_view ? <Hint>المبالغ مخفية لأن عرض التعويض صلاحية مستقلة.</Hint> : null}
      {vs.map((v) => <VersionCard key={v.id} v={v} current={v.version === c.in_force} />)}
      {d.data.renewals?.length ? <StaffActions>{d.data.renewals.map((r) => <Button key={r.id} title={`تجديد ${r.contract_no} (${C_STATUS[r.status]})`} variant="ghost" onPress={() => onOpen(r.id)} />)}</StaffActions> : null}
      <EventLog rows={(d.data.events ?? []).map((e) => ({ at: e.at, label: EVENT[e.action] ?? e.action, by: e.by, reason: e.reason }))} />
    </>
  );
}

type Form = { employee_id: string; school_id: string; kind: string; job_title: string; start_date: string; end_date: string; probation_days: string; probation_terms: string; terms: string; notes: string; template_id: string; effective_from: string; comp: CompLine[]; reason: string; updated_at?: string; parent_id?: string };
const BLANK: Form = { employee_id: "", school_id: "", kind: "fixed", job_title: "", start_date: "", end_date: "", probation_days: "", probation_terms: "", terms: "", notes: "", template_id: "", effective_from: "", comp: [], reason: "" };

function EditLoader({ org, k, id, onClose }: { org: string; k: CCaps; id: string; onClose: () => void }) {
  const d = useLoad(() => contractGet(id), [id]);
  if (d.loading && !d.data) return <DataState loading />;
  if (d.error || !d.data) return <DataState error onRetry={d.reload} />;
  const c = d.data.contract, vs = d.data.versions;
  const base = vs.find((v) => v.status === "draft") ?? vs.find((v) => v.version === c.in_force) ?? vs[0]!;
  const x = base.data;
  const init: Form = { ...BLANK, employee_id: c.employee_id!, school_id: c.school_id!, kind: x.kind, job_title: x.job_title ?? "", start_date: x.start_date, end_date: x.end_date ?? "", probation_days: x.probation_days?.toString() ?? "", probation_terms: x.probation_terms ?? "", terms: x.terms ?? "", notes: x.notes ?? "", template_id: x.template_id ?? "", comp: x.comp ?? [], effective_from: base.status === "draft" ? base.effective_from : "", ...(base.status === "draft" ? { updated_at: base.updated_at } : {}) };
  return <ContractForm org={org} k={k} editId={id} amend={c.in_force !== null} compHidden={base.comp_hidden} init={init} employeeLabel={`${c.employee} — ${c.school}`} onClose={onClose} onDone={onClose} />;
}

function ContractForm({ org, k, renewOf, editId, amend, compHidden, init, employeeLabel, onClose, onDone }: { org: string; k: CCaps; renewOf?: string; editId?: string; amend?: boolean; compHidden?: boolean; init?: Form; employeeLabel?: string; onClose: () => void; onDone: (id: string) => void }) {
  const renew = useLoad(() => (renewOf ? contractGet(renewOf) : Promise.resolve(null)), [renewOf]);
  const emps = useLoad(() => (editId ? Promise.resolve([]) : hrEmployees(org, null, null, "active")), [org, editId]);
  const tpls = useLoad(() => contractTemplates(org), [org]);
  const [f, setF] = useState<Form>(init ?? BLANK);
  const [seeded, setSeeded] = useState(false);
  const { busy, run, node } = useRunner();
  useEffect(() => {
    if (renewOf && renew.data && !seeded) {
      const c = renew.data.contract, cur = renew.data.versions.find((v) => v.version === c.in_force) ?? renew.data.versions[0]!;
      const next = c.end_date ? new Date(new Date(c.end_date).getTime() + 86400000).toISOString().slice(0, 10) : "";
      setF({ ...BLANK, employee_id: c.employee_id!, school_id: c.school_id!, kind: cur.data.kind, job_title: cur.data.job_title ?? "", start_date: next, terms: cur.data.terms ?? "", template_id: cur.data.template_id ?? "", comp: cur.data.comp ?? [], parent_id: c.id });
      setSeeded(true);
    }
  }, [renewOf, renew.data, seeded]);
  const set = <K extends keyof Form>(key: K, v: Form[K]) => setF((x) => ({ ...x, [key]: v }));
  const emp = emps.data?.find((e) => e.id === f.employee_id);
  const empSchools = (emp?.assignments ?? []).filter((a) => k.schools.some((s) => s.id === a.school_id && s.draft));
  const compEdit = k.caps.comp_edit && !compHidden;
  const fixed = f.kind === "fixed" || f.kind === "temporary";
  const line = (i: number, patch: Partial<CompLine>) => set("comp", f.comp.map((l, j) => (j === i ? { ...l, ...patch } : l)));
  const ready = !!f.employee_id && !!f.school_id && !!f.start_date && (!fixed || !!f.end_date) && (!amend || !!f.effective_from) && (!amend || !!f.updated_at || !!f.reason.trim());
  const save = async () => {
    const p: Record<string, unknown> = { ...f };
    delete p["reason"];
    if (!compEdit) delete p["comp"];
    let id = "";
    const ok = await run(async () => { id = await contractSave(org, editId ?? null, p, f.reason || null); }, editId ? "حُفظت المسودة" : "أُنشئت مسودة العقد");
    if (ok) onDone(id || editId || "");
  };
  return (
    <>
      {node}
      {amend ? <Hint>الإصدار الساري يبقى كما هو حتى يُعتمد هذا التعديل ويقرّه الموظف. حدّد تاريخ سريان التعديل وسببه.</Hint> : null}
      <FormCard title={editId ? (amend ? "تعديل عقد ساري — إصدار جديد" : "تعديل مسودة العقد") : renewOf ? "تجديد العقد" : "عقد جديد"} actions={<SaveCancel onSave={save} onCancel={onClose} busy={busy} saveLabel={busy ? "جارٍ الحفظ…" : "حفظ المسودة"} disabled={!ready} />}>
        {editId || renewOf ? <Line k="الموظف" v={employeeLabel ?? renew.data?.contract.employee} /> : (
          <>
            {emps.error ? <Hint tone="danger">تعذّر تحميل الموظفين — اختيار الموظف يحتاج صلاحية عرض ملفات الموظفين.</Hint> : (
              <PickField label="الموظف" value={f.employee_id} placeholder="اختر…" options={(emps.data ?? []).map((e) => ({ value: e.id, label: `${e.full_name} — ${e.employee_no}` }))} onChange={(v) => {
                const em = emps.data?.find((x) => x.id === v);
                const a = (em?.assignments ?? []).find((x) => k.schools.some((s) => s.id === x.school_id && s.draft));
                setF((x) => ({ ...x, employee_id: v, school_id: a?.school_id ?? "", job_title: x.job_title || a?.job_title || em?.job_title || "" }));
              }} />
            )}
            <PickField label="مكان العمل" value={f.school_id} placeholder="اختر…" options={empSchools.map((a) => ({ value: a.school_id, label: a.school }))} onChange={(v) => set("school_id", v)} />
            {emp && !empSchools.length ? <Hint tone="danger">لا يوجد للموظف تعيين حالي في مدرسة يحق لك إعداد عقودها.</Hint> : null}
          </>
        )}
        <PickField label="نوع العقد" value={f.kind} options={opts(KIND)} onChange={(v) => set("kind", v)} />
        <TextField label="الوظيفة" value={f.job_title} onChangeText={(v) => set("job_title", v)} />
        <DateField label="تاريخ البداية" value={f.start_date} onChange={(v) => set("start_date", v)} />
        <DateField label={`تاريخ النهاية ${fixed ? "" : "(اختياري)"}`} value={f.end_date} onChange={(v) => set("end_date", v)} />
        {amend ? <DateField label="يسري التعديل من" value={f.effective_from} onChange={(v) => set("effective_from", v)} /> : null}
        <TextField label="فترة التجربة (أيام، إن وُجدت)" value={f.probation_days} onChangeText={(v) => set("probation_days", v.replace(/\D/g, ""))} keyboardType="number-pad" ltr />
        <TextField label="شروط التجربة" value={f.probation_terms} onChangeText={(v) => set("probation_terms", v)} />
        <PickField label="قالب النص (اختياري)" value={f.template_id} onChange={(v) => set("template_id", v)} options={[{ value: "", label: "بلا قالب" }, ...(tpls.data ?? []).filter((t) => t.is_active || t.id === f.template_id).map((t) => ({ value: t.id, label: `${t.name} (نسخة ${t.version})` }))]} />
        <Hint>يُحفظ نص القالب داخل الإصدار عند الحفظ؛ تعديل القالب لاحقًا لا يغير عقدًا صادرًا.</Hint>
        <TextField label="شروط العمل" value={f.terms} onChangeText={(v) => set("terms", v)} multiline inputStyle={{ minHeight: 90 }} />
        <TextField label="ملاحظات" value={f.notes} onChangeText={(v) => set("notes", v)} />
        <Hint>التعويض</Hint>
        {!compEdit ? <Hint>{compHidden || !k.caps.comp_view ? "بنود التعويض لا تظهر لك، وتبقى كما هي في الإصدار." : "تعديل التعويض صلاحية مستقلة؛ البنود تبقى كما هي."}</Hint> : (
          <>
            {!f.comp.length ? <Hint>لا توجد بنود. أضف الأساسي والبدلات كما اتُّفق عليها؛ لا تُقترح مبالغ تلقائيًا.</Hint> : null}
            {f.comp.map((l, i) => (
              <FormCard key={i} title={`بند ${i + 1}`} actions={<Button title="حذف البند" variant="ghost" onPress={() => set("comp", f.comp.filter((_, j) => j !== i))} />}>
                <PickField label="نوع البند" value={l.kind} options={opts(COMP_KIND)} onChange={(v) => line(i, { kind: v as CompLine["kind"] })} />
                <TextField label="اسم البند" value={l.label} onChangeText={(v) => line(i, { label: v })} />
                <TextField label="المبلغ" value={l.amount} onChangeText={(v) => line(i, { amount: v.replace(/[^\d.]/g, "") })} keyboardType="decimal-pad" ltr />
                <TextField label="العملة (SAR)" value={l.currency} onChangeText={(v) => line(i, { currency: v.toUpperCase().replace(/[^A-Z]/g, "") })} maxLength={3} ltr autoCapitalize="characters" />
                <PickField label="الدورية" value={l.period} options={opts(PERIOD)} onChange={(v) => line(i, { period: v as CompLine["period"] })} />
              </FormCard>
            ))}
            <StaffActions><Button title="إضافة بند" variant="secondary" onPress={() => set("comp", [...f.comp, { kind: f.comp.some((x) => x.kind === "basic") ? "allowance" : "basic", label: "", amount: "", currency: f.comp[0]?.currency ?? "", period: "monthly" }])} /></StaffActions>
          </>
        )}
        <TextField label={amend ? "سبب التعديل (مطلوب)" : "ملاحظة الحفظ (اختياري)"} value={f.reason} onChangeText={(v) => set("reason", v)} />
        <Hint>الحفظ ينشئ مسودة فقط. الإصدار يحتاج مراجعًا آخر يملك صلاحية الاعتماد، ثم إقرار الموظف.</Hint>
      </FormCard>
    </>
  );
}

function Templates({ org, admin }: { org: string; admin: boolean }) {
  const t = useLoad(() => contractTemplates(org), [org]);
  const [f, setF] = useState<{ id: string | null; name: string; body: string; active: boolean } | null>(null);
  const { busy, run, node } = useRunner();
  return (
    <>
      {node}
      <Hint>المتغيرات المتاحة: {"{{الاسم}} {{الرقم_الوظيفي}} {{الوظيفة}} {{المدرسة}} {{رقم_العقد}} {{البداية}} {{النهاية}}"}. المبالغ لا تُدرج في النص. {admin ? "" : "تعديل القوالب لصاحب صلاحية الاعتماد على مستوى المؤسسة."}</Hint>
      {f ? (
        <FormCard title={f.id ? "تعديل القالب" : "قالب جديد"} actions={<SaveCancel onSave={() => run(() => contractTemplateSave(org, f.id, f.name, f.body, f.active), "حُفظ القالب", () => { setF(null); t.reload(); })} onCancel={() => setF(null)} busy={busy} disabled={!f.name.trim() || !f.body.trim()} />}>
          <TextField label="اسم القالب" value={f.name} onChangeText={(v) => setF({ ...f, name: v })} />
          <TextField label="نص القالب" value={f.body} onChangeText={(v) => setF({ ...f, body: v })} multiline inputStyle={{ minHeight: 140 }} />
          <Toggle label="متاح للعقود الجديدة" value={f.active} onChange={(v) => setF({ ...f, active: v })} />
        </FormCard>
      ) : (
        <>
          {admin ? <StaffActions><Button title="قالب جديد" onPress={() => setF({ id: null, name: "", body: "", active: true })} /></StaffActions> : null}
          <StaffList loading={t.loading} error={t.error} rows={t.data} emptyTitle="لا توجد قوالب" onRetry={t.reload} render={(x) => (
            <StaffRow key={x.id} icon={FileText} tone={x.is_active ? "mint" : "muted"} title={x.name} chips={[{ label: `نسخة ${x.version}` }, ...(x.is_active ? [] : [{ label: "غير متاح", tone: "muted" as StaffTone }])]} lines={[x.body.slice(0, 120)]}>
              {admin ? <StaffActions><Button title="تعديل" variant="secondary" onPress={() => setF({ id: x.id, name: x.name, body: x.body, active: x.is_active })} /></StaffActions> : null}
            </StaffRow>
          )} />
        </>
      )}
    </>
  );
}
