import React, { useState } from "react";
import { Pressable, View } from "react-native";
import { AppText, TextField } from "../../../components/ui";
import { SChips, SCard, SSection } from "../../../components/student/SKit";
import { SelectField } from "../../../components/SelectField";
import { DateField } from "../../../components/DateField";
import { StaffBtn as Button, StaffActions, StaffRow, useRunner, useStaffAsk } from "../../../components/staff/StaffKit";
import { Banknote } from "../../../lib/icons";
import { useLoad } from "../../../hooks/useLoad";
import { sfActiveStudents, sfCopyPrices, sfDueApply, sfPriceDueSave, sfRepriceApply, sfRepricePreview, sfSetup, sfSetupSave, type Row } from "../../../api/staff-finance";
import { KIND_LABEL, TRANSPORT_LABEL, money, num } from "./sfLabels";
import { Callout, Facts } from "./ui";

const PRICE_STATUS: Record<string, string> = { draft: "مسودة", approved: "معتمدة", inactive: "معطلة" };
const DISCOUNT_STATUS: Record<string, string> = { active: "نشط", scheduled: "مجدول", expired: "منتهي", disabled: "معطل" };
const TRANSPORT_TYPES = ["round_trip", "outbound", "return"];
type Tab = "tuition" | "transport" | "discounts";
const yearLabel = (n: unknown) => String(n ?? "");

/** المبلغ الصحيح فقط: رقم غير سالب (يقبل الأرقام العربية). */
const toNum = (s: string) => Number(s.replace(/[٠-٩]/g, (c) => String("٠١٢٣٤٥٦٧٨٩".indexOf(c))).replace("٫", "."));

const Toggle: React.FC<{ on: boolean; label: string; onPress: () => void }> = ({ on, label, onPress }) => (
  <Pressable accessibilityRole="checkbox" accessibilityState={{ checked: on }} onPress={onPress} style={{ paddingHorizontal: 12, paddingVertical: 7, borderRadius: 999, backgroundColor: on ? "#0F766E" : "#EEF3F1" }}>
    <AppText color={on ? "#FFFFFF" : "#0F2A25"} style={{ fontSize: 12.5 }}>{label}</AppText>
  </Pressable>
);
const Multi: React.FC<{ label: string; options: { id: string; name: string }[]; value: string[]; onChange: (v: string[]) => void }> = ({ label, options, value, onChange }) => (
  <View style={{ gap: 6 }}>
    <AppText weight="bold" color="#0F2A25" style={{ fontSize: 13 }}>{label} <AppText color="#6B7F79" style={{ fontSize: 11.5 }}>(بلا تحديد = الكل)</AppText></AppText>
    <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>{options.map((o) => <Toggle key={o.id} on={value.includes(o.id)} label={o.name} onPress={() => onChange(value.includes(o.id) ? value.filter((x) => x !== o.id) : [...value, o.id])} />)}</View>
  </View>
);

