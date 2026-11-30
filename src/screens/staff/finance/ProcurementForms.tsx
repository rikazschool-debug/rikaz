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

import { translate as tx } from "../../../i18n/core";
import { useTheme } from "../../../theme/ThemeProvider";
type FormProps = { org: string; me: PcMe; onDone: (id: string) => void; onCancel: () => void };
const PERSON_ROLE: Record<string, string> = { get org_owner() { return tx("fin.269"); }, get principal() { return tx("fin.270"); }, get vice_principal() { return tx("fin.271"); }, get dept_head() { return tx("fin.272"); }, get supervisor() { return tx("fin.273"); }, get student_affairs() { return tx("fin.274"); }, get teacher() { return tx("fin.275"); }, get student() { return tx("fin.276"); }, get guardian() { return tx("fin.277"); }, get counselor() { return tx("fin.278"); }, get nurse() { return tx("fin.279"); }, get security() { return tx("fin.280"); } };
const money = (v: string) => v.replace(/[٠-٩]/g, (c) => String("٠١٢٣٤٥٦٧٨٩".indexOf(c))).replace(/[^0-9.]/g, "");/** بديل PeoplePicker: بحث ضمن نفس مجموعة الصلاحيات (people_pick) ثم اختيار شخص واحد. */

/** بديل PeoplePicker: بحث ضمن نفس مجموعة الصلاحيات (people_pick) ثم اختيار شخص واحد. */
const HolderPicker: React.FC<{ org: string; school: string | null; purpose: string; value: string; onChange: (id: string, name: string) => void; label: string; exclude?: string[] }> = ({ org, school, purpose, value, onChange, label, exclude }) => { const thm = useTheme();
  const [q, setQ] = useState(""); const [role, setRole] = useState(""); const [dept, setDept] = useState(""); const [branch, setBranch] = useState("");
  const fq = useLoad(() => holderFacets(org, school, purpose), [org, school, purpose]);
  const l = useLoad(() => holderCandidates(org, school, purpose, q, { role, dept, branch }), [org, school, purpose, q, role, dept, branch]);
  const rows = (l.data ?? []).filter((p: Row) => !(exclude ?? []).includes(p.user_id));
  const fac = (k: string) => (fq.data ?? []).filter((f: Row) => f.kind === k);
  const opts = (k: string, all: string, map?: Record<string, string>) => [{ value: "", label: all }, ...fac(k).map((f: Row) => ({ value: String(f.id), label: map?.[f.id] ?? String(f.label ?? f.id) }))];
  return (
    <>
      <SSection title={label} />
      <SSearch value={q} onChange={setQ} placeholder={tx("fin.281")} label={tx("fin.282")} />
      {fac("role").length > 1 ? <SelectField label={tx("fin.283")} value={role} onChange={setRole} options={opts("role", tx("fin.284"), PERSON_ROLE)} /> : null}
      {fac("dept").length > 0 ? <SelectField label={tx("fin.285")} value={dept} onChange={setDept} options={opts("dept", tx("fin.286"))} /> : null}
      {fac("branch").length > 1 ? <SelectField label={tx("fin.13")} value={branch} onChange={setBranch} options={opts("branch", tx("fin.287"))} /> : null}
      {l.loading ? <AppText color={thm.x.subtitle} style={{ fontSize: 12.5 }}>{tx("fin.64")}</AppText> : null}
      {l.error ? <AppText color={(thm.isDark ? thm.s.danger : "#B42318")} style={{ fontSize: 12.5 }}>{tx("fin.257")}</AppText> : null}
      {!l.loading && !l.error && rows.length === 0 ? <AppText color={thm.x.subtitle} style={{ fontSize: 12.5 }}>{tx("fin.258")}</AppText> : null}
      {rows.slice(0, 50).map((p: Row) => (
        <StaffRow key={p.user_id} icon={UserRound} tone={value === p.user_id ? "mint" : "muted"} title={p.full_name} lines={[`${(p.roles ?? []).map((r: string) => PERSON_ROLE[r] ?? r).join(tx("fin.89"))}${p.dept_name ? ` · ${p.dept_name}` : ""}${fac("branch").length > 1 ? ` · ${p.school_name}` : ""}`]} chips={value === p.user_id ? [{ label: tx("fin.288"), tone: "mint" }] : []} onPress={() => onChange(p.user_id, p.full_name)} />
      ))}
      {(l.data?.[0]?.total ?? 0) > 50 ? <AppText color={thm.x.subtitle} style={{ fontSize: 12 }}>{tx("fin.259")}</AppText> : null}
    </>
  );
};

