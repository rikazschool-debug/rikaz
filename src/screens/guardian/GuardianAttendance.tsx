import React, { useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { Check, Clock3, X } from "../../lib/icons";
import { AppText } from "../../components/ui";
import { DataState } from "../../components/StudentKit";
import { fetchAttendance } from "../../api/student";
import { ATT_LABEL, ATT_STATUSES, countBy, isWeekend, monthGrid, monthRange, shiftMonth } from "../../lib/studentData";
import { useStudentQuery } from "../student/useStudentData";
import { SPACING } from "../../theme/tokens";
import { G } from "../../theme/guardian";
import { SCard, SSubBar, SScreen, SBadge } from "../../components/student/SKit";
import { GKidChips } from "../../components/guardian/GKit";
import type { FamilyChild } from "../../api/student";
import { t as tt } from "../../i18n";
import { lazy } from "../../i18n/wp7.lazy";

import { useTheme, ThemedStatusBar, type Theme } from "../../theme/ThemeProvider";
import { dk } from "../../theme/dk";
import { ChevronNext, ChevronPrev } from "../../i18n/rtl";
import { monthName } from "../../i18n/wp7.dates";
const WEEK = lazy(() => ([tt("gAtt.1"), tt("gAtt.2"), tt("gAtt.3"), tt("gAtt.4"), tt("gAtt.5"), tt("gAtt.6"), tt("gAtt.7")]));
const DAYN = lazy(() => ([tt("gAtt.1"), tt("gAtt.2"), tt("gAtt.3"), tt("gAtt.4"), tt("gAtt.5"), tt("gAtt.6"), tt("gAtt.7")]));
const dayLabel = (d: string) => { const dt = new Date(d + "T12:00:00Z"); return `${DAYN[dt.getUTCDay()]} ${dt.getUTCDate()} ${monthName(dt.getUTCMonth())}`; };
const mk_TONE = (th: Theme): Record<string, { bg: string; fg: string; pill: "success" | "accent" | "primary" | "danger" | "muted" }> => { const G = th.s;  return {
  present: { bg: G.mint, fg: G.primary, pill: "success" },
  late: { bg: G.amberWash, fg: G.amberText, pill: "accent" },
  excused: { bg: G.mint, fg: G.primary, pill: "primary" },
  absent: { bg: G.dangerWash, fg: G.danger, pill: "danger" },
  in_school_absent: { bg: G.dangerWash, fg: G.danger, pill: "danger" },
  pending_review: { bg: G.well, fg: G.muted, pill: "muted" },
}; };

/** تقويم الحضور الشهري؛ اليوم غير المرصود لا يُحسب غيابًا. */
/** تقويم الحضور الشهري؛ اليوم غير المرصود لا يُحسب غيابًا. */
export const GuardianAttendance: React.FC<{ onBack: () => void; childName?: string; kids?: FamilyChild[]; kid?: string; onKid?: (id: string) => void }> = ({ onBack, childName, kids, kid, onKid }) => { const th = useTheme(); const G = th.s; const styles = React.useMemo(() => mk_styles(th), [th]); const TONE = React.useMemo(() => mk_TONE(th), [th]); 
  const now = new Date();
  const [ym, setYm] = useState({ y: now.getFullYear(), m: now.getMonth() });
  const [pick, setPick] = useState<string | null>(null);
  const { from, to } = monthRange(ym.y, ym.m);
  const q = useStudentQuery((_, id) => fetchAttendance(id, from, to), [from]);
  const rows = q.data?.rows ?? [];
  const byDate = new Map(rows.map((r) => [r.date, r]));
  const c = countBy(rows);
  const sel = pick ? byDate.get(pick) : null;
  const move = (by: number) => { setPick(null); setYm(shiftMonth(ym.y, ym.m, by)); };
  return (
    <SScreen topInset>
      <ThemedStatusBar />
      <SSubBar card title={tt("gAtt.8")} subtitle={childName ?? `${monthName(ym.m)} ${ym.y}`} onBack={onBack} />
      {kids && kids.length > 1 && kid != null && onKid ? <GKidChips label={tt("gAtt.9")} value={kid} onChange={onKid} items={kids.map((k) => ({ key: k.student_id, label: k.student ?? "" }))} /> : null}
      {rows.length ? <View style={styles.tiles}>{([["present",tt("gAtt.10"),Check,G.mint,G.primary],["absent",tt("gAtt.11"),X,G.dangerWash,G.danger],["late",tt("gAtt.12"),Clock3,G.amberWash,G.amberText]] as const).map(([k,l,I,bg,fg])=>(
        <View key={k} style={styles.tile}><View style={[styles.tileIcon,{backgroundColor:bg}]}><I size={22} color={fg}/></View><AppText weight="extrabold" color={G.ink} style={{fontSize:28,lineHeight:36}}>{String((c[k]??0)+(k==="absent"?(c.in_school_absent??0):k==="present"?(c.late??0):0))}</AppText><AppText variant="caption" weight="semibold" color={G.text2}>{l}</AppText></View>))}</View> : null}
      <SCard style={[styles.panel, { borderRadius: 28 }]}>
        <View style={styles.monthRow}>
          <Pressable onPress={() => move(-1)} accessibilityRole="button" accessibilityLabel={tt("gAtt.13")} style={[styles.nav, { backgroundColor: dk(th, "#DFF0E8", "bg"), borderWidth: 0 }]}><ChevronPrev size={18} color={G.ink} /></Pressable>
          <AppText variant="bodyStrong" weight="extrabold" accessibilityRole="header">{`${monthName(ym.m)} ${ym.y}`}</AppText>
          <Pressable onPress={() => move(1)} accessibilityRole="button" accessibilityLabel={tt("gAtt.14")} style={[styles.nav, { backgroundColor: dk(th, "#DFF0E8", "bg"), borderWidth: 0 }]}><ChevronNext size={18} color={G.ink} /></Pressable>
        </View>
        <DataState loading={q.loading} error={q.error} missing={q.missing} onRetry={q.reload}>
          <View style={styles.grid}>
            {WEEK.map((w) => <AppText key={w} weight="bold" color={G.muted} align="center" numberOfLines={1} style={[styles.cell, { fontSize: 11.5 }]}>{w}</AppText>)}
            {monthGrid(ym.y, ym.m).map((d, i) => {
              if (!d) return <View key={`b${i}`} style={styles.cell} />;
              const r = byDate.get(d);
              const t = r ? TONE[r.status] : null;
              const off = !r && isWeekend(d);
              const label = r ? ATT_LABEL[r.status] ?? r.status : off ? tt("gAtt.15") : tt("gAtt.16");
              return (
                <View key={d} style={styles.cell}>
                  <Pressable onPress={() => setPick(d)} accessibilityRole="button" accessibilityLabel={tt("gAtt.17", { v0: Number(d.slice(8)), label })}
                    style={[styles.dayBox, { backgroundColor: d === q.data?.today ? G.primary : t?.bg ?? "transparent" }, !r && !off && d !== q.data?.today && styles.empty, pick === d && styles.picked]}>
                    <AppText variant="label" weight="bold" color={d === q.data?.today ? dk(th, "#fff", "fg") : t?.fg ?? (off ? dk(th, "#B4C2BD", "fg") : G.ink)} align="center">{String(Number(d.slice(8)))}</AppText>
                  </Pressable>
                </View>
              );
            })}
          </View>
        </DataState>
        <View style={{ flexDirection: "row", justifyContent: "center", gap: 18 }}>{([[tt("gAtt.18"), dk(th, "#8FD3BB", "fg")],[tt("gAtt.19"), dk(th, "#F2A6A0", "fg")],[tt("gAtt.20"), dk(th, "#F2C27C", "fg")],[tt("gAtt.15"), dk(th, "#D5DEDB", "fg")]] as const).map(([l, bg]) => <View key={l} style={{ flexDirection: "row", alignItems: "center", gap: 6 }}><View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: bg }} /><AppText variant="caption" weight="bold" color={G.text2}>{l}</AppText></View>)}</View>
      </SCard>
      {pick ? (
        <SCard style={styles.detail}>
          <AppText variant="micro" color={G.muted}>{pick}</AppText>
          {sel ? <SBadge label={ATT_LABEL[sel.status] ?? sel.status} tone={sel.status === "present" ? "mint" : sel.status === "late" ? "amber" : sel.status.includes("absent") ? "danger" : "muted"} /> : <AppText variant="caption" color={G.muted}>{isWeekend(pick) ? tt("gAtt.21") : tt("gAtt.22")}</AppText>}
          {sel?.note ? <AppText variant="caption">{sel.note}</AppText> : null}
        </SCard>
      ) : null}
      {rows.some((r) => r.status !== "present") ? (<>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}><View style={{ width: 4, height: 24, borderRadius: 2, backgroundColor: dk(th, "#1FA67A", "bg") }} /><AppText weight="extrabold" color={G.ink} style={{ fontSize: 20, lineHeight: 28 }}>{tt("gAtt.23")}</AppText></View>
        <SCard style={{ borderRadius: 28, padding: 0, overflow: "hidden" }}>
          {rows.filter((r) => r.status !== "present").sort((x, y) => (x.date < y.date ? 1 : -1)).map((r, i) => { const t = TONE[r.status] ?? TONE.pending_review; return (
            <View key={r.date} style={[styles.logRow, i > 0 && { borderTopWidth: 1, borderTopColor: G.border }]}>
              <View style={[styles.tileIcon, { backgroundColor: t.bg, width: 52, height: 52, borderRadius: 16 }]}>{r.status === "late" ? <Clock3 size={22} color={t.fg} /> : <X size={22} color={t.fg} />}</View>
              <View style={{ flex: 1 }}><AppText weight="extrabold" color={G.ink} style={{ fontSize: 16, lineHeight: 24 }}>{dayLabel(r.date)}</AppText>{r.note ? <AppText variant="caption" color={G.text2}>{r.note}</AppText> : null}</View>
              <SBadge label={r.status.includes("absent") && r.note?.includes("بعذر") ? tt("gAtt.24") : ATT_LABEL[r.status] ?? r.status} tone={r.status === "late" ? "amber" : r.status.includes("absent") ? (r.note?.includes("بعذر") ? "mint" : "danger") : "mint"} />
            </View>); })}
        </SCard></>) : null}
    </SScreen>
  );
};