/** «تهيئة الرسوم» (مالك المنصة فقط): أسعار الرسوم والنقل والخصومات، نسخ عام، تواريخ استحقاق، وتطبيق السعر على الحاليين. */
export const SfFeeSetup: React.FC<{ school: string }> = ({ school }) => {
  const q = useLoad(() => sfSetup(school), [school]);
  const [yearId, setYearId] = useState(""); const [tab, setTab] = useState<Tab>("tuition"); const [from, setFrom] = useState("");
  const ask = useStaffAsk(); const { busy, run, node } = useRunner();
  const d = q.data as Row | null;
  if (q.loading && !d) return <AppText color="#6B7F79">جارٍ التحميل…</AppText>;
  if (q.error || !d) return <Callout>لا تتوفر لك صلاحية تهيئة الرسوم (لمالك المنصة فقط).</Callout>;
  const years = (d.years ?? []) as Row[]; const cur = years.find((y) => y.is_current) ?? years[0];
  const year = yearId || String(cur?.id ?? "");
  const others = years.filter((y) => y.id !== year);
  const setup = { prices: (d.prices ?? []) as Row[], discounts: (d.discounts ?? []) as Row[], grades: (d.grades ?? []) as Row[], schools: (d.schools ?? []) as Row[] };
  const copy = async () => {
    if (!(await ask.confirm("نسخ الأسعار", "تُنسخ الأسعار كمسودات للعام المختار، دون استبدال الأسعار الموجودة. متابعة؟", "نسخ"))) return;
    try { const n = await sfCopyPrices(school, from, year); ask.info("تم النسخ", `نُسخ ${n} سعرًا كمسودة`); q.reload(); } catch (e) { await run(async () => { throw e; }, ""); }
  };
  return (
    <>
      {ask.node}{node}
      <SSection title="تهيئة الرسوم" />
      {!years.length ? <Callout>أضف عامًا دراسيًا للفرع أولًا من «السنوات والفصول».</Callout> : (
        <>
          <SelectField label="العام الدراسي" value={year} onChange={setYearId} options={years.map((y) => ({ value: String(y.id), label: yearLabel(y.name) }))} />
          {others.length ? (
            <SCard style={{ gap: 8 }}>
              <SelectField label="نسخ الأسعار من عام" value={from} onChange={setFrom} placeholder="اختر" options={others.map((y) => ({ value: String(y.id), label: yearLabel(y.name) }))} />
              <StaffActions><Button title="نسخ كمسودات" variant="secondary" disabled={!from || busy} onPress={() => void copy()} /></StaffActions>
            </SCard>
          ) : null}
          <AppText color="#6B7F79" style={{ fontSize: 12, lineHeight: 19 }}>تعديل الأسعار لا يغيّر مستحقات الطلاب المنشأة سابقًا؛ تحتفظ كل مستحقة بسعرها وقت إنشائها.</AppText>
          <SChips items={[{ key: "tuition" as Tab, label: "الرسوم الدراسية" }, { key: "transport" as Tab, label: "رسوم النقل" }, { key: "discounts" as Tab, label: "الخصومات" }]} value={tab} onChange={setTab} label="تهيئة الرسوم" />
          {tab === "tuition" ? <Prices school={school} year={year} setup={setup} kind="tuition" reload={q.reload} />
            : tab === "transport" ? <Prices school={school} year={year} setup={setup} kind="transport" reload={q.reload} />
            : <Discounts school={school} setup={setup} yearName={yearLabel(years.find((y) => y.id === year)?.name)} reload={q.reload} />}
        </>
      )}
    </>
  );
};

type SetupData = { prices: Row[]; discounts: Row[]; grades: Row[]; schools: Row[] };

