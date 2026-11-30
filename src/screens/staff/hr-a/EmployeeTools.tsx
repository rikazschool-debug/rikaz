import React, { useState } from "react";
import { ShieldCheck } from "../../../lib/icons";
import { StaffActions, StaffBtn as Button, StaffRow, useRunner, useStaffAsk } from "../../../components/staff/StaffKit";
import { DateField } from "../../../components/DateField";
import { useLoad } from "../../../hooks/useLoad";
import { hrBulk, hrIdReadiness, type HrBulkRes, type HrMe } from "../../../api/staff-hr-a";
import { FormCard, Hint, PickField, ltr } from "./kit";
import { t as tr } from "../../../i18n";

const STATE = { ready: [() => tr("wp9.43"), "mint"], missing: [() => tr("wp9.44"), "amber"], conflict: [() => tr("wp9.45"), "danger"] } as const;

/** جاهزية الدخول بالهوية — الموظفون غير المعلمين (hr_id_readiness؛ الخادم يحدد النطاق والإخفاء والحالة). */
export function IdReadiness({ org, school, onOpen }: { org: string; school: string; onOpen: (id: string) => void }) {
  const [open, setOpen] = useState(false);
  const q = useLoad(() => hrIdReadiness(org, school || null), [org, school]);
  const rows = q.data ?? [];
  const bad = rows.filter((r) => r.state !== "ready").length;
  return (
    <FormCard title={tr("wp9.46")}>
      <Hint tone={q.error ? "danger" : undefined}>{q.loading ? "…" : q.error ? tr("wp9.47") : tr("wp9.48", { p0: rows.length - bad, p1: bad })}</Hint>
      {rows.length > 0 ? <StaffActions><Button title={open ? tr("wp9.49") : tr("wp9.50")} variant="secondary" onPress={() => setOpen(!open)} /></StaffActions> : null}
      {open ? rows.map((r) => (
        <StaffRow key={r.id} icon={ShieldCheck} tone={STATE[r.state][1]} title={r.full_name} onPress={() => onOpen(r.id)}
          chips={[{ label: STATE[r.state][0](), tone: STATE[r.state][1] }]}
          lines={[tr("wp9.51", { p0: r.job_title ?? tr("wp9.1199"), p1: r.national_id ? ` · ${ltr(r.national_id)}` : "" }), ...(r.problem ? [tr("wp9.51", { p0: r.state === "missing" ? tr("wp9.1200") : "", p1: r.problem })] : [])]} />
      )) : null}
    </FormCard>
  );
}

const LABEL: Record<string, string> = { get transfer() { return tr("wp9.52"); }, get suspend() { return tr("wp9.53"); }, get activate() { return tr("wp9.54"); }, get archive() { return tr("wp9.55"); }, get restore() { return tr("wp9.56"); } };

/** إجراءات جماعية على الملفات المحددة؛ hr_employee_bulk يعيد فحص كل موظف ويبلغ لكل شخص. */
export function BulkActions({ org, m, ids, archived, onDone }: { org: string; m: HrMe; ids: string[]; archived: boolean; onDone: () => void }) {
  const ask = useStaffAsk();
  const { busy, run, node } = useRunner();
  const acts = archived ? ["restore"] : ["transfer", "suspend", "activate", "archive"];
  const [act, setAct] = useState(acts[0]!);
  const [school, setSchool] = useState(""); const [date, setDate] = useState("");
  const [res, setRes] = useState<HrBulkRes | null>(null);
  const a = acts.includes(act) ? act : acts[0]!;
  const exec = async () => {
    if (a === "transfer" && !school) { await ask.info(tr("wp9.57")); return; }
    const reason = await ask.askText({ title: tr("wp9.58", { p0: LABEL[a], p1: ids.length }), label: tr("wp9.59", { p0: a === "archive" ? tr("wp9.1201") : "" }), confirm: tr("wp9.60"), required: true });
    if (!reason) return;
    await run(async () => {
      const r = await hrBulk(org, ids, a, { school_id: school || null, date: date || null }, reason);
      setRes(r);
      if (!r.some((x) => x.ok)) throw new Error(tr("wp9.61"));
      onDone();
    }, tr("wp9.62"));
  };
  return (
    <FormCard title={tr("wp9.63", { p0: ids.length })}>
      {ask.node}{node}
      <PickField label={tr("wp9.64")} value={a} onChange={setAct} options={acts.map((k) => ({ value: k, label: LABEL[k]! }))} />
      {a === "transfer" ? (
        <>
          <PickField label={tr("wp9.65")} value={school} onChange={setSchool} options={[{ value: "", label: tr("wp9.66") }, ...m.schools.map((s) => ({ value: s.id, label: s.name }))]} />
          <DateField label={tr("wp9.67")} value={date} onChange={setDate} />
          <Hint>{tr("wp9.1094")}</Hint>
        </>
      ) : null}
      <StaffActions><Button title={busy ? "…" : tr("wp9.60")} disabled={!ids.length || busy} onPress={exec} /></StaffActions>
      {res && res.some((x) => !x.ok) ? (
        <>
          <Hint tone="danger">{tr("wp9.1095")}</Hint>
          {res.filter((x) => !x.ok).map((x) => <Hint key={x.id}>{x.name || x.id}: {x.error}</Hint>)}
          <StaffActions><Button title={tr("wp9.49")} variant="ghost" onPress={() => setRes(null)} /></StaffActions>
        </>
      ) : null}
    </FormCard>
  );
}
