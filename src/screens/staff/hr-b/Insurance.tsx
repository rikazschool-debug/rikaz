// التأمين الطبي: شركات، وثائق وفئات وتجديد، وتغطيات الموظفين والتابعين (متابعة فقط، بلا أثر مالي).
// مصدر الويب: routes/_authenticated/app/hr_.insurance.tsx + components/hr/extensions.tsx.
// الصلاحيات (hr_ext_list.insurance): view (العرض)، manage (إسناد/إنهاء تغطية)، sensitive (هوية التابع ورقم العضوية)، export (Excel غير مبني). الشركات والوثائق والتجديد: overview.can_org. تفعيل الامتداد: المالك فقط.
import React, { useState } from "react";
import { ShieldCheck } from "../../../lib/icons";
import { StaffList, StaffRow, StaffActions, StaffBtn, useRunner } from "../../../components/staff/StaffKit";
import { IN_REL, IN_ST, LTR, extList, extPeople, inCompanySave, inMemberAdd, inMemberEnd, inMembers, inOverview, inPolicyRenew, inPolicySave, latin, riyadhToday, sar, type Ext, type InOv, type InPol } from "../../../api/staff-hr-b";
import { Block, ExportBar, DateField, FormSheet, Hint, HrPage, Locked, Notice, Pick, TextField, Toggle, toneOf, useLoad } from "./kit";
import { ExtSwitch } from "./Ext";

