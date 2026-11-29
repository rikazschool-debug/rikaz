import React, { useMemo, useState } from "react";
import { View } from "react-native";
import { AppText, TextField } from "../../../components/ui";
import { SSection } from "../../../components/student/SKit";
import { SelectField } from "../../../components/SelectField";
import { DateField } from "../../../components/DateField";
import { StaffBtn as Button, StaffActions, StaffRow, useRunner } from "../../../components/staff/StaffKit";
import { ReceiptText as Receipt } from "../../../lib/icons";
import { useLoad } from "../../../hooks/useLoad";
import { custodyList, expenseSave, expenseAction, expenseGet, pcForms, newKey, type PcMe, type Row } from "../../../api/staff-finance";
import { calcLine, n2, num, sar, todayRiyadh } from "./shared";
import { Attachments, Callout } from "./ui";

type G = { k: string; date: string; supplier: string; invoice_no: string; description: string; category_id: string; amount: string; tax: boolean; notes: string; custom: Record<string, string>; err?: string; id?: string };
const blank = (): G => ({ k: newKey(), date: todayRiyadh(), supplier: "", invoice_no: "", description: "", category_id: "", amount: "", tax: true, notes: "", custom: {} });
const money = (v: string) => v.replace(/[٠-٩]/g, (c) => String("٠١٢٣٤٥٦٧٨٩".indexOf(c))).replace(/[^0-9.]/g, "");

/** حقل ملف لفاتورة محفوظة كمسودة: يُرفع الملف كمرفق للفاتورة؛ ربطه بالحقل يتم من شاشة تعديل الفاتورة (اختيار من المرفقات) كما في الويب. */
const FileField: React.FC<{ id: string; label: string }> = ({ id, label }) => {
  const q = useLoad(() => expenseGet(id), [id]);
  return <Attachments entity="expense" id={id} files={(q.data?.files ?? []) as Row[]} editable onChange={q.reload} label={label} />;
};

