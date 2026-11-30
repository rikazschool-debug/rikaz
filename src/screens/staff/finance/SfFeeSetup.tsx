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

import { translate as tx } from "../../../i18n/core";
import { useTheme } from "../../../theme/ThemeProvider";
const PRICE_STATUS: Record<string, string> = { get draft() { return tx("fin.358"); }, get approved() { return tx("fin.640"); }, get inactive() { return tx("fin.641"); } };
const DISCOUNT_STATUS: Record<string, string> = { get active() { return tx("fin.642"); }, get scheduled() { return tx("fin.643"); }, get expired() { return tx("fin.644"); }, get disabled() { return tx("fin.645"); } };
const TRANSPORT_TYPES = ["round_trip", "outbound", "return"];
type Tab = "tuition" | "transport" | "discounts";
const yearLabel = (n: unknown) => String(n ?? "");/** المبلغ الصحيح فقط: رقم غير سالب (يقبل الأرقام العربية). */

/** المبلغ الصحيح فقط: رقم غير سالب (يقبل الأرقام العربية). */
const toNum = (s: string) => Number(s.replace(/[٠-٩]/g, (c) => String("٠١٢٣٤٥٦٧٨٩".indexOf(c))).replace("٫", "."));

const Toggle: React.FC<{ on: boolean; label: string; onPress: () => void }> = ({ on, label, onPress }) => { const thm = useTheme(); return (  <Pressable accessibilityRole="checkbox" accessibilityState={{ checked: on }} onPress={onPress} style={{ paddingHorizontal: 12, paddingVertical: 7, borderRadius: 999, backgroundColor: on ? (thm.isDark ? thm.s.primary : "#0F766E") : (thm.isDark ? thm.s.well : "#EEF3F1") }}>
    <AppText color={on ? thm.x.fillText : thm.x.title} style={{ fontSize: 12.5 }}>{label}</AppText>
  </Pressable>
); };
const Multi: React.FC<{ label: string; options: { id: string; name: string }[]; value: string[]; onChange: (v: string[]) => void }> = ({ label, options, value, onChange }) => { const thm = useTheme(); return (  <View style={{ gap: 6 }}>
    <AppText weight="bold" color={thm.x.title} style={{ fontSize: 13 }}>{label} <AppText color={thm.x.subtitle} style={{ fontSize: 11.5 }}>{tx("fin.630")}</AppText></AppText>
    <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>{options.map((o) => <Toggle key={o.id} on={value.includes(o.id)} label={o.name} onPress={() => onChange(value.includes(o.id) ? value.filter((x) => x !== o.id) : [...value, o.id])} />)}</View>
  </View>
); };/** «تهيئة الرسوم» (مالك المنصة فقط): أسعار الرسوم والنقل والخصومات، نسخ عام، تواريخ استحقاق، وتطبيق السعر على الحاليين. */

