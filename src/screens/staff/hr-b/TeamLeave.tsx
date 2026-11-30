// طلبات فريقي (المدير المباشر): حضور الفريق + استئذانات الفريق + طلبات إجازة الفريق.
// مصدر الويب: routes/_authenticated/app/team-leave.tsx + components/hr/attendance.tsx (TeamAttendance) + p10 PermQueue.
// الصلاحيات: لا مفتاح؛ الخادم يحدد "مديري المباشر" عبر hr_leave_team / hr_perm_list(team) / hr_att_team، والقرار بحسب can لكل صف.
import React, { useState } from "react";
import { UserCheck } from "../../../lib/icons";
import { StaffList, StaffRow } from "../../../components/staff/StaffKit";
import { attTeam, LTR, leaveTeam, riyadhToday } from "../../../api/staff-hr-b";
import { AT_STATUS, tm, mins } from "./labels";
import { Block, HrPage, Hint, toneOf, useLoad } from "./kit";
import { LeaveSheet, leaveRowCard } from "./Leave";
import { PermQueue } from "./Perm";
import { t as tr } from "../../../i18n";

const Body: React.FC<{ org: string }> = ({ org }) => {
  const q = useLoad(() => leaveTeam(org), [org]);
  const att = useLoad(() => attTeam(org, riyadhToday()), [org]);
  const [open, setOpen] = useState<string | null>(null);
  const rows = q.data ?? [];
  const waiting = rows.filter((x) => x.status === "pending_manager");
  const rest = rows.filter((x) => x.status !== "pending_manager");
  return (
    <>
      <Block title={tr("w11.1156")}>
        <StaffList loading={att.loading} error={!!att.error} rows={att.data} emptyTitle={tr("w11.1157")} onRetry={att.reload} render={(r) => (
          <StaffRow key={r.employee} icon={UserCheck} tone="mint" title={r.employee} chips={[{ label: AT_STATUS[r.status] ?? r.status, tone: toneOf(r.status) }]}
            lines={[`${tm(r.first_in)} ← ${tm(r.last_out)}`, r.late_min ? tr("w11.1158", { p0: mins(r.late_min) }) : null, r.early_min ? tr("w11.1159", { p0: mins(r.early_min) }) : null]} />
        )} />
      </Block>
      <Block title={tr("w11.1160")}><PermQueue org={org} team /></Block>
      <Block title={tr("w11.1161", { p0: LTR(waiting.length) })}>
        <StaffList loading={q.loading} error={!!q.error} rows={waiting} emptyTitle={tr("w11.1162")} onRetry={q.reload} render={(r) => leaveRowCard(r, () => setOpen(r.id))} />
      </Block>
      {rest.length ? <Block title={tr("w11.1163")}>{rest.map((r) => leaveRowCard(r, () => setOpen(r.id)))}</Block> : null}
      {!q.loading && !rows.length ? <Hint>{tr("w11.1164")}</Hint> : null}
      {open ? <LeaveSheet id={open} onClose={() => setOpen(null)} onDone={q.reload} /> : null}
    </>
  );
};

export const TeamLeave: React.FC<{ onBack: () => void }> = ({ onBack }) => (
  <HrPage<boolean> title={tr("w11.1165")} subtitle={tr("w11.1166")} onBack={onBack} load={async () => true} allowed={() => true}>
    {(_c, _r, org) => <Body org={org} />}
  </HrPage>
);