export const CustodyForm: React.FC<FormProps & { initial?: Row }> = ({ org, me, initial, onDone, onCancel }) => { const thm = useTheme();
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
  if (!me.create_schools.length) return <Callout>{tx("fin.260")}</Callout>;
  const base = () => ({ school, schoolIds: extra.filter((x) => x !== school), purpose, amount: Number(amount), due: due || null });
  const save = async (submit: boolean) => {
    if (!school) { setMsg(tx("fin.289")); return; }
    if (canOthers && !holder) { setMsg(tx("fin.290")); return; }
    await run(async () => {
      const id = await custodySave({ org, id: initial?.id ?? null, ...base(), holder: holder || me.me, rev: initial?.rev ?? 0, key: initial ? null : key });
      if (submit) { const g = await custodyGet(id); await custodyAction(id, "submit", g.rev, null); }
      onDone(id);
    }, submit ? tx("fin.291") : tx("fin.247"));
  };
  const saveApprove = async () => {
    if (!holder || holder === me.me) { setMsg(tx("fin.292")); return; }
    await run(async () => onDone(await custodySaveApprove({ org, ...base(), holder, key })), tx("fin.293"));
  };
  const [m, setMsg] = useState("");
  return (
    <>
      <SSection title={initial ? tx("fin.294", { ref: initial.ref }) : canOthers ? tx("fin.295") : tx("fin.296")} />
      {ownerDirect ? <Callout>{tx("fin.261")}</Callout> : null}
      <SelectField label={tx("fin.297")} value={unit === "branch" ? school : unit} onChange={(v) => { setHolder(""); if (v === "mt_bus" || v === "mt_school") setUnit(v); else { setUnit("branch"); setSchool(v); } }}
        options={[...schoolsAll.map((s) => ({ value: s.id, label: s.name })), ...(canOthers ? [{ value: "mt_bus", label: tx("fin.298") }, { value: "mt_school", label: tx("fin.299") }] : [])]} />
      {unit !== "branch" ? <SelectField label={tx("fin.300")} value={school} onChange={setSchool} options={schoolsAll.map((s) => ({ value: s.id, label: s.name }))} /> : null}
      <TextField label={tx("fin.116")} value={amount} onChangeText={(v) => setAmount(money(v))} keyboardType="decimal-pad" ltr />
      <TextField label={tx("fin.301")} value={purpose} onChangeText={setPurpose} multiline />
      <DateField label={tx("fin.86")} value={due} onChange={setDue} min={todayRiyadh()} />
      {me.schools.length > 1 ? (
        <>
          <AppText weight="bold" color={thm.x.title} style={{ fontSize: 13 }}>{tx("fin.262")}</AppText>
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
            {me.schools.filter((s) => s.id !== school).map((s) => <Button key={s.id} title={s.name} variant={extra.includes(s.id) ? "primary" : "secondary"} onPress={() => setExtra(extra.includes(s.id) ? extra.filter((x) => x !== s.id) : [...extra, s.id])} />)}
          </View>
        </>
      ) : null}
      {canOthers
        ? <HolderPicker key={unit + school} org={org} school={unit === "branch" ? school || null : null} purpose={pickPurpose} value={holder} onChange={(id) => setHolder(id)}
            label={unit === "branch" ? tx("fin.302") : unit === "mt_bus" ? tx("fin.303") : tx("fin.304")} />
        : <Callout>{tx("fin.263")}</Callout>}
      {m ? <Callout>{m}</Callout> : null}
      <StaffActions>
        {ownerDirect ? <Button title={tx("fin.305")} disabled={busy} onPress={() => void saveApprove()} /> : <Button title={tx("fin.306")} disabled={busy} onPress={() => void save(true)} />}
        <Button title={tx("fin.246")} variant="secondary" disabled={busy} onPress={() => void save(false)} />
        <Button title={tx("fin.39")} variant="ghost" onPress={onCancel} />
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
  const [d, setD] = useState({ description: initial?.description ?? (corrects ? tx("fin.307", { ref: corrects.ref }) : ""), supplier: initial?.supplier ?? corrects?.supplier ?? "", invoice_no: initial?.invoice_no ?? "", invoice_date: initial?.invoice_date ?? "", purchase_date: initial?.purchase_date ?? todayRiyadh(), category_id: initial?.category_id ?? corrects?.category_id ?? "", notes: initial?.notes ?? "" });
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
    if (miss) { await run(async () => { throw new Error(tx("fin.308", { n: miss["label"] })); }, ""); return; }
    await run(async () => {
      const id = await expenseSave(org, initial?.id ?? null, body, initial?.rev ?? 0, initial ? null : key);
      if (submit) { const g = await expenseGet(id); await expenseAction(id, "submit", g.rev, null); }
      onDone(id);
    }, submit ? tx("fin.123") : tx("fin.309"));
  };
  void files; void setFiles;
  return (
    <>
      <SSection title={initial ? tx("fin.294", { ref: initial.ref }) : corrects ? tx("fin.310", { ref: corrects.ref }) : tx("fin.311")} />
      <StaffActions>
        <Button title={tx("fin.312")} variant={own ? "secondary" : "primary"} onPress={() => setOwn(false)} />
        <Button title={tx("fin.139")} variant={own ? "primary" : "secondary"} onPress={() => setOwn(true)} />
      </StaffActions>
      {own ? <SelectField label={tx("fin.13")} value={school} onChange={setSchool} options={ownSchools.map((s) => ({ value: s.id, label: s.name }))} />
        : <SelectField label={tx("fin.14")} value={custody || null} onChange={setCustody} placeholder={tx("fin.15")} options={(custodies.data ?? []).map((c: Row) => ({ value: c.id, label: tx("fin.16", { ref: c.ref, holder: c.holder, available: sar(c.bal?.available) }) }))} />}
      {(needs.data ?? []).length > 0 ? <SelectField label={tx("fin.313")} value={pr || null} onChange={setPr} placeholder={tx("fin.25")} options={[{ value: "", label: tx("fin.25") }, ...(needs.data ?? []).map((n: Row) => ({ value: n.id, label: `${n.ref} · ${n.purpose}` }))]} /> : null}
      <TextField label={tx("fin.314")} value={d.description} onChangeText={(v) => set("description", v)} />
      <TextField label={tx("fin.21")} value={d.supplier} onChangeText={(v) => set("supplier", v)} />
      <TextField label={tx("fin.22")} value={d.invoice_no} onChangeText={(v) => set("invoice_no", v)} ltr />
      <DateField label={tx("fin.137")} value={d.invoice_date} onChange={(v) => set("invoice_date", v)} max={todayRiyadh()} />
      <DateField label={tx("fin.138")} value={d.purchase_date} onChange={(v) => set("purchase_date", v)} max={todayRiyadh()} />
      {me.categories.length > 0 ? <SelectField label={tx("fin.24")} value={d.category_id || null} onChange={(v) => set("category_id", v)} placeholder={tx("fin.25")} options={[{ value: "", label: tx("fin.25") }, ...me.categories.map((c) => ({ value: c.id, label: c.name }))]} /> : null}
      <StaffActions>
        <Button title={tax ? tx("fin.315") : tx("fin.30")} variant={tax ? "primary" : "secondary"} onPress={() => setTax(!tax)} />
        {tax ? <Button title={incl ? tx("fin.316") : tx("fin.12")} variant="secondary" onPress={() => setIncl(!incl)} /> : null}
      </StaffActions>
      <SSection title={tx("fin.317")} />
      {lines.map((l, i) => (
        <View key={i} style={{ gap: 6 }}>
          <TextField label={tx("fin.318", { n: n2(i + 1) })} value={l.description} onChangeText={(v) => upd(i, { description: v })} />
          <TextField label={tx("fin.26")} value={l.amount} onChangeText={(v) => upd(i, { amount: money(v) })} keyboardType="decimal-pad" ltr />
          {need ? <TextField label={tx("fin.319")} value={l.qty ?? ""} onChangeText={(v) => upd(i, { qty: money(v) })} keyboardType="decimal-pad" ltr /> : null}
          <StaffActions>
            {tax ? <Button title={l.taxable ? tx("fin.320") : tx("fin.147")} variant="secondary" onPress={() => upd(i, { taxable: !l.taxable })} /> : null}
            {lines.length > 1 ? <Button title={tx("fin.321")} variant="ghost" onPress={() => setLines(lines.filter((_, j) => j !== i))} /> : null}
          </StaffActions>
        </View>
      ))}
      <StaffActions><Button title={tx("fin.322")} variant="secondary" onPress={() => setLines([...lines, { description: "", amount: "", taxable: true }])} /></StaffActions>
      <Callout>{tx("fin.264", { net: sar(tot.net), vat: sar(tot.vat), total: sar(tot.total) })}</Callout>
      {cfields.map((f) => { const k = String(f["key"]); const lab = `${f["label"]}${f["required"] ? " *" : ""}`; const sc = (v: string) => setCustom({ ...custom, [k]: v });
        if (f["type"] === "file") return initial ? <Attachments key={k} entity="expense" id={initial.id} files={initial.files ?? []} editable select={custom[k] ?? ""} onSelect={sc} onChange={() => undefined} label={lab} /> : <Callout key={k}>{tx("fin.323", { lab })}</Callout>;
        return f["type"] === "choice" ? <SelectField key={k} label={lab} value={custom[k] || null} onChange={sc} placeholder="—" options={((f["options"] ?? []) as string[]).map((o) => ({ value: o, label: o }))} />
          : f["type"] === "date" ? <DateField key={k} label={lab} value={custom[k] ?? ""} onChange={sc} />
          : <TextField key={k} label={lab} value={custom[k] ?? ""} onChangeText={(v) => sc(f["type"] === "number" ? money(v) : v)} {...(f["type"] === "longtext" ? { multiline: true } : {})} {...(f["type"] === "number" ? { keyboardType: "decimal-pad" as const, ltr: true } : {})} />; })}
      <TextField label={tx("fin.28")} value={d.notes} onChangeText={(v) => set("notes", v)} multiline />
      {initial ? <Attachments entity="expense" id={initial.id} files={initial.files ?? []} editable onChange={() => undefined} label={tx("fin.324")} /> : <Callout>{tx("fin.265")}</Callout>}
      <StaffActions>
        <Button title={tx("fin.325")} disabled={busy} onPress={() => void save(true)} />
        <Button title={tx("fin.246")} variant="secondary" disabled={busy} onPress={() => void save(false)} />
        <Button title={tx("fin.39")} variant="ghost" onPress={onCancel} />
      </StaffActions>
      {node}
    </>
  );
};