const Members: React.FC<{ org: string; d: Ext; policy: InPol | null; policies: InPol[] }> = ({ org, d, policy, policies }) => {
  const [st, setSt] = useState("");
  const q = useLoad(() => inMembers(org, policy?.id ?? "", st), [org, policy?.id, st]);
  const [school, setSchool] = useState(d.insurance_schools[0]?.id ?? "");
  const people = useLoad(() => (policy ? extPeople(school, "insurance") : Promise.resolve([])), [policy?.id, school]);
  const [add, setAdd] = useState<null | { kind: "employee" | "dependent"; emp: string; cls: string; start: string; member_no: string; dep_name: string; dep_relation: string; dep_national_id: string }>(null);
  const [end, setEnd] = useState<{ id: string; kind: string; date: string; reason: string } | null>(null);
  const { busy, run, node } = useRunner();
  const rows = q.data ?? [];
  const covered = rows.filter((r) => r.kind === "employee" && r.status !== "ended");
  return (
    <Block title={policy ? `المشمولون في ${policy.policy_no}` : "كل التغطيات"} desc="ترى التغطيات ضمن فروعك المصرح بها فقط.">
      {node}
      <Pick label="حالة التغطية" value={st} onChange={setSt} options={[{ value: "", label: "كل الحالات" }, ...Object.entries(IN_ST).map(([k, l]) => ({ value: k, label: l }))]} />
      {!policy && policies.length ? <Hint>اختر وثيقة من الأعلى لإسناد تغطيات جديدة.</Hint> : null}
      {policy && d.insurance.manage && policy.classes.length ? <StaffBtn title="إسناد تغطية" onPress={() => setAdd({ kind: "employee", emp: "", cls: policy.classes[0]!.id, start: policy.start_date > riyadhToday() ? policy.start_date : riyadhToday(), member_no: "", dep_name: "", dep_relation: "spouse", dep_national_id: "" })} /> : null}
      <ExportBar show={d.insurance.export} label="تصدير Excel / PDF" title="التأمين الطبي — التغطيات" head={["الموظف", "النوع", "التابع", "الصلة", "هوية التابع", "رقم العضوية", "الوثيقة", "الفئة", "من", "إلى", "الحالة"]}
        rows={rows.map((r) => [r.employee, r.kind === "employee" ? "موظف" : "تابع", r.dep_name ?? "", r.dep_relation ? IN_REL[r.dep_relation] ?? "" : "", r.dep_national_id ?? "", r.member_no ?? "", r.policy_no, r.class, r.start_date, r.end_date, IN_ST[r.status] ?? r.status])}
        notes={[policy ? `الوثيقة ${policy.policy_no}` : "كل الوثائق", st ? IN_ST[st] ?? "" : "كل الحالات", `${rows.length} سجل — الحقول الحساسة كما يسمح بها الخادم`]} />
      <StaffList loading={q.loading} error={!!q.error} rows={rows} emptyTitle="لا توجد تغطيات" onRetry={q.reload} render={(r) => (
        <StaffRow key={r.id} icon={ShieldCheck} tone="blue" title={r.kind === "employee" ? r.employee : `${r.dep_name} (${IN_REL[r.dep_relation ?? ""] ?? ""} — ${r.employee})`} chips={[{ label: IN_ST[r.status] ?? r.status, tone: toneOf(r.status) }]}
          lines={[`${r.class} · ${LTR(r.start_date)} ← ${LTR(r.end_date)}${r.member_no ? ` · عضوية ${LTR(r.member_no)}` : ""}`]}>
          {d.insurance.manage && r.status !== "ended" && !r.end_reason ? <StaffActions><StaffBtn title="إنهاء" variant="ghost" onPress={() => setEnd({ id: r.id, kind: r.kind, date: riyadhToday(), reason: "" })} /></StaffActions> : null}
        </StaffRow>
      )} />
      <FormSheet open={!!add} title="إسناد تغطية" onClose={() => setAdd(null)} busy={busy} canSubmit={!!add?.emp && (add.kind === "employee" || !!add.dep_name.trim())}
        onSubmit={async () => { if (add && (await run(() => inMemberAdd(add.cls, add.emp, { kind: add.kind, start_date: add.start, member_no: add.member_no, dep_name: add.dep_name, dep_relation: add.dep_relation, dep_national_id: latin(add.dep_national_id) }), "سُجلت التغطية", () => { q.reload(); }))) setAdd(null); }}>
        {add && policy ? <>
          <Pick label="النوع" value={add.kind} onChange={(v) => setAdd({ ...add, kind: v as "employee", emp: "" })} options={[{ value: "employee", label: "موظف" }, { value: "dependent", label: "تابع لموظف مشمول" }]} />
          {add.kind === "employee" ? <>
            <Pick label="الفرع" value={school} onChange={setSchool} options={d.insurance_schools.map((s) => ({ value: s.id, label: s.name }))} />
            <Pick label="الموظف" value={add.emp} onChange={(v) => setAdd({ ...add, emp: v })} placeholder="اختر…" options={(people.data ?? []).map((p) => ({ value: p.id, label: `${p.name} — ${p.employee_no}` }))} />
          </> : <>
            <Pick label="الموظف المشمول" value={add.emp} onChange={(v) => setAdd({ ...add, emp: v })} placeholder="اختر…" options={covered.map((m) => ({ value: m.employee_id, label: `${m.employee}${m.employee_no ? ` — ${m.employee_no}` : ""}` }))} />
            <TextField label="اسم التابع" value={add.dep_name} onChangeText={(v) => setAdd({ ...add, dep_name: v })} />
            <Pick label="الصلة" value={add.dep_relation} onChange={(v) => setAdd({ ...add, dep_relation: v })} options={Object.entries(IN_REL).map(([k, l]) => ({ value: k, label: l }))} />
            {d.insurance.sensitive ? <TextField label="هوية التابع (حساس)" value={add.dep_national_id} onChangeText={(v) => setAdd({ ...add, dep_national_id: v })} keyboardType="numeric" /> : null}
          </>}
          <Pick label="الفئة" value={add.cls} onChange={(v) => setAdd({ ...add, cls: v })} options={policy.classes.map((c) => ({ value: c.id, label: `${c.name}${c.annual_limit ? ` — ${sar(c.annual_limit)}` : ""}` }))} />
          <DateField label="السريان" value={add.start} onChange={(v) => setAdd({ ...add, start: v })} />
          {d.insurance.sensitive ? <TextField label="رقم العضوية (حساس)" value={add.member_no} onChangeText={(v) => setAdd({ ...add, member_no: v })} /> : null}
        </> : null}
      </FormSheet>
      <FormSheet open={!!end} title="إنهاء التغطية" onClose={() => setEnd(null)} busy={busy} canSubmit={!!end?.date}
        onSubmit={async () => { if (end && (await run(async () => { const n = await inMemberEnd(end.id, end.date, end.reason); return n; }, "أُنهيت التغطية", q.reload))) setEnd(null); }}>
        {end ? <><DateField label="تاريخ الإنهاء" value={end.date} onChange={(v) => setEnd({ ...end, date: v })} /><TextField label="السبب" value={end.reason} onChangeText={(v) => setEnd({ ...end, reason: v })} />{end.kind === "employee" ? <Hint>ينهي تغطية التابعين في الوثيقة نفسها أيضًا.</Hint> : null}</> : null}
      </FormSheet>
    </Block>
  );
};

