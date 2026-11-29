import React, { useMemo, useState } from "react";
import { Modal, Pressable, StyleSheet, View } from "react-native";
import { CalendarDays, ChevronLeft, ChevronRight } from "../lib/icons";
import { AppText } from "./ui";
import { COLORS } from "../theme/tokens";

const MONTHS = ["يناير", "فبراير", "مارس", "أبريل", "مايو", "يونيو", "يوليو", "أغسطس", "سبتمبر", "أكتوبر", "نوفمبر", "ديسمبر"];
// الأسبوع يبدأ بالأحد (من اليمين في الواجهة العربية)
const DAYS = ["أحد", "اثنين", "ثلاثاء", "أربعاء", "خميس", "جمعة", "سبت"];
const pad = (n: number) => String(n).padStart(2, "0");
const iso = (y: number, m: number, d: number) => `${y}-${pad(m + 1)}-${pad(d)}`;
const todayIso = () => new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Riyadh" }).format(new Date());
const nums = (s: string) => s.replace(/[٠-٩]/g, (c) => String("٠١٢٣٤٥٦٧٨٩".indexOf(c)));

export type DateFieldProps = {
  label: string;
  /** date: YYYY-MM-DD · month: YYYY-MM */
  value: string;
  onChange: (v: string) => void;
  mode?: "date" | "month";
  /** أقل/أكبر قيمة مسموحة بنفس صيغة value */
  min?: string;
  max?: string;
  placeholder?: string;
};

const parse = (v: string, mode: "date" | "month") => {
  const m = (mode === "date" ? /^(\d{4})-(\d{2})-(\d{2})$/ : /^(\d{4})-(\d{2})$/).exec(v);
  return m ? { y: Number(m[1]), m: Number(m[2]) - 1, d: m[3] ? Number(m[3]) : 1 } : null;
};

export function formatDateAr(v: string, mode: "date" | "month" = "date"): string {
  const p = parse(v, mode);
  if (!p) return "";
  return mode === "month" ? `${MONTHS[p.m]} ${p.y}` : `${p.d} ${MONTHS[p.m]} ${p.y}`;
}

