import { ChevronNext, ChevronPrev } from "../../i18n/rtl";
import React, { useMemo, useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { ChevronLeft, ChevronRight } from "../../lib/icons";
import { AppText } from "../../components/ui";
import { DataState, Panel, SubScreen } from "../../components/teacher/TInner";
import { supabase } from "../../api/client";
import { useAuth } from "../../hooks/useAuth";
import { useLoad } from "../../hooks/useLoad";
import { t as tr } from "../../i18n";
import { useTheme, type Theme } from "../../theme/ThemeProvider";
import { dk } from "../../theme/dk";

type Kind = "task" | "decision" | "duty" | "meeting";
type Item = { kind: Kind; id: string; title: string; day: string; start_time: string | null; end_time: string | null; status: string };
const KIND_f = (th: Theme): Record<Kind, { label: string; bg: string; fg: string }> => ({
  task: { label: tr("wp10.TeacherCalendar.1"), bg: dk(th, "#FDEFD9", "bg"), fg: th.s.amberText },
  decision: { label: tr("wp10.TeacherCalendar.2"), bg: dk(th, "#FCE4E6", "bg"), fg: dk(th, "#C0392B", "fg") },
  duty: { label: tr("wp10.TeacherCalendar.3"), bg: dk(th, "#DDF1EB", "bg"), fg: th.isDark ? th.x.link : th.s.primary },
  meeting: { label: tr("wp10.TeacherCalendar.4"), bg: dk(th, "#E6EEFF", "bg"), fg: dk(th, "#2F55C8", "fg") },
});
const STATUS_f = (): Record<string, string> => ({ open: tr("wp10.TeacherCalendar.5"), in_progress: tr("wp10.TeacherCalendar.6"), done: tr("wp10.TeacherCalendar.7"), completed: tr("wp10.TeacherCalendar.8"), scheduled: tr("wp10.TeacherCalendar.9"), held: tr("wp10.TeacherCalendar.10"), pending: tr("wp10.TeacherCalendar.11"), assigned: tr("wp10.TeacherCalendar.12"), executed: tr("wp10.TeacherCalendar.13"), missed: tr("wp10.TeacherCalendar.14"), cancelled: tr("wp10.TeacherCalendar.15") });
// الأسبوع يبدأ من السبت كما في تقويم المنصة
const DAYS_f = () => ([tr("wp10.TeacherCalendar.16"), tr("wp10.TeacherCalendar.17"), tr("wp10.TeacherCalendar.18"), tr("wp10.TeacherCalendar.19"), tr("wp10.TeacherCalendar.20"), tr("wp10.TeacherCalendar.21"), tr("wp10.TeacherCalendar.22")]);
const MONTHS_f = () => ([tr("wp10.TeacherCalendar.23"), tr("wp10.TeacherCalendar.24"), tr("wp10.TeacherCalendar.25"), tr("wp10.TeacherCalendar.26"), tr("wp10.TeacherCalendar.27"), tr("wp10.TeacherCalendar.28"), tr("wp10.TeacherCalendar.29"), tr("wp10.TeacherCalendar.30"), tr("wp10.TeacherCalendar.31"), tr("wp10.TeacherCalendar.32"), tr("wp10.TeacherCalendar.33"), tr("wp10.TeacherCalendar.34")]);
const today = () => new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Riyadh" }).format(new Date());
const hm = (t: string | null) => (t ? t.slice(0, 5) : "");

/** تقويم الأنشطة: تكليفاتي وقراراتي ومناوباتي واجتماعاتي (نفس دالة المنصة adm_calendar). */
export const TeacherCalendar: React.FC<{ onBack: () => void }> = ({ onBack }) => {
  const th = useTheme(); const st = use_st(th);
  const { active } = useAuth();
  const school = active?.schoolId ?? "";
  const [month, setMonth] = useState(today().slice(0, 7));
  const [kind, setKind] = useState<"" | Kind>("");
  const [sel, setSel] = useState<string>(today());
  const y = Number(month.slice(0, 4)), m = Number(month.slice(5, 7));
  const first = `${month}-01`;
  const days = new Date(Date.UTC(y, m, 0)).getUTCDate();
  const last = `${month}-${String(days).padStart(2, "0")}`;
  const q = useLoad(async () => {
    const { data, error } = await supabase.rpc("adm_calendar" as never, { _school: school, _from: first, _to: last } as never);
    if (error) throw error;
    return (data ?? []) as unknown as Item[];
  }, [school, month]);
  const items = (q.data ?? []).filter((r) => !kind || r.kind === kind);
  const byDay = useMemo(() => { const mp = new Map<string, Item[]>(); for (const r of items) mp.set(r.day, [...(mp.get(r.day) ?? []), r]); return mp; }, [items]);
  const lead = (new Date(`${first}T00:00:00Z`).getUTCDay() + 1) % 7;
  const shift = (n: number) => { const d = new Date(Date.UTC(y, m - 1 + n, 1)); setMonth(d.toISOString().slice(0, 7)); setSel(""); };
  const selItems = byDay.get(sel) ?? [];
  const cells = [...Array(lead).fill(0), ...Array.from({ length: days }, (_, i) => i + 1)];
  return (
    <SubScreen title={tr("wp10.TeacherCalendar.35")} eyebrow={tr("wp10.TeacherCalendar.36")} onBack={onBack} refreshing={q.loading} onRefresh={q.reload}>
      <View style={st.nav}>
        <Pressable accessibilityRole="button" accessibilityLabel={tr("wp10.TeacherCalendar.37")} onPress={() => shift(-1)} style={st.navBtn}><ChevronPrev size={20} color={th.isDark ? th.x.link : th.s.primary} /></Pressable>
        <AppText weight="extrabold" color={dk(th, "#0F2A25", "fg")} style={st.month}>{`${MONTHS_f()[m - 1]} ${y}`}</AppText>
        <Pressable accessibilityRole="button" accessibilityLabel={tr("wp10.TeacherCalendar.38")} onPress={() => shift(1)} style={st.navBtn}><ChevronNext size={20} color={th.isDark ? th.x.link : th.s.primary} /></Pressable>
        <Pressable accessibilityRole="button" onPress={() => { setMonth(today().slice(0, 7)); setSel(today()); }} style={st.todayBtn}><AppText weight="bold" color={th.isDark ? th.x.link : th.s.primary} style={{ fontSize: 12.5 }}>{tr("wp10.TeacherCalendar.39")}</AppText></Pressable>
      </View>
      <View style={st.chips}>
        {([["", tr("wp10.TeacherCalendar.40")], ...(Object.keys(KIND_f(th)) as Kind[]).map((k) => [k, KIND_f(th)[k].label])] as [string, string][]).map(([k, l]) => (
          <Pressable key={k || "all"} accessibilityRole="button" accessibilityState={{ selected: kind === k }} onPress={() => setKind(k as "" | Kind)} style={[st.chip, kind === k && st.chipOn]}>
            <AppText weight="bold" color={kind === k ? "#FFFFFF" : dk(th, "#34544C", "fg")} style={{ fontSize: 12 }}>{l}</AppText>
          </Pressable>
        ))}
      </View>
      <DataState loading={q.loading && !q.data} error={q.error} onRetry={q.reload}>
        <Panel style={st.grid}>
          <View style={st.week}>{DAYS_f().map((d) => <AppText key={d} color={dk(th, "#6B7F79", "fg")} style={st.dow}>{d}</AppText>)}</View>
          <View style={st.cells}>
            {cells.map((d, i) => {
              if (!d) return <View key={`e${i}`} style={st.cell} />;
              const key = `${month}-${String(d).padStart(2, "0")}`;
              const ev = byDay.get(key) ?? [];
              const on = key === sel; const isToday = key === today();
              return (
                <Pressable key={key} accessibilityRole="button" accessibilityLabel={`${d} ${MONTHS_f()[m - 1]}${ev.length ? tr("wp10.TeacherCalendar.41", { p0: ev.length }) : ""}`} onPress={() => setSel(key)} style={st.cell}>
                  <View style={[st.day, on && st.dayOn, !on && isToday && st.dayToday]}>
                    <AppText weight={on || isToday ? "bold" : "medium"} color={on ? "#FFFFFF" : dk(th, "#0F2A25", "fg")} style={{ fontSize: 13 }}>{String(d)}</AppText>
                  </View>
                  <View style={st.dots}>{[...new Set(ev.map((e) => e.kind))].slice(0, 4).map((k) => <View key={k} style={[st.dot, { backgroundColor: KIND_f(th)[k].fg }]} />)}</View>
                </Pressable>
              );
            })}
          </View>
        </Panel>
        <AppText weight="extrabold" color={dk(th, "#0F2A25", "fg")} style={{ fontSize: 15 }}>{sel ? tr("wp10.TeacherCalendar.42", { p0: Number(sel.slice(8, 10)), p1: MONTHS_f()[Number(sel.slice(5, 7)) - 1] }) : tr("wp10.TeacherCalendar.43")}</AppText>
        {sel && !selItems.length ? <Panel><AppText color={dk(th, "#6B7F79", "fg")} style={{ textAlign: "center", fontSize: 13 }}>{tr("wp10.TeacherCalendar.44")}</AppText></Panel> : null}
        {selItems.map((e) => (
          <View key={`${e.kind}${e.id}`} style={st.ev}>
            <View style={[st.evTag, { backgroundColor: KIND_f(th)[e.kind].bg }]}><AppText weight="bold" color={KIND_f(th)[e.kind].fg} style={{ fontSize: 11.5 }}>{KIND_f(th)[e.kind].label}</AppText></View>
            <View style={st.flex}>
              <AppText weight="extrabold" color={dk(th, "#0F2A25", "fg")} numberOfLines={2} style={{ fontSize: 14, lineHeight: 21 }}>{e.title}</AppText>
              <AppText color={dk(th, "#6B7F79", "fg")} style={{ fontSize: 12, lineHeight: 17 }}>{[e.start_time ? `${hm(e.start_time)}${e.end_time ? `–${hm(e.end_time)}` : ""}` : null, STATUS_f()[e.status] ?? e.status].filter(Boolean).join(" · ")}</AppText>
            </View>
          </View>
        ))}
      </DataState>
    </SubScreen>
  );
};

const mk_st = (th: Theme) => StyleSheet.create({
  flex: { flex: 1 },
  nav: { flexDirection: "row", alignItems: "center", gap: 6 },
  navBtn: { width: 44, height: 44, borderRadius: 14, alignItems: "center", justifyContent: "center", backgroundColor: dk(th, "#E8F3EE", "bg") },
  month: { flex: 1, textAlign: "center", fontSize: 16 },
  todayBtn: { minHeight: 44, paddingHorizontal: 14, borderRadius: 14, justifyContent: "center", backgroundColor: dk(th, "#E8F3EE", "bg") },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 6 },
  chip: { minHeight: 36, paddingHorizontal: 12, borderRadius: 12, backgroundColor: dk(th, "#E8F3EE", "bg"), justifyContent: "center" },
  chipOn: { backgroundColor: th.s.primary },
  grid: { padding: 8, gap: 4 },
  week: { flexDirection: "row" },
  dow: { flex: 1, textAlign: "center", fontSize: 11 },
  cells: { flexDirection: "row", flexWrap: "wrap" },
  cell: { width: `${100 / 7}%`, height: 48, alignItems: "center", justifyContent: "center", gap: 2 },
  day: { width: 32, height: 32, borderRadius: 16, alignItems: "center", justifyContent: "center" },
  dayOn: { backgroundColor: th.s.primary },
  dayToday: { borderWidth: 1.5, borderColor: dk(th, "#0F5145", "line") },
  dots: { flexDirection: "row", gap: 3, height: 5 },
  dot: { width: 5, height: 5, borderRadius: 3 },
  ev: { flexDirection: "row", alignItems: "center", gap: 10, backgroundColor: th.s.surface, borderRadius: 16, padding: 12 },
  evTag: { borderRadius: 999, paddingHorizontal: 9, paddingVertical: 3 },
});
const use_st = (th: Theme) => React.useMemo(() => mk_st(th), [th]);