/** «تهيئة الرسوم» (مالك المنصة فقط): أسعار الرسوم والنقل والخصومات، نسخ عام، تواريخ استحقاق، وتطبيق السعر على الحاليين. */
export const SfFeeSetup: React.FC<{ school: string }> = ({ school }) => { const thm = useTheme();
  const q = useLoad(() => sfSetup(school), [school]);
  const [yearId, setYearId] = useState(""); const [tab, setTab] = useState<Tab>("tuition"); const [from, setFrom] = useState("");
  const ask = useStaffAsk(); const { busy, run, node } = useRunner();
  const d = q.data as Row | null;
  if (q.loading && !d) return <AppText color={thm.x.subtitle}>{tx("fin.64")}</AppText>;
  if (q.error || !d) return <Callout>{tx("fin.631")}</Callout>;
  const years = (d.years ?? []) as Row[]; const cur = years.find((y) => y.is_current) ?? years[0];
  const year = yearId || String(cur?.id ?? "");
  const others = years.filter((y) => y.id !== year);
  const setup = { prices: (d.prices ?? []) as Row[], discounts: (d.discounts ?? []) as Row[], grades: (d.grades ?? []) as Row[], schools: (d.schools ?? []) as Row[] };
  const copy = async () => {
    if (!(await ask.confirm(tx("fin.646"), tx("fin.647"), tx("fin.648")))) return;
    try { const n = await sfCopyPrices(school, from, year); ask.info(tx("fin.649"), tx("fin.650", { n })); q.reload(); } catch (e) { await run(async () => { throw e; }, ""); }
  };
  return (
    <>
      {ask.node}{node}
      <SSection title={tx("fin.651")} />
      {!years.length ? <Callout>{tx("fin.632")}</Callout> : (
        <>
          <SelectField label={tx("fin.652")} value={year} onChange={setYearId} options={years.map((y) => ({ value: String(y.id), label: yearLabel(y.name) }))} />
          {others.length ? (
            <SCard style={{ gap: 8 }}>
              <SelectField label={tx("fin.653")} value={from} onChange={setFrom} placeholder={tx("fin.654")} options={others.map((y) => ({ value: String(y.id), label: yearLabel(y.name) }))} />
              <StaffActions><Button title={tx("fin.655")} variant="secondary" disabled={!from || busy} onPress={() => void copy()} /></StaffActions>
            </SCard>
          ) : null}
          <AppText color={thm.x.subtitle} style={{ fontSize: 12, lineHeight: 19 }}>{tx("fin.633")}</AppText>
          <SChips items={[{ key: "tuition" as Tab, label: tx("fin.656") }, { key: "transport" as Tab, label: tx("fin.657") }, { key: "discounts" as Tab, label: tx("fin.658") }]} value={tab} onChange={setTab} label={tx("fin.651")} />
          {tab === "tuition" ? <Prices school={school} year={year} setup={setup} kind="tuition" reload={q.reload} />
            : tab === "transport" ? <Prices school={school} year={year} setup={setup} kind="transport" reload={q.reload} />
            : <Discounts school={school} setup={setup} yearName={yearLabel(years.find((y) => y.id === year)?.name)} reload={q.reload} />}
        </>
      )}
    </>
  );
};

type SetupData = { prices: Row[]; discounts: Row[]; grades: Row[]; schools: Row[] };

