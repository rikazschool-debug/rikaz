// الاستئذان بالساعات: قائمة وقرار. مصدر الويب: web components/hr/p10.tsx (PermQueue) عبر hr_perm_list / hr_perm_decide.
// الصلاحيات: القدرات من الخادم (can.decide لكل صف)؛ العرض يتبع hr_leave.view (أو فريقي للمدير المباشر).
import React, { useState } from "react";
import { Clock } from "../../../lib/icons";
import { StaffList, StaffRow, StaffActions, StaffBtn, useRunner, useStaffAsk } from "../../../components/staff/StaffKit";
import { permDecide, permList, PM_KIND, PM_STATUS, LTR, mins, type PermRow } from "../../../api/staff-hr-b";
import { Hint, Pick, toneOf, useLoad } from "./kit";

export const PermQueue: React.FC<{ org: string; team?: boolean }> = ({ org, team }) => {
  const [status, setStatus] = useState(team ? "" : "pending_hr");
  const [kind, setKind] = useState("");
  const q = useLoad(() => permList(org, { team, status, kind }), [org, team, status, kind]);
  const ask = useStaffAsk();
  const { busy, run, node } = useRunner();
  const rows = q.data ?? [];
  const decide = async (r: PermRow, d: "approve" | "reject") => {
    let why: string | null = null;
    if (d === "approve" && !(await ask.confirm(`الموافقة على «${r.kind_label}» لـ ${r.employee}؟`, undefined, "موافقة"))) return;
    if (d === "reject") { why = await ask.askText({ title: "سبب الرفض", label: "السبب", required: true }); if (!why) return; }
    await run(() => permDecide(r.id, r.rev, d, why), d === "approve" ? "سُجّل القرار" : "رُفض الطلب", q.reload);
  };
  return (
    <>
      {ask.node}{node}
      <Hint>{team ? "موافقتك تحيل الطلب إلى الموارد البشرية." : "تعتمد الموارد البشرية بعد موافقة المدير المباشر."}</Hint>
      <Pick label="الحالة" value={status} onChange={setStatus} options={[{ value: "", label: "كل الحالات" }, ...Object.entries(PM_STATUS).map(([v, l]) => ({ value: v, label: l }))]} />
      <Pick label="النوع" value={kind} onChange={setKind} options={[{ value: "", label: "كل الأنواع" }, ...PM_KIND.map(([v, l]) => ({ value: v, label: l }))]} />
      <StaffList loading={q.loading} error={!!q.error} rows={rows} emptyTitle="لا توجد طلبات استئذان" onRetry={q.reload} render={(r) => (
        <StaffRow key={r.id} icon={Clock} tone="amber" title={`${r.employee} · ${r.kind_label}`}
          chips={[{ label: PM_STATUS[r.status] ?? r.status, tone: toneOf(r.status) }]}
          lines={[r.school, `${LTR(r.date_from)}${r.date_to && r.date_to !== r.date_from ? ` ← ${LTR(r.date_to)}` : ""}${r.time_from ? ` · ${LTR(r.time_from.slice(0, 5))}${r.time_to ? `–${LTR(r.time_to.slice(0, 5))}` : ""}` : ""}${r.minutes ? ` · ${mins(r.minutes)}` : ""}`, `السبب: ${r.reason}`, r.decision_reason && `سبب القرار: ${r.decision_reason}`]}>
          {r.can.decide ? (
            <StaffActions>
              <StaffBtn title="موافقة" disabled={busy} onPress={() => decide(r, "approve")} />
              <StaffBtn title="رفض" variant="secondary" disabled={busy} onPress={() => decide(r, "reject")} />
            </StaffActions>
          ) : null}
        </StaffRow>
      )} />
    </>
  );
};
