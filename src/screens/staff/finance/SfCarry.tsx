import React, { useMemo, useState } from "react";
import { AppText, TextField } from "../../../components/ui";
import { SSearch, SSection } from "../../../components/student/SKit";
import { SelectField } from "../../../components/SelectField";
import { StaffBtn as Button, StaffActions, StaffRow, useRunner, useStaffAsk } from "../../../components/staff/StaffKit";
import { useExport } from "../../../components/staff/useExport";
import { UserRound } from "../../../lib/icons";
import { useLoad } from "../../../hooks/useLoad";
import { newKey, sfCarryApply, sfCarryPreview, sfCarryRuns, sfOrgSchools, sfOrgYears, type Row } from "../../../api/staff-finance";
import { KIND_LABEL, TERM_LABEL, money, num, yearLabel } from "./sfLabels";
import { Callout, Facts } from "./ui";

import { translate as tx } from "../../../i18n/core";
import { useTheme } from "../../../theme/ThemeProvider";
type Stu = { id: string; name: string; school: string; years: Set<string>; net: number; recorded: number; debit: number; credit: number; carried: number; items: number };/** «الأرصدة السابقة والمرحلة» (مالك المنصة فقط، كما في carry.tsx): معاينة من الخادم ثم اعتماد ترحيل واحد. الترحيل يربط بالمستحق الأصلي ولا ينشئ دينًا جديدًا. */

