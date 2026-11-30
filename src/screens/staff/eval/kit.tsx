import React from "react";
import { Pressable, Share, StyleSheet, View } from "react-native";
import { useExport } from "../../../components/staff/useExport";
import Svg, { Circle, Polyline } from "react-native-svg";
import { Star } from "../../../lib/icons";
import { SCard } from "../../../components/student/SKit";
import { AppText } from "../../../components/ui";
import { useTheme, useThemedStyles, type Theme } from "../../../theme/ThemeProvider";
import { dk } from "../../../theme/dk";
import type { FormItem } from "../../../api/staff-eval";

import { tr } from "../../../i18n/tr";
import { lazy } from "../../../i18n/lazyobj";
/** عزل الأرقام والتواريخ داخل نص عربي. */
export const ltr = (s: string | number | null | undefined) => `\u2066${s ?? ""}\u2069`;
export const fmt = (n: unknown) => (n == null ? "—" : Number(n).toFixed(2));
/** الدرجة من 5 إلى نسبة مئوية. */
export const pctOf5 = (avg: number | null | undefined) => (avg == null ? null : Math.round(Number(avg) * 20));
export const thisMonth = () => new Date(Date.now() + 3 * 3600e3).toISOString().slice(0, 7);
export const todayRiyadh = () => new Date(Date.now() + 3 * 3600e3).toISOString().slice(0, 10);
const tone = (p: number | null, th: Theme) => (p == null ? th.s.muted : p >= 80 ? dk(th, "#16A34A", "fg") : p >= 60 ? th.s.primary : th.s.amber);

export const STAR_LABELS = lazy(() => ([tr("wp5.eval-kit.1"), tr("wp5.eval-kit.2"), tr("wp5.eval-kit.3"), tr("wp5.eval-kit.4"), tr("wp5.eval-kit.5")]));

/** مجموع موزون للبنود المجابة 1-5 (يطابق public._ev_score). */
export function scoreOf(items: FormItem[], answers: Record<string, number | "na">) {
  let sw = 0, s = 0, answered = 0;
  for (const i of items) { const a = answers[i.code]; if (typeof a === "number" && a >= 1 && a <= 5) { const w = i.weight ?? 1; s += a * w; sw += w; answered++; } }
  return { answered, total: items.length, avg: sw ? Math.round((s / sw) * 100) / 100 : null };
}

/** منتقي نجوم 1-5 مع خيار «غير منطبق» اختياري. */
export const StarPicker: React.FC<{ value: number | "na" | undefined; onChange: (v: number | "na" | undefined) => void; label: string; naLabel?: string | undefined; disabled?: boolean }> = ({ value, onChange, label, naLabel, disabled }) => { const th = useTheme(); const st = useThemedStyles(mk_st); 
  const cur = typeof value === "number" ? value : 0;
  return (
    <View style={{ gap: 6 }}>
      <View style={st.stars} accessibilityRole="radiogroup" accessibilityLabel={label}>
        {[1, 2, 3, 4, 5].map((s) => (
          <Pressable key={s} disabled={disabled} accessibilityRole="radio" accessibilityState={{ checked: cur === s }} accessibilityLabel={`${s} — ${STAR_LABELS[s - 1]}`} onPress={() => onChange(s)} style={st.star} hitSlop={4}>
            <Star size={28} color={s <= cur ? dk(th, "#F59E0B", "fg") : dk(th, "#CBD5E1", "fg")} fill={s <= cur ? dk(th, "#F59E0B", "fg") : "transparent"} />
          </Pressable>
        ))}
        <AppText color={th.s.text2} style={{ fontSize: 12.5, marginStart: 6 }}>{cur ? STAR_LABELS[cur - 1] : value === "na" ? (naLabel ?? tr("wp5.eval-kit.6")) : tr("wp5.eval-kit.7")}</AppText>
      </View>
      {naLabel ? (
        <Pressable disabled={disabled} accessibilityRole="button" accessibilityState={{ selected: value === "na" }} onPress={() => onChange(value === "na" ? undefined : "na")} style={[st.na, value === "na" && st.naOn]}>
          <AppText weight={value === "na" ? "bold" : "medium"} color={value === "na" ? th.s.primary : th.s.text2} style={{ fontSize: 12 }}>{naLabel}</AppText>
        </Pressable>
      ) : null}
    </View>
  );
};

