import { FormBuilder } from "./ProcurementFormBuilder";
import React, { useState } from "react";
import { View } from "react-native";
import { AppText, TextField } from "../../../components/ui";
import { SChips, SSection } from "../../../components/student/SKit";
import { SelectField } from "../../../components/SelectField";
import { DateField } from "../../../components/DateField";
import { StaffBtn as Button, StaffActions, StaffRow, useRunner, useStaffAsk } from "../../../components/staff/StaffKit";
import { Building2, BarChart3 } from "../../../lib/icons";
import { useLoad } from "../../../hooks/useLoad";
import { pcBranchOverview, pcCategorySave, pcReport, pcSettingsLog, pcSettingsSave, pcSummary, type PcMe, type Row } from "../../../api/staff-finance";
import { C_STATUS, MOVE, day, n2, sar } from "./shared";
import { Callout, Facts } from "./ui";
import { useExport } from "../../../components/staff/useExport";

export const BranchOverview: React.FC<{ org: string }> = ({ org }) => {
  const q = useLoad(() => pcBranchOverview(org), [org]);
  if (!q.data?.length) return null;
  return (
    <>
      <SSection title="متابعة الفروع" />
      {q.data.map((r: Row) => (
        <StaffRow key={r.id} icon={Building2} tone={Number(r.inv_draft) ? "amber" : "mint"} title={r.name}
          lines={[`احتياجات مفتوحة ${n2(r.needs_open)} · منفّذة ${n2(r.needs_done)}`, `فواتير معتمدة ${n2(r.inv_approved)} · المصروف ${sar(r.spent)}`, `قيد المراجعة ${n2(r.inv_pending)} · ${sar(r.pending_total)} · مسودات ${n2(r.inv_draft)}`, `عهد مفتوحة ${n2(r.custodies_open)} · الرصيد ${sar(r.balance)}`]} />
      ))}
    </>
  );
};

export const SummaryBlock: React.FC<{ org: string; me: PcMe }> = ({ org, me }) => {
  const [school, setSchool] = useState("");
  const q = useLoad(() => pcSummary(org, school || null), [org, school]);
  const s = q.data as Row | null;
  return (
    <>
      <SSection title="الأرصدة والمبالغ" />
      {me.schools.length > 1 ? <SelectField label="الفرع" value={school} onChange={setSchool} options={[{ value: "", label: "كل الفروع ضمن نطاقك" }, ...me.schools.map((x) => ({ value: x.id, label: x.name }))]} /> : null}
      {s ? (
        <>
          <Facts items={[["عهد مفتوحة", n2(s.open)], ["متأخرة التسوية", n2(s.overdue)], ["بانتظار اعتماد/صرف", n2(s.awaiting)], ["إجمالي المصروف للعهد", sar(s.disbursed)], ["المعتمد صرفه", sar(s.spent)], ["قيد المراجعة", sar(s.pending)], ["الرصيد الدفتري", sar(s.book)], ["المتاح للصرف", sar(s.available)]]} />
          <AppText color="#6B7F79" style={{ fontSize: 12 }}>الأرقام محسوبة من حركات العهد المعتمدة ضمن نطاق صلاحيتك فقط.</AppText>
          {[["حسب المستلم", s.by_holder], ["حسب الفرع", s.by_school]].map(([t, rows]) => (rows as Row[] | undefined)?.length ? (
            <React.Fragment key={t as string}>
              <SSection title={t as string} />
              {(rows as Row[]).map((r, i) => <StaffRow key={i} icon={BarChart3} tone="muted" title={r.name} lines={[`عدد العهد ${n2(r.count)} · المصروف لها ${sar(r.disbursed)}`, `المعتمد ${sar(r.spent)} · المعلّق ${sar(r.pending)}`, `الرصيد ${sar(r.book)}`]} />)}
            </React.Fragment>
          ) : null)}
        </>
      ) : <AppText color="#6B7F79">{q.error ? "تعذّر التحميل." : "جارٍ التحميل…"}</AppText>}
    </>
  );
};