const HINT: Record<string, string> = {
  get topup() { return tx("fin.326"); }, get settlement() { return tx("fin.327"); }, get purchase() { return tx("fin.328"); },
  get adjust() { return tx("fin.329"); }, get transfer() { return tx("fin.330"); },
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
    }, submit ? tx("fin.168") : tx("fin.331"));
  };
  return (
    <>
      <SSection title={initial?.id ? tx("fin.294", { ref: initial.ref }) : tx("fin.332")} />
      <Callout>{HINT[kind]}</Callout>
      {!initial?.id ? <SelectField label={tx("fin.333")} value={kind} onChange={setKind} options={Object.entries(R_KIND).filter(([k]) => k !== "need").map(([value, label]) => ({ value, label }))} /> : null}
      <SelectField label={tx("fin.335", { n: kind === "purchase" ? tx("fin.334") : "" })} value={custody || null} onChange={setCustody} placeholder={tx("fin.15")} options={[...(kind === "purchase" ? [{ value: "", label: tx("fin.25") }] : []), ...(custodies.data ?? []).map((c: Row) => ({ value: c.id, label: tx("fin.16", { ref: c.ref, holder: c.holder, available: sar(c.bal?.available) }) }))]} />
      {sel ? <Callout>{tx("fin.266", { book: sar(sel.bal.book), pending: sar(sel.bal.pending), available: sar(sel.bal.available) })}</Callout> : null}
      {kind === "purchase" && !custody ? <SelectField label={tx("fin.13")} value={school} onChange={setSchool} options={me.schools.filter((s) => me.create_schools.includes(s.id)).map((s) => ({ value: s.id, label: s.name }))} /> : null}
      {kind === "adjust" ? <SelectField label={tx("fin.336")} value={sign} onChange={(v) => setSign(v as "-" | "+")} options={[{ value: "-", label: tx("fin.337") }, { value: "+", label: tx("fin.338") }]} /> : null}
      {needsAmount ? <TextField label={kind === "purchase" ? tx("fin.339") : kind === "adjust" ? tx("fin.340") : tx("fin.341")} value={amount} onChangeText={(v) => setAmount(money(v))} keyboardType="decimal-pad" ltr /> : null}
      {kind === "purchase" ? <>
        <TextField label={tx("fin.180")} value={supplier} onChangeText={setSupplier} />
        {me.categories.length > 0 ? <SelectField label={tx("fin.24")} value={cat || null} onChange={setCat} placeholder={tx("fin.25")} options={[{ value: "", label: tx("fin.25") }, ...me.categories.map((c) => ({ value: c.id, label: c.name }))]} /> : null}
      </> : null}
      <TextField label={kind === "adjust" ? tx("fin.342") : tx("fin.301")} value={purpose} onChangeText={setPurpose} multiline />
      {kind === "transfer" ? <HolderPicker org={org} school={sel?.school_id ?? null} purpose="pc_transfer" value={to} onChange={(id) => setTo(id)} label={tx("fin.181")} exclude={sel ? [sel.holder_id] : []} /> : null}
      <StaffActions>
        <Button title={tx("fin.343")} disabled={busy} onPress={() => void save(true)} />
        <Button title={tx("fin.246")} variant="secondary" disabled={busy} onPress={() => void save(false)} />
        <Button title={tx("fin.39")} variant="ghost" onPress={onCancel} />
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
  const save = () => run(async () => onDone(await needSave(org, initial?.id ?? null, { school_id: sch, purpose, lines: lines.map((l) => ({ description: l.description, qty: Number(l.qty), unit_price: l.unit_price === "" ? null : Number(l.unit_price), category_id: l.category_id || null })) }, initial?.rev ?? 0, initial ? null : key)), tx("fin.344"));
  return (
    <>
      <SSection title={initial ? tx("fin.294", { ref: initial.ref }) : tx("fin.345")} />
      <Callout>{tx("fin.267")}</Callout>
      {!initial ? <SelectField label={tx("fin.196")} value={sch || null} onChange={setSchool} options={schools.map((s) => ({ value: s.id, label: s.name }))} /> : null}
      <TextField label={tx("fin.346")} value={purpose} onChangeText={setPurpose} />
      <SSection title={tx("fin.347")} />
      {lines.map((l, i) => (
        <View key={i} style={{ gap: 6 }}>
          <TextField label={tx("fin.348", { n: n2(i + 1) })} value={l.description} onChangeText={(v) => upd(i, "description", v)} />
          <TextField label={tx("fin.349")} value={l.qty} onChangeText={(v) => upd(i, "qty", money(v))} keyboardType="decimal-pad" ltr />
          <TextField label={tx("fin.350")} value={l.unit_price} onChangeText={(v) => upd(i, "unit_price", money(v))} keyboardType="decimal-pad" ltr />
          {me.categories.length > 0 ? <SelectField label={tx("fin.24")} value={l.category_id || null} onChange={(v) => upd(i, "category_id", v)} placeholder={tx("fin.351")} options={[{ value: "", label: tx("fin.351") }, ...me.categories.map((c) => ({ value: c.id, label: c.name }))]} /> : null}
          {lines.length > 1 ? <StaffActions><Button title={tx("fin.321")} variant="ghost" onPress={() => setLines(lines.filter((_, j) => j !== i))} /></StaffActions> : null}
        </View>
      ))}
      {lines.length < 50 ? <StaffActions><Button title={tx("fin.322")} variant="secondary" onPress={() => setLines([...lines, { description: "", qty: "1", unit_price: "", category_id: "" }])} /></StaffActions> : null}
      {est > 0 ? <Callout>{tx("fin.268", { n: sar(est) })}</Callout> : null}
      <StaffActions><Button title={tx("fin.352")} disabled={busy || !sch} onPress={() => void save()} /><Button title={tx("fin.39")} variant="ghost" onPress={onCancel} /></StaffActions>
      {node}
    </>
  );
};
