import React from "react";
import { Car, Check, DoorOpen, ShieldCheck, UserCheck } from "../../lib/icons";
import { SSection, SSubPage } from "../../components/student/SKit";
import { AppText } from "../../components/ui";
import { clock as hm, StaffBtn as Button, StaffActions, StaffList, StaffRow, useRunner, useStaffAsk, type StaffTone } from "../../components/staff/StaffKit";
import { PICKUP_KIND, PICKUP_STATUS } from "../../api/family";
import { cancelPickupStaff, decideDelegate, decidePickup, fetchDelegateReviewRows, fetchPickupPending, fetchPickupQueue, handoverPickup, pickupArrived, pickupProgress, type PickupQueueRow } from "../../api/staff";
import { useAuth } from "../../hooks/useAuth";
import { useStaffCan } from "../../hooks/useStaffCan";
import { useLoad } from "../../hooks/useLoad";
import { schoolDate, riyadhToday } from "../../lib/studentData";
import { t, useT, isolate } from "../../i18n";
import { useTheme } from "../../theme/ThemeProvider";
import { dk } from "../../theme/dk";

const STATUS_TONE: Record<string, StaffTone> = { approved: "mint", arrived: "blue", preparing: "amber", ready: "mint", handed_over: "muted", rejected: "danger", cancelled: "muted" };
const mode = (r: PickupQueueRow) => (r.delegate_mode === "one_time" ? t("pickup.mode.oneTime") + (r.phone_hint ? t("pickup.mode.phone", { n: r.phone_hint }) : "") + t("pickup.mode.verifyId") : r.delegate_mode === "authorized" ? t("pickup.mode.authorized") + (r.pickup_national_id ? t("pickup.mode.idSuffix", { id: r.pickup_national_id }) : "") : t("pickup.mode.self"));

