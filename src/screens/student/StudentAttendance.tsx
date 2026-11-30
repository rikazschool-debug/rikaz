import React, { useState } from "react";
import { Pressable, ScrollView, StyleSheet, View } from "react-native";
import { Check, ChevronLeft, ChevronRight, Clock, ShieldCheck, X, type LucideIcon } from "../../lib/icons";
import { AppText } from "../../components/ui";
import { DataState } from "../../components/StudentKit";
import { SCard, SSection, SSubBar } from "../../components/student/SKit";
import { fetchAttendance } from "../../api/student";
import { ATT_LABEL, countBy, DAY_NAMES, isWeekend, monthGrid, monthRange, MONTHS, shiftMonth, type AttRow } from "../../lib/studentData";
import { useStudentProfile } from "./useStudentProfile";
import { useStudentQuery } from "./useStudentData";
import { t as tr } from "../../i18n";

const WEEK = () => [tr("wp9.1009"), tr("wp9.1010"), tr("wp9.1011"), tr("wp9.1012"), tr("wp9.1013"), tr("wp9.1014"), tr("wp9.1015")];
type Tone = { bg: string; fg: string; icon: LucideIcon };
const GREEN: Tone = { bg: "#DDF3E8", fg: "#17855E", icon: Check };
const AMBER: Tone = { bg: "#FDEBD3", fg: "#C46A0A", icon: Clock };
const RED: Tone = { bg: "#FBE0E0", fg: "#D43D3D", icon: X };
const BLUE: Tone = { bg: "#E3ECFF", fg: "#2F5BD3", icon: ShieldCheck };
const GREY: Tone = { bg: "#EEF3F1", fg: "#6B7F79", icon: Clock };
const TONE: Record<string, Tone> = { present: GREEN, late: AMBER, excused: BLUE, absent: RED, in_school_absent: RED, pending_review: GREY };

const dayLabel = (d: string) => {
  const dt = new Date(d + "T12:00:00Z");
  return `${DAY_NAMES[dt.getUTCDay()]} ${dt.getUTCDate()} ${MONTHS[dt.getUTCMonth()]}`;
};

