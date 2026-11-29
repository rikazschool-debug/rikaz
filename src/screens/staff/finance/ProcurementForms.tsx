import React, { useMemo, useState } from "react";
import { View } from "react-native";
import { AppText, TextField } from "../../../components/ui";
import { SSearch, SSection } from "../../../components/student/SKit";
import { SelectField } from "../../../components/SelectField";
import { DateField } from "../../../components/DateField";
import { StaffBtn as Button, StaffActions, StaffRow, useRunner } from "../../../components/staff/StaffKit";
import { UserRound } from "../../../lib/icons";
import { useLoad } from "../../../hooks/useLoad";
import {
  custodyList, custodySave, custodySaveApprove, custodyAction, expenseSave, expenseAction, expenseGet, pcForms, holderCandidates, holderFacets, needAction, needList, needSave, myNeeds, newKey, requestAction, requestGet, requestSave, custodyGet,
  type PcMe, type Row,
} from "../../../api/staff-finance";
import { R_KIND, calcLine, n2, num, sar, todayRiyadh } from "./shared";
import { Attachments, Callout } from "./ui";

type FormProps = { org: string; me: PcMe; onDone: (id: string) => void; onCancel: () => void };
const PERSON_ROLE: Record<string, string> = { org_owner: "مالك المؤسسة", principal: "مدير المدرسة", vice_principal: "وكيل", dept_head: "رئيس قسم", supervisor: "مشرف تربوي", student_affairs: "شؤون الطلاب", teacher: "معلم", student: "طالب", guardian: "ولي أمر", counselor: "مرشد", nurse: "التوجيه الصحي", security: "الأمن" };
const money = (v: string) => v.replace(/[٠-٩]/g, (c) => String("٠١٢٣٤٥٦٧٨٩".indexOf(c))).replace(/[^0-9.]/g, "");

/** بديل PeoplePicker: بحث ضمن نفس مجموعة الصلاحيات (people_pick) ثم اختيار شخص واحد. */
const HolderPicker: React.FC<{ org: string; school: string | null; purpose: string; value: string; onChange: (id: string, name: string) => void; label: string; exclude?: string[] }> = ({ org, school, purpose, value, onChange, label, exclude }) => {
  const [q, setQ] = useState(""); const [role, setRole] = useState(""); const [dept, setDept] = useState(""); const [branch, setBranch] = useState("");
  const fq = useLoad(() => holderFacets(org, school, purpose), [org, school, purpose]);
  const l = useLoad(() => holderCandidates(org, school, purpose, q, { role, dept, branch }), [org, school, purpose, q, role, dept, branch]);
  const rows = (l.data ?? []).filter((p: Row) => !(exclude ?? []).includes(p.user_id));
  const fac = (k: string) => (fq.data ?? []).filter((f: Row) => f.kind === k);
  const opts = (k: string, all: string, map?: Record<string, string>) => [{ value: "", label: all }, ...fac(k).map((f: Row) => ({ value: String(f.id), label: map?.[f.id] ?? String(f.label ?? f.id) }))];
  return (
    <>
      <SSection title={label} />
      <SSearch value={q} onChange={setQ} placeholder="ابحث بالاسم" label="بحث عن شخص" />
      {fac("role").length > 1 ? <SelectField label="الفئة" value={role} onChange={setRole} options={opts("role", "كل الفئات", PERSON_ROLE)} /> : null}
      {fac("dept").length > 0 ? <SelectField label="القسم" value={dept} onChange={setDept} options={opts("dept", "كل الأقسام")} /> : null}
      {fac("branch").length > 1 ? <SelectField label="الفرع" value={branch} onChange={setBranch} options={opts("branch", "كل الفروع")} /> : null}
      {l.loading ? <AppText color="#6B7F79" style={{ fontSize: 12.5 }}>جارٍ التحميل…</AppText> : null}
      {l.error ? <AppText color="#B42318" style={{ fontSize: 12.5 }}>تعذّر تحميل القائمة (لا تملك صلاحية هذا الغرض).</AppText> : null}
      {!l.loading && !l.error && rows.length === 0 ? <AppText color="#6B7F79" style={{ fontSize: 12.5 }}>لا نتائج ضمن نطاقك.</AppText> : null}
      {rows.slice(0, 50).map((p: Row) => (
        <StaffRow key={p.user_id} icon={UserRound} tone={value === p.user_id ? "mint" : "muted"} title={p.full_name} lines={[`${(p.roles ?? []).map((r: string) => PERSON_ROLE[r] ?? r).join("، ")}${p.dept_name ? ` · ${p.dept_name}` : ""}${fac("branch").length > 1 ? ` · ${p.school_name}` : ""}`]} chips={value === p.user_id ? [{ label: "محدد", tone: "mint" }] : []} onPress={() => onChange(p.user_id, p.full_name)} />
      ))}
      {(l.data?.[0]?.total ?? 0) > 50 ? <AppText color="#6B7F79" style={{ fontSize: 12 }}>يعرض أول 50؛ ضيّق البحث.</AppText> : null}
    </>
  );
};

