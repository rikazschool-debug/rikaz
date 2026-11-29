// Ops (ws/14): automation approvals — native mirror of web approvals.tsx (ApprovalsTab).
// Permission keys: au_control.review/approve/reject — caps لكل قاعدة من الخادم (row.caps)؛ au_rule_decide/au_rule_approve يعيدان فحص النطاق والفصل والخطورة.
import React from "react";
import { View } from "react-native";
import { AppText, Notice } from "../../../components/ui";
import { SBadge } from "../../../components/student/SKit";
import { StaffBtn as Button, useRunner, useStaffAsk } from "../../../components/staff/StaffKit";
import { useLoad } from "../../../hooks/useLoad";
import { auApprovals, auRuleApprove, auRuleDecide, type Row } from "../../../api/staff-ops";
import { T } from "../../../theme/teacher";
import { dt, OpEmpty, OpPanel } from "./shared";
import { AUDIT_ACT, RISK, RULE_ST, serverMsg } from "./au-shared";

export function AuApprovalsPanel({ orgId, openDesigner }: { orgId: string; openDesigner: () => void }) {
  const ask = useStaffAsk();
  const runner = useRunner();
  const q = useLoad(() => auApprovals(orgId), [orgId]);

  if (q.loading && !q.data) return <AppText color={T.text2} align="center" style={{ paddingVertical: 20 }}>جارٍ التحميل…</AppText>;
  if (q.error) return <Notice tone="error">تعذّر تحميل قائمة المراجعة والاعتماد</Notice>;

  const queue = (q.data?.queue ?? []) as Row[], back = (q.data?.returned ?? []) as Row[], log = (q.data?.log ?? []) as Row[];
  const run = (fn: () => Promise<unknown>, msg: string) =>
    runner.run(async () => { try { await fn(); } catch (e) { throw new Error(serverMsg(e instanceof Error ? e.message : String(e))); } }, msg, q.reload);

  const decide = async (id: string, d: "pass" | "changes" | "reject") => {
    if (d === "pass") {
      if (await ask.confirm("اجتياز المراجعة ينقل القاعدة إلى انتظار الاعتماد. هل راجعت المسار والمستلمين ونتيجة المحاكاة؟", undefined, "اجتياز المراجعة"))
        void run(() => auRuleDecide(id, "pass", null), "اجتازت القاعدة المراجعة");
      return;
    }
    const note = await ask.askText({
      title: d === "reject" ? "سبب الرفض (يظهر لمنشئ القاعدة ويُسجَّل):" : "ما المطلوب تعديله؟ (يظهر لمنشئ القاعدة):",
      required: true, confirm: d === "reject" ? "رفض" : "إعادة للتعديل",
    });
    if (note === null) return;
    void run(() => auRuleDecide(id, d, note), d === "reject" ? "رُفضت القاعدة" : "أُعيدت القاعدة للتعديل");
  };
  const approve = async (x: Row) => {
    if (!(await ask.confirm(`اعتماد «${x.name}» كإصدار ${x.version_next}؟ الاعتماد لا يفعّل القاعدة؛ التفعيل خطوة مستقلة.`, undefined, "اعتماد"))) return;
    void run(() => auRuleApprove(x.id), "اعتُمد الإصدار — القاعدة ما زالت غير مفعّلة");
  };

  return (
    <View style={{ gap: 12 }}>
      <AppText variant="micro" color={T.text2}>المسار: مسودة ← تحقق ← محاكاة ← إرسال ← مراجعة (للمتوسطة والعالية) ← اعتماد ← تفعيل مستقل. لا يعتمد أحد قاعدة أنشأها أو أرسلها أو راجعها، والقواعد عالية الخطورة يعتمدها ويفعّلها مدير النظام فقط.</AppText>
      {runner.node}
      <OpPanel title="بانتظار قرار" count={queue.length}>
        {queue.length === 0 ? <OpEmpty title="لا توجد قواعد بانتظار المراجعة أو الاعتماد ضمن نطاقك" /> : (
          <View style={{ gap: 12 }}>
            {queue.map((x) => {
              const stL = RULE_ST[x.stage], rk = RISK[x.risk]; const c = (x.caps ?? {}) as Record<string, boolean>;
              return (
                <View key={x.id} style={{ gap: 6, paddingBottom: 10, borderBottomWidth: 1, borderBottomColor: T.hairline }}>
                  <View style={{ flexDirection: "row", alignItems: "center", gap: 6, flexWrap: "wrap" }}>
                    <AppText weight="bold" color={T.ink} style={{ fontSize: 13.5 }}>{x.name}</AppText>
                    {stL ? <SBadge label={stL[0]} tone={x.stage.startsWith("pending") ? "amber" : "muted"} /> : null}
                    {rk ? <SBadge label={`خطورة ${rk[0]}`} tone={x.risk === "high" ? "danger" : x.risk === "medium" ? "amber" : "muted"} /> : null}
                  </View>
                  <AppText variant="micro" color={T.text2}>
                    {x.all_schools ? "جميع المدارس" : (x.schools as string[]).join("، ")} · أنشأها {x.created_by ?? "—"} · أرسلها {x.submitted_by ?? "—"} {dt(x.submitted_at)}{x.reviewed_by ? ` · راجعها ${x.reviewed_by}` : ""}
                  </AppText>
                  <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
                    <Button title="عرض في المصمم" variant="secondary" onPress={openDesigner} />
                    {x.stage === "pending_review" && !!c.review ? <Button title="اجتياز المراجعة" variant="secondary" disabled={runner.busy} onPress={() => void decide(x.id, "pass")} /> : null}
                    {x.stage === "pending_approval" && !!c.approve ? <Button title="اعتماد" disabled={runner.busy} onPress={() => void approve(x)} /> : null}
                    {(x.stage === "pending_review" && !!c.review) || (x.stage === "pending_approval" && (!!c.approve || !!c.reject)) ? (
                      <Button title="إعادة للتعديل" variant="secondary" disabled={runner.busy} onPress={() => void decide(x.id, "changes")} />
                    ) : null}
                    {!!c.reject ? <Button title="رفض" variant="ghost" disabled={runner.busy} onPress={() => void decide(x.id, "reject")} /> : null}
                  </View>
                  {!c.approve && !c.review && !c.reject ? <AppText variant="micro" color={T.text2}>لا تملك قرارًا على هذه القاعدة (قاعدتك، أو خارج نطاق تفويضك، أو عالية الخطورة).</AppText> : null}
                </View>
              );
            })}
          </View>
        )}
      </OpPanel>
      <OpPanel title="أُعيدت أو رُفضت" count={back.length}>
        {back.length === 0 ? <AppText variant="micro" color={T.text2}>لا شيء.</AppText> : (
          <View style={{ gap: 8 }}>
            {back.map((x) => (
              <View key={x.id} style={{ gap: 3, paddingBottom: 8, borderBottomWidth: 1, borderBottomColor: T.hairline }}>
                <View style={{ flexDirection: "row", alignItems: "center", gap: 6, flexWrap: "wrap" }}>
                  <AppText weight="bold" color={T.ink} style={{ fontSize: 13 }}>{x.name}</AppText>
                  {RULE_ST[x.stage] ? <SBadge label={RULE_ST[x.stage]![0]} tone={x.stage === "rejected" ? "danger" : "amber"} /> : null}
                  <AppText variant="micro" color={T.text2} style={{ marginStart: "auto" }}>{dt(x.at)}</AppText>
                </View>
                <AppText variant="micro" color={T.text2}>الملاحظة: {x.note ?? "—"}</AppText>
              </View>
            ))}
          </View>
        )}
      </OpPanel>
      <OpPanel title="سجل المراجعة والاعتماد">
        {log.length === 0 ? <AppText variant="micro" color={T.text2}>لا توجد قرارات بعد.</AppText> : (
          <View style={{ gap: 6 }}>
            {log.map((a, i) => (
              <View key={i} style={{ gap: 2 }}>
                <AppText color={T.ink} style={{ fontSize: 12 }}>
                  <AppText weight="bold" color={T.ink} style={{ fontSize: 12 }}>{AUDIT_ACT[a.action] ?? a.action}</AppText>
                  {" — "}{a.rule}{a.details?.version ? ` (الإصدار ${a.details.version})` : ""}{a.details?.note ? ` · «${a.details.note}»` : ""}{a.details?.risk ? ` · خطورة ${RISK[a.details.risk]?.[0] ?? a.details.risk}` : ""}
                </AppText>
                <AppText variant="micro" color={T.text2}>{a.actor ?? "—"} · {dt(a.at)}</AppText>
              </View>
            ))}
          </View>
        )}
      </OpPanel>
      {ask.node}
    </View>
  );
}
