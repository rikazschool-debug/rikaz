import React, { useMemo, useState } from "react";
import { ChevronNext, ChevronPrev, useDirIcons } from "../../../i18n/rtl";
import { useTheme, type Theme } from "../../../theme/ThemeProvider";
import { dk } from "../../../theme/dk";
import { Modal, Pressable, StyleSheet, View } from "react-native";
import { CalendarDays } from "../../../lib/icons";
import { AppText } from "../../../components/ui";
import { t as tr } from "../../../i18n";

/** منتقي تاريخ المستندات (هوية/جواز/رخصة): ميلادي أو هجري (أم القرى عبر Intl). القيمة تُكتب YYYY-MM-DD بالتقويم المختار كما في الويب (doc-date-picker.tsx). */
export type Cal = "gregorian" | "hijri";
const HM = () => [tr("wp9.1"), tr("wp9.2"), tr("wp9.3"), tr("wp9.4"), tr("wp9.5"), tr("wp9.6"), tr("wp9.7"), tr("wp9.8"), tr("wp9.9"), tr("wp9.10"), tr("wp9.11"), tr("wp9.12")];
const GM = () => [tr("wp9.13"), tr("wp9.14"), tr("wp9.15"), tr("wp9.16"), tr("wp9.17"), tr("wp9.18"), tr("wp9.19"), tr("wp9.20"), tr("wp9.21"), tr("wp9.22"), tr("wp9.23"), tr("wp9.24")];
const WD = () => [tr("wp9.25"), tr("wp9.26"), tr("wp9.27"), tr("wp9.28"), tr("wp9.29"), tr("wp9.30"), tr("wp9.31")];
const DAY = 86400000;
const pad = (n: number) => String(n).padStart(2, "0");
const iso = (y: number, m: number, d: number) => `${y}-${pad(m)}-${pad(d)}`;

let hfmt: Intl.DateTimeFormat | null = null;
/** Hijri (Umm al-Qura) parts of a UTC date; null when the runtime has no such calendar. */
export function toHijri(t: number): { y: number; m: number; d: number } {
  hfmt ??= new Intl.DateTimeFormat("en-US-u-ca-islamic-umalqura-nu-latn", { year: "numeric", month: "numeric", day: "numeric", timeZone: "UTC" });
  const p = Object.fromEntries(hfmt.formatToParts(new Date(t)).map((x) => [x.type, x.value]));
  return { y: parseInt(p["year"] ?? "0", 10), m: parseInt(p["month"] ?? "0", 10), d: parseInt(p["day"] ?? "0", 10) };
}
export function hijriMonthStart(y: number, m: number): number {
  let t = Date.UTC(622, 6, 16) + Math.round((y - 1) * 354.367 + (m - 1) * 29.53) * DAY;
  for (let i = 0; i < 60; i++) {
    const h = toHijri(t);
    const diff = (y - h.y) * 12 + (m - h.m);
    if (diff === 0) return t - (h.d - 1) * DAY;
    t += Math.sign(diff) * Math.max(1, Math.abs(diff) * 29 - 1) * DAY;
  }
  return t;
}
const today = (cal: Cal) => {
  const n = new Date(); const t = Date.UTC(n.getFullYear(), n.getMonth(), n.getDate());
  if (cal === "hijri") return toHijri(t);
  const d = new Date(t); return { y: d.getUTCFullYear(), m: d.getUTCMonth() + 1, d: d.getUTCDate() };
};
const parse = (v: string) => { const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(v); return m ? { y: +m[1]!, m: +m[2]!, d: +m[3]! } : null; };