const Prices: React.FC<{ school: string; year: string; setup: SetupData; kind: "tuition" | "transport"; reload: () => void }> = ({ school, year, setup, kind, reload }) => {
  const [stage, setStage] = useState(""); const [picked, setPicked] = useState<string[]>([]);
  const [edit, setEdit] = useState<{ keys: string[]; label: string; price?: Row } | null>(null);
  const [open, setOpen] = useState<string | null>(null);
  const ask = useStaffAsk(); const { busy, run, node } = useRunner();
  const prices = setup.prices.filter((p) => p.kind === kind && p.year_id === year);
  const stages = [...new Map(setup.grades.map((g) => [String(g.stage_id), String(g.stage)])).entries()];
  const rows: { key: string; title: string; sub: string; price?: Row }[] = kind === "tuition"
    ? setup.grades.filter((g) => !stage || String(g.stage_id) === stage).map((g) => ({ key: String(g.id), title: String(g.name), sub: String(g.stage ?? ""), price: prices.find((p) => p.grade_id === g.id) }))
    : TRANSPORT_TYPES.map((t) => ({ key: t, title: TRANSPORT_LABEL[t] ?? t, sub: "", price: prices.find((p) => p.transport_type === t) }));
  const save = (price: Row | undefined, key: string, v: { term1: number; term2: number; notes: string }) =>
    sfSetupSave(school, "price", price ? { id: price.id, ...v, status: "draft" } : kind === "tuition" ? { year_id: year, kind, grade_id: key, ...v, status: "draft" } : { year_id: year, kind, transport_type: key, ...v, status: "draft" });
  const setStatus = (p: Row, status: string) => run(() => sfSetupSave(school, "price", { id: p.id, term1: p.term1, term2: p.term2, notes: p.notes, status }), "تم الحفظ", reload);
  const deactivate = async (p: Row) => { if (await ask.confirm("تعطيل السعر", "تعطيل السعر يمنع إنشاء مستحقات جديدة به، ولا يغيّر المستحقات السابقة.", "تعطيل")) await setStatus(p, "inactive"); };
  return (
    <>
      {ask.node}{node}
      {kind === "tuition" ? (
        <>
          <SelectField label="المرحلة" value={stage} onChange={setStage} options={[{ value: "", label: "كل المراحل" }, ...stages.map(([id, n]) => ({ value: id, label: n }))]} />
          <StaffActions>
            <Button title={`تهيئة الصفوف المحددة (${picked.length})`} disabled={!picked.length} onPress={() => setEdit({ keys: picked, label: `رسوم ${picked.length} صفوف` })} />
            <Button title="تحديد غير المهيأة" variant="secondary" onPress={() => setPicked(rows.filter((r) => !r.price).map((r) => r.key))} />
          </StaffActions>
        </>
      ) : null}
      {!rows.length ? <Callout>لا توجد صفوف في الهيكل الأكاديمي لهذا الفرع.</Callout> : rows.map((r) => {
        const p = r.price;
        return (
          <StaffRow key={r.key} icon={Banknote} tone={p?.status === "approved" ? "mint" : "muted"} title={`${r.sub ? `${r.sub} — ` : ""}${r.title}`}
            lines={[p ? `الأول ${money(p.term1)} · الثاني ${money(p.term2)} · السنوي ${money(num(p.term1) + num(p.term2))}` : "غير مهيأة"]}
            chips={[{ label: p ? PRICE_STATUS[p.status] ?? p.status : "غير مهيأة" }]}>
            <StaffActions>
              {kind === "tuition" ? <Button title={picked.includes(r.key) ? "إلغاء التحديد" : "تحديد"} variant="ghost" onPress={() => setPicked(picked.includes(r.key) ? picked.filter((x) => x !== r.key) : [...picked, r.key])} /> : null}
              <Button title="تعديل" variant="secondary" onPress={() => setEdit({ keys: [r.key], label: `رسوم ${r.title}`, ...(p ? { price: p } : {}) })} />
              {p && p.status !== "approved" ? <Button title="اعتماد" variant="secondary" disabled={busy} onPress={() => void setStatus(p, "approved")} /> : null}
              {p ? <Button title={`الاستحقاق${p.due1 || p.due2 ? "" : " (غير محدد)"}`} variant="ghost" onPress={() => setOpen(open === `due${p.id}` ? null : `due${p.id}`)} /> : null}
              {p && p.status === "approved" ? <Button title="تطبيق على الحاليين" variant="ghost" onPress={() => setOpen(open === `rp${p.id}` ? null : `rp${p.id}`)} /> : null}
              {p && p.status !== "inactive" ? <Button title="تعطيل" variant="ghost" disabled={busy} onPress={() => void deactivate(p)} /> : null}
            </StaffActions>
            {p && open === `due${p.id}` ? <DueEditor p={p} onDone={reload} /> : null}
            {p && open === `rp${p.id}` ? <Reprice p={p} school={school} onDone={() => { setOpen(null); reload(); }} /> : null}
          </StaffRow>
        );
      })}
      {kind === "transport" ? <AppText color="#6B7F79" style={{ fontSize: 12, lineHeight: 19 }}>هذه الصفحة المصدر الوحيد لأسعار النقل؛ عند غياب سعر معتمد يرفض النظام الاشتراك بدل احتسابه صفرًا.</AppText> : null}
      {edit ? <PriceForm key={edit.keys.join(",")} label={edit.label} price={edit.price} onClose={() => setEdit(null)} onSave={async (v) => {
        const ok = await run(async () => { for (const k of edit.keys) await save(kind === "tuition" ? prices.find((x) => x.grade_id === k) : prices.find((x) => x.transport_type === k), k, v); }, "تم الحفظ", reload);
        if (ok) { setEdit(null); setPicked([]); }
      }} /> : null}
    </>
  );
};