const Workspace: React.FC<{ org: string; d: Ext }> = ({ org, d }) => {
  const ov = useLoad(() => inOverview(org), [org]);
  const [pol, setPol] = useState("");
  const [nc, setNc] = useState<{ name: string; contact: string } | null>(null);
  const [np, setNp] = useState<{ company_id: string; policy_no: string; start_date: string; end_date: string; alert_days: string; classes: { name: string; coverage: string; annual_limit: string }[] } | null>(null);
  const [rn, setRn] = useState<{ policy: string; policy_no: string; start_date: string; end_date: string; carry: boolean } | null>(null);
  const { busy, run, node } = useRunner();
  const o: InOv | null = ov.data;
  if (!o) return <Hint>{ov.error ? "تعذر التحميل." : "جارٍ التحميل…"}</Hint>;
  const cur = o.policies.find((p) => p.id === pol) ?? null;
  return (
    <>
      {node}
      <Notice tone="info">الربط مع شركات التأمين: غير متصل. تُدخل البيانات يدويًا، ولا يُرسل شيء لجهة خارجية.</Notice>
      <Block title="الوثائق" desc="التنبيه قبل الانتهاء حسب أيام كل وثيقة، ويصل للمالك مرة واحدة لكل وثيقة.">
        {o.can_org ? <StaffActions><StaffBtn title="شركة" variant="secondary" onPress={() => setNc({ name: "", contact: "" })} />{o.companies.length ? <StaffBtn title="وثيقة" onPress={() => setNp({ company_id: o.companies[0]!.id, policy_no: "", start_date: "", end_date: "", alert_days: "", classes: [{ name: "", coverage: "", annual_limit: "" }] })} /> : null}</StaffActions> : null}
        {o.policies.length === 0 ? <Hint>{o.can_org ? "لا توجد وثائق. أضف شركة ثم وثيقة بفئاتها." : "لا توجد وثائق. تضيفها إدارة التأمين على مستوى المؤسسة."}</Hint> : o.policies.map((p) => (
          <StaffRow key={p.id} icon={ShieldCheck} tone={pol === p.id ? "mint" : "blue"} title={`${p.company} — ${LTR(p.policy_no)}`} onPress={() => setPol(pol === p.id ? "" : p.id)} chips={[{ label: IN_ST[p.state] ?? p.state, tone: toneOf(p.state) }]}
            lines={[`${LTR(p.start_date)} ← ${LTR(p.end_date)} · ${p.members} مشمول · ${p.classes.map((c) => c.name).join("، ")}${p.renewal_of ? ` · تجديد لـ ${p.renewal_of}` : ""}${p.renewed ? " · جُدّدت" : ""}`]}>
            {o.can_org && !p.renewed && p.state !== "pending" ? <StaffActions><StaffBtn title="تجديد" variant="secondary" onPress={() => setRn({ policy: p.id, policy_no: "", start_date: p.end_date, end_date: "", carry: true })} /></StaffActions> : null}
          </StaffRow>
        ))}
      </Block>
      <Members org={org} d={d} policy={cur} policies={o.policies} />
      <FormSheet open={!!nc} title="شركة جديدة" onClose={() => setNc(null)} busy={busy} canSubmit={!!nc?.name.trim()} onSubmit={async () => { if (nc && (await run(() => inCompanySave(org, nc), "أُضيفت الشركة", ov.reload))) setNc(null); }}>
        {nc ? <><TextField label="اسم الشركة" value={nc.name} onChangeText={(v) => setNc({ ...nc, name: v })} /><TextField label="التواصل" value={nc.contact} onChangeText={(v) => setNc({ ...nc, contact: v })} /></> : null}
      </FormSheet>
      <FormSheet open={!!np} title="وثيقة جديدة" onClose={() => setNp(null)} busy={busy} submitLabel="حفظ الوثيقة" canSubmit={!!np?.policy_no.trim() && !!np?.start_date && !!np?.end_date}
        onSubmit={async () => { if (np && (await run(async () => { const id = await inPolicySave(org, { ...np, alert_days: latin(np.alert_days), classes: np.classes.map((c) => ({ ...c, annual_limit: latin(c.annual_limit) })) }); setPol(id); }, "أُضيفت الوثيقة", ov.reload))) setNp(null); }}>
        {np ? <>
          <Pick label="الشركة" value={np.company_id} onChange={(v) => setNp({ ...np, company_id: v })} options={o.companies.map((c) => ({ value: c.id, label: c.name }))} />
          <TextField label="رقم الوثيقة" value={np.policy_no} onChangeText={(v) => setNp({ ...np, policy_no: v })} />
          <DateField label="السريان" value={np.start_date} onChange={(v) => setNp({ ...np, start_date: v })} />
          <DateField label="الانتهاء" value={np.end_date} min={np.start_date || undefined} onChange={(v) => setNp({ ...np, end_date: v })} />
          <TextField label="التنبيه قبل (يوم)" value={np.alert_days} onChangeText={(v) => setNp({ ...np, alert_days: v })} keyboardType="numeric" />
          <Hint>الفئات</Hint>
          {np.classes.map((c, i) => (
            <React.Fragment key={i}>
              <TextField label={`اسم الفئة ${i + 1}`} value={c.name} onChangeText={(v) => setNp({ ...np, classes: np.classes.map((x, j) => (j === i ? { ...x, name: v } : x)) })} />
              <TextField label={`وصف التغطية ${i + 1}`} value={c.coverage} onChangeText={(v) => setNp({ ...np, classes: np.classes.map((x, j) => (j === i ? { ...x, coverage: v } : x)) })} />
              <TextField label={`الحد السنوي ${i + 1}`} value={c.annual_limit} onChangeText={(v) => setNp({ ...np, classes: np.classes.map((x, j) => (j === i ? { ...x, annual_limit: v } : x)) })} keyboardType="decimal-pad" />
            </React.Fragment>
          ))}
          <StaffBtn title="فئة" variant="ghost" onPress={() => setNp({ ...np, classes: [...np.classes, { name: "", coverage: "", annual_limit: "" }] })} />
        </> : null}
      </FormSheet>
      <FormSheet open={!!rn} title="تجديد الوثيقة" submitLabel="تجديد" onClose={() => setRn(null)} busy={busy} canSubmit={!!rn?.policy_no.trim() && !!rn?.end_date}
        onSubmit={async () => { if (rn && (await run(async () => { const id = await inPolicyRenew(rn.policy, { policy_no: rn.policy_no, start_date: rn.start_date, end_date: rn.end_date }, rn.carry); setPol(id); }, "جُدّدت الوثيقة", ov.reload))) setRn(null); }}>
        {rn ? <>
          <TextField label="رقم الوثيقة الجديدة" value={rn.policy_no} onChangeText={(v) => setRn({ ...rn, policy_no: v })} />
          <DateField label="سريان التجديد" value={rn.start_date} onChange={(v) => setRn({ ...rn, start_date: v })} />
          <DateField label="انتهاء التجديد" value={rn.end_date} min={rn.start_date} onChange={(v) => setRn({ ...rn, end_date: v })} />
          <Toggle label="نقل المشمولين الحاليين وتابعيهم إلى الوثيقة الجديدة" value={rn.carry} onChange={(v) => setRn({ ...rn, carry: v })} />
        </> : null}
      </FormSheet>
    </>
  );
};

const Body: React.FC<{ org: string; d: Ext; reload: () => void }> = ({ org, d, reload }) => {
  const on = d.items.find((i) => i.ext === "insurance")?.enabled;
  return (
    <>
      <ExtSwitch org={org} d={d} only="insurance" reload={reload} />
      {!on ? <Locked title="امتداد التأمين غير مفعّل" text={d.owner ? "فعّله أعلاه بقرار موثق." : "يفعّله مالك المؤسسة."} />
        : !d.insurance.view ? <Locked title="ليست لديك صلاحية لهذه الصفحة في السياق الحالي." text="بدّل الدور أو المدرسة من حسابك." />
        : <Workspace org={org} d={d} />}
    </>
  );
};

export const HrInsurance: React.FC<{ onBack: () => void }> = ({ onBack }) => (
  <HrPage<Ext> title="التأمين الطبي" subtitle="متابعة التغطية فقط: منفصلة عن التأمينات الاجتماعية في الرواتب، ولا يُنشأ منها أي مبلغ." onBack={onBack} load={extList} locked={(c) => !c.hr} allowed={() => true}>
    {(d, reload, org) => <Body org={org} d={d} reload={reload} />}
  </HrPage>
);