type Kind = "purchases" | "person" | "person_moves" | "settlements";
const KINDS: { key: Kind; label: string }[] = [{ key: "purchases", label: "المشتريات" }, { key: "person", label: "أرصدة الأشخاص" }, { key: "person_moves", label: "كشف شخص" }, { key: "settlements", label: "التسويات" }];
const GROUPS: Record<string, string> = { supplier: "المورد", category: "التصنيف", school: "الفرع", month: "الشهر" };

const reportTable = (kind: string, rows: Row[]): [string[], (string | number)[][]] =>
  kind === "purchases" ? [["الاسم", "عدد الفواتير", "قبل الضريبة", "الضريبة", "الإجمالي"], rows.map((r) => [r["name"], r["count"], r["net"], r["vat"], r["total"]])]
  : kind === "person" ? [["الاسم", "العهد", "مفتوحة", "متأخرة", "المصروف لها", "المعتمد", "المعلّق"], rows.map((r) => [r["name"], r["count"], r["open"], r["overdue"], r["disbursed"], r["spent"], r["pending"]])]
  : kind === "person_moves" ? [["التاريخ", "العهدة", "المرجع", "النوع", "المبلغ", "الرصيد التراكمي"], rows.map((r) => [String(r["at"] ?? "").slice(0, 10), r["custody"], r["ref"], r["kind"], r["amount"], r["running"]])]
  : [["المرجع", "المسؤول", "الفرع", "الحالة", "المصروف لها", "المعتمد", "المعلّق", "المتبقي"], rows.map((r) => [r["ref"], r["holder"], r["school"], r["status"], r["disbursed"], r["spent"], r["pending"], r["book"]])];