const Prices: React.FC<{ school: string; year: string; setup: SetupData; kind: "tuition" | "transport"; reload: () => void }> = ({ school, year, setup, kind, reload }) => { const thm = useTheme();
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
  const setStatus = (p: Row, status: string) => run(() => sfSetupSave(school, "price", { id: p.id, term1: p.term1, term2: p.term2, notes: p.notes, status }), tx("fin.659"), reload);
  const deactivate = async (p: Row) => { if (await ask.confirm(tx("fin.660"), tx("fin.661"), tx("fin.662"))) await setStatus(p, "inactive"); };
  return (
    <>
      {ask.node}{node}
      {kind === "tuition" ? (
        <>
          <SelectField label={tx("fin.663")} value={stage} onChange={setStage} options={[{ value: "", label: tx("fin.664") }, ...stages.map(([id, n]) => ({ value: id, label: n }))]} />
          <StaffActions>
            <Button title={tx("fin.665", { length: picked.length })} disabled={!picked.length} onPress={() => setEdit({ keys: picked, label: tx("fin.666", { length: picked.length }) })} />
            <Button title={tx("fin.667")} variant="secondary" onPress={() => setPicked(rows.filter((r) => !r.price).map((r) => r.key))} />
          </StaffActions>
        </>
      ) : null}
      {!rows.length ? <Callout>{tx("fin.634")}</Callout> : rows.map((r) => {
        const p = r.price;
        return (
          <StaffRow key={r.key} icon={Banknote} tone={p?.status === "approved" ? "mint" : "muted"} title={`${r.sub ? `${r.sub} — ` : ""}${r.title}`}
            lines={[p ? tx("fin.668", { term1: money(p.term1), term2: money(p.term2), term22: money(num(p.term1) + num(p.term2)) }) : tx("fin.669")]}
            chips={[{ label: p ? PRICE_STATUS[p.status] ?? p.status : tx("fin.669") }]}>
            <StaffActions>
              {kind === "tuition" ? <Button title={picked.includes(r.key) ? tx("fin.618") : tx("fin.670")} variant="ghost" onPress={() => setPicked(picked.includes(r.key) ? picked.filter((x) => x !== r.key) : [...picked, r.key])} /> : null}
              <Button title={tx("fin.74")} variant="secondary" onPress={() => setEdit({ keys: [r.key], label: tx("fin.671", { title: r.title }), ...(p ? { price: p } : {}) })} />
              {p && p.status !== "approved" ? <Button title={tx("fin.77")} variant="secondary" disabled={busy} onPress={() => void setStatus(p, "approved")} /> : null}
              {p ? <Button title={tx("fin.673", { n: p.due1 || p.due2 ? "" : tx("fin.672") })} variant="ghost" onPress={() => setOpen(open === `due${p.id}` ? null : `due${p.id}`)} /> : null}
              {p && p.status === "approved" ? <Button title={tx("fin.674")} variant="ghost" onPress={() => setOpen(open === `rp${p.id}` ? null : `rp${p.id}`)} /> : null}
              {p && p.status !== "inactive" ? <Button title={tx("fin.662")} variant="ghost" disabled={busy} onPress={() => void deactivate(p)} /> : null}
            </StaffActions>
            {p && open === `due${p.id}` ? <DueEditor p={p} onDone={reload} /> : null}
            {p && open === `rp${p.id}` ? <Reprice p={p} school={school} onDone={() => { setOpen(null); reload(); }} /> : null}
          </StaffRow>
        );
      })}
      {kind === "transport" ? <AppText color={thm.x.subtitle} style={{ fontSize: 12, lineHeight: 19 }}>{tx("fin.635")}</AppText> : null}
      {edit ? <PriceForm key={edit.keys.join(",")} label={edit.label} price={edit.price} onClose={() => setEdit(null)} onSave={async (v) => {
        const ok = await run(async () => { for (const k of edit.keys) await save(kind === "tuition" ? prices.find((x) => x.grade_id === k) : prices.find((x) => x.transport_type === k), k, v); }, tx("fin.659"), reload);
        if (ok) { setEdit(null); setPicked([]); }
      }} /> : null}
    </>
  );
};

const PriceForm: React.FC<{ label: string; price?: Row; onSave: (v: { term1: number; term2: number; notes: string }) => void; onClose: () => void }> = ({ label, price, onSave, onClose }) => { const thm = useTheme();
  const [t1, setT1] = useState(price ? String(price.term1 ?? "") : ""); const [t2, setT2] = useState(price ? String(price.term2 ?? "") : ""); const [notes, setNotes] = useState(String(price?.notes ?? ""));
  const a = toNum(t1), b = toNum(t2); const ok = t1 !== "" && t2 !== "" && a >= 0 && b >= 0;
  return (
    <SCard style={{ gap: 10 }}>
      <AppText weight="bold" color={thm.x.title}>{label}</AppText>
      <TextField label={tx("fin.675")} value={t1} onChangeText={setT1} keyboardType="decimal-pad" />
      <TextField label={tx("fin.676")} value={t2} onChangeText={setT2} keyboardType="decimal-pad" />
      <AppText color={thm.x.title} style={{ fontSize: 13 }}>{tx("fin.678", { n: ok ? money(a + b) : "—", n2: ok && a + b === 0 ? tx("fin.677") : "" })}</AppText>
      <TextField label={tx("fin.28")} value={notes} onChangeText={setNotes} />
      <StaffActions><Button title={tx("fin.679")} disabled={!ok} onPress={() => onSave({ term1: a, term2: b, notes })} /><Button title={tx("fin.39")} variant="ghost" onPress={onClose} /></StaffActions>
    </SCard>
  );
};