const PriceForm: React.FC<{ label: string; price?: Row; onSave: (v: { term1: number; term2: number; notes: string }) => void; onClose: () => void }> = ({ label, price, onSave, onClose }) => {
  const [t1, setT1] = useState(price ? String(price.term1 ?? "") : ""); const [t2, setT2] = useState(price ? String(price.term2 ?? "") : ""); const [notes, setNotes] = useState(String(price?.notes ?? ""));
  const a = toNum(t1), b = toNum(t2); const ok = t1 !== "" && t2 !== "" && a >= 0 && b >= 0;
  return (
    <SCard style={{ gap: 10 }}>
      <AppText weight="bold" color="#0F2A25">{label}</AppText>
      <TextField label="رسوم الفصل الأول" value={t1} onChangeText={setT1} keyboardType="decimal-pad" />
      <TextField label="رسوم الفصل الثاني" value={t2} onChangeText={setT2} keyboardType="decimal-pad" />
      <AppText color="#0F2A25" style={{ fontSize: 13 }}>{`الإجمالي السنوي: ${ok ? money(a + b) : "—"}${ok && a + b === 0 ? " (رسوم صفرية معتمدة، تختلف عن غير المهيأة)" : ""}`}</AppText>
      <TextField label="ملاحظات" value={notes} onChangeText={setNotes} />
      <StaffActions><Button title="حفظ كمسودة" disabled={!ok} onPress={() => onSave({ term1: a, term2: b, notes })} /><Button title="إلغاء" variant="ghost" onPress={onClose} /></StaffActions>
    </SCard>
  );
};

const DueEditor: React.FC<{ p: Row; onDone: () => void }> = ({ p, onDone }) => {
  const [d1, setD1] = useState(String(p.due1 ?? "")); const [d2, setD2] = useState(String(p.due2 ?? "")); const [reason, setReason] = useState("");
  const ask = useStaffAsk(); const { busy, run, node } = useRunner();
  const apply = async () => {
    if (!(await ask.confirm("تطبيق التواريخ", "تطبيق التواريخ على المستحقات غير المسددة الحالية لهذا السعر؟", "تطبيق"))) return;
    await run(async () => { const n = await sfDueApply(String(p.id), reason); ask.info("تم", `حُدّث ${n} مستحق`); }, "", onDone);
  };
  return (
    <View style={{ gap: 8 }}>
      {ask.node}{node}
      <DateField label="الفصل الأول" value={d1} onChange={setD1} />
      <DateField label="الفصل الثاني" value={d2} onChange={setD2} />
      <StaffActions><Button title="حفظ (للمستحقات الجديدة)" disabled={busy} onPress={() => void run(() => sfPriceDueSave(String(p.id), d1 || null, d2 || null), "حُفظت تواريخ الاستحقاق للمستحقات الجديدة", onDone)} /></StaffActions>
      <AppText color="#6B7F79" style={{ fontSize: 12, lineHeight: 19 }}>المستحقات الموجودة تحتفظ بتاريخها. لتغييرها اكتب السبب ثم طبّق (بعد الحفظ).</AppText>
      <TextField label="السبب" value={reason} onChangeText={setReason} />
      <StaffActions><Button title="تطبيق على المستحقات غير المسددة" variant="secondary" disabled={reason.trim().length < 3 || busy} onPress={() => void apply()} /></StaffActions>
    </View>
  );
};

