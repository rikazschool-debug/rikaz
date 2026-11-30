// Ops (ws/14): automation approvals — native mirror of web approvals.tsx (ApprovalsTab).
// Permission keys: au_control.review/approve/reject — caps لكل قاعدة من الخادم (row.caps)؛ au_rule_decide/au_rule_approve يعيدان فحص النطاق والفصل والخطورة.
import React from "react";
import { View } from "react-native";
import { AppText, Notice } from "../../../components/ui";
import { SBadge } from "../../../components/student/SKit";
import { StaffBtn as Button, useRunner, useStaffAsk } from "../../../components/staff/StaffKit";
import { useLoad } from "../../../hooks/useLoad";
import { auApprovals, auRuleApprove, auRuleDecide, type Row } from "../../../api/staff-ops";
import { useTheme } from "../../../theme/ThemeProvider";
import { useT } from "../../../i18n";
import { dt, OpEmpty, OpPanel } from "./shared";
import { AUDIT_ACT, RISK, RULE_ST, serverMsg } from "./au-shared";

export function AuApprovalsPanel({ orgId, openDesigner }: { orgId: string; openDesigner: () => void }) {
  const tr = useT();
  const th = useTheme();
  const ask = useStaffAsk();
  const runner = useRunner();
  const q = useLoad(() => auApprovals(orgId), [orgId]);

  if (q.loading && !q.data) return <AppText color={th.s.text2} align="center" style={{ paddingVertical: 20 }}>{tr("common.loading")}</AppText>;
  if (q.error) return <Notice tone="error">{tr("au.ap.err")}</Notice>;

  const queue = (q.data?.queue ?? []) as Row[], back = (q.data?.returned ?? []) as Row[], log = (q.data?.log ?? []) as Row[];
  const run = (fn: () => Promise<unknown>, msg: string) =>
    runner.run(async () => { try { await fn(); } catch (e) { throw new Error(serverMsg(e instanceof Error ? e.message : String(e))); } }, msg, q.reload);

  const decide = async (id: string, d: "pass" | "changes" | "reject") => {
    if (d === "pass") {
      if (await ask.confirm(tr("au.ap.passConfirm"), undefined, tr("au.ap.pass")))
        void run(() => auRuleDecide(id, "pass", null), tr("au.ap.passed"));
      return;
    }
    const note = await ask.askText({
      title: tr(d === "reject" ? "au.ap.rejectTitle" : "au.ap.changesTitle"),
      required: true, confirm: tr(d === "reject" ? "au.ap.reject" : "au.ap.backForEdit"),
    });
    if (note === null) return;
    void run(() => auRuleDecide(id, d, note), tr(d === "reject" ? "au.ap.rejected" : "au.ap.returned"));
  };
  const approve = async (x: Row) => {
    if (!(await ask.confirm(tr("au.ap.approveConfirm", { name: x.name, v: x.version_next }), undefined, tr("au.ap.approve")))) return;
    void run(() => auRuleApprove(x.id), tr("au.ap.approved"));
  };

  return (
    <View style={{ gap: 12 }}>
      <AppText variant="micro" color={th.s.text2}>{tr("au.ap.flow")}</AppText>
      {runner.node}
      <OpPanel title={tr("au.ap.queue")} count={queue.length}>
        {queue.length === 0 ? <OpEmpty title={tr("au.ap.queueEmpty")} /> : (
          <View style={{ gap: 12 }}>
            {queue.map((x) => {
              const stL = RULE_ST[x.stage], rk = RISK[x.risk]; const c = (x.caps ?? {}) as Record<string, boolean>;
              return (
                <View key={x.id} style={{ gap: 6, paddingBottom: 10, borderBottomWidth: 1, borderBottomColor: th.s.hairline }}>
                  <View style={{ flexDirection: "row", alignItems: "center", gap: 6, flexWrap: "wrap" }}>
                    <AppText weight="bold" color={th.s.ink} style={{ fontSize: 13.5 }}>{x.name}</AppText>
                    {stL ? <SBadge label={stL[0]} tone={x.stage.startsWith("pending") ? "amber" : "muted"} /> : null}
                    {rk ? <SBadge label={tr("au.ap.riskBadge", { v: rk[0] })} tone={x.risk === "high" ? "danger" : x.risk === "medium" ? "amber" : "muted"} /> : null}
                  </View>
                  <AppText variant="micro" color={th.s.text2}>
                    {tr("au.ap.meta", { schools: x.all_schools ? tr("au.ap.allSchools") : (x.schools as string[]).join(tr("au.g.sep")), created: x.created_by ?? "—", submitted: x.submitted_by ?? "—", at: dt(x.submitted_at) })}{x.reviewed_by ? tr("au.ap.reviewed", { v: x.reviewed_by }) : ""}
                  </AppText>
                  <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
                    <Button title={tr("au.ap.openDesigner")} variant="secondary" onPress={openDesigner} />
                    {x.stage === "pending_review" && !!c.review ? <Button title={tr("au.ap.pass")} variant="secondary" disabled={runner.busy} onPress={() => void decide(x.id, "pass")} /> : null}
                    {x.stage === "pending_approval" && !!c.approve ? <Button title={tr("au.ap.approve")} disabled={runner.busy} onPress={() => void approve(x)} /> : null}
                    {(x.stage === "pending_review" && !!c.review) || (x.stage === "pending_approval" && (!!c.approve || !!c.reject)) ? (
                      <Button title={tr("au.ap.backForEdit")} variant="secondary" disabled={runner.busy} onPress={() => void decide(x.id, "changes")} />
                    ) : null}
                    {!!c.reject ? <Button title={tr("au.ap.reject")} variant="ghost" disabled={runner.busy} onPress={() => void decide(x.id, "reject")} /> : null}
                  </View>
                  {!c.approve && !c.review && !c.reject ? <AppText variant="micro" color={th.s.text2}>{tr("au.ap.noCap")}</AppText> : null}
                </View>
              );
            })}
          </View>
        )}
      </OpPanel>
      <OpPanel title={tr("au.ap.backPanel")} count={back.length}>
        {back.length === 0 ? <AppText variant="micro" color={th.s.text2}>{tr("au.ap.nothing")}</AppText> : (
          <View style={{ gap: 8 }}>
            {back.map((x) => (
              <View key={x.id} style={{ gap: 3, paddingBottom: 8, borderBottomWidth: 1, borderBottomColor: th.s.hairline }}>
                <View style={{ flexDirection: "row", alignItems: "center", gap: 6, flexWrap: "wrap" }}>
                  <AppText weight="bold" color={th.s.ink} style={{ fontSize: 13 }}>{x.name}</AppText>
                  {RULE_ST[x.stage] ? <SBadge label={RULE_ST[x.stage]![0]} tone={x.stage === "rejected" ? "danger" : "amber"} /> : null}
                  <AppText variant="micro" color={th.s.text2} style={{ marginStart: "auto" }}>{dt(x.at)}</AppText>
                </View>
                <AppText variant="micro" color={th.s.text2}>{tr("au.ap.note", { v: x.note ?? "—" })}</AppText>
              </View>
            ))}
          </View>
        )}
      </OpPanel>
      <OpPanel title={tr("au.ap.logPanel")}>
        {log.length === 0 ? <AppText variant="micro" color={th.s.text2}>{tr("au.ap.noDecisions")}</AppText> : (
          <View style={{ gap: 6 }}>
            {log.map((a, i) => (
              <View key={i} style={{ gap: 2 }}>
                <AppText color={th.s.ink} style={{ fontSize: 12 }}>
                  <AppText weight="bold" color={th.s.ink} style={{ fontSize: 12 }}>{AUDIT_ACT[a.action] ?? a.action}</AppText>
                  {" — "}{a.rule}{a.details?.version ? ` (${tr("au.a.version", { v: a.details.version })})` : ""}{a.details?.note ? ` · «${a.details.note}»` : ""}{a.details?.risk ? tr("au.ap.riskSuffix", { v: RISK[a.details.risk]?.[0] ?? a.details.risk }) : ""}
                </AppText>
                <AppText variant="micro" color={th.s.text2}>{a.actor ?? "—"} · {dt(a.at)}</AppText>
              </View>
            ))}
          </View>
        )}
      </OpPanel>
      {ask.node}
    </View>
  );
}
