// Ops (ws/14): automation simulation — native mirror of web simulation.tsx (SimulationTab) + designer/sim.tsx (SimResult).
// Permission key: au_manage.simulate عبر au_me؛ au_rule_simulate محاكاة بلا آثار جانبية ينفذها المحرك.
import React, { useState } from "react";
import { View } from "react-native";
import { AppText, Notice } from "../../../components/ui";
import { SBadge } from "../../../components/student/SKit";
import { StaffBtn as Button, useRunner } from "../../../components/staff/StaffKit";
import { useChoose } from "../../../components/ChoiceSheet";
import { useLoad } from "../../../hooks/useLoad";
import { auRegistry, auRuleSimulate, auRulesList, type Row } from "../../../api/staff-ops";
import { useTheme } from "../../../theme/ThemeProvider";
import { useT } from "../../../i18n";
import { dt, FlaskConical, OpEmpty, OpPanel, PencilRuler } from "./shared";
import { groupLabel, RULE_ST, serverMsg, SIM_EXCL, SIM_STEP, simRC } from "./au-shared";

export function AuSimulatePanel({ orgId, openDesigner }: { orgId: string; openDesigner: () => void }) {
  const tr = useT();
  const th = useTheme();
  const [choose, chooseNode] = useChoose();
  const runner = useRunner();
  const regQ = useLoad(() => auRegistry(orgId), [orgId]);
  const rulesQ = useLoad(() => auRulesList(orgId, {}, 100, 0), [orgId]);
  const [id, setId] = useState("");
  const [res, setRes] = useState<Row | null>(null);

  if ((rulesQ.loading || regQ.loading) && !rulesQ.data) return <AppText color={th.s.text2} align="center" style={{ paddingVertical: 20 }}>{tr("common.loading")}</AppText>;
  if (rulesQ.error) return <Notice tone="error">{tr("au.si.err")}</Notice>;
  const rows = (rulesQ.data?.rows ?? []) as Row[];
  if (rows.length === 0) return <OpEmpty title={tr("au.si.empty")} hint={tr("au.si.emptyHint")} />;
  const selName = rows.find((r) => r.id === id) ? `${rows.find((r) => r.id === id)!.name} — ${RULE_ST[rows.find((r) => r.id === id)!.status]?.[0] ?? ""}` : "—";

  const run = () => void runner.run(async () => {
    try {
      const r = await auRuleSimulate(id);
      setRes(r);
    } catch (e) { throw new Error(e instanceof Error ? e.message : String(e)); }
  }, "", () => rulesQ.reload());

  return (
    <View style={{ gap: 12 }}>
      <OpPanel title={tr("au.si.pick")}>
        <Button title={`${tr("au.si.rule")}: ${selName}`} variant="secondary" onPress={() =>
          choose(tr("au.si.rule"), rows.map((r) => `${r.name} — ${RULE_ST[r.status]?.[0] ?? r.status}`), (l) => { setId(rows.find((r) => `${r.name} — ${RULE_ST[r.status]?.[0] ?? r.status}` === l)?.id ?? ""); setRes(null); }, undefined, id ? selName : undefined)} />
        <AppText variant="micro" color={th.s.text2} style={{ marginTop: 6 }}>{tr("au.si.note")}</AppText>
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6, marginTop: 8 }}>
          <Button title={runner.busy ? tr("au.si.running") : tr("au.si.run")} disabled={!id || runner.busy} onPress={run} />
          {id ? <Button title={tr("au.si.openDesigner")} variant="secondary" onPress={openDesigner} /> : null}
        </View>
        {runner.node}
      </OpPanel>
      <OpPanel title={tr("au.si.result")}>
        {res ? <SimResult s={res} r={regQ.data} /> : <AppText color={th.s.text2} style={{ fontSize: 12.5 }}>{tr("au.si.resultHere")}</AppText>}
      </OpPanel>
      {chooseNode}
    </View>
  );
}

