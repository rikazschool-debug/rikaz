import React, { useState } from "react";
import { ScrollView, StyleSheet, View } from "react-native";
import { AlertTriangle, BarChart3 } from "../../lib/icons";
import { AppText } from "../../components/ui";
import { FadeIn } from "../../components/FadeIn";
import { DataState } from "../../components/StudentKit";
import { SCard, SPillTabs, SSection, SSubBar } from "../../components/student/SKit";
import { fetchResults } from "../../api/student";
import { itemValue, schoolDate, type ResultRow } from "../../lib/studentData";
import { subjectStyle } from "../../lib/subjectStyle";
import { useStudentQuery } from "./useStudentData";
import { S } from "../../theme/student";
import { t as tr } from "../../i18n";

const pct = (r: ResultRow) => (r.total != null && r.max_total ? (r.total / r.max_total) * 100 : null);
const one = (n: number) => (Math.round(n * 10) / 10).toString();

/** عرض الدرجات (بلا بيانات)؛ يُستعمل أيضًا للمعاينة. بلا ترتيب ولا تقدير، كما في المنصة. */
export const ResultsView: React.FC<{ rows: ResultRow[]; periods: string[]; period: string; onPeriod: (p: string) => void }> = ({ rows, periods, period, onPeriod }) => {
  const scored = rows.filter((r) => pct(r) != null);
  const avg = scored.length ? scored.reduce((a, r) => a + pct(r)!, 0) / scored.length : null;
  const top = scored.length ? scored.reduce((a, r) => (pct(r)! > pct(a)! ? r : a)) : null;
  const low = scored.length > 1 ? scored.reduce((a, r) => (pct(r)! < pct(a)! ? r : a)) : null;
  const needs = low != null && pct(low)! < 60;
  return (
    <>
      {periods.length > 1 ? <SPillTabs label={tr("wp9.1071")} value={period} onChange={onPeriod} items={periods.map((p) => ({ key: p, label: p }))} /> : null}
      <FadeIn key={period}>
        <View style={st.gap}>
          {avg != null ? (
            <View style={st.hero}>
              <View style={st.ring}>
                <AppText weight="extrabold" color="#0F5145" style={st.ringNum}>{`${one(avg)}%`}</AppText>
                <AppText color="#4B635C" style={st.ringLbl}>{tr("wp9.1195")}</AppText>
              </View>
              <View style={st.heroText}>
                <AppText weight="bold" color="#4B635C" style={{ fontSize: 15, lineHeight: 22 }}>{tr("wp9.1196")}</AppText>
                <View style={st.countPill}><AppText weight="bold" color="#0F2A25" style={{ fontSize: 13, lineHeight: 20 }}>{tr("wp9.1072", { p0: scored.length })}</AppText></View>
              </View>
            </View>
          ) : null}
          {top && low ? (
            <View style={st.pair}>
              <View style={st.mini}>
                <View style={[st.miniIcon, { backgroundColor: "#DDF1EB" }]}><BarChart3 size={22} color="#1B9E78" /></View>
                <View style={st.flex}><AppText color="#6B7F79" style={st.miniLbl}>{tr("wp9.1197")}</AppText><AppText weight="extrabold" color="#0F2A25" numberOfLines={1} style={st.miniVal}>{`${top.subject_name} ${one(pct(top)!)}`}</AppText></View>
              </View>
              <View style={st.mini}>
                <View style={[st.miniIcon, { backgroundColor: "#FDEFD9" }]}><AlertTriangle size={22} color="#D9822B" /></View>
                <View style={st.flex}><AppText color="#6B7F79" style={st.miniLbl}>{needs ? tr("wp9.1073") : tr("wp9.1074")}</AppText><AppText weight="extrabold" color="#0F2A25" numberOfLines={1} style={st.miniVal}>{`${low.subject_name} ${one(pct(low)!)}`}</AppText></View>
              </View>
            </View>
          ) : null}
          <SSection title={tr("wp9.1075")} />
          {rows.map((r) => {
            const p = pct(r);
            const sty = subjectStyle(r.subject_name);
            const Icon = sty.icon;
            const isLow = low != null && r.id === low.id && needs;
            return (
              <SCard key={r.id} style={st.card}>
                <View style={st.head}>
                  <View style={[st.chip, { backgroundColor: sty.bg }]}><Icon size={26} color={sty.fg} /></View>
                  <View style={st.flex}>
                    <AppText weight="extrabold" color="#0F2A25" numberOfLines={2} style={st.name}>{r.subject_name}</AppText>
                    <AppText color="#6B7F79" numberOfLines={1} style={st.sub}>{tr("wp9.1076", { p0: schoolDate(r.published_at), p1: r.version > 1 ? tr("wp9.1247", { p0: r.version }) : "" })}</AppText>
                  </View>
                  {r.total != null ? (
                    <AppText weight="extrabold" color="#0F5145" style={st.score}>
                      {String(r.total)}<AppText weight="bold" color="#6B7F79" style={st.max}>{`/${r.max_total}`}</AppText>
                    </AppText>
                  ) : <AppText color="#6B7F79" style={st.sub}>{tr("wp9.1198")}</AppText>}
                </View>
                {p != null ? (
                  <View style={st.track}><View style={[st.fill, { width: `${Math.min(100, Math.max(2, p))}%`, backgroundColor: isLow ? "#E59225" : "#1BA672" }]} /></View>
                ) : null}
                {(r.items ?? []).map((i, n) => (
                  <View key={n} style={st.item}>
                    <AppText style={[st.flex, { fontSize: 14 }]} color="#475B55">{i.name}</AppText>
                    <AppText weight="bold" color="#0F2A25" style={{ fontSize: 14 }}>{itemValue(i)}</AppText>
                  </View>
                ))}
                {r.note ? <AppText style={st.note} color="#0F2A25">{tr("wp9.1077", { p0: r.note })}</AppText> : null}
                {r.change_note ? <AppText color="#6B7F79" style={st.sub}>{r.change_note}</AppText> : null}
              </SCard>
            );
          })}
        </View>
      </FadeIn>
    </>
  );
};

