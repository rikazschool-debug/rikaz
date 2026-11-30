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

import { translate as tx } from "../../../i18n/core";
import { useTheme } from "../../../theme/ThemeProvider";
type G = { k: string; date: string; supplier: string; invoice_no: string; description: string; category_id: string; amount: string; tax: boolean; notes: string; custom: Record<string, string>; err?: string; id?: string };
const blank = (): G => ({ k: newKey(), date: todayRiyadh(), supplier: "", invoice_no: "", description: "", category_id: "", amount: "", tax: true, notes: "", custom: {} });
const money = (v: string) => v.replace(/[٠-٩]/g, (c) => String("٠١٢٣٤٥٦٧٨٩".indexOf(c))).replace(/[^0-9.]/g, "");/** حقل ملف لفاتورة محفوظة كمسودة: يُرفع الملف كمرفق للفاتورة؛ ربطه بالحقل يتم من شاشة تعديل الفاتورة (اختيار من المرفقات) كما في الويب. */

/** حقل ملف لفاتورة محفوظة كمسودة: يُرفع الملف كمرفق للفاتورة؛ ربطه بالحقل يتم من شاشة تعديل الفاتورة (اختيار من المرفقات) كما في الويب. */
const FileField: React.FC<{ id: string; label: string }> = ({ id, label }) => {
  const q = useLoad(() => expenseGet(id), [id]);
  return <Attachments entity="expense" id={id} files={(q.data?.files ?? []) as Row[]} editable onChange={q.reload} label={label} />;
};/** كشف الإدخال (ExpenseGrid في الويب): فاتورة لكل بطاقة، وكل واحدة تمر عبر pc_expense_save نفسها (الخادم يتحقق ويحسب الضريبة). الحفظ لا يرسل؛ «إنهاء وإرسال» يرسل للمراجعة. */