const Reprice: React.FC<{ p: Row; school: string; onDone: () => void }> = ({ p, school, onDone }) => {
  const [mode, setMode] = useState<"unpaid" | "selected">("unpaid"); const [picked, setPicked] = useState<string[]>([]); const [reason, setReason] = useState("");
  const pool = useLoad(() => (mode === "selected" ? sfActiveStudents(school) : Promise.resolve([])), [school, mode]);
  const pv = useLoad(() => sfRepricePreview(String(p.id), mode, picked), [p.id, mode, picked.join(",")]);
  const ask = useStaffAsk(); const { busy, run, node } = useRunner();
  const d = pv.data as Row | null; const rows = (d?.rows ?? []) as Row[];
  const apply = async () => {
    if (!(await ask.confirm("تطبيق السعر الجديد", `تطبيق السعر الجديد على ${d?.affected} طالب؟ الفرق الإجمالي ${money(d?.difference)}. المدفوعات والسندات السابقة لا تتغير.`, "اعتماد"))) return;
    await run(async () => { const r = await sfRepriceApply(String(p.id), mode, picked, reason); ask.info("تم", `عُدّل ${(r as Row).updated} مستحق`); }, "", onDone);
  };
  return (
    <View style={{ gap: 8 }}>
      {ask.node}{node}
      <AppText color="#6B7F79" style={{ fontSize: 12, lineHeight: 19 }}>الافتراضي: السعر الجديد للطلاب الجدد فقط، ويحتفظ الطلاب الحاليون بأسعارهم. اختر أحد الخيارين أدناه فقط إذا أردت تعديل مستحقات قائمة.</AppText>
      <SChips items={[{ key: "unpaid", label: "الطلاب الذين لم يسددوا" }, { key: "selected", label: "طلاب محددون" }]} value={mode} onChange={(v) => setMode(v as "unpaid" | "selected")} label="نطاق التطبيق" />
      {mode === "selected" ? <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>{((pool.data ?? []) as Row[]).slice(0, 200).map((s) => <Toggle key={s.id} on={picked.includes(String(s.id))} label={String(s.full_name)} onPress={() => setPicked(picked.includes(String(s.id)) ? picked.filter((x) => x !== String(s.id)) : [...picked, String(s.id)])} />)}</View> : null}
      {pv.error ? <Callout>{"تعذرت المعاينة"}</Callout> : d ? (
        <>
          <Facts items={[["الطلاب المتأثرون", String(d.affected ?? 0)], ["إجمالي الفروقات", money(d.difference)], ["أرصدة دائنة ناتجة", money(d.credit)]]} />
          {!rows.length ? <AppText color="#6B7F79" style={{ fontSize: 13 }}>{`لا توجد مستحقات مرتبطة بهذا السعر${mode === "selected" ? " للطلاب المحددين" : ""}.`}</AppText> : rows.slice(0, 50).map((r) => (
            <StaffRow key={r.obligation_id} icon={Banknote} tone="muted" title={String(r.name)} lines={[`${r.term === 1 ? "الأول" : "الثاني"} · القديم ${money(r.old_amount)} ← الجديد ${money(r.new_amount)}`, `الخصومات ${money(r.discount)} · المسدد ${money(r.recorded)} · المتبقي قبل ${money(r.remaining_before)} ← بعد ${money(r.remaining_after)}`]} />
          ))}
        </>
      ) : null}
      <TextField label="سبب التعديل (إلزامي)" value={reason} onChangeText={setReason} />
      <StaffActions><Button title="اعتماد التعديل" disabled={!num(d?.affected) || reason.trim().length < 3 || busy} onPress={() => void apply()} /></StaffActions>
    </View>
  );
};

const EMPTY: Row = { name: "", description: "", value_type: "percent", value: "", starts: "", ends: "", kind: "tuition", terms: [1, 2], school_ids: [], stage_ids: [], grade_ids: [], automatic: false, stackable: false, priority: 0, cap: "", fixed_scope: "per_item", sibling: false, sibling_min: 2, sibling_mode: "second", sibling_tiers: [], active: true, notes: "" };

const scopeLabel = (x: Row, s: SetupData) => {
  const names = (ids: string[], src: Row[]) => ids.map((i) => src.find((r) => r.id === i)?.name).filter(Boolean).join("، ");
  if ((x.grade_ids ?? []).length) return `صفوف: ${names(x.grade_ids, s.grades)}`;
  if ((x.stage_ids ?? []).length) return `مراحل: ${[...new Set((x.stage_ids as string[]).map((i) => s.grades.find((g) => g.stage_id === i)?.stage))].join("، ")}`;
  if ((x.school_ids ?? []).length) return names(x.school_ids, s.schools);
  return "جميع مدارس المجموعة";
};

