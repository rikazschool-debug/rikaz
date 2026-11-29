// Ops (ws/14): Maqsam calls reports — native mirror of web ReportsPanel (support/calls.tsx). Export: CSV via Share + mq_export_log.
import React, { useState } from "react";
import { Share, StyleSheet, View } from "react-native";
import { AppText, Notice } from "../../../components/ui";
import { StaffBtn as Button } from "../../../components/staff/StaffKit";
import { DateField } from "../../../components/DateField";
import { useChoose } from "../../../components/ChoiceSheet";
import { useLoad } from "../../../hooks/useLoad";
import { mqExportLog, mqReport, type MqCaps, type Row } from "../../../api/staff-ops";
import { T } from "../../../theme/teacher";
import { OpPanel } from "./shared";
import { MQ_F0, mqDur, type MqFilters } from "./mq-shared";

const csvCell = (v: unknown) => `"${String(v ?? "").replace(/"/g, '""')}"`;

export function MqReportsPanel({ orgId, caps, onDrill }: { orgId: string; caps: MqCaps; onDrill: (initial: Partial<MqFilters>) => void }) {
  const [f, setF] = useState<MqFilters>(MQ_F0);
  const [choose, chooseNode] = useChoose();
  const q = useLoad(() => mqReport(orgId, f.school || null, f.agent || null, f.from || null, f.to || null), [orgId, f.school, f.agent, f.from, f.to]);
  const r = q.data;
  const base = { school: f.school, agent: f.agent, from: f.from, to: f.to };

  const exp = async () => {
    if (!r) return;
    try {
      const rows = [
        ...(r.by_school as Row[]).map((x) => ["فرع", x.name, x.total, x.inbound, x.outbound, x.missed, mqDur(Number(x.duration ?? 0))]),
        ...(r.by_agent as Row[]).map((x) => ["موظف", x.name, x.total, x.inbound, x.outbound, x.missed, mqDur(Number(x.duration ?? 0))]),
      ];
      await mqExportLog(orgId, "calls_report", rows.length);
      const head = ["النوع", "الاسم", "الإجمالي", "واردة", "صادرة", "فائتة", "المدة"];
      const lines = ["تقرير الاتصال", [f.from && `من ${f.from}`, f.to && `إلى ${f.to}`].filter(Boolean).join(" · "), head.map(csvCell).join(",")].concat(rows.map((x) => x.map(csvCell).join(",")));
      await Share.share({ message: "﻿" + lines.join("\n") });
    } catch { /* أُلغيت المشاركة */ }
  };

  const Card = ({ label, v, d }: { label: string; v: number | string; d?: Partial<MqFilters> }) => (
    <View style={st.card}>
      <Button variant="secondary" title={`${label}: ${v}`} disabled={!d} onPress={() => d && onDrill({ ...base, ...d })} />
    </View>
  );

  return (
    <View style={{ gap: 10 }}>
      <View style={st.filters}>
        <Button variant="secondary" title={`الفرع: ${caps.schools?.find((s) => s.id === f.school)?.name ?? "الكل"}`}
          onPress={() => choose("الفرع", ["كل الفروع", ...(caps.schools ?? []).map((s) => s.name)], (l) => setF({ ...f, school: (caps.schools ?? []).find((s) => s.name === l)?.id ?? "" }))} />
        <Button variant="secondary" title={`الموظف: ${caps.agents?.find((a) => a.id === f.agent)?.name ?? "الكل"}`}
          onPress={() => choose("الموظف", ["كل الموظفين", ...(caps.agents ?? []).map((a) => a.name)], (l) => setF({ ...f, agent: (caps.agents ?? []).find((a) => a.name === l)?.id ?? "" }))} />
      </View>
      <View style={st.dates}>
        <View style={{ flex: 1 }}><DateField label="من" value={f.from} onChange={(v) => setF({ ...f, from: v })} /></View>
        <View style={{ flex: 1 }}><DateField label="إلى" value={f.to} onChange={(v) => setF({ ...f, to: v })} /></View>
      </View>
      <Button variant="secondary" title="تصدير CSV" onPress={() => void exp()} disabled={!r} />
      {q.error ? <Notice tone="error">تعذّر تحميل التقرير</Notice> : null}
      {q.loading && !r ? <AppText color={T.text2} align="center">جارٍ التحميل…</AppText> : null}
      {r ? (
        <>
          <View style={st.cards}>
            <Card label="الإجمالي" v={r.total as number} d={{}} />
            <Card label="واردة" v={r.inbound as number} d={{ dir: "inbound" }} />
            <Card label="صادرة" v={r.outbound as number} d={{ dir: "outbound" }} />
            <Card label="فائتة" v={r.missed as number} d={{ kind: "missed" }} />
            <Card label="إجمالي المدة" v={mqDur(Number(r.duration ?? 0))} />
            <Card label="متابعات مفتوحة / منجزة" v={`${r.followups_open} / ${r.followups_done}`} />
          </View>
          {(["by_school", "by_agent"] as const).map((k) => (
            <OpPanel key={k} title={k === "by_school" ? "حسب الفرع" : "حسب الموظف"}>
              <View style={st.tr}>
                {["الاسم", "الإجمالي", "واردة", "صادرة", "فائتة", "المدة"].map((h) => <AppText key={h} variant="micro" color={T.text2} style={{ flex: 1 }}>{h}</AppText>)}
              </View>
              {(r[k] as Row[]).map((x) => (
                <View key={String(x.id ?? "none")} style={[st.tr, st.trBody]}>
                  <AppText color={T.ink} style={{ flex: 1, fontSize: 12.5 }}>{x.name}</AppText>
                  <AppText color={T.ink} style={{ flex: 1, fontSize: 12.5 }}>{x.total}</AppText>
                  <AppText color={T.ink} style={{ flex: 1, fontSize: 12.5 }}>{x.inbound}</AppText>
                  <AppText color={T.ink} style={{ flex: 1, fontSize: 12.5 }}>{x.outbound}</AppText>
                  <AppText color={T.ink} style={{ flex: 1, fontSize: 12.5 }}>{x.missed}</AppText>
                  <AppText color={T.ink} style={{ flex: 1, fontSize: 12.5 }}>{mqDur(Number(x.duration ?? 0))}</AppText>
                </View>
              ))}
            </OpPanel>
          ))}
        </>
      ) : null}
      {chooseNode}
    </View>
  );
}

const st = StyleSheet.create({
  filters: { flexDirection: "row", flexWrap: "wrap", gap: 6 },
  dates: { flexDirection: "row", gap: 8 },
  cards: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  card: { minWidth: "30%", flexGrow: 1 },
  tr: { flexDirection: "row", gap: 6, paddingVertical: 6 },
  trBody: { borderTopWidth: 1, borderTopColor: T.hairline },
});
