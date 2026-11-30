import React, { useMemo, useState } from "react";
import { Modal, Pressable, StyleSheet, View } from "react-native";
import { CalendarDays } from "../lib/icons";
import { AppText } from "./ui";
import { useTheme, type Theme } from "../theme/ThemeProvider";
import { t as tg, useT } from "../i18n";
import { ChevronNext, ChevronPrev, useStartAlign } from "../i18n/rtl";
const P = (t: Theme, l: string, d: string) => (t.isDark ? d : l);


const monthName = (i: number) => tg(`month.${i + 1}`);
// الأسبوع يبدأ بالأحد (من اليمين في الواجهة العربية)
const dayName = (i: number) => tg(`dow.${i}`);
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
  return mode === "month" ? `${monthName(p.m)} ${p.y}` : `${p.d} ${monthName(p.m)} ${p.y}`;
}

/** حقل تاريخ بتقويم منبثق (JS فقط): يكتب القيمة بصيغة YYYY-MM-DD أو YYYY-MM. */
export function DateField({ label, value, onChange, mode = "date", min, max, placeholder }: DateFieldProps) {
  const th = useTheme(); const st = use_st(th); const tr = useT(); const align = useStartAlign();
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
      <AppText variant="label" color={th.c.foreground}>{label}</AppText>
      <Pressable accessibilityRole="button" accessibilityLabel={`${label}: ${shown || tr("common.choose")}`} onPress={openIt} style={st.box}>
        <CalendarDays size={18} color={th.x.link} />
        <AppText weight="semibold" color={shown ? th.c.foreground : P(th, "#8A9697", th.x.subtitle)} style={[st.boxText, { textAlign: align }]}>{shown || placeholder || tr("date.choose")}</AppText>
      </Pressable>
      <Modal visible={open} transparent animationType="fade" onRequestClose={() => setOpen(false)}>
        <Pressable style={st.backdrop} onPress={() => setOpen(false)} accessibilityLabel={tr("common.close")}>
          <Pressable style={st.sheet} onPress={() => undefined}>
            <View style={st.head}>
              <Pressable accessibilityRole="button" accessibilityLabel={tr("date.prev")} onPress={() => shift(mode === "month" ? -12 : -1)} style={st.nav}><ChevronPrev size={20} color={th.x.link} /></Pressable>
              <AppText weight="extrabold" color={th.x.title} style={st.title}>{mode === "month" ? String(view.y) : `${monthName(view.m)} ${view.y}`}</AppText>
              <Pressable accessibilityRole="button" accessibilityLabel={tr("date.next")} onPress={() => shift(mode === "month" ? 12 : 1)} style={st.nav}><ChevronNext size={20} color={th.x.link} /></Pressable>
            </View>
            {mode === "date" ? (
              <>
                <View style={st.week}>{[0, 1, 2, 3, 4, 5, 6].map((d) => <AppText key={d} color={th.x.subtitle} style={st.dow}>{dayName(d)}</AppText>)}</View>
                <View style={st.grid}>
                  {cells.map((d, i) => {
                    if (!d) return <View key={`e${i}`} style={st.cell} />;
                    const s = iso(view.y, view.m, d);
                    const on = s === value; const enabled = ok(s); const isToday = s === todayIso();
                    return (
                      <Pressable key={s} disabled={!enabled} accessibilityRole="button" accessibilityLabel={formatDateAr(s)} accessibilityState={{ selected: on, disabled: !enabled }} onPress={() => pick(s)} style={st.cell}>
                        <View style={[st.day, on && st.dayOn, !on && isToday && st.dayToday]}>
                          <AppText weight={on ? "bold" : "medium"} color={on ? "#FFFFFF" : enabled ? th.x.title : P(th, "#C3CFCB", th.s.border)} style={st.dayText}>{nums(String(d))}</AppText>
                        </View>
                      </Pressable>
                    );
                  })}
                </View>
              </>
            ) : (
              <View style={st.months}>
                {Array.from({ length: 12 }, (_, i) => { const n = monthName(i);
                  const s = `${view.y}-${pad(i + 1)}`; const on = s === value; const enabled = ok(s);
                  return (
                    <Pressable key={s} disabled={!enabled} accessibilityRole="button" accessibilityState={{ selected: on, disabled: !enabled }} onPress={() => pick(s)} style={[st.mCell, on && st.dayOn]}>
                      <AppText weight="bold" color={on ? "#FFFFFF" : enabled ? th.x.title : P(th, "#C3CFCB", th.s.border)} style={st.dayText}>{n}</AppText>
                    </Pressable>
                  );
                })}
              </View>
            )}
            <View style={st.foot}>
              {mode === "date" && ok(todayIso()) ? <Pressable accessibilityRole="button" onPress={() => pick(todayIso())} style={st.link}><AppText weight="bold" color={th.x.link} style={st.dayText}>{tr("common.today")}</AppText></Pressable> : <View />}
              <Pressable accessibilityRole="button" onPress={() => setOpen(false)} style={st.link}><AppText weight="bold" color={th.x.subtitle} style={st.dayText}>{tr("common.close")}</AppText></Pressable>
            </View>
          </Pressable>
        </Pressable>
      </Modal>
    </View>
  );
}

const mk_st = (t: Theme) => StyleSheet.create({
  field: { gap: 6 },
  box: { flexDirection: "row", alignItems: "center", gap: 8, minHeight: 44, borderRadius: 14, borderWidth: 1, borderColor: t.c.border, backgroundColor: t.c.inputBg, paddingHorizontal: 12 },
  boxText: { flex: 1, fontSize: 14 },
  backdrop: { flex: 1, backgroundColor: "rgba(15,42,37,0.4)", justifyContent: "center", paddingHorizontal: 24 },
  sheet: { backgroundColor: t.s.surface, borderRadius: 22, padding: 14, gap: 8 },
  head: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  nav: { width: 44, height: 44, borderRadius: 14, alignItems: "center", justifyContent: "center", backgroundColor: P(t, "#EAF6F1", t.s.mint) },
  title: { fontSize: 16 },
  week: { flexDirection: "row" },
  dow: { flex: 1, textAlign: "center", fontSize: 11 },
  grid: { flexDirection: "row", flexWrap: "wrap" },
  cell: { width: `${100 / 7}%`, height: 40, alignItems: "center", justifyContent: "center" },
  day: { width: 36, height: 36, borderRadius: 18, alignItems: "center", justifyContent: "center" },
  dayOn: { backgroundColor: t.s.primary },
  dayToday: { borderWidth: 1.5, borderColor: t.x.link },
  dayText: { fontSize: 13 },
  months: { flexDirection: "row", flexWrap: "wrap", gap: 8, justifyContent: "center" },
  mCell: { width: "30%", minHeight: 44, borderRadius: 12, alignItems: "center", justifyContent: "center", backgroundColor: P(t, "#F3F9F6", t.s.well) },
  foot: { flexDirection: "row", justifyContent: "space-between" },
  link: { minHeight: 44, paddingHorizontal: 12, justifyContent: "center" },
});
const use_st = (t: Theme) => React.useMemo(() => mk_st(t), [t]);