/** حلقة نسبة مئوية؛ null = حلقة فارغة مع «—». */
export const ScoreRing: React.FC<{ pct: number | null; label: string; sub?: string | undefined }> = ({ pct, label, sub }) => { const th = useTheme(); const st = useThemedStyles(mk_st); 
  const r = 34, c = 2 * Math.PI * r, v = pct == null ? 0 : Math.max(0, Math.min(100, pct));
  const col = tone(pct, th);
  return (
    <SCard>
      <View style={st.ringRow}>
        <Svg width={72} height={72} viewBox="0 0 80 80" style={{ transform: [{ rotate: "-90deg" }] }}>
          <Circle cx={40} cy={40} r={r} stroke={dk(th, "#E2E8F0", "fg")} strokeWidth={8} fill="none" />
          <Circle cx={40} cy={40} r={r} stroke={col} strokeWidth={8} strokeLinecap="round" fill="none" strokeDasharray={`${c}`} strokeDashoffset={c - (v / 100) * c} />
        </Svg>
        <View style={{ flex: 1 }}>
          <AppText color={th.s.text2} style={st.cap}>{label}</AppText>
          <AppText weight="extrabold" color={col} style={{ fontSize: 24, lineHeight: 32 }}>{pct == null ? "—" : `${ltr(pct)}٪`}</AppText>
          {sub ? <AppText color={th.s.text2} style={st.cap}>{sub}</AppText> : null}
        </View>
      </View>
    </SCard>
  );
};

/** أشرطة أفقية لدرجات البنود/المحاور من 5. */
export const ItemBars: React.FC<{ title: string; items: { label: string; value: number | null; note?: string | undefined }[] }> = ({ title, items }) => { const th = useTheme(); const st = useThemedStyles(mk_st); return (
  <SCard>
    <AppText weight="extrabold" color={th.s.ink} style={{ fontSize: 14.5, lineHeight: 22, marginBottom: 8 }}>{title}</AppText>
    <View style={{ gap: 10 }}>
      {items.map((i, k) => {
        const p = pctOf5(i.value);
        return (
          <View key={`${i.label}${k}`} style={{ gap: 4 }}>
            <AppText color={th.s.ink} style={st.cap}>{i.label}</AppText>
            <AppText weight="bold" color={th.s.text2} style={st.cap}>{i.value == null ? "—" : `${ltr(fmt(i.value))} / 5 · ${ltr(p)}٪`}{i.note ? ` ${i.note}` : ""}</AppText>
            <View style={st.track}><View style={[st.fill, { width: `${p ?? 0}%`, backgroundColor: tone(p, th) }]} /></View>
          </View>
        );
      })}
    </View>
  </SCard>
); };

/** نسبة عبر الزمن (زيارات حسب التاريخ، تقييم شهري حسب الشهر). */
export const TrendChart: React.FC<{ title: string; points: { label: string; pct: number | null }[]; empty: string }> = ({ title, points, empty }) => { const th = useTheme(); const st = useThemedStyles(mk_st); 
  const data = points.filter((p) => p.pct != null) as { label: string; pct: number }[];
  const W = 300, H = 110;
  const xs = (i: number) => (data.length < 2 ? W / 2 : 10 + (i * (W - 20)) / (data.length - 1));
  const ys = (v: number) => H - 8 - (v / 100) * (H - 16);
  return (
    <SCard>
      <AppText weight="extrabold" color={th.s.ink} style={{ fontSize: 14.5, lineHeight: 22, marginBottom: 8 }}>{title}</AppText>
      {!data.length ? <AppText color={th.s.text2} align="center" style={{ fontSize: 12.5, paddingVertical: 24 }}>{empty}</AppText> : (
        <View>
          <Svg width="100%" height={H} viewBox={`0 0 ${W} ${H}`}>
            <Polyline points={data.map((d, i) => `${xs(i)},${ys(d.pct)}`).join(" ")} fill="none" stroke={th.s.primary} strokeWidth={2.5} />
            {data.map((d, i) => <Circle key={i} cx={xs(i)} cy={ys(d.pct)} r={4} fill={th.s.primary} />)}
          </Svg>
          <View style={st.trendLabels}>{data.map((d, i) => <AppText key={i} color={th.s.text2} style={{ fontSize: 10.5 }}>{ltr(d.label)} {ltr(d.pct)}٪</AppText>)}</View>
        </View>
      )}
    </SCard>
  );
};

