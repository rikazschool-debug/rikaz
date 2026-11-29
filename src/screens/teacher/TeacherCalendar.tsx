import React, { useMemo, useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { ChevronLeft, ChevronRight } from "../../lib/icons";
import { AppText } from "../../components/ui";
import { DataState, Panel, SubScreen } from "../../components/teacher/TInner";
import { supabase } from "../../api/client";
import { useAuth } from "../../hooks/useAuth";
import { useLoad } from "../../hooks/useLoad";

type Kind = "task" | "decision" | "duty" | "meeting";
type Item = { kind: Kind; id: string; title: string; day: string; start_time: string | null; end_time: string | null; status: string };
const KIND: Record<Kind, { label: string; bg: string; fg: string }> = {
  task: { label: "تكليف", bg: "#FDEFD9", fg: "#B45309" },
  decision: { label: "قرار", bg: "#FCE4E6", fg: "#C0392B" },
  duty: { label: "مناوبة", bg: "#DDF1EB", fg: "#0F5145" },
  meeting: { label: "اجتماع", bg: "#E6EEFF", fg: "#2F55C8" },
};
const STATUS: Record<string, string> = { open: "مفتوح", in_progress: "قيد التنفيذ", done: "منجز", completed: "مكتمل", scheduled: "مجدول", held: "عُقد", pending: "بانتظار", assigned: "مكلّف", executed: "نُفذت", missed: "فاتت", cancelled: "ملغى" };
// الأسبوع يبدأ من السبت كما في تقويم المنصة
const DAYS = ["سبت", "أحد", "اثنين", "ثلاثاء", "أربعاء", "خميس", "جمعة"];
const MONTHS = ["يناير", "فبراير", "مارس", "أبريل", "مايو", "يونيو", "يوليو", "أغسطس", "سبتمبر", "أكتوبر", "نوفمبر", "ديسمبر"];
const today = () => new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Riyadh" }).format(new Date());
const hm = (t: string | null) => (t ? t.slice(0, 5) : "");

/** تقويم الأنشطة: تكليفاتي وقراراتي ومناوباتي واجتماعاتي (نفس دالة المنصة adm_calendar). */
export const TeacherCalendar: React.FC<{ onBack: () => void }> = ({ onBack }) => {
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
    <SubScreen title="تقويم الأنشطة" eyebrow="تكليفاتي وقراراتي ومناوباتي واجتماعاتي" onBack={onBack} refreshing={q.loading} onRefresh={q.reload}>
      <View style={st.nav}>
        <Pressable accessibilityRole="button" accessibilityLabel="الشهر السابق" onPress={() => shift(-1)} style={st.navBtn}><ChevronRight size={20} color="#0F5145" /></Pressable>
        <AppText weight="extrabold" color="#0F2A25" style={st.month}>{`${MONTHS[m - 1]} ${y}`}</AppText>
        <Pressable accessibilityRole="button" accessibilityLabel="الشهر التالي" onPress={() => shift(1)} style={st.navBtn}><ChevronLeft size={20} color="#0F5145" /></Pressable>
        <Pressable accessibilityRole="button" onPress={() => { setMonth(today().slice(0, 7)); setSel(today()); }} style={st.todayBtn}><AppText weight="bold" color="#0F5145" style={{ fontSize: 12.5 }}>اليوم</AppText></Pressable>
      </View>
      <View style={st.chips}>
        {([["", "كل الأنواع"], ...(Object.keys(KIND) as Kind[]).map((k) => [k, KIND[k].label])] as [string, string][]).map(([k, l]) => (
          <Pressable key={k || "all"} accessibilityRole="button" accessibilityState={{ selected: kind === k }} onPress={() => setKind(k as "" | Kind)} style={[st.chip, kind === k && st.chipOn]}>
            <AppText weight="bold" color={kind === k ? "#FFFFFF" : "#34544C"} style={{ fontSize: 12 }}>{l}</AppText>
          </Pressable>
        ))}
      </View>
      <DataState loading={q.loading && !q.data} error={q.error} onRetry={q.reload}>
        <Panel style={st.grid}>
          <View style={st.week}>{DAYS.map((d) => <AppText key={d} color="#6B7F79" style={st.dow}>{d}</AppText>)}</View>
          <View style={st.cells}>
            {cells.map((d, i) => {
              if (!d) return <View key={`e${i}`} style={st.cell} />;
              const key = `${month}-${String(d).padStart(2, "0")}`;
              const ev = byDay.get(key) ?? [];
              const on = key === sel; const isToday = key === today();
              return (
                <Pressable key={key} accessibilityRole="button" accessibilityLabel={`${d} ${MONTHS[m - 1]}${ev.length ? `، ${ev.length} أحداث` : ""}`} onPress={() => setSel(key)} style={st.cell}>
                  <View style={[st.day, on && st.dayOn, !on && isToday && st.dayToday]}>
                    <AppText weight={on || isToday ? "bold" : "medium"} color={on ? "#FFFFFF" : "#0F2A25"} style={{ fontSize: 13 }}>{String(d)}</AppText>
                  </View>
                  <View style={st.dots}>{[...new Set(ev.map((e) => e.kind))].slice(0, 4).map((k) => <View key={k} style={[st.dot, { backgroundColor: KIND[k].fg }]} />)}</View>
                </Pressable>
              );
            })}
          </View>
        </Panel>
        <AppText weight="extrabold" color="#0F2A25" style={{ fontSize: 15 }}>{sel ? `أحداث ${Number(sel.slice(8, 10))} ${MONTHS[Number(sel.slice(5, 7)) - 1]}` : "اختر يوماً"}</AppText>
        {sel && !selItems.length ? <Panel><AppText color="#6B7F79" style={{ textAlign: "center", fontSize: 13 }}>لا توجد أحداث في هذا اليوم.</AppText></Panel> : null}
        {selItems.map((e) => (
          <View key={`${e.kind}${e.id}`} style={st.ev}>
            <View style={[st.evTag, { backgroundColor: KIND[e.kind].bg }]}><AppText weight="bold" color={KIND[e.kind].fg} style={{ fontSize: 11.5 }}>{KIND[e.kind].label}</AppText></View>
            <View style={st.flex}>
              <AppText weight="extrabold" color="#0F2A25" numberOfLines={2} style={{ fontSize: 14, lineHeight: 21 }}>{e.title}</AppText>
              <AppText color="#6B7F79" style={{ fontSize: 12, lineHeight: 17 }}>{[e.start_time ? `${hm(e.start_time)}${e.end_time ? `–${hm(e.end_time)}` : ""}` : null, STATUS[e.status] ?? e.status].filter(Boolean).join(" · ")}</AppText>
            </View>
          </View>
        ))}
      </DataState>
    </SubScreen>
  );
};