/** SimResult من الويب: قراءة فقط لنتيجة المحرك. */
function SimResult({ s, r }: { s: Row; r: Row | null | undefined }) {
  const tr = useT();
  const th = useTheme();
  if (!s.ok) return <Notice tone="error">{tr("au.si.cannot", { msg: serverMsg(String(s.error ?? "")) })}</Notice>;
  const items = (s.items ?? []) as Row[];
  return (
    <View style={{ gap: 10 }}>
      <Notice tone="info">{tr("au.si.infoNotice")}</Notice>
      {s.partial ? <Notice tone="error">{tr("au.si.partial")}</Notice> : null}
      <View style={{ flexDirection: "row", gap: 8 }}>
        {([[tr("au.si.matched"), s.matched], [tr("au.si.excluded"), s.excluded], [tr("au.si.nextRun"), s.next_run ? dt(s.next_run) : tr("au.si.nextManual")]] as [string, React.ReactNode][]).map(([l, v]) => (
          <View key={l} style={{ flex: 1, borderWidth: 1, borderColor: th.s.hairline, borderRadius: 10, padding: 8, gap: 2 }}>
            <AppText variant="micro" color={th.s.text2}>{l}</AppText>
            <AppText weight="bold" color={th.s.ink} style={{ fontSize: 15 }}>{String(v)}</AppText>
          </View>
        ))}
      </View>
      <AppText variant="micro" color={th.s.text2}>
        {tr("au.si.limitsLine", { quiet: s.quiet?.on && s.quiet?.start ? tr("au.si.quiet", { start: String(s.quiet.start).slice(0, 5), end: String(s.quiet.end).slice(0, 5) }) : tr("au.si.noQuiet"), day: s.limits?.max_per_user_day, fam: s.limits?.family_max_day, days: s.limits?.cap_defer_days, workdays: s.workdays_only ? tr("au.si.workdays") : "" })}
      </AppText>
      {(s.other_rules ?? []).length > 0 ? (
        <Notice tone="error">{tr("au.si.otherRules", { list: (s.other_rules as Row[]).map((x) => tr("au.si.ruleItem", { name: x.name, p: x.priority, active: x.active ? tr("au.si.active") : "" })).join(tr("au.g.sep")) })}</Notice>
      ) : null}
      {(s.preview ?? []).length > 0 ? (
        <View style={{ gap: 6 }}>
          <AppText weight="bold" color={th.s.ink} style={{ fontSize: 12.5 }}>{tr("au.si.previewTitle")}</AppText>
          {(s.preview as Row[]).map((p, i) => (
            <View key={i} style={{ borderWidth: 1, borderColor: th.s.hairline, borderRadius: 10, padding: 8, gap: 3 }}>
              <AppText weight="bold" color={th.s.ink} style={{ fontSize: 12.5 }}>{p.step === "escalate" ? tr("au.si.escalate") : ""}{p.title}</AppText>
              <AppText variant="micro" color={th.s.text2}>{p.body}</AppText>
              {p.wa_text ? (
                <View style={{ borderTopWidth: 1, borderTopColor: th.s.hairline, paddingTop: 6, marginTop: 4, gap: 3 }}>
                  <AppText variant="micro" weight="bold" color={th.s.ink}>{tr("au.si.waLine", { tpl: p.wa_template })}</AppText>
                  <AppText color={th.s.ink} style={{ fontSize: 12.5, lineHeight: 19 }}>{p.wa_text}</AppText>
                </View>
              ) : null}
              {p.wa_missing?.length > 0 ? <AppText variant="micro" color={th.s.danger}>{tr("au.si.waMissing", { list: (p.wa_missing as string[]).join(tr("au.g.sep")) })}</AppText> : null}
            </View>
          ))}
        </View>
      ) : null}
      <View style={{ gap: 6 }}>
        <AppText weight="bold" color={th.s.ink} style={{ fontSize: 12.5 }}>{tr("au.si.recordsTitle")} {s.matched > items.length ? tr("au.si.firstN", { n: items.length }) : ""}</AppText>
        {items.length === 0 ? <AppText variant="micro" color={th.s.text2}>{tr("au.si.noRecords")}</AppText> : (
          items.map((it, i) => (
            <View key={i} style={{ borderWidth: 1, borderColor: th.s.hairline, borderRadius: 10, padding: 8, gap: 4 }}>
              <View style={{ flexDirection: "row", justifyContent: "space-between", gap: 6 }}>
                <AppText weight="bold" color={th.s.ink} style={{ fontSize: 12.5, flex: 1 }}>{it.label}</AppText>
                <AppText variant="micro" color={th.s.text2}>{it.school ?? tr("au.g.areaCentral")}</AppText>
              </View>
              {it.grouped ? <AppText variant="micro" color={th.s.text2}>{tr("au.si.grouped", { count: it.count, partial: it.partial ? tr("au.si.partialN") : "", total: it.total })}</AppText> : null}
              <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 4 }}>
                {(it.recipients as Row[]).map((x, j) => (
                  <SBadge key={j} tone={x.eligible ? "mint" : "muted"}
                    label={tr("au.si.badge", { step: SIM_STEP[x.step] ?? x.step, who: x.group ? tr("au.si.groupWho", { group: x.group, via: groupLabel(x.via) }) + (x.names?.length ? " — " + (x.names as string[]).join(tr("au.g.sep")) : "") : simRC(r, x.code), eligible: x.eligible }) + (x.none ? tr("au.si.none") : "") + (x.excluded ? tr("au.si.excludedN", { n: x.excluded }) : "") + (x.would_defer ? tr("au.si.deferN", { n: x.would_defer }) : "") + (x.conflicts ? tr("au.si.conflictsN", { n: x.conflicts }) : "")} />
                ))}
              </View>
            </View>
          ))
        )}
      </View>
      {(s.excluded_items ?? []).length > 0 ? (
        <View style={{ gap: 4 }}>
          <AppText weight="bold" color={th.s.ink} style={{ fontSize: 12.5 }}>{tr("au.si.excludedTitle")}</AppText>
          {(s.excluded_items as Row[]).map((x, i) => (
            <AppText key={i} variant="micro" color={th.s.text2}>{x.label} — {SIM_EXCL[x.reason] ?? x.reason}</AppText>
          ))}
        </View>
      ) : null}
    </View>
  );
}

export { FlaskConical as AuSimulateIcon, PencilRuler as AuDesignerIcon };