export const CustodyForm: React.FC<FormProps & { initial?: Row }> = ({ org, me, initial, onDone, onCancel }) => {
  const schoolsAll = me.schools.filter((s) => me.create_schools.includes(s.id));
  const [unit, setUnit] = useState<string>("branch");
  const [school, setSchool] = useState<string>(initial?.school_id ?? schoolsAll[0]?.id ?? "");
  const [extra, setExtra] = useState<string[]>(initial?.school_ids ?? []);
  const [amount, setAmount] = useState(initial?.amount != null ? String(initial.amount) : "");
  const [purpose, setPurpose] = useState(initial?.purpose ?? "");
  const [due, setDue] = useState<string>(initial?.settle_due ?? "");
  const [holder, setHolder] = useState<string>(initial?.holder_id ?? "");
  const [key] = useState(newKey);
  const { busy, run, node } = useRunner();
  const canOthers = me.caps.create === "org" || me.caps.create === "branch" || me.is_owner;
  const ownerDirect = me.is_owner && !initial;
  const pickPurpose = unit === "mt_bus" ? "pc_holder_mt_bus" : unit === "mt_school" ? "pc_holder_mt_school" : "pc_holder";
  if (!me.create_schools.length) return <Callout>لا تملك طلب عهدة. اطلب من مالك المؤسسة منحك صلاحية الإنشاء.</Callout>;
  const base = () => ({ school, schoolIds: extra.filter((x) => x !== school), purpose, amount: Number(amount), due: due || null });
  const save = async (submit: boolean) => {
    if (!school) { setMsg("اختر الفرع"); return; }
    if (canOthers && !holder) { setMsg("اختر مسؤول المشتريات المنسوب إليه العهدة"); return; }
    await run(async () => {
      const id = await custodySave({ org, id: initial?.id ?? null, ...base(), holder: holder || me.me, rev: initial?.rev ?? 0, key: initial ? null : key });
      if (submit) { const g = await custodyGet(id); await custodyAction(id, "submit", g.rev, null); }
      onDone(id);
    }, submit ? "أُرسلت العهدة للاعتماد" : "حُفظت المسودة");
  };
  const saveApprove = async () => {
    if (!holder || holder === me.me) { setMsg("اختر مستلم العهدة"); return; }
    await run(async () => onDone(await custodySaveApprove({ org, ...base(), holder, key })), "حُفظت العهدة واعتُمدت للمستلم");
  };
  const [m, setMsg] = useState("");
  return (
    <>
      <SSection title={initial ? `تعديل ${initial.ref}` : canOthers ? "إضافة عهدة" : "طلب عهدة جديدة"} />
      {ownerDirect ? <Callout>حدّد الجهة المستفيدة ومستلم العهدة؛ تُعتمد العهدة فور الحفظ.</Callout> : null}
      <SelectField label="الجهة المستفيدة" value={unit === "branch" ? school : unit} onChange={(v) => { setHolder(""); if (v === "mt_bus" || v === "mt_school") setUnit(v); else { setUnit("branch"); setSchool(v); } }}
        options={[...schoolsAll.map((s) => ({ value: s.id, label: s.name })), ...(canOthers ? [{ value: "mt_bus", label: "صيانة الباصات" }, { value: "mt_school", label: "صيانة المدارس" }] : [])]} />
      {unit !== "branch" ? <SelectField label="الفرع المقيّدة عليه العهدة" value={school} onChange={setSchool} options={schoolsAll.map((s) => ({ value: s.id, label: s.name }))} /> : null}
      <TextField label="المبلغ (ريال سعودي)" value={amount} onChangeText={(v) => setAmount(money(v))} keyboardType="decimal-pad" ltr />
      <TextField label="الغرض" value={purpose} onChangeText={setPurpose} multiline />
      <DateField label="موعد التسوية" value={due} onChange={setDue} min={todayRiyadh()} />
      {me.schools.length > 1 ? (
        <>
          <AppText weight="bold" color="#0F2A25" style={{ fontSize: 13 }}>فروع مستفيدة أخرى (اختياري)</AppText>
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
            {me.schools.filter((s) => s.id !== school).map((s) => <Button key={s.id} title={s.name} variant={extra.includes(s.id) ? "primary" : "secondary"} onPress={() => setExtra(extra.includes(s.id) ? extra.filter((x) => x !== s.id) : [...extra, s.id])} />)}
          </View>
        </>
      ) : null}
      {canOthers
        ? <HolderPicker key={unit + school} org={org} school={unit === "branch" ? school || null : null} purpose={pickPurpose} value={holder} onChange={(id) => setHolder(id)}
            label={unit === "branch" ? "مستلم العهدة (من له صلاحية استلام العهد في الفرع)" : unit === "mt_bus" ? "مستلم العهدة (مدير أو مسؤول صيانة الباصات)" : "مستلم العهدة (مدير أو مسؤول صيانة المدارس)"} />
        : <Callout>المستلم: أنت (صلاحيتك تشمل عهدك الخاصة فقط).</Callout>}
      {m ? <Callout>{m}</Callout> : null}
      <StaffActions>
        {ownerDirect ? <Button title="حفظ واعتماد" disabled={busy} onPress={() => void saveApprove()} /> : <Button title="حفظ وإرسال للاعتماد" disabled={busy} onPress={() => void save(true)} />}
        <Button title="حفظ مسودة" variant="secondary" disabled={busy} onPress={() => void save(false)} />
        <Button title="إلغاء" variant="ghost" onPress={onCancel} />
      </StaffActions>
      {node}
    </>
  );
};