/** حقل تاريخ بتقويم منبثق (JS فقط): يكتب القيمة بصيغة YYYY-MM-DD أو YYYY-MM. */
export function DateField({ label, value, onChange, mode = "date", min, max, placeholder }: DateFieldProps) {
  const [open, setOpen] = useState(false);
  const cur = parse(value, mode);
  const base = cur ?? parse(mode === "date" ? todayIso() : todayIso().slice(0, 7), mode)!;
  const [view, setView] = useState({ y: base.y, m: base.m });
  const openIt = () => { const b = parse(value, mode) ?? parse(mode === "date" ? todayIso() : todayIso().slice(0, 7), mode)!; setView({ y: b.y, m: b.m }); setOpen(true); };
  const ok = (s: string) => (!min || s >= min) && (!max || s <= max);
  const cells = useMemo(() => {
    const first = new Date(Date.UTC(view.y, view.m, 1)).getUTCDay();
    const n = new Date(Date.UTC(view.y, view.m + 1, 0)).getUTCDate();
    return [...Array(first).fill(0), ...Array.from({ length: n }, (_, i) => i + 1)];
  }, [view]);
  const shift = (d: number) => setView((v) => { const t = v.m + d; return { y: v.y + Math.floor(t / 12), m: ((t % 12) + 12) % 12 }; });
  const pick = (s: string) => { onChange(s); setOpen(false); };
  const shown = value ? formatDateAr(value, mode) : "";
  return (
    <View style={st.field}>
      <AppText variant="label" color={COLORS.foreground}>{label}</AppText>
      <Pressable accessibilityRole="button" accessibilityLabel={`${label}: ${shown || "اختر"}`} onPress={openIt} style={st.box}>
        <CalendarDays size={18} color="#0F5145" />
        <AppText weight="semibold" color={shown ? COLORS.foreground : "#8A9697"} style={st.boxText}>{shown || placeholder || "اختر التاريخ"}</AppText>
      </Pressable>
      <Modal visible={open} transparent animationType="fade" onRequestClose={() => setOpen(false)}>
        <Pressable style={st.backdrop} onPress={() => setOpen(false)} accessibilityLabel="إغلاق">
          <Pressable style={st.sheet} onPress={() => undefined}>
            <View style={st.head}>
              <Pressable accessibilityRole="button" accessibilityLabel="الشهر السابق" onPress={() => shift(mode === "month" ? -12 : -1)} style={st.nav}><ChevronRight size={20} color="#0F5145" /></Pressable>
              <AppText weight="extrabold" color="#0F2A25" style={st.title}>{mode === "month" ? String(view.y) : `${MONTHS[view.m]} ${view.y}`}</AppText>
              <Pressable accessibilityRole="button" accessibilityLabel="الشهر التالي" onPress={() => shift(mode === "month" ? 12 : 1)} style={st.nav}><ChevronLeft size={20} color="#0F5145" /></Pressable>
            </View>
            {mode === "date" ? (
              <>
                <View style={st.week}>{DAYS.map((d) => <AppText key={d} color="#6B7F79" style={st.dow}>{d}</AppText>)}</View>
                <View style={st.grid}>
                  {cells.map((d, i) => {
                    if (!d) return <View key={`e${i}`} style={st.cell} />;
                    const s = iso(view.y, view.m, d);
                    const on = s === value; const enabled = ok(s); const isToday = s === todayIso();
                    return (
                      <Pressable key={s} disabled={!enabled} accessibilityRole="button" accessibilityLabel={formatDateAr(s)} accessibilityState={{ selected: on, disabled: !enabled }} onPress={() => pick(s)} style={st.cell}>
                        <View style={[st.day, on && st.dayOn, !on && isToday && st.dayToday]}>
                          <AppText weight={on ? "bold" : "medium"} color={on ? "#FFFFFF" : enabled ? "#0F2A25" : "#C3CFCB"} style={st.dayText}>{nums(String(d))}</AppText>
                        </View>
                      </Pressable>
                    );
                  })}
                </View>
              </>
            ) : (
              <View style={st.months}>
                {MONTHS.map((n, i) => {
                  const s = `${view.y}-${pad(i + 1)}`; const on = s === value; const enabled = ok(s);
                  return (
                    <Pressable key={s} disabled={!enabled} accessibilityRole="button" accessibilityState={{ selected: on, disabled: !enabled }} onPress={() => pick(s)} style={[st.mCell, on && st.dayOn]}>
                      <AppText weight="bold" color={on ? "#FFFFFF" : enabled ? "#0F2A25" : "#C3CFCB"} style={st.dayText}>{n}</AppText>
                    </Pressable>
                  );
                })}
              </View>
            )}
            <View style={st.foot}>
              {mode === "date" && ok(todayIso()) ? <Pressable accessibilityRole="button" onPress={() => pick(todayIso())} style={st.link}><AppText weight="bold" color="#0F5145" style={st.dayText}>اليوم</AppText></Pressable> : <View />}
              <Pressable accessibilityRole="button" onPress={() => setOpen(false)} style={st.link}><AppText weight="bold" color="#6B7F79" style={st.dayText}>إغلاق</AppText></Pressable>
            </View>
          </Pressable>
        </Pressable>
      </Modal>
    </View>
  );
}

const st = StyleSheet.create({
  field: { gap: 6 },
  box: { flexDirection: "row", alignItems: "center", gap: 8, minHeight: 44, borderRadius: 14, borderWidth: 1, borderColor: COLORS.border, backgroundColor: COLORS.inputBg, paddingHorizontal: 12 },
  boxText: { flex: 1, textAlign: "right", fontSize: 14 },
  backdrop: { flex: 1, backgroundColor: "rgba(15,42,37,0.4)", justifyContent: "center", paddingHorizontal: 24 },
  sheet: { backgroundColor: "#FFFFFF", borderRadius: 22, padding: 14, gap: 8 },
  head: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  nav: { width: 44, height: 44, borderRadius: 14, alignItems: "center", justifyContent: "center", backgroundColor: "#EAF6F1" },
  title: { fontSize: 16 },
  week: { flexDirection: "row" },
  dow: { flex: 1, textAlign: "center", fontSize: 11 },
  grid: { flexDirection: "row", flexWrap: "wrap" },
  cell: { width: `${100 / 7}%`, height: 40, alignItems: "center", justifyContent: "center" },
  day: { width: 36, height: 36, borderRadius: 18, alignItems: "center", justifyContent: "center" },
  dayOn: { backgroundColor: "#0F5145" },
  dayToday: { borderWidth: 1.5, borderColor: "#0F5145" },
  dayText: { fontSize: 13 },
  months: { flexDirection: "row", flexWrap: "wrap", gap: 8, justifyContent: "center" },
  mCell: { width: "30%", minHeight: 44, borderRadius: 12, alignItems: "center", justifyContent: "center", backgroundColor: "#F3F9F6" },
  foot: { flexDirection: "row", justifyContent: "space-between" },
  link: { minHeight: 44, paddingHorizontal: 12, justifyContent: "center" },
});