/** النتائج المنشورة من إدارة المدرسة فقط؛ بلا ترتيب أو تقدير نجاح ورسوب، كما في المنصة. */
export const StudentResults: React.FC<{ onBack: () => void }> = ({ onBack }) => {
  const q = useStudentQuery((schoolId, id) => fetchResults(schoolId, id));
  const all = q.data ?? [];
  const periods = [...new Set(all.map((r) => r.period_name))];
  const [picked, setPicked] = useState("");
  const period = periods.includes(picked) ? picked : periods[0] ?? "";
  const rows = all.filter((r) => !period || r.period_name === period);
  return (
    <View style={st.flex}>
      <SSubBar title={tr("wp9.1078")} subtitle={period ? tr("wp9.1079", { p0: period }) : tr("wp9.1080")} onBack={onBack} />
      <ScrollView style={st.flex} contentContainerStyle={st.content}>
        <DataState loading={q.loading} error={q.error} missing={q.missing} empty={!rows.length} emptyTitle={tr("wp9.1081")} emptyHint={tr("wp9.1082")} onRetry={q.reload}>
          <ResultsView rows={rows} periods={periods} period={period} onPeriod={setPicked} />
        </DataState>
      </ScrollView>
    </View>
  );
};

const st = StyleSheet.create({
  flex: { flex: 1 },
  content: { paddingHorizontal: 16, paddingTop: 12, paddingBottom: 40, gap: 18, width: "100%", maxWidth: 600, alignSelf: "center" },
  gap: { gap: 14 },
  hero: { flexDirection: "row", alignItems: "center", gap: 18, backgroundColor: "#E9F4EF", borderRadius: 30, padding: 22, borderWidth: 1, borderColor: "#D5E8E0" },
  ring: { width: 118, height: 118, borderRadius: 59, borderWidth: 12, borderColor: "#D3E5DD", backgroundColor: "#F6FBF9", alignItems: "center", justifyContent: "center" },
  ringNum: { fontSize: 22, lineHeight: 28 },
  ringLbl: { fontSize: 12, lineHeight: 16 },
  heroText: { flex: 1, gap: 10, alignItems: "flex-start" },
  countPill: { backgroundColor: "#D5E8E0", borderRadius: 999, paddingHorizontal: 14, paddingVertical: 4 },
  pair: { flexDirection: "row", gap: 12 },
  mini: { flex: 1, flexDirection: "row", alignItems: "center", gap: 8, backgroundColor: "#FFFFFF", borderRadius: 24, padding: 12, shadowColor: "#0F5145", shadowOpacity: 0.07, shadowRadius: 12, shadowOffset: { width: 0, height: 4 }, elevation: 2 },
  miniIcon: { width: 40, height: 40, borderRadius: 16, alignItems: "center", justifyContent: "center" },
  miniLbl: { fontSize: 12, lineHeight: 18 },
  miniVal: { fontSize: 13, lineHeight: 20 },
  card: { gap: 14, borderRadius: 28, padding: 18 },
  head: { flexDirection: "row", alignItems: "center", gap: 12 },
  chip: { width: 56, height: 56, borderRadius: 20, alignItems: "center", justifyContent: "center" },
  name: { fontSize: 17, lineHeight: 24 },
  sub: { fontSize: 12.5, lineHeight: 18 },
  score: { fontSize: 24, lineHeight: 30 },
  max: { fontSize: 14 },
  track: { height: 9, borderRadius: 5, backgroundColor: "#E4EEEA", overflow: "hidden", alignItems: "flex-start" },
  fill: { height: 9, borderRadius: 5 },
  item: { flexDirection: "row", gap: 8, borderTopWidth: 1, borderTopColor: "#EEF3F1", paddingTop: 8 },
  note: { backgroundColor: "#F1F7F4", borderRadius: 14, padding: 12, fontSize: 14, lineHeight: 22 },
});