/** «الأرصدة السابقة والمرحلة» (مالك المنصة فقط، كما في carry.tsx): معاينة من الخادم ثم اعتماد ترحيل واحد. الترحيل يربط بالمستحق الأصلي ولا ينشئ دينًا جديدًا. */
export const SfCarry: React.FC<{ org: string }> = ({ org }) => { const thm = useTheme();
  const years = useLoad(() => sfOrgYears(org), [org]);
  const schools = useLoad(() => sfOrgSchools(org), [org]);
  const runs = useLoad(() => sfCarryRuns(org), [org]);
  const ys = (years.data ?? []) as Row[];
  const curIdx = Math.max(0, ys.findIndex((y) => y["current"]));
  const [to, setTo] = useState(""); const [from, setFrom] = useState("");
  const toKey = to || String(ys[curIdx]?.["name"] ?? ""); const fromKey = from || String(ys[ys.findIndex((y) => y["name"] === toKey) + 1]?.["name"] ?? "");
  const [sch, setSch] = useState<string[]>([]); const [dirs, setDirs] = useState<string[]>(["debit", "credit"]); const [search, setSearch] = useState("");
  const [picked, setPicked] = useState<Set<string> | null>(null); const [reason, setReason] = useState("");
  const pv = useLoad(() => (fromKey && toKey && dirs.length ? sfCarryPreview({ org, from: fromKey, to: toKey, schools: sch, dirs }) : Promise.resolve([])), [org, fromKey, toKey, sch.join(","), dirs.join(",")]);
  const ask = useStaffAsk(); const { busy, run, node } = useRunner(); const { exportTable, node: exportNode } = useExport();
  const students = useMemo(() => {
    const m = new Map<string, Stu>();
    for (const r of (pv.data ?? []) as Row[]) {
      const s = m.get(r.student_id) ?? { id: r.student_id, name: r.name, school: r.school, years: new Set<string>(), net: 0, recorded: 0, debit: 0, credit: 0, carried: 0, items: 0 };
      s.years.add(r.year); s.net += num(r.net); s.recorded += num(r.recorded); s.items += 1; if (r.carried) s.carried += 1;
      if (r.direction === "debit") s.debit += num(r.remaining); else s.credit += num(r.credit);
      m.set(r.student_id, s);
    }
    return [...m.values()];
  }, [pv.data]);
  if (years.loading && !years.data) return <AppText color={thm.x.subtitle}>{tx("fin.64")}</AppText>;
  if (years.error) return <Callout>{tx("fin.584")}</Callout>;
  const pending = students.filter((s) => s.carried < s.items);
  const sel = picked ?? new Set(pending.map((s) => s.id));
  const shown = students.filter((s) => !search || s.name.includes(search));
  const chosen = pending.filter((s) => sel.has(s.id));
  const state = (s: Stu) => (s.carried === s.items ? tx("fin.592") : s.carried ? tx("fin.593") : tx("fin.594"));
  const H = [tx("fin.595"), tx("fin.596"), tx("fin.597"), tx("fin.598"), tx("fin.599"), tx("fin.600"), tx("fin.601"), tx("fin.602")];
  const apply = async () => {
    if (!chosen.length) return;
    if (!(await ask.confirm(tx("fin.436"), tx("fin.603", { length: chosen.length, n: yearLabel(fromKey), n2: yearLabel(toKey) }), tx("fin.436")))) return;
    const ids = chosen.length === pending.length ? [] : chosen.map((s) => s.id);
    await run(async () => { const d = await sfCarryApply({ org, from: fromKey, to: toKey, schools: sch, dirs, students: ids, key: newKey(), reason }); void d; }, tx("fin.439"), () => { setPicked(null); setReason(""); pv.reload(); runs.reload(); });
  };
  const tog = (arr: string[], v: string) => (arr.includes(v) ? arr.filter((x) => x !== v) : [...arr, v]);
  return (
    <>
      {ask.node}{node}{exportNode}
      <SSection title={tx("fin.604")} />
      {ys.length < 2 ? <Callout>{tx("fin.585")}</Callout> : null}
      <SelectField label={tx("fin.605")} value={fromKey} onChange={(v) => { setFrom(v); setPicked(null); }} options={ys.map((y) => ({ value: String(y["name"]), label: yearLabel(y["name"]) }))} />
      <SelectField label={tx("fin.606")} value={toKey} onChange={(v) => { setTo(v); setFrom(""); setPicked(null); }} options={ys.map((y) => ({ value: String(y["name"]), label: yearLabel(y["name"]) }))} />
      <StaffActions>
        {[["debit", tx("fin.607")], ["credit", tx("fin.608")]].map(([v, l]) => <Button key={v} title={dirs.includes(v!) ? `✓ ${l}` : l!} variant={dirs.includes(v!) ? "primary" : "secondary"} onPress={() => { setDirs(tog(dirs, v!)); setPicked(null); }} />)}
      </StaffActions>
      {(schools.data ?? []).length > 1 ? <StaffActions>{(schools.data ?? []).map((s) => <Button key={s.id} title={sch.includes(s.id) ? `✓ ${s.name}` : s.name} variant={sch.includes(s.id) ? "primary" : "secondary"} onPress={() => { setSch(tog(sch, s.id)); setPicked(null); }} />)}</StaffActions> : null}
      {pv.loading ? <AppText color={thm.x.subtitle}>{tx("fin.64")}</AppText> : pv.error ? <Callout>{tx("fin.586")}</Callout> : (
        <>
          <Facts items={[[tx("fin.609"), String(students.length)], [tx("fin.610"), String(students.filter((s) => s.debit > 0).length)], [tx("fin.611"), String(students.filter((s) => s.credit > 0).length)],
            [tx("fin.612"), money(students.reduce((a, s) => a + s.debit, 0))], [tx("fin.613"), money(students.reduce((a, s) => a + s.credit, 0))], [tx("fin.614"), String(((pv.data ?? []) as Row[]).filter((r) => r.carried).length)], [tx("fin.615"), String(chosen.length)]]} />
          <SSearch value={search} onChange={setSearch} placeholder={tx("fin.616")} label={tx("fin.370")} />
          <StaffActions>
            <Button title={tx("fin.617")} variant="secondary" onPress={() => setPicked(new Set(pending.map((s) => s.id)))} />
            <Button title={tx("fin.618")} variant="ghost" onPress={() => setPicked(new Set())} />
            {shown.length ? <Button title={tx("fin.373")} variant="secondary" onPress={() => void exportTable(tx("fin.619", { n: yearLabel(fromKey), n2: yearLabel(toKey) }), H, shown.map((s) => [s.name, s.school, [...s.years].map(yearLabel).join(tx("fin.89")), s.net, s.recorded, s.debit, s.credit, state(s)]))} /> : null}
          </StaffActions>
          {!shown.length ? <AppText color={thm.x.subtitle} style={{ fontSize: 13 }}>{tx("fin.587")}</AppText> : shown.slice(0, 100).map((s) => {
            const done = s.carried === s.items; const on = sel.has(s.id) && !done;
            return <StaffRow key={s.id} icon={UserRound} tone={done ? "muted" : on ? "mint" : "amber"} title={s.name} chips={[{ label: state(s), tone: done ? "muted" : "amber" }]} onPress={done ? undefined : () => { const n = new Set(sel); if (n.has(s.id)) n.delete(s.id); else n.add(s.id); setPicked(n); }}
              lines={[`${s.school} · ${[...s.years].map(yearLabel).join(tx("fin.89"))}`, tx("fin.621", { debit: money(s.debit), credit: money(s.credit), n: on ? tx("fin.288") : tx("fin.620") })]} />;
          })}
          {shown.length > 100 ? <Callout>{tx("fin.588")}</Callout> : null}
          <SSection title={tx("fin.622")} />
          {((pv.data ?? []) as Row[]).filter((r) => !search || r.name.includes(search)).slice(0, 40).map((r) => <AppText key={r.obligation_id} color={thm.s.text2} style={{ fontSize: 12, lineHeight: 19 }}>{`${r.name} · ${yearLabel(r.year)} · ${KIND_LABEL[r.kind] ?? r.kind} ${TERM_LABEL(r.term)} · ${r.direction === "debit" ? tx("fin.623", { remaining: money(r.remaining) }) : tx("fin.624", { credit: money(r.credit) })}${r.carried ? tx("fin.625") : ""}`}</AppText>)}
          <TextField label={tx("fin.626")} value={reason} onChangeText={setReason} />
          <StaffActions><Button title={tx("fin.627", { length: chosen.length })} disabled={busy || !chosen.length || reason.trim().length < 3} onPress={() => void apply()} /></StaffActions>
          <AppText color={thm.x.subtitle} style={{ fontSize: 11.5, lineHeight: 18 }}>{tx("fin.589")}</AppText>
        </>
      )}
      <SSection title={tx("fin.628")} />
      {runs.error ? <AppText color={thm.x.subtitle} style={{ fontSize: 13 }}>{tx("fin.590")}</AppText> : !(runs.data ?? []).length ? <AppText color={thm.x.subtitle} style={{ fontSize: 13 }}>{tx("fin.591")}</AppText>
        : (runs.data as Row[]).map((r) => { const c = (r["counts"] ?? {}) as Row; return <StaffRow key={r["id"]} icon={UserRound} tone="muted" title={`${yearLabel(r["from_key"])} ← ${yearLabel(r["to_key"])}`} lines={[tx("fin.629", { n: String(r["created_at"] ?? "").slice(0, 10), n2: String(c["students"] ?? 0), n3: String(c["items"] ?? 0) }), String(r["reason"] ?? "")]} />; })}
    </>
  );
};