const mk_styles = (th: Theme) => { const G = th.s;  return StyleSheet.create({
  tiles: { flexDirection: "row", gap: 10 },
  tile: { flex: 1, alignItems: "center", gap: 4, backgroundColor: (th.isDark ? th.s.surface : "#fff"), borderRadius: 24, paddingVertical: 16 },
  tileIcon: { width: 44, height: 44, borderRadius: 14, alignItems: "center", justifyContent: "center" },
  logRow: { flexDirection: "row", alignItems: "center", gap: 12, padding: 14 },
  hero: { backgroundColor: dk(th, "#E9F5F0", "bg"), borderWidth: 1, borderColor: dk(th, "#D3EBE2", "line"), borderRadius: 28, padding: SPACING.xl, gap: SPACING.md },
  heroStat: { backgroundColor: G.surface, borderRadius: 16, padding: SPACING.md, minWidth: 70, flexGrow: 1 },
  panel: { paddingVertical: SPACING.md, gap: SPACING.md },
  monthRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  nav: { width: 44, height: 44, borderRadius: 12, borderWidth: 1, borderColor: G.border, alignItems: "center", justifyContent: "center" },
  grid: { flexDirection: "row", flexWrap: "wrap" },
  cell: { width: `${100 / 7}%`, padding: 2 },
  dayBox: { aspectRatio: 1, borderRadius: 999, alignItems: "center", justifyContent: "center" },
  empty: { borderWidth: 1.5, borderStyle: "dashed", borderColor: dk(th, "#C5D3CE", "line") },
  today0: { borderColor: G.primary, borderWidth: 2 },
  picked: { borderColor: G.ink, borderWidth: 2 },
  detail: { paddingVertical: SPACING.md, gap: SPACING.xs },
  summary: { flexDirection: "row", flexWrap: "wrap", gap: SPACING.sm },
  stat: { flexBasis: "30%", flexGrow: 1, borderRadius: 14, padding: SPACING.sm, gap: 2 },
}); };