const st = StyleSheet.create({
  flex: { flex: 1 },
  nav: { flexDirection: "row", alignItems: "center", gap: 6 },
  navBtn: { width: 44, height: 44, borderRadius: 14, alignItems: "center", justifyContent: "center", backgroundColor: "#E8F3EE" },
  month: { flex: 1, textAlign: "center", fontSize: 16 },
  todayBtn: { minHeight: 44, paddingHorizontal: 14, borderRadius: 14, justifyContent: "center", backgroundColor: "#E8F3EE" },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 6 },
  chip: { minHeight: 36, paddingHorizontal: 12, borderRadius: 12, backgroundColor: "#E8F3EE", justifyContent: "center" },
  chipOn: { backgroundColor: "#0F5145" },
  grid: { padding: 8, gap: 4 },
  week: { flexDirection: "row" },
  dow: { flex: 1, textAlign: "center", fontSize: 11 },
  cells: { flexDirection: "row", flexWrap: "wrap" },
  cell: { width: `${100 / 7}%`, height: 48, alignItems: "center", justifyContent: "center", gap: 2 },
  day: { width: 32, height: 32, borderRadius: 16, alignItems: "center", justifyContent: "center" },
  dayOn: { backgroundColor: "#0F5145" },
  dayToday: { borderWidth: 1.5, borderColor: "#0F5145" },
  dots: { flexDirection: "row", gap: 3, height: 5 },
  dot: { width: 5, height: 5, borderRadius: 3 },
  ev: { flexDirection: "row", alignItems: "center", gap: 10, backgroundColor: "#FFFFFF", borderRadius: 16, padding: 12 },
  evTag: { borderRadius: 999, paddingHorizontal: 9, paddingVertical: 3 },
});