/** زر تقويم بجانب حقل النص؛ onPick(v, cal) يعيد التاريخ بالتقويم المختار. */
export const DocDateButton: React.FC<{ label: string; value: string; cal: string; disabled?: boolean; onPick: (v: string, cal: Cal) => void }> = ({ label, value, cal, disabled, onPick }) => {
  const th = useTheme(); const st = use_st(th); const { ChevronForward: CF, ChevronBack: CB } = useDirIcons();
  const [open, setOpen] = useState(false);
  const cur = parse(value);
  const curCal: Cal | null = cur ? ((cal as Cal) || (cur.y >= 1300 && cur.y <= 1600 ? "hijri" : "gregorian")) : null;
  const [mode, setMode] = useState<Cal>("gregorian");
  const [view, setView] = useState<{ y: number; m: number }>({ y: 2026, m: 1 });
  const openIt = () => {
    const c: Cal = curCal ?? ((cal as Cal) || "gregorian");
    setMode(c);
    setView(cur && curCal === c ? { y: cur.y, m: cur.m } : (({ y, m }) => ({ y, m }))(today(c)));
    setOpen(true);
  };
  const switchMode = (c: Cal) => { if (c === mode) return; setMode(c); const t = today(c); setView({ y: t.y, m: t.m }); };
  const cells = useMemo(() => {
    let start: number, len: number;
    if (mode === "hijri") { start = hijriMonthStart(view.y, view.m); len = Math.round((hijriMonthStart(view.m === 12 ? view.y + 1 : view.y, view.m === 12 ? 1 : view.m + 1) - start) / DAY); }
    else { start = Date.UTC(view.y, view.m - 1, 1); len = new Date(Date.UTC(view.y, view.m, 0)).getUTCDate(); }
    return { lead: new Date(start).getUTCDay(), len, start };
  }, [mode, view]);
  const step = (n: number) => setView((v) => { const k = v.y * 12 + (v.m - 1) + n; return { y: Math.floor(k / 12), m: (k % 12) + 1 }; });
  const months = mode === "hijri" ? HM() : GM();
  const td = today(mode);
  const sel = cur && curCal === mode ? value : "";
  return (
    <>
      <Pressable disabled={disabled} accessibilityRole="button" accessibilityLabel={tr("wp9.32", { p0: label })} onPress={openIt} style={[st.btn, disabled && { opacity: 0.5 }]}>
        <CalendarDays size={18} color={dk(th, "#0F5145", "fg")} />
        <AppText weight="semibold" color={dk(th, "#0F5145", "fg")} style={st.btnText}>{tr("wp9.1093")}</AppText>
      </Pressable>
      <Modal visible={open} transparent animationType="fade" onRequestClose={() => setOpen(false)}>
        <Pressable style={st.backdrop} onPress={() => setOpen(false)} accessibilityLabel={tr("wp9.33")}>
          <Pressable style={st.sheet} onPress={() => undefined}>
            <View style={st.seg}>
              {(["gregorian", "hijri"] as const).map((c) => (
                <Pressable key={c} accessibilityRole="radio" accessibilityState={{ selected: mode === c }} onPress={() => switchMode(c)} style={[st.segBtn, mode === c && st.segOn]}>
                  <AppText weight={mode === c ? "bold" : "medium"} color={mode === c ? dk(th, "#0F5145", "fg") : dk(th, "#6B7F79", "fg")} style={st.small}>{c === "hijri" ? tr("wp9.34") : tr("wp9.35")}</AppText>
                </Pressable>
              ))}
            </View>
            <View style={st.head}>
              <Pressable accessibilityRole="button" accessibilityLabel={tr("wp9.36")} onPress={() => step(-12)} style={st.nav}><ChevronPrev size={20} color={dk(th, "#0F5145", "fg")} /><CB size={20} color={dk(th, "#0F5145", "fg")} style={{ marginStart: -12 }} /></Pressable>
              <Pressable accessibilityRole="button" accessibilityLabel={tr("wp9.37")} onPress={() => step(-1)} style={st.nav}><ChevronPrev size={20} color={dk(th, "#0F5145", "fg")} /></Pressable>
              <AppText weight="extrabold" color={dk(th, "#0F2A25", "fg")} style={st.title}>{months[view.m - 1]} {view.y}</AppText>
              <Pressable accessibilityRole="button" accessibilityLabel={tr("wp9.38")} onPress={() => step(1)} style={st.nav}><ChevronNext size={20} color={dk(th, "#0F5145", "fg")} /></Pressable>
              <Pressable accessibilityRole="button" accessibilityLabel={tr("wp9.39")} onPress={() => step(12)} style={st.nav}><ChevronNext size={20} color={dk(th, "#0F5145", "fg")} /><CF size={20} color={dk(th, "#0F5145", "fg")} style={{ marginStart: -12 }} /></Pressable>
            </View>
            <View style={st.week}>{WD().map((w) => <AppText key={w} color={dk(th, "#6B7F79", "fg")} style={st.dow}>{w}</AppText>)}</View>
            <View style={st.grid}>
              {Array.from({ length: cells.lead }, (_, i) => <View key={`e${i}`} style={st.cell} />)}
              {Array.from({ length: cells.len }, (_, i) => {
                const d = i + 1; const v = iso(view.y, view.m, d);
                const on = sel === v; const isToday = td.y === view.y && td.m === view.m && td.d === d;
                const g = mode === "hijri" ? new Date(cells.start + i * DAY) : null;
                return (
                  <Pressable key={d} accessibilityRole="button" accessibilityLabel={g ? tr("wp9.40", { p0: d, p1: HM()[view.m - 1], p2: view.y, p3: g.getUTCDate(), p4: GM()[g.getUTCMonth()], p5: g.getUTCFullYear() }) : `${d} ${GM()[view.m - 1]} ${view.y}`} accessibilityState={{ selected: on }} onPress={() => { onPick(v, mode); setOpen(false); }} style={st.cell}>
                    <View style={[st.day, on && st.dayOn, !on && isToday && st.dayToday]}>
                      <AppText weight={on ? "bold" : "medium"} color={on ? dk(th, "#FFFFFF", "fg") : dk(th, "#0F2A25", "fg")} style={st.small}>{String(d)}</AppText>
                    </View>
                  </Pressable>
                );
              })}
            </View>
            <AppText color={dk(th, "#6B7F79", "fg")} style={st.note}>{mode === "hijri" ? tr("wp9.41") : tr("wp9.42")}</AppText>
            <Pressable accessibilityRole="button" onPress={() => setOpen(false)} style={st.close}><AppText weight="bold" color={dk(th, "#6B7F79", "fg")} style={st.small}>{tr("wp9.33")}</AppText></Pressable>
          </Pressable>
        </Pressable>
      </Modal>
    </>
  );
};