/** كشف الإدخال (ExpenseGrid في الويب): فاتورة لكل بطاقة، وكل واحدة تمر عبر pc_expense_save نفسها (الخادم يتحقق ويحسب الضريبة). الحفظ لا يرسل؛ «إنهاء وإرسال» يرسل للمراجعة. */
export const ExpenseBatch: React.FC<{ org: string; me: PcMe; onDone: () => void; onCancel: () => void }> = ({ org, me, onDone, onCancel }) => { const thm = useTheme();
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
    if (!own && !custody) throw new Error(tx("fin.2"));
    if (!filled.length) throw new Error(tx("fin.3"));
    let ok = 0, bad = 0; const out: G[] = [];
    for (const r of rows) {
      if (r.id || !used(r)) { out.push(r); continue; }
      const body = { purchase_date: r.date, supplier: r.supplier, invoice_no: r.invoice_no, invoice_date: r.date, description: r.description, notes: r.notes, own_funds: own, custody_id: own ? null : custody, school_id: own ? school : null, benefit_school_id: null, corrects_id: null, purchase_request_id: null,
        tax_invoice: r.tax, vat_inclusive: incl, category_id: r.category_id || null, custom: r.custom, lines: [{ description: r.description, amount: Number(r.amount), taxable: r.tax, need_line_id: null, qty: null }] };
      try { const id = await expenseSave(org, null, body, 0, r.k); ok++; out.push({ ...r, id, err: "" }); } catch (e) { bad++; out.push({ ...r, err: e instanceof Error ? e.message : tx("fin.4") }); }
    }
    setRows(out);
    if (bad) throw new Error(tx("fin.6", { bad, n: ok ? tx("fin.5", { ok }) : "" }));
    return out;
  };
  const finish = async () => {
    const saved = await saveRows(); if (!saved) return;
    for (const r of saved.filter((x) => x.id)) { const g = await expenseGet(r.id!); await expenseAction(r.id!, "submit", g.rev, null); }
  };
  return (
    <>
      {node}
      <SSection title={tx("fin.7")} />
      {form ? <AppText color={thm.x.subtitle} style={{ fontSize: 12 }}>{tx("fin.8", { n: form["version"] })}</AppText> : null}
      <StaffActions>
        <Button title={tx("fin.9")} variant={own ? "secondary" : "primary"} onPress={() => setOwn(false)} />
        <Button title={tx("fin.10")} variant={own ? "primary" : "secondary"} onPress={() => setOwn(true)} />
        <Button title={incl ? tx("fin.11", { rate }) : tx("fin.12")} variant="secondary" onPress={() => setIncl(!incl)} />
      </StaffActions>
      {own ? <SelectField label={tx("fin.13")} value={school} onChange={setSchool} options={ownSchools.map((s) => ({ value: s.id, label: s.name }))} />
        : <SelectField label={tx("fin.14")} value={custody || null} onChange={setCustody} placeholder={tx("fin.15")} options={(custodies.data ?? []).map((c: Row) => ({ value: c.id, label: tx("fin.16", { ref: c.ref, holder: c.holder, available: sar(c.bal?.available) }) }))} />}
      {rows.map((r, i) => (
        <View key={r.k} style={{ gap: 6, opacity: r.id ? 0.7 : 1 }}>
          <StaffRow icon={Receipt} tone={r.err ? "danger" : r.id ? "mint" : "muted"} title={tx("fin.17", { n: n2(i + 1) })} lines={[r.err || (r.id ? tx("fin.18") : tx("fin.19", { total: sar(calc[i]!.total), vat: sar(calc[i]!.vat) }))]} />
          <DateField label={lab("purchase_date", tx("fin.20"))} value={r.date} onChange={(v) => upd(i, { date: v })} max={todayRiyadh()} />
          <TextField label={lab("supplier", tx("fin.21"))} value={r.supplier} onChangeText={(v) => upd(i, { supplier: v })} editable={!r.id} />
          {shown("invoice_no") ? <TextField label={lab("invoice_no", tx("fin.22"))} value={r.invoice_no} onChangeText={(v) => upd(i, { invoice_no: v })} ltr editable={!r.id} /> : null}
          <TextField label={lab("description", tx("fin.23"))} value={r.description} onChangeText={(v) => upd(i, { description: v })} editable={!r.id} />
          {shown("category") && me.categories.length > 0 ? <SelectField label={lab("category", tx("fin.24"))} value={r.category_id || null} onChange={(v) => upd(i, { category_id: v })} placeholder={tx("fin.25")} options={[{ value: "", label: tx("fin.25") }, ...me.categories.map((c) => ({ value: c.id, label: c.name }))]} /> : null}
          <TextField label={tx("fin.26")} value={r.amount} onChangeText={(v) => upd(i, { amount: money(v) })} keyboardType="decimal-pad" ltr editable={!r.id} />
          {cfields.map((f) => { const k = String(f["key"]); const l = `${f["label"]}${f["required"] ? " *" : ""}`; const sc = (v: string) => upd(i, { custom: { ...r.custom, [k]: v } });
            return f["type"] === "choice" ? <SelectField key={k} label={l} value={r.custom[k] || null} onChange={sc} placeholder="—" options={((f["options"] ?? []) as string[]).map((o) => ({ value: o, label: o }))} />
              : f["type"] === "date" ? <DateField key={k} label={l} value={r.custom[k] ?? ""} onChange={sc} />
              : <TextField key={k} label={l} value={r.custom[k] ?? ""} onChangeText={(v) => sc(f["type"] === "number" ? money(v) : v)} />; })}
          {fileFields.map((f) => r.id ? <FileField key={String(f["key"])} id={r.id} label={`${f["label"]}${f["required"] ? " *" : ""}`} /> : <Callout key={String(f["key"])}>{tx("fin.27", { n: f["label"] })}</Callout>)}
          {shown("notes") ? <TextField label={lab("notes", tx("fin.28"))} value={r.notes} onChangeText={(v) => upd(i, { notes: v })} editable={!r.id} /> : null}
          <StaffActions>
            <Button title={r.tax ? tx("fin.29") : tx("fin.30")} variant="secondary" onPress={() => upd(i, { tax: !r.tax })} />
            {rows.length > 1 && !r.id ? <Button title={tx("fin.31")} variant="ghost" onPress={() => setRows(rows.filter((_, j) => j !== i))} /> : null}
          </StaffActions>
        </View>
      ))}
      {rows.length < 50 ? <StaffActions><Button title={tx("fin.32")} variant="secondary" onPress={() => setRows([...rows, blank()])} /></StaffActions> : null}
      <Callout>{tx("fin.34", { length: n2(filled.length), net: sar(tot.net), vat: sar(tot.vat), total: sar(tot.total), n: sel ? tx("fin.33", { available: sar(sel.bal?.available) }) : "" })}</Callout>
      <StaffActions>
        <Button title={tx("fin.35")} disabled={busy} onPress={() => void run(finish, tx("fin.36"), onDone)} />
        <Button title={tx("fin.37")} variant="secondary" disabled={busy} onPress={() => void run(async () => { await saveRows(); }, tx("fin.38"))} />
        <Button title={tx("fin.39")} variant="ghost" onPress={onCancel} />
      </StaffActions>
    </>
  );
};
