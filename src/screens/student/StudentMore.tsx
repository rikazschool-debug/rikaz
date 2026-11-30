import React, { useMemo, useState } from "react";
import { useTheme, type Theme } from "../../theme/ThemeProvider";
import { dk } from "../../theme/dk";
import { StyleSheet, View } from "react-native";
import { Award, CalendarCheck, ClipboardCheck, ClipboardList, DoorOpen, Building2, PartyPopper, SlidersHorizontal, Trophy, type LucideIcon } from "../../lib/icons";
import { AppText } from "../../components/ui";
import { SScreen, SSearch } from "../../components/student/SKit";
import { ServiceTile } from "../../components/student/ServiceTile";
import type { StudentSub, StudentTab } from "./StudentHome";
import { t as tr } from "../../i18n";

type Item = { id: string; label: string; hint: string; icon: LucideIcon; bg: string; fg: string; go: { sub?: StudentSub; tab?: StudentTab } };
const GROUPS: { id: string; title: string; items: Item[] }[] = [
  { id: "study", get title() { return tr("wp9.1052"); }, items: [
    { id: "homework", get label() { return tr("wp9.1039"); }, get hint() { return tr("wp9.1053"); }, icon: ClipboardList, bg: "#FFEBD3", fg: "#C2570C", go: { sub: "homework" } },
    { id: "tests", get label() { return tr("wp9.1040"); }, get hint() { return tr("wp9.1054"); }, icon: ClipboardCheck, bg: "#DDF1EF", fg: "#0F8B7A", go: { sub: "homework" } },
    { id: "results", get label() { return tr("wp9.1055"); }, get hint() { return tr("wp9.1056"); }, icon: Award, bg: "#EDE4FA", fg: "#6B2FD0", go: { sub: "results" } },
    { id: "classrooms", get label() { return tr("wp9.1057"); }, get hint() { return tr("wp9.1058"); }, icon: Building2, bg: "#E0F1EB", fg: "#0F5145", go: { sub: "classrooms" } },
    { id: "attendance", get label() { return tr("wp9.1059"); }, get hint() { return tr("wp9.1060"); }, icon: CalendarCheck, bg: "#E6EAFB", fg: "#3447C9", go: { sub: "attendance" } },
  ] },
  { id: "life", get title() { return tr("wp9.1061"); }, items: [
    { id: "activities", get label() { return tr("wp9.1062"); }, get hint() { return tr("wp9.1063"); }, icon: Trophy, bg: "#E3F1D5", fg: "#3F7D14", go: { sub: "activities" } },
    { id: "events", get label() { return tr("wp9.1064"); }, get hint() { return tr("wp9.1065"); }, icon: PartyPopper, bg: "#FCE4F0", fg: "#BE185D", go: { sub: "events" } },
  ] },
  { id: "support", get title() { return tr("wp9.1066"); }, items: [
    { id: "settings", get label() { return tr("wp9.1067"); }, get hint() { return tr("wp9.1068"); }, icon: SlidersHorizontal, bg: "#EEF1F0", fg: "#5B6B66", go: { tab: "account" } },
  ] },
];

export const filterItems = <T extends { label: string; hint?: string }>(items: T[], q: string): T[] => {
  const t = q.trim();
  return t ? items.filter((i) => i.label.includes(t) || (i.hint ?? "").includes(t)) : items;
};

const rowsOf = <T,>(a: T[], n = 3): T[][] => Array.from({ length: Math.ceil(a.length / n) }, (_, i) => a.slice(i * n, i * n + n));

export const StudentMore: React.FC<{ onOpen: (s: StudentSub) => void; onTab: (t: StudentTab) => void }> = ({ onOpen, onTab }) => {
  const [q, setQ] = useState("");
  return <SScreen><MoreView q={q} onQ={setQ} onGo={(g) => (g.sub ? onOpen(g.sub) : g.tab ? onTab(g.tab) : undefined)} /></SScreen>;
};

/** عرض المزيد (بلا بيانات)؛ يُستعمل أيضًا للمعاينة. */
export const MoreView: React.FC<{ q: string; onQ: (v: string) => void; onGo: (g: Item["go"]) => void }> = ({ q, onQ, onGo }) => {
  const th = useTheme(); const st = use_st(th);
  const groups = GROUPS.map((g) => ({ ...g, items: filterItems(g.items, q) })).filter((g) => g.items.length);
  return (
    <View style={st.wrap}>
      <SSearch value={q} onChange={onQ} placeholder={tr("wp9.1069")} label={tr("wp9.1070")} />
      {groups.length ? groups.map((g) => (
        <View key={g.id} style={st.group}>
          <View style={st.secRow}><View style={st.secBar} /><AppText weight="extrabold" color={dk(th, "#0F2A25", "fg")} style={st.secTitle}>{g.title}</AppText></View>
          {rowsOf(g.items).map((r, i) => (
            <View key={i} style={st.row}>
              {r.map((it) => <ServiceTile compact key={it.id} icon={it.icon} label={it.label} hint={it.hint} bg={dk(th, it.bg, "bg")} fg={dk(th, it.fg, "fg")} onPress={() => onGo(it.go)} />)}
              {Array.from({ length: 3 - r.length }, (_, k) => <View key={`s${k}`} style={st.spacer} />)}
            </View>
          ))}
        </View>
      )) : (
        <View style={st.empty}><AppText weight="bold" color={dk(th, "#0F2A25", "fg")} align="center">{tr("wp9.1193")}</AppText><AppText color={dk(th, "#6B7F79", "fg")} align="center" style={st.hint}>{tr("wp9.1194")}</AppText></View>
      )}
    </View>
  );
};

const mk_st = (th: Theme) => StyleSheet.create({
  wrap: { gap: 20, marginHorizontal: 4, paddingTop: 6 },
  group: { gap: 14 },
  row: { flexDirection: "row", gap: 14 },
  spacer: { flex: 1, minWidth: 0 },
  secRow: { flexDirection: "row", alignItems: "center", gap: 10, marginTop: 6 },
  secBar: { width: 5, height: 22, borderRadius: 3, backgroundColor: dk(th, "#176B5D", "bg") },
  secTitle: { fontSize: 19.5, lineHeight: 26 },
  empty: { paddingVertical: 24, gap: 4 },
  hint: { fontSize: 12, lineHeight: 18 },
});
const use_st = (th: Theme) => useMemo(() => mk_st(th), [th]);