const Discounts: React.FC<{ school: string; setup: SetupData; yearName: string; reload: () => void }> = ({ school, setup, yearName, reload }) => {
  const [edit, setEdit] = useState<Row | null>(null);
  const { busy, run, node } = useRunner();
  const list = setup.discounts.filter((x) => !yearName || x.year_key === yearName);
  const submit = async (v: Row) => {
    const p: Row = { ...v, year_key: v.year_key || yearName, value: Number(v.value), cap: v.cap === "" ? "" : Number(v.cap), sibling_min: v.sibling ? Number(v.sibling_min) : "", sibling_mode: v.sibling ? v.sibling_mode : "all", sibling_tiers: v.sibling && v.sibling_mode === "tiers" ? v.sibling_tiers : [] };
    for (const k of ["sibling", "date_status", "org_id", "created_at", "updated_at", "created_by"]) delete p[k];
    const ok = await run(() => sfSetupSave(school, "discount", p), "تم الحفظ", reload);
    if (ok) setEdit(null);
  };
  const prep = (x: Row): Row => ({ ...x, sibling: !!x.sibling_min, sibling_min: x.sibling_min ?? 2, cap: x.cap ?? "" });
  return (
    <>
      {node}
      <StaffActions>
        <Button title="خصم جديد" onPress={() => setEdit({ ...EMPTY })} />
        <Button title="خصم الإخوة التلقائي" variant="secondary" onPress={() => setEdit({ ...EMPTY, name: "خصم الإخوة", automatic: true, sibling: true })} />
      </StaffActions>
      {!list.length ? <Callout>لا توجد خصومات لهذا العام.</Callout> : list.map((x) => (
        <StaffRow key={x.id} icon={Banknote} tone={x.date_status === "active" ? "mint" : "muted"} title={String(x.name)}
          lines={[`${x.value_type === "percent" ? `${x.value}%` : money(x.value)} · ${KIND_LABEL[x.kind] ?? x.kind} · ${(x.terms as number[]).length === 2 ? "الفصلان" : (x.terms as number[])[0] === 1 ? "الأول" : "الثاني"}`, scopeLabel(x, setup), `${x.starts ?? ""} ← ${x.ends ?? ""}`]}
          chips={[{ label: DISCOUNT_STATUS[x.date_status] ?? x.date_status }, ...(x.sibling_min ? [{ label: "إخوة" }] : []), ...(x.automatic ? [{ label: "تلقائي" }] : [])]}>
          <StaffActions>
            <Button title="تعديل" variant="secondary" onPress={() => setEdit(prep(x))} />
            <Button title="نسخ" variant="ghost" onPress={() => setEdit({ ...prep(x), id: undefined, name: `${x.name} (نسخة)` })} />
            <Button title={x.active ? "تعطيل" : "تفعيل"} variant="ghost" disabled={busy} onPress={() => void submit({ ...prep(x), active: !x.active })} />
          </StaffActions>
        </StaffRow>
      ))}
      <AppText color="#6B7F79" style={{ fontSize: 12, lineHeight: 19 }}>الخصومات المستخدمة لا تُحذف بل تُعطّل، وتعديل قيمة الخصم لا يغيّر الخصومات المطبقة سابقًا على الطلاب.</AppText>
      {edit ? <DiscountForm key={String(edit.id ?? "new")} setup={setup} initial={edit} busy={busy} onClose={() => setEdit(null)} onSave={(v) => void submit(v)} /> : null}
    </>
  );
};