const mk_st = (th: Theme) => StyleSheet.create({
  btn: { flexDirection: "row", alignItems: "center", gap: 8, minHeight: 44, borderRadius: 14, borderWidth: 1, borderColor: th.c.border, backgroundColor: dk(th, "#EAF6F1", "bg"), paddingHorizontal: 12 },
  btnText: { flex: 1, fontSize: 13 },
  backdrop: { flex: 1, backgroundColor: "rgba(15,42,37,0.4)", justifyContent: "center", paddingHorizontal: 16 },
  sheet: { backgroundColor: dk(th, "#FFFFFF", "bg"), borderRadius: 22, padding: 12, gap: 8 },
  seg: { flexDirection: "row", backgroundColor: dk(th, "#EAF6F1", "bg"), borderRadius: 12, padding: 3 },
  segBtn: { flex: 1, minHeight: 40, borderRadius: 10, alignItems: "center", justifyContent: "center" },
  segOn: { backgroundColor: dk(th, "#FFFFFF", "bg") },
  head: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  nav: { minWidth: 40, height: 40, borderRadius: 12, alignItems: "center", justifyContent: "center", backgroundColor: dk(th, "#EAF6F1", "bg"), flexDirection: "row" },
  title: { fontSize: 14, flex: 1, textAlign: "center" },
  week: { flexDirection: "row" },
  dow: { flex: 1, textAlign: "center", fontSize: 10 },
  grid: { flexDirection: "row", flexWrap: "wrap" },
  cell: { width: `${100 / 7}%`, height: 40, alignItems: "center", justifyContent: "center" },
  day: { width: 36, height: 36, borderRadius: 18, alignItems: "center", justifyContent: "center" },
  dayOn: { backgroundColor: dk(th, "#0F5145", "bg") },
  dayToday: { borderWidth: 1.5, borderColor: dk(th, "#0F5145", "line") },
  small: { fontSize: 13 },
  note: { fontSize: 11 },
  close: { minHeight: 44, justifyContent: "center", alignItems: "center" },
});
const use_st = (th: Theme) => useMemo(() => mk_st(th), [th]);