export const ReportsBlock: React.FC<{ org: string; me: PcMe }> = ({ org, me }) => {
  const [kind, setKind] = useState<Kind>("purchases"); const [group, setGroup] = useState("supplier");
  const [from, setFrom] = useState(""); const [to, setTo] = useState(""); const [school, setSchool] = useState(""); const [holder, setHolder] = useState("");
  const d = { from: from || null, to: to || null, school: school || null, holder: holder || null, group };
  const holders = useLoad(() => pcReport(org, "person", {}, 200, 0).then((r) => (r.rows ?? []) as Row[]), [org]);
  const ready = kind !== "person_moves" || !!holder;
  const q = useLoad(() => (ready ? pcReport(org, kind, d, 50, 0) : Promise.resolve(null)), [org, kind, group, from, to, school, holder, ready]);
  const { exportTable, node: exportNode } = useExport();
  const data = q.data as Row | null;
  const s = data?.sums as Row | undefined;
  return (
    <>
      {exportNode}
      <SChips items={KINDS} value={kind} onChange={setKind} label="نوع التقرير" />
      {kind === "purchases" ? <SelectField label="التجميع" value={group} onChange={setGroup} options={Object.entries(GROUPS).map(([value, l]) => ({ value, label: `حسب ${l}` }))} /> : null}
      {(kind === "person_moves" || kind === "settlements" || kind === "purchases") && (holders.data?.length ?? 0) > 0
        ? <SelectField label="الشخص" value={holder} onChange={setHolder} placeholder="— اختر الشخص —" options={[...(kind === "person_moves" ? [] : [{ value: "", label: "كل الأشخاص" }]), ...holders.data!.map((h) => ({ value: h.holder_id, label: h.name }))]} /> : null}
      {me.schools.length > 1 ? <SelectField label="الفرع" value={school} onChange={setSchool} options={[{ value: "", label: "كل الفروع" }, ...me.schools.map((x) => ({ value: x.id, label: x.name }))]} /> : null}
      <DateField label="من تاريخ" value={from} onChange={setFrom} max={to || undefined} />
      <DateField label="إلى تاريخ" value={to} onChange={setTo} min={from || undefined} />
      {!ready ? <Callout>اختر الشخص لعرض كشف حركاته عبر كل عهده.</Callout> : q.loading ? <AppText color="#6B7F79">جارٍ التحميل…</AppText> : q.error ? <Button title="إعادة المحاولة" onPress={q.reload} /> : !data?.rows?.length ? <Callout>لا بيانات ضمن الفلاتر.</Callout> : (
        <>
          {s ? <Callout>{kind === "purchases" ? `عدد ${n2(s.count)} · قبل الضريبة ${sar(s.net)} · الضريبة ${sar(s.vat)} · الإجمالي ${sar(s.total)}` : kind === "person_moves" ? `الداخل ${sar(s.in)} · الخارج ${sar(s.out)} · الصافي ${sar(s.net)}` : `المصروف ${sar(s.disbursed)} · المعتمد ${sar(s.spent)} · المعلّق ${sar(s.pending)} · الرصيد ${sar(s.book)}`}</Callout> : null}
          {(data.rows as Row[]).map((r, i) => (
            <StaffRow key={i} icon={BarChart3} tone="muted"
              title={kind === "purchases" ? String(r.name) : kind === "person" ? String(r.name) : kind === "person_moves" ? `${MOVE[r.kind] ?? r.kind} · ${sar(r.amount)}` : `${r.ref} · ${r.holder}`}
              lines={kind === "purchases" ? [`فواتير ${n2(r.count)} (ضريبية ${n2(r.tax_count)})`, `قبل الضريبة ${sar(r.net)} · الضريبة ${sar(r.vat)} · الإجمالي ${sar(r.total)}`]
                : kind === "person" ? [`العهد ${n2(r.count)} · مفتوحة ${n2(r.open)} · متأخرة ${n2(r.overdue)}`, `المصروف لها ${sar(r.disbursed)} · المعتمد ${sar(r.spent)} · المعلّق ${sar(r.pending)}`, `الرصيد ${sar(r.book)}`]
                : kind === "person_moves" ? [`${day(r.at)} · ${r.custody} · ${r.ref}`, `${r.note ?? ""} · الرصيد التراكمي ${sar(r.running)}`]
                : [`${r.school} · ${C_STATUS[r.status] ?? r.status}`, `المصروف لها ${sar(r.disbursed)} · المعتمد ${sar(r.spent)} · المعلّق ${sar(r.pending)}`, `المتبقي ${sar(r.book)}${r.closed_at ? ` · أُغلقت ${day(r.closed_at)}` : ""}`]} />
          ))}
          {me.caps.export && (data.rows as Row[]).length > 0 ? <StaffActions><Button title="تصدير التقرير" variant="secondary" onPress={() => void exportTable(`${KINDS.find((k) => k.key === kind)?.label ?? "تقرير"}${from || to ? ` (${from || "…"} إلى ${to || "…"})` : ""}`, ...reportTable(kind, data.rows as Row[]))} /></StaffActions> : null}
          {data.total > 50 ? <Callout>يعرض أول 50 سجلًا من {n2(data.total)}؛ ضيّق الفلاتر للمزيد.</Callout> : null}
        </>
      )}
    </>
  );
};