/** عرض الحضور (بلا بيانات)؛ يُستعمل أيضًا للمعاينة. اليوم غير المرصود لا يُحسب غيابًا. */
export const AttendanceView: React.FC<{ ym: { y: number; m: number }; rows: AttRow[]; today?: string; pick: string | null; onPick: (d: string) => void; onMove: (by: number) => void }> = ({ ym, rows, today, pick, onPick, onMove }) => {
  const byDate = new Map(rows.map((r) => [r.date, r]));
  const c = countBy(rows);
  const counted = rows.filter((r) => r.status !== "pending_review").length;
  const attended = (c.present ?? 0) + (c.late ?? 0);
  const percent = counted ? Math.round((attended / counted) * 100) : null;
  const absent = (c.absent ?? 0) + (c.in_school_absent ?? 0);
  const sorted = [...rows].sort((a, b) => (a.date < b.date ? 1 : -1));
  const recent = sorted.filter((r, i) => i === 0 || r.status !== "present" || r.note).slice(0, 5);
  const tiles: { n: number; label: string; tone: Tone }[] = [
    { n: c.present ?? 0, label: tr("wp9.1016"), tone: GREEN }, { n: c.late ?? 0, label: tr("wp9.1017"), tone: AMBER }, { n: absent, label: tr("wp9.1018"), tone: RED },
    ...(c.excused ? [{ n: c.excused, label: tr("wp9.1019"), tone: BLUE }] : []),
  ];
  return (
    <>
      {rows.length ? (
        <View style={st.hero}>
          <View style={st.blob} pointerEvents="none" />
          <View style={st.top}>
            <View style={st.ring}>
              <AppText weight="extrabold" color="#0F5145" style={st.ringNum}>{percent != null ? `${percent}%` : "—"}</AppText>
              <AppText color="#4B635C" style={st.ringLbl}>{tr("wp9.1059")}</AppText>
            </View>
            <View style={st.flex}>
              <AppText color="#4B635C" style={{ fontSize: 14, lineHeight: 20 }}>{tr("wp9.1190")}</AppText>
              {percent != null ? <AppText weight="extrabold" color="#0F2A25" style={{ fontSize: 22, lineHeight: 30 }}>{percent >= 90 ? tr("wp9.1020") : percent >= 75 ? tr("wp9.1021") : percent >= 60 ? tr("wp9.1022") : tr("wp9.1023")}</AppText> : null}
              <AppText color="#6B7F79" style={{ fontSize: 13, lineHeight: 20 }}>{tr("wp9.1024", { p0: counted })}</AppText>
            </View>
          </View>
          <View style={st.tiles}>
            {tiles.map((t) => { const I = t.tone.icon; return (
              <View key={t.label} style={st.tile}>
                <View style={[st.tileIcon, { backgroundColor: t.tone.bg }]}><I size={18} color={t.tone.fg} strokeWidth={2.6} /></View>
                <AppText weight="extrabold" color="#0F2A25" style={st.tileNum}>{String(t.n)}</AppText>
                <AppText color="#6B7F79" style={{ fontSize: 13, lineHeight: 18 }}>{t.label}</AppText>
              </View>
            ); })}
          </View>
        </View>
      ) : null}
      <SSection title={tr("wp9.1025")} />
      <SCard style={st.cal}>
        <View style={st.monthRow}>
          <Pressable onPress={() => onMove(-1)} accessibilityRole="button" accessibilityLabel={tr("wp9.37")} style={st.nav}><ChevronRight size={20} color="#0F2A25" /></Pressable>
          <AppText weight="extrabold" color="#0F2A25" accessibilityRole="header" style={{ fontSize: 17, lineHeight: 24 }}>{`${MONTHS[ym.m]} ${ym.y}`}</AppText>
          <Pressable onPress={() => onMove(1)} accessibilityRole="button" accessibilityLabel={tr("wp9.38")} style={st.nav}><ChevronLeft size={20} color="#0F2A25" /></Pressable>
        </View>
        <View style={st.grid}>
          {WEEK().map((w) => <View key={w} style={st.cell}><AppText weight="bold" color="#8A9C96" align="center" numberOfLines={1} style={{ fontSize: 10, lineHeight: 16 }}>{w}</AppText></View>)}
          {monthGrid(ym.y, ym.m).map((d, i) => {
            if (!d) return <View key={`b${i}`} style={st.cell} />;
            const r = byDate.get(d);
            const t = r ? TONE[r.status] : null;
            const off = !r && isWeekend(d);
            const label = r ? ATT_LABEL[r.status] ?? r.status : off ? tr("wp9.1026") : tr("wp9.1027");
            const isToday = d === today;
            return (
              <View key={d} style={st.cell}>
                <Pressable onPress={() => onPick(d)} accessibilityRole="button" accessibilityLabel={tr("wp9.1008", { p0: Number(d.slice(8)), p1: label })}
                  style={[st.day, { backgroundColor: isToday ? "#0F5145" : t?.bg ?? "transparent" }, pick === d && st.picked]}>
                  <AppText weight="extrabold" color={isToday ? "#FFFFFF" : t?.fg ?? "#A9B8B3"} align="center" style={{ fontSize: 15, lineHeight: 22 }}>{String(Number(d.slice(8)))}</AppText>
                </Pressable>
              </View>
            );
          })}
        </View>
        <View style={st.legend}>
          {([[tr("wp9.1028"), GREEN.bg], [tr("wp9.1029"), AMBER.bg], [tr("wp9.1030"), RED.bg], [tr("wp9.1026"), "#E6ECEA"]] as const).map(([l, bg]) => (
            <View key={l} style={st.legItem}><View style={[st.dot, { backgroundColor: bg }]} /><AppText weight="bold" color="#4B635C" style={{ fontSize: 12.5, lineHeight: 18 }}>{l}</AppText></View>
          ))}
        </View>
        {pick ? (
          <View style={st.detail}>
            <AppText weight="bold" color="#0F2A25" style={{ fontSize: 14 }}>{dayLabel(pick)}</AppText>
            <AppText color="#6B7F79" style={{ fontSize: 13 }}>{byDate.get(pick) ? `${ATT_LABEL[byDate.get(pick)!.status] ?? byDate.get(pick)!.status}${byDate.get(pick)!.note ? ` · ${byDate.get(pick)!.note}` : ""}` : isWeekend(pick) ? tr("wp9.1031") : tr("wp9.1032")}</AppText>
          </View>
        ) : null}
      </SCard>
      {recent.length ? (
        <>
          <SSection title={tr("wp9.1033")} />
          {recent.map((r) => {
            const t = TONE[r.status] ?? GREY; const I = t.icon;
            return (
              <SCard key={r.date} style={st.rec}>
                <View style={[st.recIcon, { backgroundColor: t.bg }]}><I size={24} color={t.fg} /></View>
                <View style={st.flex}>
                  <AppText weight="extrabold" color="#0F2A25" style={{ fontSize: 16, lineHeight: 24 }}>{dayLabel(r.date)}</AppText>
                  {r.note ? <AppText color="#6B7F79" style={{ fontSize: 13, lineHeight: 20 }}>{r.note}</AppText> : null}
                </View>
                <View style={[st.badge, { backgroundColor: t.bg }]}><AppText weight="bold" color={t.fg} style={{ fontSize: 13, lineHeight: 20 }}>{ATT_LABEL[r.status] ?? r.status}</AppText></View>
              </SCard>
            );
          })}
        </>
      ) : null}
    </>
  );
};