type Line = { description: string; amount: string; taxable: boolean; need_line_id?: string; qty?: string };
export const ExpenseForm: React.FC<FormProps & { initial?: Row; custodyId?: string; needId?: string; corrects?: Row }> = ({ org, me, initial, custodyId, needId, corrects, onDone, onCancel }) => {
  const custodies = useLoad(() => custodyList({ org, limit: 200 }).then((r) => r.rows.filter((c: Row) => c.status === "disbursed" || c.status === "settling")), [org]);
  const needs = useLoad(() => myNeeds(org), [org]);
  const ownSchools = me.schools.filter((s) => me.create_schools.includes(s.id));
  const [own, setOwn] = useState<boolean>(initial?.own_funds ?? false);
  const [custody, setCustody] = useState<string>(initial?.custody_id ?? corrects?.custody_id ?? custodyId ?? "");
  const [school, setSchool] = useState<string>(initial?.school_id ?? ownSchools[0]?.id ?? "");
  const [d, setD] = useState({ description: initial?.description ?? (corrects ? `تصحيح ${corrects.ref}` : ""), supplier: initial?.supplier ?? corrects?.supplier ?? "", invoice_no: initial?.invoice_no ?? "", invoice_date: initial?.invoice_date ?? "", purchase_date: initial?.purchase_date ?? todayRiyadh(), category_id: initial?.category_id ?? corrects?.category_id ?? "", notes: initial?.notes ?? "" });
  const [tax, setTax] = useState<boolean>(initial?.tax_invoice ?? corrects?.tax_invoice ?? false);
  const [incl, setIncl] = useState<boolean>(initial?.vat_inclusive ?? corrects?.vat_inclusive ?? me.settings?.vat_inclusive ?? false);
  const [lines, setLines] = useState<Line[]>(initial?.lines?.map((l: Row) => ({ description: l.description, amount: String(l.amount), taxable: l.taxable, need_line_id: l.need_line_id ?? "", qty: l.qty == null ? "" : String(l.qty) })) ?? [{ description: "", amount: "", taxable: true }]);
  const [pr, setPr] = useState<string>(initial?.purchase_request_id ?? needId ?? "");
  const [prefilled, setPrefilled] = useState(!!initial);
  const [key] = useState(newKey);
  const { busy, run, node } = useRunner();
  const formQ = useLoad(() => pcForms(org), [org]);
  const pubForm = (initial ? formQ.data?.versions.find((v) => v["id"] === initial?.form_id) : undefined) ?? formQ.data?.versions.find((v) => v["status"] === "published");
  const cfields = ((pubForm?.["fields"] ?? []) as Row[]);
  const [custom, setCustom] = useState<Record<string, string>>(initial?.custom ?? {});
  const need = needs.data?.find((n: Row) => n.id === pr);
  if (!prefilled && need) {
    setPrefilled(true);
    if (!own && !custody) setOwn(true);
    const rest = (need.lines as Row[]).filter((l) => Number(l.remaining) > 0);
    if (rest.length) setLines(rest.map((l) => ({ description: l.description, amount: "", taxable: true, need_line_id: l.id, qty: String(l.remaining) })));
  }
  const rate = Number(initial?.vat_rate ?? me.settings?.vat_rate ?? 15);
  const preview = useMemo(() => lines.map((l) => calcLine(Number(l.amount) || 0, tax && l.taxable, rate, incl)), [lines, tax, rate, incl]);
  const tot = preview.reduce((a, p) => ({ net: num(a.net + p.net), vat: num(a.vat + p.vat), total: num(a.total + p.total) }), { net: 0, vat: 0, total: 0 });
  const set = (k: keyof typeof d, v: string) => setD({ ...d, [k]: v });
  const upd = (i: number, p: Partial<Line>) => setLines(lines.map((x, j) => (j === i ? { ...x, ...p } : x)));
  const [files, setFiles] = useState<Row[]>([]);
  const save = async (submit: boolean) => {
    const body = { ...d, own_funds: own, custody_id: own ? null : custody, school_id: own ? school : null, benefit_school_id: null, corrects_id: corrects?.id ?? initial?.corrects_id ?? null, tax_invoice: tax, vat_inclusive: incl,
      category_id: d.category_id || null, custom, purchase_request_id: pr || null,
      lines: lines.map((l) => ({ description: l.description, amount: Number(l.amount), taxable: l.taxable, need_line_id: need ? l.need_line_id || null : null, qty: need && l.qty ? Number(l.qty) : null })) };
    const miss = cfields.find((f) => f["required"] && (f["type"] !== "file" || !!initial) && !String(custom[String(f["key"])] ?? "").trim());
    if (miss) { await run(async () => { throw new Error(`الحقل «${miss["label"]}» مطلوب`); }, ""); return; }
    await run(async () => {
      const id = await expenseSave(org, initial?.id ?? null, body, initial?.rev ?? 0, initial ? null : key);
      if (submit) { const g = await expenseGet(id); await expenseAction(id, "submit", g.rev, null); }
      onDone(id);
    }, submit ? "أُرسل للمراجعة" : "حُفظت المسودة — أرفق الفاتورة قبل الإرسال");
  };
  void files; void setFiles;
  return (
    <>
      <SSection title={initial ? `تعديل ${initial.ref}` : corrects ? `قيد تصحيح لـ ${corrects.ref}` : "تسجيل فاتورة"} />
      <StaffActions>
        <Button title="من عهدة" variant={own ? "secondary" : "primary"} onPress={() => setOwn(false)} />
        <Button title="من مالي الخاص" variant={own ? "primary" : "secondary"} onPress={() => setOwn(true)} />
      </StaffActions>
      {own ? <SelectField label="الفرع" value={school} onChange={setSchool} options={ownSchools.map((s) => ({ value: s.id, label: s.name }))} />
        : <SelectField label="العهدة" value={custody || null} onChange={setCustody} placeholder="— اختر —" options={(custodies.data ?? []).map((c: Row) => ({ value: c.id, label: `${c.ref} · ${c.holder} · المتاح ${sar(c.bal?.available)}` }))} />}
      {(needs.data ?? []).length > 0 ? <SelectField label="طلب احتياج مرتبط (اختياري)" value={pr || null} onChange={setPr} placeholder="بدون" options={[{ value: "", label: "بدون" }, ...(needs.data ?? []).map((n: Row) => ({ value: n.id, label: `${n.ref} · ${n.purpose}` }))]} /> : null}
      <TextField label="الوصف" value={d.description} onChangeText={(v) => set("description", v)} />
      <TextField label="المورد" value={d.supplier} onChangeText={(v) => set("supplier", v)} />
      <TextField label="رقم الفاتورة" value={d.invoice_no} onChangeText={(v) => set("invoice_no", v)} ltr />
      <DateField label="تاريخ الفاتورة" value={d.invoice_date} onChange={(v) => set("invoice_date", v)} max={todayRiyadh()} />
      <DateField label="تاريخ الشراء" value={d.purchase_date} onChange={(v) => set("purchase_date", v)} max={todayRiyadh()} />
      {me.categories.length > 0 ? <SelectField label="التصنيف" value={d.category_id || null} onChange={(v) => set("category_id", v)} placeholder="بدون" options={[{ value: "", label: "بدون" }, ...me.categories.map((c) => ({ value: c.id, label: c.name }))]} /> : null}
      <StaffActions>
        <Button title={tax ? "فاتورة ضريبية" : "غير ضريبية"} variant={tax ? "primary" : "secondary"} onPress={() => setTax(!tax)} />
        {tax ? <Button title={incl ? "الأسعار شاملة الضريبة" : "الضريبة مضافة"} variant="secondary" onPress={() => setIncl(!incl)} /> : null}
      </StaffActions>
      <SSection title="البنود" />
      {lines.map((l, i) => (
        <View key={i} style={{ gap: 6 }}>
          <TextField label={`وصف البند ${n2(i + 1)}`} value={l.description} onChangeText={(v) => upd(i, { description: v })} />
          <TextField label="المبلغ" value={l.amount} onChangeText={(v) => upd(i, { amount: money(v) })} keyboardType="decimal-pad" ltr />
          {need ? <TextField label="الكمية من طلب الاحتياج" value={l.qty ?? ""} onChangeText={(v) => upd(i, { qty: money(v) })} keyboardType="decimal-pad" ltr /> : null}
          <StaffActions>
            {tax ? <Button title={l.taxable ? "خاضع للضريبة" : "غير خاضع"} variant="secondary" onPress={() => upd(i, { taxable: !l.taxable })} /> : null}
            {lines.length > 1 ? <Button title="حذف البند" variant="ghost" onPress={() => setLines(lines.filter((_, j) => j !== i))} /> : null}
          </StaffActions>
        </View>
      ))}
      <StaffActions><Button title="إضافة بند" variant="secondary" onPress={() => setLines([...lines, { description: "", amount: "", taxable: true }])} /></StaffActions>
      <Callout>قبل الضريبة {sar(tot.net)} · الضريبة {sar(tot.vat)} · الإجمالي {sar(tot.total)} (معاينة فقط؛ القيم المعتمدة يحسبها الخادم).</Callout>
      {cfields.map((f) => { const k = String(f["key"]); const lab = `${f["label"]}${f["required"] ? " *" : ""}`; const sc = (v: string) => setCustom({ ...custom, [k]: v });
        if (f["type"] === "file") return initial ? <Attachments key={k} entity="expense" id={initial.id} files={initial.files ?? []} editable select={custom[k] ?? ""} onSelect={sc} onChange={() => undefined} label={lab} /> : <Callout key={k}>{`${lab}: احفظ الفاتورة كمسودة أولًا، ثم ارفع الملف واخترْه لهذا الحقل.`}</Callout>;
        return f["type"] === "choice" ? <SelectField key={k} label={lab} value={custom[k] || null} onChange={sc} placeholder="—" options={((f["options"] ?? []) as string[]).map((o) => ({ value: o, label: o }))} />
          : f["type"] === "date" ? <DateField key={k} label={lab} value={custom[k] ?? ""} onChange={sc} />
          : <TextField key={k} label={lab} value={custom[k] ?? ""} onChangeText={(v) => sc(f["type"] === "number" ? money(v) : v)} {...(f["type"] === "longtext" ? { multiline: true } : {})} {...(f["type"] === "number" ? { keyboardType: "decimal-pad" as const, ltr: true } : {})} />; })}
      <TextField label="ملاحظات" value={d.notes} onChangeText={(v) => set("notes", v)} multiline />
      {initial ? <Attachments entity="expense" id={initial.id} files={initial.files ?? []} editable onChange={() => undefined} label="مرفقات الفاتورة" /> : <Callout>بعد الحفظ كمسودة يمكنك إرفاق صورة الفاتورة من صفحة الفاتورة قبل الإرسال للمراجعة.</Callout>}
      <StaffActions>
        <Button title="حفظ وإرسال للمراجعة" disabled={busy} onPress={() => void save(true)} />
        <Button title="حفظ مسودة" variant="secondary" disabled={busy} onPress={() => void save(false)} />
        <Button title="إلغاء" variant="ghost" onPress={onCancel} />
      </StaffActions>
      {node}
    </>
  );
};