const DueEditor: React.FC<{ p: Row; onDone: () => void }> = ({ p, onDone }) => { const thm = useTheme();
  const [d1, setD1] = useState(String(p.due1 ?? "")); const [d2, setD2] = useState(String(p.due2 ?? "")); const [reason, setReason] = useState("");
  const ask = useStaffAsk(); const { busy, run, node } = useRunner();
  const apply = async () => {
    if (!(await ask.confirm(tx("fin.680"), tx("fin.681"), tx("fin.682")))) return;
    await run(async () => { const n = await sfDueApply(String(p.id), reason); ask.info(tx("fin.188"), tx("fin.683", { n })); }, "", onDone);
  };
  return (
    <View style={{ gap: 8 }}>
      {ask.node}{node}
      <DateField label={tx("fin.684")} value={d1} onChange={setD1} />
      <DateField label={tx("fin.685")} value={d2} onChange={setD2} />
      <StaffActions><Button title={tx("fin.686")} disabled={busy} onPress={() => void run(() => sfPriceDueSave(String(p.id), d1 || null, d2 || null), tx("fin.687"), onDone)} /></StaffActions>
      <AppText color={thm.x.subtitle} style={{ fontSize: 12, lineHeight: 19 }}>{tx("fin.636")}</AppText>
      <TextField label={tx("fin.66")} value={reason} onChangeText={setReason} />
      <StaffActions><Button title={tx("fin.688")} variant="secondary" disabled={reason.trim().length < 3 || busy} onPress={() => void apply()} /></StaffActions>
    </View>
  );
};

const Reprice: React.FC<{ p: Row; school: string; onDone: () => void }> = ({ p, school, onDone }) => { const thm = useTheme();
  const [mode, setMode] = useState<"unpaid" | "selected">("unpaid"); const [picked, setPicked] = useState<string[]>([]); const [reason, setReason] = useState("");
  const pool = useLoad(() => (mode === "selected" ? sfActiveStudents(school) : Promise.resolve([])), [school, mode]);
  const pv = useLoad(() => sfRepricePreview(String(p.id), mode, picked), [p.id, mode, picked.join(",")]);
  const ask = useStaffAsk(); const { busy, run, node } = useRunner();
  const d = pv.data as Row | null; const rows = (d?.rows ?? []) as Row[];
  const apply = async () => {
    if (!(await ask.confirm(tx("fin.689"), tx("fin.690", { affected: d?.affected, difference: money(d?.difference) }), tx("fin.77")))) return;
    await run(async () => { const r = await sfRepriceApply(String(p.id), mode, picked, reason); ask.info(tx("fin.188"), tx("fin.691", { updated: (r as Row).updated })); }, "", onDone);
  };
  return (
    <View style={{ gap: 8 }}>
      {ask.node}{node}
      <AppText color={thm.x.subtitle} style={{ fontSize: 12, lineHeight: 19 }}>{tx("fin.637")}</AppText>
      <SChips items={[{ key: "unpaid", label: tx("fin.692") }, { key: "selected", label: tx("fin.693") }]} value={mode} onChange={(v) => setMode(v as "unpaid" | "selected")} label={tx("fin.694")} />
      {mode === "selected" ? <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>{((pool.data ?? []) as Row[]).slice(0, 200).map((s) => <Toggle key={s.id} on={picked.includes(String(s.id))} label={String(s.full_name)} onPress={() => setPicked(picked.includes(String(s.id)) ? picked.filter((x) => x !== String(s.id)) : [...picked, String(s.id)])} />)}</View> : null}
      {pv.error ? <Callout>{tx("fin.695")}</Callout> : d ? (
        <>
          <Facts items={[[tx("fin.696"), String(d.affected ?? 0)], [tx("fin.697"), money(d.difference)], [tx("fin.698"), money(d.credit)]]} />
          {!rows.length ? <AppText color={thm.x.subtitle} style={{ fontSize: 13 }}>{tx("fin.700", { n: mode === "selected" ? tx("fin.699") : "" })}</AppText> : rows.slice(0, 50).map((r) => (
            <StaffRow key={r.obligation_id} icon={Banknote} tone="muted" title={String(r.name)} lines={[tx("fin.703", { n: r.term === 1 ? tx("fin.701") : tx("fin.702"), old_amount: money(r.old_amount), new_amount: money(r.new_amount) }), tx("fin.704", { discount: money(r.discount), recorded: money(r.recorded), remaining_before: money(r.remaining_before), remaining_after: money(r.remaining_after) })]} />
          ))}
        </>
      ) : null}
      <TextField label={tx("fin.705")} value={reason} onChangeText={setReason} />
      <StaffActions><Button title={tx("fin.706")} disabled={!num(d?.affected) || reason.trim().length < 3 || busy} onPress={() => void apply()} /></StaffActions>
    </View>
  );
};