/** بطاقة مؤشر: رقم كبير وعنوان وتلميح. */
export const Kpi: React.FC<{ label: string; value: React.ReactNode; hint?: string | undefined }> = ({ label, value, hint }) => { const th = useTheme(); const st = useThemedStyles(mk_st); return (
  <View style={st.kpi}>
    <AppText color={th.s.text2} style={st.cap}>{label}</AppText>
    <AppText weight="extrabold" color={th.s.ink} style={{ fontSize: 22, lineHeight: 30 }}>{value}</AppText>
    {hint ? <AppText color={th.s.text2} style={{ fontSize: 11, lineHeight: 16 }}>{hint}</AppText> : null}
  </View>
); };
export const KpiGrid: React.FC<{ children: React.ReactNode }> = ({ children }) => { const st = useThemedStyles(mk_st); return (<View style={st.kpiGrid}>{children}</View>); };

type ExportFn = (title: string, head: string[], rows: (string | number | null | undefined)[][]) => Promise<void>;
let exportHandler: ExportFn | null = null;
/** يُركَّب مرة واحدة في جذر الشاشة: يسجّل معالج التصدير ويعرض ورقة اختيار الصيغة (Excel / PDF / CSV). */
export const ExportHost: React.FC = () => {
  const { exportTable, node } = useExport();
  React.useEffect(() => { exportHandler = exportTable; return () => { if (exportHandler === exportTable) exportHandler = null; }; });
  return <>{node}</>;
};

/** تصدير جدول (Excel / PDF / CSV) عبر useExport؛ الفلاتر تُضاف سطرًا أسفل الجدول (الترويسة أولًا). */
export async function shareTable(title: string, filters: string[], headers: string[], rows: (string | number | null | undefined)[][]) {
  const fl = filters.filter(Boolean);
  const body = fl.length ? [...rows, [], [fl.join(" · ")]] : rows;
  if (exportHandler) { await exportHandler(title, headers, body as never); return; }
  const text = rows.map((r) => r.map((c) => (c == null ? "" : String(c))).join(" | ")).join("\n");
  await Share.share({ title, message: `${title}\n${fl.join(" · ")}\n\n${headers.join(" | ")}\n${text}` });
}

const mk_st = (th: Theme) => StyleSheet.create({
  stars: { flexDirection: "row", alignItems: "center", gap: 2 },
  star: { padding: 2 },
  na: { alignSelf: "flex-start", paddingHorizontal: 12, paddingVertical: 6, borderRadius: 999, backgroundColor: th.s.well },
  naOn: { backgroundColor: dk(th, "#E6F3EE", "bg") },
  ringRow: { flexDirection: "row", alignItems: "center", gap: 14 },
  cap: { fontSize: 12, lineHeight: 18 },
  track: { height: 9, borderRadius: 6, backgroundColor: dk(th, "#E2E8F0", "bg"), overflow: "hidden" },
  fill: { height: "100%", borderRadius: 6 },
  trendLabels: { flexDirection: "row", flexWrap: "wrap", gap: 10, marginTop: 4 },
  kpiGrid: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  kpi: { width: "48%", flexGrow: 1, backgroundColor: th.s.surface, borderRadius: 16, padding: 12, gap: 2, borderWidth: 1, borderColor: dk(th, "#D6ECE3", "line") },
});
