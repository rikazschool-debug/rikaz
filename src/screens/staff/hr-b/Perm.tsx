// الاستئذان بالساعات: قائمة وقرار. مصدر الويب: web components/hr/p10.tsx (PermQueue) عبر hr_perm_list / hr_perm_decide.
// الصلاحيات: القدرات من الخادم (can.decide لكل صف)؛ العرض يتبع hr_leave.view (أو فريقي للمدير المباشر).
import React, { useState } from "react";
import { Clock } from "../../../lib/icons";
import { StaffList, StaffRow, StaffActions, StaffBtn, useRunner, useStaffAsk } from "../../../components/staff/StaffKit";
import { permDecide, permList, LTR, type PermRow } from "../../../api/staff-hr-b";
import { PM_KIND, PM_STATUS, mins } from "./labels";
import { Hint, Pick, toneOf, useLoad } from "./kit";
import { t as tr } from "../../../i18n";

export const PermQueue: React.FC<{ org: string; team?: boolean }> = ({ org, team }) => {
  const [status, setStatus] = useState(team ? "" : "pending_hr");
  const [kind, setKind] = useState("");
  const q = useLoad(() => permList(org, { team, status, kind }), [org, team, status, kind]);
  const ask = useStaffAsk();
  const { busy, run, node } = useRunner();
  const rows = q.data ?? [];
  const decide = async (r: PermRow, d: "approve" | "reject") => {
    let why: string | null = null;
    if (d === "approve" && !(await ask.confirm(tr("w11.1115", { kind_label: r.kind_label, employee: r.employee }), undefined, tr("w11.1116")))) return;
    if (d === "reject") { why = await ask.askText({ title: tr("w11.483"), label: tr("w11.397"), required: true }); if (!why) return; }
    await run(() => permDecide(r.id, r.rev, d, why), d === "approve" ? tr("w11.1117") : tr("w11.742"), q.reload);
  };
  return (
    <>
      {ask.node}{node}
      <Hint>{team ? tr("w11.1118") : tr("w11.1119")}</Hint>
      <Pick label={tr("w11.223")} value={status} onChange={setStatus} options={[{ value: "", label: tr("w11.224") }, ...Object.entries(PM_STATUS).map(([v, l]) => ({ value: v, label: l }))]} />
      <Pick label={tr("w11.417")} value={kind} onChange={setKind} options={[{ value: "", label: tr("w11.779") }, ...PM_KIND.map(([v, l]) => ({ value: v, label: l }))]} />
      <StaffList loading={q.loading} error={!!q.error} rows={rows} emptyTitle={tr("w11.1120")} onRetry={q.reload} render={(r) => (
        <StaffRow key={r.id} icon={Clock} tone="amber" title={`${r.employee} · ${r.kind_label}`}
          chips={[{ label: PM_STATUS[r.status] ?? r.status, tone: toneOf(r.status) }]}
          lines={[r.school, `${LTR(r.date_from)}${r.date_to && r.date_to !== r.date_from ? ` ← ${LTR(r.date_to)}` : ""}${r.time_from ? ` · ${LTR(r.time_from.slice(0, 5))}${r.time_to ? `–${LTR(r.time_to.slice(0, 5))}` : ""}` : ""}${r.minutes ? ` · ${mins(r.minutes)}` : ""}`, tr("w11.1121", { reason: r.reason }), r.decision_reason && tr("w11.758", { decision_reason: r.decision_reason })]}>
          {r.can.decide ? (
            <StaffActions>
              <StaffBtn title={tr("w11.1116")} disabled={busy} onPress={() => decide(r, "approve")} />
              <StaffBtn title={tr("w11.171")} variant="secondary" disabled={busy} onPress={() => decide(r, "reject")} />
            </StaffActions>
          ) : null}
        </StaffRow>
      )} />
    </>
  );
};