const EMPTY: Row = { name: "", description: "", value_type: "percent", value: "", starts: "", ends: "", kind: "tuition", terms: [1, 2], school_ids: [], stage_ids: [], grade_ids: [], automatic: false, stackable: false, priority: 0, cap: "", fixed_scope: "per_item", sibling: false, sibling_min: 2, sibling_mode: "second", sibling_tiers: [], active: true, notes: "" };

const scopeLabel = (x: Row, s: SetupData) => {
  const names = (ids: string[], src: Row[]) => ids.map((i) => src.find((r) => r.id === i)?.name).filter(Boolean).join(tx("fin.89"));
  if ((x.grade_ids ?? []).length) return tx("fin.707", { grades: names(x.grade_ids, s.grades) });
  if ((x.stage_ids ?? []).length) return tx("fin.708", { n: [...new Set((x.stage_ids as string[]).map((i) => s.grades.find((g) => g.stage_id === i)?.stage))].join(tx("fin.89")) });
  if ((x.school_ids ?? []).length) return names(x.school_ids, s.schools);
  return tx("fin.709");
};

const Discounts: React.FC<{ school: string; setup: SetupData; yearName: string; reload: () => void }> = ({ school, setup, yearName, reload }) => { const thm = useTheme();
  const [edit, setEdit] = useState<Row | null>(null);
  const { busy, run, node } = useRunner();
  const list = setup.discounts.filter((x) => !yearName || x.year_key === yearName);
  const submit = async (v: Row) => {
    const p: Row = { ...v, year_key: v.year_key || yearName, value: Number(v.value), cap: v.cap === "" ? "" : Number(v.cap), sibling_min: v.sibling ? Number(v.sibling_min) : "", sibling_mode: v.sibling ? v.sibling_mode : "all", sibling_tiers: v.sibling && v.sibling_mode === "tiers" ? v.sibling_tiers : [] };
    for (const k of ["sibling", "date_status", "org_id", "created_at", "updated_at", "created_by"]) delete p[k];
    const ok = await run(() => sfSetupSave(school, "discount", p), tx("fin.659"), reload);
    if (ok) setEdit(null);
  };
  const prep = (x: Row): Row => ({ ...x, sibling: !!x.sibling_min, sibling_min: x.sibling_min ?? 2, cap: x.cap ?? "" });
  return (
    <>
      {node}
      <StaffActions>
        <Button title={tx("fin.710")} onPress={() => setEdit({ ...EMPTY })} />
        <Button title={tx("fin.711")} variant="secondary" onPress={() => setEdit({ ...EMPTY, name: tx("fin.712"), automatic: true, sibling: true })} />
      </StaffActions>
      {!list.length ? <Callout>{tx("fin.638")}</Callout> : list.map((x) => (
        <StaffRow key={x.id} icon={Banknote} tone={x.date_status === "active" ? "mint" : "muted"} title={String(x.name)}
          lines={[`${x.value_type === "percent" ? `${x.value}%` : money(x.value)} · ${KIND_LABEL[x.kind] ?? x.kind} · ${(x.terms as number[]).length === 2 ? tx("fin.713") : (x.terms as number[])[0] === 1 ? tx("fin.701") : tx("fin.702")}`, scopeLabel(x, setup), `${x.starts ?? ""} ← ${x.ends ?? ""}`]}
          chips={[{ label: DISCOUNT_STATUS[x.date_status] ?? x.date_status }, ...(x.sibling_min ? [{ label: tx("fin.714") }] : []), ...(x.automatic ? [{ label: tx("fin.715") }] : [])]}>
          <StaffActions>
            <Button title={tx("fin.74")} variant="secondary" onPress={() => setEdit(prep(x))} />
            <Button title={tx("fin.648")} variant="ghost" onPress={() => setEdit({ ...prep(x), id: undefined, name: tx("fin.716", { name: x.name }) })} />
            <Button title={x.active ? tx("fin.662") : tx("fin.717")} variant="ghost" disabled={busy} onPress={() => void submit({ ...prep(x), active: !x.active })} />
          </StaffActions>
        </StaffRow>
      ))}
      <AppText color={thm.x.subtitle} style={{ fontSize: 12, lineHeight: 19 }}>{tx("fin.639")}</AppText>
      {edit ? <DiscountForm key={String(edit.id ?? "new")} setup={setup} initial={edit} busy={busy} onClose={() => setEdit(null)} onSave={(v) => void submit(v)} /> : null}
    </>
  );
};

