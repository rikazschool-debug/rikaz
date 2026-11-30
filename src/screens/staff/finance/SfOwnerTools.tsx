import React, { useState } from "react";
import { AppText } from "../../../components/ui";
import { SSection } from "../../../components/student/SKit";
import { SelectField } from "../../../components/SelectField";
import { StaffBtn as Button, StaffActions, StaffRow, useRunner, useStaffAsk } from "../../../components/staff/StaffKit";
import { UserRound } from "../../../lib/icons";
import { useLoad } from "../../../hooks/useLoad";
import { sfBulkApply, sfBulkPreview, sfGrades, sfPendingCreation, type Row } from "../../../api/staff-finance";
import { money } from "./sfLabels";
import { Callout, Facts } from "./ui";

import { translate as tx } from "../../../i18n/core";
import { useTheme } from "../../../theme/ThemeProvider";
const STATE: Record<string, string> = { get new() { return tx("fin.756"); }, get exists() { return tx("fin.757"); }, get partial() { return tx("fin.758"); }, get no_price() { return tx("fin.759"); } };
const PENDING_REASON: Record<string, string> = { get no_price() { return tx("fin.760"); }, get failed() { return tx("fin.761"); }, get not_created() { return tx("fin.762"); } };
const TERMS = (t: number[]) => t.map((x) => (x === 1 ? tx("fin.701") : tx("fin.702"))).join(tx("fin.89")) || "—";/** «تهيئة مستحقات الطلاب» (مالك المنصة فقط): معاينة من الخادم ثم إنشاء بعد التأكيد (sf_bulk_apply). */

/** «تهيئة مستحقات الطلاب» (مالك المنصة فقط): معاينة من الخادم ثم إنشاء بعد التأكيد (sf_bulk_apply). */
export const BulkSetup: React.FC<{ school: string; year: string }> = ({ school, year }) => { const thm = useTheme();
  const [grade, setGrade] = useState("");
  const grades = useLoad(() => sfGrades(school), [school]);
  const pv = useLoad(() => (year ? sfBulkPreview(school, year, grade || null) : Promise.resolve(null)), [school, year, grade]);
  const ask = useStaffAsk(); const { busy, run, node } = useRunner();
  const d = pv.data as Row | null; const rows = (d?.rows ?? []) as Row[]; const newCount = rows.filter((r) => r.state === "new").length;
  const apply = async () => {
    if (!(await ask.confirm(tx("fin.763"), tx("fin.764", { newCount, new_total: money(d?.new_total) }), tx("fin.765")))) return;
    await run(() => sfBulkApply(school, year, grade || null, null), tx("fin.766"), pv.reload);
  };
  return (
    <>
      {ask.node}{node}
      <SSection title={tx("fin.767")} />
      <SelectField label={tx("fin.768")} value={grade} onChange={setGrade} options={[{ value: "", label: tx("fin.769") }, ...((grades.data ?? []) as Row[]).map((g) => ({ value: String(g.id), label: `${g.stages?.name ?? ""} — ${g.name}` }))]} />
      {pv.error ? <Callout>{tx("fin.751")}</Callout> : pv.loading && !d ? <AppText color={thm.x.subtitle}>{tx("fin.64")}</AppText> : d ? (
        <>
          <Facts items={[[tx("fin.770"), String(d.selected)], [tx("fin.771"), String(d.existing)], [tx("fin.772"), String(d.no_price)], [tx("fin.773"), String(newCount)], [tx("fin.774"), money(d.new_total)]]} />
          <AppText color={thm.x.subtitle} style={{ fontSize: 12, lineHeight: 19 }}>{tx("fin.775", { n: d.note ?? "" })}</AppText>
          {!rows.length ? <AppText color={thm.x.subtitle} style={{ fontSize: 13 }}>{tx("fin.752")}</AppText> : rows.slice(0, 100).map((r) => (
            <StaffRow key={r.student_id} icon={UserRound} tone={r.state === "new" ? "mint" : "muted"} title={r.name} lines={[tx("fin.776", { n: r.grade ?? "", n2: r.section ?? "", n3: TERMS(r.terms ?? []) }), tx("fin.777", { price: money(r.price), state: STATE[r.state] ?? r.state })]} />
          ))}
          {rows.length > 100 ? <Callout>{tx("fin.753")}</Callout> : null}
          <StaffActions><Button title={tx("fin.778", { newCount })} disabled={!newCount || busy} onPress={() => void apply()} /></StaffActions>
        </>
      ) : null}
    </>
  );
};/** «طلاب لم تُنشأ مستحقاتهم» (مالك المنصة فقط): sf_pending_creation مع إعادة المحاولة عبر sf_bulk_apply. */

/** «طلاب لم تُنشأ مستحقاتهم» (مالك المنصة فقط): sf_pending_creation مع إعادة المحاولة عبر sf_bulk_apply. */
export const PendingCreation: React.FC<{ school: string; year: string }> = ({ school, year }) => { const thm = useTheme();
  const q = useLoad(() => (year ? sfPendingCreation(school, year) : Promise.resolve([])), [school, year]);
  const { busy, run, node } = useRunner();
  const rows = (q.data ?? []) as Row[]; const ready = rows.filter((r) => r.reason !== "no_price").map((r) => String(r.student_id));
  const retry = (ids: string[]) => run(() => sfBulkApply(school, year, null, ids), tx("fin.766"), q.reload);
  return (
    <>
      {node}
      <SSection title={tx("fin.779")} />
      {ready.length > 0 ? <StaffActions><Button title={tx("fin.780", { length: ready.length })} disabled={busy} onPress={() => void retry(ready)} /></StaffActions> : null}
      {q.error ? <Callout>{tx("fin.754")}</Callout> : !rows.length && !q.loading ? <AppText color={thm.x.subtitle} style={{ fontSize: 13 }}>{tx("fin.755")}</AppText>
        : rows.map((r) => <StaffRow key={r.student_id} icon={UserRound} tone="amber" title={r.name} lines={[`${r.grade ?? ""} ${r.section ?? ""}`, `${PENDING_REASON[r.reason] ?? r.reason}${r.error ? ` — ${r.error}` : ""}`]}>
          {r.reason !== "no_price" ? <StaffActions><Button title={tx("fin.417")} variant="ghost" disabled={busy} onPress={() => void retry([String(r.student_id)])} /></StaffActions> : null}
        </StaffRow>)}
    </>
  );
};