const DiscountForm: React.FC<{ setup: SetupData; initial: Row; busy: boolean; onSave: (v: Row) => void; onClose: () => void }> = ({ setup, initial, busy, onSave, onClose }) => {
  const [v, setV] = useState<Row>(initial); const set = (k: string, x: unknown) => setV((o: Row) => ({ ...o, [k]: x }));
  const stages = [...new Map(setup.grades.map((g) => [String(g.stage_id), { id: String(g.stage_id), name: String(g.stage) }])).values()];
  const terms = v.terms as number[]; const val = toNum(String(v.value)); const tiers = v.sibling_tiers as Row[];
  const ok = String(v.name).trim() && v.value !== "" && val >= 0 && !(v.value_type === "percent" && val > 100) && v.starts && v.ends && v.starts <= v.ends && terms.length;
  return (
    <SCard style={{ gap: 10 }}>
      <AppText weight="bold" color="#0F2A25">{v.id ? "تعديل خصم" : "خصم جديد"}</AppText>
      <TextField label="اسم الخصم" value={v.name} onChangeText={(t) => set("name", t)} />
      <TextField label="الوصف" value={v.description ?? ""} onChangeText={(t) => set("description", t)} />
      <SelectField label="نوع الخصم" value={v.value_type} onChange={(x) => set("value_type", x)} options={[{ value: "percent", label: "نسبة مئوية" }, { value: "fixed", label: "مبلغ ثابت" }]} />
      <TextField label={`القيمة ${v.value_type === "percent" ? "(%)" : "(ر.س)"}`} value={String(v.value)} onChangeText={(t) => set("value", t)} keyboardType="decimal-pad" />
      {v.value_type === "fixed" ? <SelectField label="احتساب المبلغ الثابت" value={v.fixed_scope} onChange={(x) => set("fixed_scope", x)} options={[{ value: "per_item", label: "مبلغ ثابت لكل بند" }, { value: "per_term", label: "مبلغ ثابت لكل فصل" }, { value: "total", label: "مبلغ إجمالي موزع على البنود" }]} /> : null}
      <DateField label="تاريخ البداية" value={v.starts} onChange={(x) => set("starts", x)} />
      <DateField label="تاريخ النهاية (شامل)" value={v.ends} onChange={(x) => set("ends", x)} />
      <SelectField label="مجال التطبيق" value={v.kind} onChange={(x) => set("kind", x)} options={[{ value: "tuition", label: "الرسوم الدراسية فقط" }, { value: "transport", label: "رسوم النقل المدرسي فقط" }, { value: "both", label: "الرسوم الدراسية والنقل" }]} />
      <SelectField label="الفصل الدراسي" value={terms.length === 2 ? "b" : String(terms[0])} onChange={(x) => set("terms", x === "b" ? [1, 2] : [Number(x)])} options={[{ value: "1", label: "الفصل الأول" }, { value: "2", label: "الفصل الثاني" }, { value: "b", label: "الفصلان" }]} />
      <Multi label="المدارس" options={setup.schools.map((s) => ({ id: String(s.id), name: String(s.name) }))} value={v.school_ids} onChange={(x) => set("school_ids", x)} />
      <Multi label="المراحل (هذا الفرع)" options={stages} value={v.stage_ids} onChange={(x) => set("stage_ids", x)} />
      <Multi label="الصفوف (هذا الفرع)" options={setup.grades.map((g) => ({ id: String(g.id), name: String(g.name) }))} value={v.grade_ids} onChange={(x) => set("grade_ids", x)} />
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
        <Toggle on={!!v.automatic} label="تطبيق تلقائي وفق الشروط" onPress={() => set("automatic", !v.automatic)} />
        <Toggle on={!!v.stackable} label="السماح بالجمع مع خصومات أخرى" onPress={() => set("stackable", !v.stackable)} />
        <Toggle on={!!v.sibling} label="خصم إخوة (عبر كل مدارس المجموعة)" onPress={() => set("sibling", !v.sibling)} />
      </View>
      <TextField label="الأولوية" value={String(v.priority)} onChangeText={(t) => set("priority", toNum(t) || 0)} keyboardType="number-pad" />
      <TextField label="الحد الأقصى للخصم (اختياري)" value={String(v.cap)} onChangeText={(t) => set("cap", t)} keyboardType="decimal-pad" />
      {v.sibling ? (
        <>
          <TextField label="الحد الأدنى لعدد الإخوة" value={String(v.sibling_min)} onChangeText={(t) => set("sibling_min", t)} keyboardType="number-pad" />
          <SelectField label="المستفيدون" value={v.sibling_mode} onChange={(x) => set("sibling_mode", x)} options={[{ value: "all", label: "جميع الإخوة" }, { value: "second", label: "الطالب الثاني وما بعده" }, { value: "tiers", label: "شرائح حسب ترتيب الإخوة (الأكبر سنًا أولًا)" }]} />
          {v.sibling_mode === "tiers" ? (
            <>
              {tiers.map((t, i) => (
                <View key={i} style={{ flexDirection: "row", gap: 8 }}>
                  <View style={{ flex: 1 }}><TextField label="من الطالب رقم" value={String(t.rank)} onChangeText={(x) => set("sibling_tiers", tiers.map((r, j) => (j === i ? { ...r, rank: toNum(x) || 0 } : r)))} keyboardType="number-pad" /></View>
                  <View style={{ flex: 1 }}><TextField label="القيمة" value={String(t.value)} onChangeText={(x) => set("sibling_tiers", tiers.map((r, j) => (j === i ? { ...r, value: toNum(x) || 0 } : r)))} keyboardType="decimal-pad" /></View>
                </View>
              ))}
              <StaffActions><Button title="إضافة شريحة" variant="secondary" onPress={() => set("sibling_tiers", [...tiers, { rank: tiers.length + 2, value: 0 }])} /></StaffActions>
            </>
          ) : null}
        </>
      ) : null}
      <TextField label="ملاحظات" value={v.notes ?? ""} onChangeText={(t) => set("notes", t)} />
      <StaffActions><Button title="حفظ" disabled={!ok || busy} onPress={() => onSave(v)} /><Button title="إلغاء" variant="ghost" onPress={onClose} /></StaffActions>
    </SCard>
  );
};