/** الخروج والاستئذان (للكادر الإداري): قرارات الاستئذان، اعتماد التفويضات، وطابور الاستلام اليوم. نفس RPCs الويب؛ الخادم هو الحكم. */
export const StaffPickup: React.FC<{ onBack: () => void }> = ({ onBack }) => {
  const { active } = useAuth();
  const tr = useT();
  const th = useTheme();
  const cap = useStaffCan();
  const canApprove = cap.approveAttendance;
  const gate = cap.gate;
  const school = active?.schoolId ?? "";
  const pending = useLoad(() => (canApprove ? fetchPickupPending(school) : Promise.resolve([])), [school, canApprove]);
  const deleg = useLoad(() => (canApprove ? fetchDelegateReviewRows(school).then((r) => r ?? []) : Promise.resolve([])), [school, canApprove]);
  const queue = useLoad(() => fetchPickupQueue(school).then((r) => r ?? []), [school]);
  const ask = useStaffAsk();
  const { busy, run, node } = useRunner();
  const refresh = () => { pending.reload(); deleg.reload(); queue.reload(); };
  const arrived = async (r: PickupQueueRow) => {
    const who = `«${r.pickup_name ?? ""}»${r.relationship ? tr("pickup.whoOfStudent", { rel: r.relationship }) : ""}`;
    if (!(await ask.confirm(tr("pickup.verifyTitle"), tr("pickup.verifyBody", { who }), tr("pickup.verifyConfirm")))) return;
    let last4: string | null = null;
    if (r.delegate_mode === "one_time") {
      last4 = await ask.askText({ title: tr("pickup.matchTitle"), label: tr("pickup.last4Label", { name: r.pickup_name ?? tr("pickup.recipientFallback") }), numeric: true, confirm: tr("pickup.verify") });
      if (!last4) return;
    }
    await run(async () => {
      const d = await pickupArrived(r.id, last4);
      if (d && d.ok === false) { refresh(); throw new Error(`${d.message ?? tr("pickup.mismatch")}${d.attempts_left != null ? tr("pickup.attemptsLeft", { n: d.attempts_left }) : ""}`); }
    }, tr("pickup.arrivedDone"), refresh);
  };
  return (
    <SSubPage title={tr("pickup.pageTitle")} subtitle={schoolDate(riyadhToday())} onBack={onBack} refreshing={queue.loading} onRefresh={refresh}>
      {node}
      {canApprove ? (
        <>
          <SSection title={tr("pickup.pendingPerms")} />
          <AppText color={th.x.subtitle} style={{ fontSize: 12, lineHeight: 18 }}>{tr("pickup.approvalNote")}</AppText>
          <StaffList loading={pending.loading} error={pending.error} rows={pending.data} emptyTitle={tr("pickup.noPending")} onRetry={pending.reload} render={(r) => (
            <StaffRow key={r.id} icon={Car} tone="amber" title={r.student} chips={[{ label: PICKUP_KIND[r.kind] ?? r.kind }]}
              lines={[r.section, tr("pickup.line1", { g: r.guardian || "—", p: r.pickup_name ?? "—" }), tr("pickup.reasonLine", { reason: r.reason ?? "—" }) + (r.planned_at ? tr("pickup.atTime", { time: hm(r.planned_at) }) : "")]}>
              <StaffActions>
                <Button title={tr("pickup.approve")} disabled={busy} onPress={() => run(() => decidePickup(r.id, true, null), tr("pickup.approved"), refresh)} />
                <Button title={tr("pickup.reject")} variant="secondary" disabled={busy} onPress={async () => { const txt = await ask.askText({ title: tr("pickup.rejectTitle"), label: tr("pickup.rejectReason") }); if (txt) await run(() => decidePickup(r.id, false, txt), tr("pickup.rejected"), refresh); }} />
              </StaffActions>
            </StaffRow>
          )} />
          <SSection title={tr("pickup.pendingDelegates")} />
          <AppText color={th.x.subtitle} style={{ fontSize: 12, lineHeight: 18 }}>{tr("pickup.delegateNote")}</AppText>
          <StaffList loading={deleg.loading} error={deleg.error} rows={deleg.data} emptyTitle={tr("pickup.noDelegates")} onRetry={deleg.reload} render={(r) => (
            <StaffRow key={r.id} icon={UserCheck} tone="blue" title={r.student_name} chips={[{ label: PICKUP_KIND[r.kind] ?? r.kind }, { label: PICKUP_STATUS[r.status] ?? r.status, tone: STATUS_TONE[r.status] }]}
              lines={[r.section, tr("pickup.delegLine1", { g: r.guardian_name, p: r.pickup_name }) + (r.relationship ? tr("pickup.relParen", { rel: r.relationship }) : ""), tr("pickup.delegLine2", { phone: isolate(r.phone ?? "—"), id: isolate(r.id_last4 ?? "—") }) + (r.valid_until ? tr("pickup.validUntil", { time: hm(r.valid_until) }) : "")]}>
              <StaffActions>
                <Button title={tr("pickup.approveDeleg")} disabled={busy} onPress={() => run(() => decideDelegate(r.id, true, null), tr("pickup.delegApproved"), refresh)} />
                <Button title={tr("pickup.reject")} variant="secondary" disabled={busy} onPress={async () => { const txt = await ask.askText({ title: tr("pickup.rejectDelegTitle"), label: tr("pickup.delegRejectReason") }); if (txt) await run(() => decideDelegate(r.id, false, txt), tr("pickup.delegRejected"), refresh); }} />
              </StaffActions>
            </StaffRow>
          )} />
        </>
      ) : null}
      <SSection title={tr(gate ? "pickup.todayQueue" : "pickup.prepQueue")} />
      <AppText color={th.x.subtitle} style={{ fontSize: 12, lineHeight: 18 }}>{tr(gate ? "pickup.queueHintGate" : "pickup.queueHintPrep")}</AppText>
      <StaffList loading={queue.loading} error={queue.error} rows={queue.data} emptyTitle={tr("pickup.noQueue")} onRetry={queue.reload} render={(r) => {
        const blocked = r.status === "approved" && r.delegate_mode === "one_time" && r.delegate_status !== "approved";
        return (
          <StaffRow key={r.id} icon={r.status === "ready" ? Check : r.status === "arrived" ? ShieldCheck : DoorOpen} tone={STATUS_TONE[r.status] ?? "muted"} title={r.student_name}
            chips={[{ label: PICKUP_KIND[r.kind] ?? r.kind }, { label: PICKUP_STATUS[r.status] ?? r.status, tone: STATUS_TONE[r.status] }]}
            lines={[r.section, tr("pickup.recipientLine", { name: r.pickup_name ?? "—" }) + (r.relationship ? tr("pickup.relParen", { rel: r.relationship }) : ""), mode(r)]}>
            <StaffActions>
              {gate && blocked ? <AppText weight="bold" color={dk(th, "#9A5B0A", "fg")} style={{ fontSize: 12.5 }}>{r.delegate_status === "rejected" ? tr("pickup.delegRejectedWarn") : tr("pickup.delegPending")}</AppText> : null}
              {gate && r.status === "approved" && !blocked ? <Button title={tr("pickup.arrivedBtn")} disabled={busy} onPress={() => void arrived(r)} /> : null}
              {r.status === "arrived" ? <Button title={tr("pickup.startPrep")} variant="secondary" disabled={busy} onPress={() => run(() => pickupProgress(r.id, "preparing"), tr("pickup.preparing"), refresh)} /> : null}
              {["arrived", "preparing"].includes(r.status) ? <Button title={tr("pickup.studentReady")} variant="secondary" disabled={busy} onPress={() => run(() => pickupProgress(r.id, "ready"), tr("pickup.studentReady"), refresh)} /> : null}
              {gate && r.status === "ready" ? <Button title={tr("pickup.confirmHandover")} disabled={busy} onPress={async () => { if (await ask.confirm(tr("pickup.confirmHandover"), tr("pickup.handoverBody", { student: r.student_name, recipient: r.pickup_name ?? tr("pickup.recipientFallback") }))) await run(() => handoverPickup(r.id), tr("pickup.handedOver"), refresh); }} /> : null}
              {gate ? <Button title={tr("pickup.cancel")} variant="ghost" disabled={busy} onPress={async () => { const txt = await ask.askText({ title: tr("pickup.cancelTitle"), label: tr("pickup.cancelReason") }); if (txt) await run(() => cancelPickupStaff(r.id, txt), tr("pickup.cancelled"), refresh); }} /> : null}
            </StaffActions>
          </StaffRow>
        );
      }} />
      {ask.node}
    </SSubPage>
  );
};