const HINT: Record<string, string> = {
  topup: "يزيد الرصيد فقط بعد الاعتماد ثم الصرف الفعلي بإثبات.", settlement: "تتحول العهدة إلى «تحت التسوية». الإغلاق لاحقًا بعد المطابقة وتصفير المتبقي.", purchase: "اعتماده لا يخصم من الرصيد ولا يُعد إثبات دفع.",
  adjust: "عجز (سالب) أو زيادة (موجبة) بسبب واضح، ويُنفذ كقيد بعد اعتماد شخص آخر.", transfer: "يُعتمد ثم يتسلّمها الشخص الجديد؛ تُغلق العهدة الحالية وتُفتح له عهدة بالرصيد نفسه.",
};
export const RequestForm: React.FC<FormProps & { initial?: Row }> = ({ org, me, initial, onDone, onCancel }) => {
  const [kind, setKind] = useState<string>(initial?.kind ?? "topup");
  const [custody, setCustody] = useState<string>(initial?.custody_id ?? "");
  const [amount, setAmount] = useState(initial?.amount != null ? String(Math.abs(Number(initial.amount))) : "");
  const [purpose, setPurpose] = useState(initial?.purpose ?? ""); const [supplier, setSupplier] = useState(initial?.supplier ?? ""); const [cat, setCat] = useState(initial?.category_id ?? "");
  const [school, setSchool] = useState<string>(initial?.school_id ?? me.create_schools[0] ?? "");
  const [to, setTo] = useState<string>(initial?.to_holder ?? "");
  const [sign, setSign] = useState<"-" | "+">(initial?.amount != null && Number(initial.amount) > 0 ? "+" : "-");
  const [key] = useState(newKey); const { busy, run, node } = useRunner();
  const custodies = useLoad(() => custodyList({ org, limit: 200 }).then((r) => r.rows.filter((c: Row) => ["approved", "disbursed", "settling"].includes(c.status))), [org]);
  const sel = custodies.data?.find((c: Row) => c.id === custody);
  const needsAmount = ["topup", "purchase", "adjust"].includes(kind);
  const save = async (submit: boolean) => {
    const amt = needsAmount ? (kind === "adjust" ? Number(`${sign}${Math.abs(Number(amount))}`) : Number(amount)) : null;
    const d = { kind, custody_id: custody || null, amount: amt, purpose, supplier: supplier || null, category_id: cat || null, school_id: custody ? null : school, to_holder: to || null };
    await run(async () => {
      const id = await requestSave(org, initial?.id ?? null, d, initial?.rev ?? 0, initial?.id ? null : key);
      if (submit) { const g = await requestGet(id); await requestAction(id, "submit", g.rev, null); }
      onDone(id);
    }, submit ? "أُرسل الطلب" : "حُفظت المسودة — يمكنك إرفاق المستندات قبل الإرسال");
  };
  return (
    <>
      <SSection title={initial?.id ? `تعديل ${initial.ref}` : "طلب جديد"} />
      <Callout>{HINT[kind]}</Callout>
      {!initial?.id ? <SelectField label="نوع الطلب" value={kind} onChange={setKind} options={Object.entries(R_KIND).filter(([k]) => k !== "need").map(([value, label]) => ({ value, label }))} /> : null}
      <SelectField label={`العهدة${kind === "purchase" ? " (اختياري)" : ""}`} value={custody || null} onChange={setCustody} placeholder="— اختر —" options={[...(kind === "purchase" ? [{ value: "", label: "بدون" }] : []), ...(custodies.data ?? []).map((c: Row) => ({ value: c.id, label: `${c.ref} · ${c.holder} · المتاح ${sar(c.bal?.available)}` }))]} />
      {sel ? <Callout>الرصيد {sar(sel.bal.book)} · المعلّق {sar(sel.bal.pending)} · المتاح {sar(sel.bal.available)}</Callout> : null}
      {kind === "purchase" && !custody ? <SelectField label="الفرع" value={school} onChange={setSchool} options={me.schools.filter((s) => me.create_schools.includes(s.id)).map((s) => ({ value: s.id, label: s.name }))} /> : null}
      {kind === "adjust" ? <SelectField label="نوع الفرق" value={sign} onChange={(v) => setSign(v as "-" | "+")} options={[{ value: "-", label: "عجز −" }, { value: "+", label: "زيادة +" }]} /> : null}
      {needsAmount ? <TextField label={kind === "purchase" ? "المبلغ التقديري (ريال)" : kind === "adjust" ? "مبلغ الفرق (ريال)" : "المبلغ (ريال)"} value={amount} onChangeText={(v) => setAmount(money(v))} keyboardType="decimal-pad" ltr /> : null}
      {kind === "purchase" ? <>
        <TextField label="المورد المتوقع" value={supplier} onChangeText={setSupplier} />
        {me.categories.length > 0 ? <SelectField label="التصنيف" value={cat || null} onChange={setCat} placeholder="بدون" options={[{ value: "", label: "بدون" }, ...me.categories.map((c) => ({ value: c.id, label: c.name }))]} /> : null}
      </> : null}
      <TextField label={kind === "adjust" ? "سبب الفرق" : "الغرض"} value={purpose} onChangeText={setPurpose} multiline />
      {kind === "transfer" ? <HolderPicker org={org} school={sel?.school_id ?? null} purpose="pc_transfer" value={to} onChange={(id) => setTo(id)} label="المستلم الجديد" exclude={sel ? [sel.holder_id] : []} /> : null}
      <StaffActions>
        <Button title="حفظ وإرسال" disabled={busy} onPress={() => void save(true)} />
        <Button title="حفظ مسودة" variant="secondary" disabled={busy} onPress={() => void save(false)} />
        <Button title="إلغاء" variant="ghost" onPress={onCancel} />
      </StaffActions>
      {node}
    </>
  );
};