const DiscountForm: React.FC<{ setup: SetupData; initial: Row; busy: boolean; onSave: (v: Row) => void; onClose: () => void }> = ({ setup, initial, busy, onSave, onClose }) => { const thm = useTheme();
  const [v, setV] = useState<Row>(initial); const set = (k: string, x: unknown) => setV((o: Row) => ({ ...o, [k]: x }));
  const stages = [...new Map(setup.grades.map((g) => [String(g.stage_id), { id: String(g.stage_id), name: String(g.stage) }])).values()];
  const terms = v.terms as number[]; const val = toNum(String(v.value)); const tiers = v.sibling_tiers as Row[];
  const ok = String(v.name).trim() && v.value !== "" && val >= 0 && !(v.value_type === "percent" && val > 100) && v.starts && v.ends && v.starts <= v.ends && terms.length;
  return (
    <SCard style={{ gap: 10 }}>
      <AppText weight="bold" color={thm.x.title}>{v.id ? tx("fin.718") : tx("fin.710")}</AppText>
      <TextField label={tx("fin.719")} value={v.name} onChangeText={(t) => set("name", t)} />
      <TextField label={tx("fin.314")} value={v.description ?? ""} onChangeText={(t) => set("description", t)} />
      <SelectField label={tx("fin.720")} value={v.value_type} onChange={(x) => set("value_type", x)} options={[{ value: "percent", label: tx("fin.721") }, { value: "fixed", label: tx("fin.722") }]} />
      <TextField label={tx("fin.724", { n: v.value_type === "percent" ? "(%)" : tx("fin.723") })} value={String(v.value)} onChangeText={(t) => set("value", t)} keyboardType="decimal-pad" />
      {v.value_type === "fixed" ? <SelectField label={tx("fin.725")} value={v.fixed_scope} onChange={(x) => set("fixed_scope", x)} options={[{ value: "per_item", label: tx("fin.726") }, { value: "per_term", label: tx("fin.727") }, { value: "total", label: tx("fin.728") }]} /> : null}
      <DateField label={tx("fin.729")} value={v.starts} onChange={(x) => set("starts", x)} />
      <DateField label={tx("fin.730")} value={v.ends} onChange={(x) => set("ends", x)} />
      <SelectField label={tx("fin.731")} value={v.kind} onChange={(x) => set("kind", x)} options={[{ value: "tuition", label: tx("fin.732") }, { value: "transport", label: tx("fin.733") }, { value: "both", label: tx("fin.734") }]} />
      <SelectField label={tx("fin.735")} value={terms.length === 2 ? "b" : String(terms[0])} onChange={(x) => set("terms", x === "b" ? [1, 2] : [Number(x)])} options={[{ value: "1", label: tx("fin.684") }, { value: "2", label: tx("fin.685") }, { value: "b", label: tx("fin.713") }]} />
      <Multi label={tx("fin.736")} options={setup.schools.map((s) => ({ id: String(s.id), name: String(s.name) }))} value={v.school_ids} onChange={(x) => set("school_ids", x)} />
      <Multi label={tx("fin.737")} options={stages} value={v.stage_ids} onChange={(x) => set("stage_ids", x)} />
      <Multi label={tx("fin.738")} options={setup.grades.map((g) => ({ id: String(g.id), name: String(g.name) }))} value={v.grade_ids} onChange={(x) => set("grade_ids", x)} />
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
        <Toggle on={!!v.automatic} label={tx("fin.739")} onPress={() => set("automatic", !v.automatic)} />
        <Toggle on={!!v.stackable} label={tx("fin.740")} onPress={() => set("stackable", !v.stackable)} />
        <Toggle on={!!v.sibling} label={tx("fin.741")} onPress={() => set("sibling", !v.sibling)} />
      </View>
      <TextField label={tx("fin.742")} value={String(v.priority)} onChangeText={(t) => set("priority", toNum(t) || 0)} keyboardType="number-pad" />
      <TextField label={tx("fin.743")} value={String(v.cap)} onChangeText={(t) => set("cap", t)} keyboardType="decimal-pad" />
      {v.sibling ? (
        <>
          <TextField label={tx("fin.744")} value={String(v.sibling_min)} onChangeText={(t) => set("sibling_min", t)} keyboardType="number-pad" />
          <SelectField label={tx("fin.745")} value={v.sibling_mode} onChange={(x) => set("sibling_mode", x)} options={[{ value: "all", label: tx("fin.746") }, { value: "second", label: tx("fin.747") }, { value: "tiers", label: tx("fin.748") }]} />
          {v.sibling_mode === "tiers" ? (
            <>
              {tiers.map((t, i) => (
                <View key={i} style={{ flexDirection: "row", gap: 8 }}>
                  <View style={{ flex: 1 }}><TextField label={tx("fin.749")} value={String(t.rank)} onChangeText={(x) => set("sibling_tiers", tiers.map((r, j) => (j === i ? { ...r, rank: toNum(x) || 0 } : r)))} keyboardType="number-pad" /></View>
                  <View style={{ flex: 1 }}><TextField label={tx("fin.514")} value={String(t.value)} onChangeText={(x) => set("sibling_tiers", tiers.map((r, j) => (j === i ? { ...r, value: toNum(x) || 0 } : r)))} keyboardType="decimal-pad" /></View>
                </View>
              ))}
              <StaffActions><Button title={tx("fin.750")} variant="secondary" onPress={() => set("sibling_tiers", [...tiers, { rank: tiers.length + 2, value: 0 }])} /></StaffActions>
            </>
          ) : null}
        </>
      ) : null}
      <TextField label={tx("fin.28")} value={v.notes ?? ""} onChangeText={(t) => set("notes", t)} />
      <StaffActions><Button title={tx("fin.352")} disabled={!ok || busy} onPress={() => onSave(v)} /><Button title={tx("fin.39")} variant="ghost" onPress={onClose} /></StaffActions>
    </SCard>
  );
};
