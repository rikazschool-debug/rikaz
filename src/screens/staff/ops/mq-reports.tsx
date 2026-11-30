// Ops (ws/14): Maqsam calls reports — native mirror of web ReportsPanel (support/calls.tsx). Export: xlsx/pdf/csv via useExport + mq_export_log.
import React, { useState } from "react";
import { StyleSheet, View } from "react-native";
import { AppText, Notice } from "../../../components/ui";
import { StaffBtn as Button } from "../../../components/staff/StaffKit";
import { DateField } from "../../../components/DateField";
import { useChoose } from "../../../components/ChoiceSheet";
import { useLoad } from "../../../hooks/useLoad";
import { useExport } from "../../../components/staff/useExport";
import { mqExportLog, mqReport, type MqCaps, type Row } from "../../../api/staff-ops";
import { OpPanel } from "./shared";
import { MQ_F0, mqDur, type MqFilters } from "./mq-shared";
import { t as tr, useLang } from "../../../i18n";
import { useTheme, type Theme } from "../../../theme/ThemeProvider";


export function MqReportsPanel({ orgId, caps, onDrill }: { orgId: string; caps: MqCaps; onDrill: (initial: Partial<MqFilters>) => void }) {
  const th = useTheme();
  useLang();
  const st = React.useMemo(() => mk_st(th), [th]);

  const [f, setF] = useState<MqFilters>(MQ_F0);
  const [choose, chooseNode] = useChoose();
  const ex = useExport();
  const q = useLoad(() => mqReport(orgId, f.school || null, f.agent || null, f.from || null, f.to || null), [orgId, f.school, f.agent, f.from, f.to]);
  const r = q.data;
  const base = { school: f.school, agent: f.agent, from: f.from, to: f.to };

  const exp = async () => {
    if (!r) return;
    const rows = [
      ...(r.by_school as Row[]).map((x) => [tr("wp2.mqRep.1"), x.name, x.total, x.inbound, x.outbound, x.missed, mqDur(Number(x.duration ?? 0))]),
      ...(r.by_agent as Row[]).map((x) => [tr("wp2.mqCd.17"), x.name, x.total, x.inbound, x.outbound, x.missed, mqDur(Number(x.duration ?? 0))]),
    ];
    await mqExportLog(orgId, "calls_report", rows.length);
    const head = [tr("wp2.mqRep.2"), tr("wp2.auRul.3"), tr("wp2.mqRep.3"), tr("wp2.mqRep.4"), tr("wp2.mqRep.5"), tr("wp2.mqRep.6"), tr("wp2.mqRep.7")];
    await ex.exportTable(tr("wp2.mqRep.8"), head, rows);
  };

  const Card = ({ label, v, d }: { label: string; v: number | string; d?: Partial<MqFilters> }) => (
    <View style={st.card}>
      <Button variant="secondary" title={`${label}: ${v}`} disabled={!d} onPress={() => d && onDrill({ ...base, ...d })} />
    </View>
  );

  return (
    <View style={{ gap: 10 }}>
      <View style={st.filters}>
        <Button variant="secondary" title={tr("wp2.mqRep.9", { p0: caps.schools?.find((s) => s.id === f.school)?.name ?? tr("wp2.mqRep.18") })}
          onPress={() => choose(tr("wp2.wa.66"), [tr("wp2.mqRep.10"), ...(caps.schools ?? []).map((s) => s.name)], (l) => setF({ ...f, school: (caps.schools ?? []).find((s) => s.name === l)?.id ?? "" }))} />
        <Button variant="secondary" title={tr("wp2.mqRep.11", { p0: caps.agents?.find((a) => a.id === f.agent)?.name ?? tr("wp2.mqRep.18") })}
          onPress={() => choose(tr("wp2.wa.62"), [tr("wp2.mqRep.12"), ...(caps.agents ?? []).map((a) => a.name)], (l) => setF({ ...f, agent: (caps.agents ?? []).find((a) => a.name === l)?.id ?? "" }))} />
      </View>
      <View style={st.dates}>
        <View style={{ flex: 1 }}><DateField label={tr("wp2.auOv.13")} value={f.from} onChange={(v) => setF({ ...f, from: v })} /></View>
        <View style={{ flex: 1 }}><DateField label={tr("wp2.auOv.14")} value={f.to} onChange={(v) => setF({ ...f, to: v })} /></View>
      </View>
      <Button variant="secondary" title={tr("wp2.mqRep.13")} onPress={() => void exp().catch(() => undefined)} disabled={!r} />
      {q.error ? <Notice tone="error">{tr("wp2.mqRep.19")}</Notice> : null}
      {q.loading && !r ? <AppText color={th.s.text2} align="center">{tr("wp2.wa.88")}</AppText> : null}
      {r ? (
        <>
          <View style={st.cards}>
            <Card label={tr("wp2.mqRep.3")} v={r.total as number} d={{}} />
            <Card label={tr("wp2.mqRep.4")} v={r.inbound as number} d={{ dir: "inbound" }} />
            <Card label={tr("wp2.mqRep.5")} v={r.outbound as number} d={{ dir: "outbound" }} />
            <Card label={tr("wp2.mqRep.6")} v={r.missed as number} d={{ kind: "missed" }} />
            <Card label={tr("wp2.mqRep.14")} v={mqDur(Number(r.duration ?? 0))} />
            <Card label={tr("wp2.mqRep.15")} v={`${r.followups_open} / ${r.followups_done}`} />
          </View>
          {(["by_school", "by_agent"] as const).map((k) => (
            <OpPanel key={k} title={k === "by_school" ? tr("wp2.mqRep.16") : tr("wp2.mqRep.17")}>
              <View style={st.tr}>
                {[tr("wp2.auRul.3"), tr("wp2.mqRep.3"), tr("wp2.mqRep.4"), tr("wp2.mqRep.5"), tr("wp2.mqRep.6"), tr("wp2.mqRep.7")].map((h) => <AppText key={h} variant="micro" color={th.s.text2} style={{ flex: 1 }}>{h}</AppText>)}
              </View>
              {(r[k] as Row[]).map((x) => (
                <View key={String(x.id ?? "none")} style={[st.tr, st.trBody]}>
                  <AppText color={th.s.ink} style={{ flex: 1, fontSize: 12.5 }}>{x.name}</AppText>
                  <AppText color={th.s.ink} style={{ flex: 1, fontSize: 12.5 }}>{x.total}</AppText>
                  <AppText color={th.s.ink} style={{ flex: 1, fontSize: 12.5 }}>{x.inbound}</AppText>
                  <AppText color={th.s.ink} style={{ flex: 1, fontSize: 12.5 }}>{x.outbound}</AppText>
                  <AppText color={th.s.ink} style={{ flex: 1, fontSize: 12.5 }}>{x.missed}</AppText>
                  <AppText color={th.s.ink} style={{ flex: 1, fontSize: 12.5 }}>{mqDur(Number(x.duration ?? 0))}</AppText>
                </View>
              ))}
            </OpPanel>
          ))}
        </>
      ) : null}
      {chooseNode}
      {ex.node}
    </View>
  );
}

const mk_st = (th: Theme) => StyleSheet.create({
  filters: { flexDirection: "row", flexWrap: "wrap", gap: 6 },
  dates: { flexDirection: "row", gap: 8 },
  cards: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  card: { minWidth: "30%", flexGrow: 1 },
  tr: { flexDirection: "row", gap: 6, paddingVertical: 6 },
  trBody: { borderTopWidth: 1, borderTopColor: th.s.hairline },
});