export const StudentAttendance: React.FC<{ onBack: () => void }> = ({ onBack }) => {
  const now = new Date();
  const [ym, setYm] = useState({ y: now.getFullYear(), m: now.getMonth() });
  const [pick, setPick] = useState<string | null>(null);
  const { from, to } = monthRange(ym.y, ym.m);
  const q = useStudentQuery((_, id) => fetchAttendance(id, from, to), [from]);
  const { profile } = useStudentProfile();
  const rows = q.data?.rows ?? [];
  return (
    <View style={st.flex}>
      <SSubBar title={tr("wp9.1034")} subtitle={`${MONTHS[ym.m]} ${ym.y}${profile?.section ? ` · ${profile.section}` : ""}`} onBack={onBack} />
      <ScrollView style={st.flex} contentContainerStyle={st.content}>
        <DataState loading={q.loading} error={q.error} missing={q.missing} onRetry={q.reload}>
          <AttendanceView ym={ym} rows={rows} today={q.data?.today} pick={pick} onPick={setPick} onMove={(by) => { setPick(null); setYm(shiftMonth(ym.y, ym.m, by)); }} />
        </DataState>
      </ScrollView>
    </View>
  );
};

const st = StyleSheet.create({
  flex: { flex: 1 },
  content: { paddingHorizontal: 16, paddingTop: 12, paddingBottom: 40, gap: 16, width: "100%", maxWidth: 600, alignSelf: "center" },
  hero: { backgroundColor: "#E9F4EF", borderRadius: 30, padding: 16, borderWidth: 1, borderColor: "#D5E8E0", gap: 14 },
  blob: { position: "absolute", top: -70, left: -60, width: 210, height: 210, borderRadius: 105, backgroundColor: "rgba(255,255,255,0.5)" },
  top: { flexDirection: "row", alignItems: "center", gap: 16, paddingHorizontal: 6, paddingTop: 6 },
  ring: { width: 108, height: 108, borderRadius: 54, borderWidth: 11, borderColor: "#D3E5DD", backgroundColor: "#F6FBF9", alignItems: "center", justifyContent: "center" },
  ringNum: { fontSize: 22, lineHeight: 28 },
  ringLbl: { fontSize: 12, lineHeight: 16 },
  tiles: { flexDirection: "row", gap: 10 },
  tile: { flex: 1, alignItems: "center", gap: 2, backgroundColor: "rgba(255,255,255,0.7)", borderRadius: 22, paddingVertical: 14 },
  tileIcon: { width: 36, height: 36, borderRadius: 12, alignItems: "center", justifyContent: "center", marginBottom: 4 },
  tileNum: { fontSize: 24, lineHeight: 30 },
  cal: { gap: 14, borderRadius: 28, padding: 16 },
  monthRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  nav: { width: 46, height: 46, borderRadius: 16, backgroundColor: "#E8F3EE", alignItems: "center", justifyContent: "center" },
  grid: { flexDirection: "row", flexWrap: "wrap" },
  cell: { width: `${100 / 7}%`, padding: 3 },
  day: { height: 40, borderRadius: 14, alignItems: "center", justifyContent: "center" },
  picked: { borderWidth: 2, borderColor: "#0F2A25" },
  legend: { flexDirection: "row", justifyContent: "center", gap: 18, paddingTop: 4 },
  legItem: { flexDirection: "row", alignItems: "center", gap: 6 },
  dot: { width: 12, height: 12, borderRadius: 6 },
  detail: { backgroundColor: "#F1F7F4", borderRadius: 16, padding: 12, gap: 2 },
  rec: { flexDirection: "row", alignItems: "center", gap: 14, borderRadius: 28, padding: 14 },
  recIcon: { width: 56, height: 56, borderRadius: 20, alignItems: "center", justifyContent: "center" },
  badge: { borderRadius: 999, paddingHorizontal: 14, paddingVertical: 4 },
});