const dec = (v: string) => v.replace(/[٠-٩]/g, (c) => String("٠١٢٣٤٥٦٧٨٩".indexOf(c))).replace(/[^0-9.]/g, "");
export const SettingsBlock: React.FC<{ org: string; me: PcMe; reload: () => void }> = ({ org, me, reload }) => {
  const st = me.settings ?? { vat_rate: 15, vat_inclusive: false, require_attachment: true, block_overdue: true, low_balance: 0, purchase_request_above: null, due_soon_days: 3, rev: 0 };
  const [f, setF] = useState({ vat_rate: String(st.vat_rate), vat_inclusive: st.vat_inclusive, require_attachment: st.require_attachment, block_overdue: st.block_overdue, low_balance: String(st.low_balance), purchase_above: st.purchase_request_above == null ? "" : String(st.purchase_request_above), due_soon: String(st.due_soon_days ?? 3) });
  const [cat, setCat] = useState("");
  const log = useLoad(() => pcSettingsLog(org), [org]);
  const ask = useStaffAsk(); const { busy, run, node } = useRunner();
  const save = async () => { const reason = await ask.askText({ title: "سبب التغيير (يُحفظ في السجل)", label: "السبب", required: true }); if (!reason) return; await run(() => pcSettingsSave(org, f, st.rev, reason), "حُفظت الإعدادات — تسري على السجلات الجديدة فقط", () => { log.reload(); reload(); }); };
  return (
    <>
      {ask.node}{node}
      <SSection title="إعدادات العهد والفواتير" />
      <TextField label="نسبة ضريبة القيمة المضافة %" value={f.vat_rate} onChangeText={(v) => setF({ ...f, vat_rate: dec(v) })} keyboardType="decimal-pad" ltr />
      <TextField label="تنبيه انخفاض الرصيد (ريال)" value={f.low_balance} onChangeText={(v) => setF({ ...f, low_balance: dec(v) })} keyboardType="decimal-pad" ltr />
      <TextField label="طلب شراء مسبق إلزامي فوق (ريال، فارغ = اختياري)" value={f.purchase_above} onChangeText={(v) => setF({ ...f, purchase_above: dec(v) })} keyboardType="decimal-pad" ltr />
      <TextField label="التنبيه قبل موعد التسوية (أيام)" value={f.due_soon} onChangeText={(v) => setF({ ...f, due_soon: dec(v) })} keyboardType="number-pad" ltr />
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
        <Button title={f.vat_inclusive ? "✓ الإدخال الافتراضي شامل الضريبة" : "الإدخال الافتراضي شامل الضريبة"} variant={f.vat_inclusive ? "primary" : "secondary"} onPress={() => setF({ ...f, vat_inclusive: !f.vat_inclusive })} />
        <Button title={f.block_overdue ? "✓ منع عهدة جديدة لمن لديه عهدة متأخرة إلا باستثناء" : "منع عهدة جديدة لمن لديه عهدة متأخرة إلا باستثناء"} variant={f.block_overdue ? "primary" : "secondary"} onPress={() => setF({ ...f, block_overdue: !f.block_overdue })} />
      </View>
      <AppText color="#6B7F79" style={{ fontSize: 12 }}>العملة: الريال السعودي. تغيير النسبة لا يغيّر الفواتير المحفوظة.</AppText>
      <StaffActions><Button title="حفظ" disabled={busy} onPress={() => void save()} /></StaffActions>
      <SSection title="تصنيفات المصروفات" />
      <TextField label="تصنيف جديد" value={cat} onChangeText={setCat} />
      <StaffActions><Button title="إضافة" disabled={cat.trim().length < 2 || busy} onPress={() => void run(() => pcCategorySave(org, null, cat.trim(), false), "أُضيف التصنيف", () => { setCat(""); reload(); })} /></StaffActions>
      {me.categories.map((c) => <StaffRow key={c.id} icon={BarChart3} tone="muted" title={c.name}><StaffActions><Button title="أرشفة" variant="ghost" onPress={() => void run(() => pcCategorySave(org, c.id, c.name, true), "أُرشف التصنيف", reload)} /></StaffActions></StaffRow>)}
      <FormBuilder org={org} />
      <SSection title="سجل تغييرات الإعدادات" />
      {!log.data?.length ? <AppText color="#6B7F79" style={{ fontSize: 13 }}>لا تغييرات بعد.</AppText> : log.data.map((l: Row, i: number) => <AppText key={i} color="#475569" style={{ fontSize: 12, lineHeight: 19 }}>{`${day(l.at)} · ${l.action} · ${l.actor}${l.reason ? ` «${l.reason}»` : ""}`}</AppText>)}
    </>
  );
};