/** كشف الإدخال (ExpenseGrid في الويب): فاتورة لكل بطاقة، وكل واحدة تمر عبر pc_expense_save نفسها (الخادم يتحقق ويحسب الضريبة). الحفظ لا يرسل؛ «إنهاء وإرسال» يرسل للمراجعة. */
export const ExpenseBatch: React.FC<{ org: string; me: PcMe; onDone: () => void; onCancel: () => void }> = ({ org, me, onDone, onCancel }) => {
  const custodies = useLoad(() => custodyList({ org, limit: 200 }).then((r) => r.rows.filter((c: Row) => c.status === "disbursed" || c.status === "settling")), [org]);
  const forms = useLoad(() => pcForms(org), [org]);
  const form = forms.data?.versions.find((v) => v["status"] === "published");
  const core = ((form?.["core"] ?? forms.data?.default_core ?? []) as Row[]);
  const shown = (k: string) => { const c = core.find((x) => x["key"] === k); return !c || !c["hidden"]; };
  const lab = (k: string, f: string) => String(core.find((x) => x["key"] === k)?.["label"] || f);
  const cfields = ((form?.["fields"] ?? []) as Row[]).filter((f) => f["type"] !== "file");
  const fileFields = ((form?.["fields"] ?? []) as Row[]).filter((f) => f["type"] === "file");
  const ownSchools = me.schools.filter((s) => me.create_schools.includes(s.id));
  const [own, setOwn] = useState(false); const [custody, setCustody] = useState(""); const [school, setSchool] = useState(ownSchools[0]?.id ?? "");
  const [incl, setIncl] = useState(true);
  const [rows, setRows] = useState<G[]>(() => [blank(), blank(), blank()]);
  const { busy, run, node } = useRunner();
  const rate = Number(me.settings?.vat_rate ?? 15);
  const upd = (i: number, p: Partial<G>) => setRows(rows.map((r, j) => (j === i ? (r.id ? r : { ...r, ...p, err: "" }) : r)));
  const calc = useMemo(() => rows.map((r) => calcLine(Number(r.amount) || 0, r.tax, rate, incl)), [rows, rate, incl]);
  const tot = calc.reduce((a, p) => ({ net: num(a.net + p.net), vat: num(a.vat + p.vat), total: num(a.total + p.total) }), { net: 0, vat: 0, total: 0 });
  const used = (r: G) => !!(r.supplier || r.description || r.amount);
  const filled = rows.filter(used);
  const sel = (custodies.data ?? []).find((c: Row) => c.id === custody);

  const saveRows = async (): Promise<G[] | null> => {
    if (!own && !custody) throw new Error("اختر العهدة أولًا");
    if (!filled.length) throw new Error("أدخل فاتورة واحدة على الأقل");
    let ok = 0, bad = 0; const out: G[] = [];
    for (const r of rows) {
      if (r.id || !used(r)) { out.push(r); continue; }
      const body = { purchase_date: r.date, supplier: r.supplier, invoice_no: r.invoice_no, invoice_date: r.date, description: r.description, notes: r.notes, own_funds: own, custody_id: own ? null : custody, school_id: own ? school : null, benefit_school_id: null, corrects_id: null, purchase_request_id: null,
        tax_invoice: r.tax, vat_inclusive: incl, category_id: r.category_id || null, custom: r.custom, lines: [{ description: r.description, amount: Number(r.amount), taxable: r.tax, need_line_id: null, qty: null }] };
      try { const id = await expenseSave(org, null, body, 0, r.k); ok++; out.push({ ...r, id, err: "" }); } catch (e) { bad++; out.push({ ...r, err: e instanceof Error ? e.message : "تعذّر الحفظ" }); }
    }
    setRows(out);
    if (bad) throw new Error(`لم تُحفظ ${bad} فاتورة، راجع البطاقات المعلّمة${ok ? ` (حُفظت ${ok})` : ""}`);
    return out;
  };
  const finish = async () => {
    const saved = await saveRows(); if (!saved) return;
    for (const r of saved.filter((x) => x.id)) { const g = await expenseGet(r.id!); await expenseAction(r.id!, "submit", g.rev, null); }
  };
  return (
    <>
      {node}
      <SSection title="كشف الإدخال (فواتير متعددة)" />
      {form ? <AppText color="#6B7F79" style={{ fontSize: 12 }}>{`النموذج: الإصدار ${form["version"]}`}</AppText> : null}
      <StaffActions>
        <Button title="على عهدة" variant={own ? "secondary" : "primary"} onPress={() => setOwn(false)} />
        <Button title="من مال الموظف" variant={own ? "primary" : "secondary"} onPress={() => setOwn(true)} />
        <Button title={incl ? `المبالغ شاملة الضريبة (${rate}%)` : "الضريبة مضافة"} variant="secondary" onPress={() => setIncl(!incl)} />
      </StaffActions>
      {own ? <SelectField label="الفرع" value={school} onChange={setSchool} options={ownSchools.map((s) => ({ value: s.id, label: s.name }))} />
        : <SelectField label="العهدة" value={custody || null} onChange={setCustody} placeholder="— اختر —" options={(custodies.data ?? []).map((c: Row) => ({ value: c.id, label: `${c.ref} · ${c.holder} · المتاح ${sar(c.bal?.available)}` }))} />}
      {rows.map((r, i) => (
        <View key={r.k} style={{ gap: 6, opacity: r.id ? 0.7 : 1 }}>
          <StaffRow icon={Receipt} tone={r.err ? "danger" : r.id ? "mint" : "muted"} title={`فاتورة ${n2(i + 1)}`} lines={[r.err || (r.id ? "محفوظة كمسودة" : `${sar(calc[i]!.total)} (الضريبة ${sar(calc[i]!.vat)})`)]} />
          <DateField label={lab("purchase_date", "التاريخ")} value={r.date} onChange={(v) => upd(i, { date: v })} max={todayRiyadh()} />
          <TextField label={lab("supplier", "المورد")} value={r.supplier} onChangeText={(v) => upd(i, { supplier: v })} editable={!r.id} />
          {shown("invoice_no") ? <TextField label={lab("invoice_no", "رقم الفاتورة")} value={r.invoice_no} onChangeText={(v) => upd(i, { invoice_no: v })} ltr editable={!r.id} /> : null}
          <TextField label={lab("description", "البيان")} value={r.description} onChangeText={(v) => upd(i, { description: v })} editable={!r.id} />
          {shown("category") && me.categories.length > 0 ? <SelectField label={lab("category", "التصنيف")} value={r.category_id || null} onChange={(v) => upd(i, { category_id: v })} placeholder="بدون" options={[{ value: "", label: "بدون" }, ...me.categories.map((c) => ({ value: c.id, label: c.name }))]} /> : null}
          <TextField label="المبلغ" value={r.amount} onChangeText={(v) => upd(i, { amount: money(v) })} keyboardType="decimal-pad" ltr editable={!r.id} />
          {cfields.map((f) => { const k = String(f["key"]); const l = `${f["label"]}${f["required"] ? " *" : ""}`; const sc = (v: string) => upd(i, { custom: { ...r.custom, [k]: v } });
            return f["type"] === "choice" ? <SelectField key={k} label={l} value={r.custom[k] || null} onChange={sc} placeholder="—" options={((f["options"] ?? []) as string[]).map((o) => ({ value: o, label: o }))} />
              : f["type"] === "date" ? <DateField key={k} label={l} value={r.custom[k] ?? ""} onChange={sc} />
              : <TextField key={k} label={l} value={r.custom[k] ?? ""} onChangeText={(v) => sc(f["type"] === "number" ? money(v) : v)} />; })}
          {fileFields.map((f) => r.id ? <FileField key={String(f["key"])} id={r.id} label={`${f["label"]}${f["required"] ? " *" : ""}`} /> : <Callout key={String(f["key"])}>{`${f["label"]}: يُرفع بعد حفظ الفاتورة كمسودة.`}</Callout>)}
          {shown("notes") ? <TextField label={lab("notes", "ملاحظات")} value={r.notes} onChangeText={(v) => upd(i, { notes: v })} editable={!r.id} /> : null}
          <StaffActions>
            <Button title={r.tax ? "ضريبية" : "غير ضريبية"} variant="secondary" onPress={() => upd(i, { tax: !r.tax })} />
            {rows.length > 1 && !r.id ? <Button title="حذف" variant="ghost" onPress={() => setRows(rows.filter((_, j) => j !== i))} /> : null}
          </StaffActions>
        </View>
      ))}
      {rows.length < 50 ? <StaffActions><Button title="إضافة فاتورة" variant="secondary" onPress={() => setRows([...rows, blank()])} /></StaffActions> : null}
      <Callout>{`الإجمالي: ${n2(filled.length)} فاتورة · قبل الضريبة ${sar(tot.net)} · الضريبة ${sar(tot.vat)} · ${sar(tot.total)}${sel ? ` · المتاح في العهدة ${sar(sel.bal?.available)}` : ""} (معاينة؛ الخادم يحسب القيم المعتمدة).`}</Callout>
      <StaffActions>
        <Button title="إنهاء وإرسال للمراجعة" disabled={busy} onPress={() => void run(finish, "أُرسلت الفواتير للمراجعة", onDone)} />
        <Button title="حفظ مسودات" variant="secondary" disabled={busy} onPress={() => void run(async () => { await saveRows(); }, "حُفظت المسودات، تبقى كما هي حتى الإرسال")} />
        <Button title="إلغاء" variant="ghost" onPress={onCancel} />
      </StaffActions>
    </>
  );
};