type NLine = { description: string; qty: string; unit_price: string; category_id: string };
export const NeedForm: React.FC<FormProps & { initial?: Row }> = ({ org, me, initial, onDone, onCancel }) => {
  const meta = useLoad(() => needList(org, { status: "draft" }), [org]);
  const [school, setSchool] = useState<string>(initial?.school_id ?? ""); const [purpose, setPurpose] = useState<string>(initial?.purpose ?? "");
  const [lines, setLines] = useState<NLine[]>(initial?.lines?.map((l: Row) => ({ description: l.description, qty: String(l.qty), unit_price: l.unit_price == null ? "" : String(l.unit_price), category_id: l.category_id ?? "" })) ?? [{ description: "", qty: "1", unit_price: "", category_id: "" }]);
  const [key] = useState(newKey); const { busy, run, node } = useRunner();
  const schools = meta.data?.schools ?? [];
  const sch = school || schools[0]?.id || "";
  const est = lines.reduce((a, l) => a + (Number(l.qty) || 0) * (Number(l.unit_price) || 0), 0);
  const upd = (i: number, k: keyof NLine, v: string) => setLines(lines.map((x, j) => (j === i ? { ...x, [k]: v } : x)));
  const save = () => run(async () => onDone(await needSave(org, initial?.id ?? null, { school_id: sch, purpose, lines: lines.map((l) => ({ description: l.description, qty: Number(l.qty), unit_price: l.unit_price === "" ? null : Number(l.unit_price), category_id: l.category_id || null })) }, initial?.rev ?? 0, initial ? null : key)), "حُفظ طلب الاحتياج — راجعه ثم اعتمده");
  return (
    <>
      <SSection title={initial ? `تعديل ${initial.ref}` : "طلب احتياج جديد"} />
      <Callout>بعد الحفظ راجع الطلب واعتمده ليصل إلى مسؤول المشتريات.</Callout>
      {!initial ? <SelectField label="المدرسة" value={sch || null} onChange={setSchool} options={schools.map((s) => ({ value: s.id, label: s.name }))} /> : null}
      <TextField label="الغرض (مثل: قرطاسية الفصل الثاني)" value={purpose} onChangeText={setPurpose} />
      <SSection title="البنود المطلوبة" />
      {lines.map((l, i) => (
        <View key={i} style={{ gap: 6 }}>
          <TextField label={`الصنف ${n2(i + 1)}`} value={l.description} onChangeText={(v) => upd(i, "description", v)} />
          <TextField label="الكمية" value={l.qty} onChangeText={(v) => upd(i, "qty", money(v))} keyboardType="decimal-pad" ltr />
          <TextField label="سعر تقديري للوحدة" value={l.unit_price} onChangeText={(v) => upd(i, "unit_price", money(v))} keyboardType="decimal-pad" ltr />
          {me.categories.length > 0 ? <SelectField label="التصنيف" value={l.category_id || null} onChange={(v) => upd(i, "category_id", v)} placeholder="بلا تصنيف" options={[{ value: "", label: "بلا تصنيف" }, ...me.categories.map((c) => ({ value: c.id, label: c.name }))]} /> : null}
          {lines.length > 1 ? <StaffActions><Button title="حذف البند" variant="ghost" onPress={() => setLines(lines.filter((_, j) => j !== i))} /></StaffActions> : null}
        </View>
      ))}
      {lines.length < 50 ? <StaffActions><Button title="إضافة بند" variant="secondary" onPress={() => setLines([...lines, { description: "", qty: "1", unit_price: "", category_id: "" }])} /></StaffActions> : null}
      {est > 0 ? <Callout>التقدير الإجمالي {sar(est)}</Callout> : null}
      <StaffActions><Button title="حفظ" disabled={busy || !sch} onPress={() => void save()} /><Button title="إلغاء" variant="ghost" onPress={onCancel} /></StaffActions>
      {node}
    </>
  );
};
