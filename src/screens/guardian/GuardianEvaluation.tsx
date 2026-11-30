import React, { useEffect, useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { Star } from "../../lib/icons";
import { AppText, Button, Notice, TextField } from "../../components/ui";
import { Chips, DataState, Panel, SubScreen } from "../../components/StudentKit";
import { fetchEvalChildren, fetchEvalTeachers, saveEval, type EvalTeacher } from "../../api/teacher";
import { errorText, useLoad } from "../../hooks/useLoad";
import { evalScore } from "../../lib/teacherData";
import { schoolDate } from "../../lib/studentData";
import { COLORS, SPACING } from "../../theme/tokens";

/** تقييم ولي الأمر لمعلمي ابنه الحاليين (ev_g_*) — نفس نموذج المنصة وخصوصيتها. */
/** تقييم ولي الأمر لمعلمي ابنه الحاليين (ev_g_*) — نفس نموذج المنصة وخصوصيتها. */
export const GuardianEvaluation: React.FC<{ onBack: () => void }> = ({ onBack }) => { const th = useTheme(); const COLORS = th.c; 
  const kids = useLoad(fetchEvalChildren, []);
  const [kid, setKid] = useState("");
  useEffect(() => { if (!kid && kids.data?.length) setKid(kids.data[0]!.id); }, [kids.data, kid]);
  const data = useLoad(() => (kid ? fetchEvalTeachers(kid) : Promise.resolve(null)), [kid]);
  const [open, setOpen] = useState<EvalTeacher | null>(null);
  const [ans, setAns] = useState<Record<string, number | "na">>({});
  const [comment, setComment] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ tone: "success" | "error"; text: string } | null>(null);
  const form = data.data?.form;

  async function save() {
    if (!open || !form) return;
    setBusy(true); setMsg(null);
    try { await saveEval(kid, open.teacher_id, ans, comment); setOpen(null); setMsg({ tone: "success", text: tt("gEval.1") }); data.reload(); }
    catch (e) { setMsg({ tone: "error", text: errorText(e) }); } finally { setBusy(false); }
  }

  if (open && form) {
    const sc = evalScore(form.items.map((i) => i.code), ans);
    return (
      <SubScreen title={tt("gEval.2", { name: open.name })} eyebrow={open.subjects} onBack={() => setOpen(null)}>
        <Notice tone="info">{tt("gEval.3")}</Notice>
        {form.items.map((it, n) => (
          <Panel key={it.code} style={styles.card}>
            <AppText variant="bodyStrong">{`${n + 1}. ${it.text}`}</AppText>
            {it.desc ? <AppText variant="micro" color={COLORS.mutedForeground}>{it.desc}</AppText> : null}
            <View style={styles.stars}>
              {[1, 2, 3, 4, 5].map((v) => {
                const on = typeof ans[it.code] === "number" && (ans[it.code] as number) >= v;
                return (
                  <Pressable key={v} accessibilityRole="button" accessibilityLabel={tt("gEval.4", { v })} accessibilityState={{ selected: ans[it.code] === v }} hitSlop={6} onPress={() => setAns((a) => ({ ...a, [it.code]: v }))}>
                    <Star size={30} color={COLORS.accent} fill={on ? COLORS.accent : "transparent"} />
                  </Pressable>
                );
              })}
            </View>
            {it.na ? (
              <Pressable accessibilityRole="button" accessibilityState={{ selected: ans[it.code] === "na" }} onPress={() => setAns((a) => ({ ...a, [it.code]: "na" }))}>
                <AppText variant="label" weight="bold" color={ans[it.code] === "na" ? COLORS.primary : COLORS.mutedForeground}>{tt("gEval.5")}</AppText>
              </Pressable>
            ) : null}
          </Panel>
        ))}
        <TextField label={tt("gEval.6")} value={comment} onChangeText={setComment} multiline />
        <AppText variant="caption">{tt("gEval.8", { answered: sc.answered, total: sc.total, v2: sc.avg != null ? tt("gEval.7", { avg: sc.avg }) : "" })}</AppText>
        {msg ? <Notice tone={msg.tone}>{msg.text}</Notice> : null}
        <Button title={tt("gEval.9")} loading={busy} disabled={!sc.answered} onPress={() => void save()} />
      </SubScreen>
    );
  }

  return (
    <SubScreen title={tt("gEval.10")} eyebrow={tt("gEval.11")} onBack={onBack} refreshing={data.loading} onRefresh={data.reload}>
      {msg ? <Notice tone={msg.tone}>{msg.text}</Notice> : null}
      <DataState loading={kids.loading} error={kids.error} empty={!kids.data?.length} emptyTitle={tt("gEval.12")} onRetry={kids.reload}>
        {(kids.data?.length ?? 0) > 1 ? <Chips label={tt("gEval.13")} value={kid} onChange={setKid} items={(kids.data ?? []).map((k) => ({ key: k.id, label: k.name }))} /> : null}
        <DataState loading={data.loading} error={data.error} empty={!data.data?.teachers.length} emptyTitle={tt("gEval.14")} onRetry={data.reload}>
          <View style={styles.list}>
            {(data.data?.teachers ?? []).map((t) => (
              <Panel key={t.teacher_id} style={styles.card}>
                <AppText variant="bodyStrong" weight="extrabold">{t.name}</AppText>
                <AppText variant="micro" color={COLORS.mutedForeground}>{t.subjects}</AppText>
                <AppText variant="caption">{t.rating ? tt("gEval.15", { v0: schoolDate(t.rating.updated_at.slice(0, 10)) }) : tt("gEval.16")}</AppText>
                <Button title={t.rating ? tt("gEval.17") : tt("gEval.18")} variant={t.rating ? "secondary" : "primary"} onPress={() => { setMsg(null); setOpen(t); setAns(t.rating?.answers ?? {}); setComment(t.rating?.comment ?? ""); }} />
              </Panel>
            ))}
          </View>
        </DataState>
      </DataState>
    </SubScreen>
  );
};

const styles = StyleSheet.create({
  list: { gap: SPACING.sm },
  card: { paddingVertical: SPACING.md, gap: SPACING.sm },
  stars: { flexDirection: "row", gap: SPACING.sm },
});

/* ---------- الدرجات والتقييم (موك أب 51) ---------- */
import Svg, { Circle } from "react-native-svg";
import { Award, BookOpen, Calculator, FlaskConical, Globe, Heart, MapPin, Pencil, Star as StarIcon, Trophy, TrendingUp } from "../../lib/icons";
import { fetchResults, type FamilyChild } from "../../api/student";
import { useAuth } from "../../hooks/useAuth";
import { SCard, SSection, SSubBar, SScreen, SBadge, SWell } from "../../components/student/SKit";
import { GKidChips } from "../../components/guardian/GKit";
import { G } from "../../theme/guardian";
import { useStudentQuery } from "../student/useStudentData";
import { t as tt } from "../../i18n";

import { useTheme, type Theme } from "../../theme/ThemeProvider";
import { dk } from "../../theme/dk";
type ResultRow = { id: string; student_id: string; subject_name: string; period_name: string | null; section_name: string | null; total: number; max_total: number; published_at: string | null };
type GradedRow = ResultRow & { total: number; max_total: number };

const mk_SUBJ_STYLE = (th: Theme): [RegExp, unknown, string][] => { return [
  [/رياضيات|حساب|جبر|هندسة/, Calculator, dk(th, "#2D5BD7", "fg")],
  [/عربية|لغتي|قراءة|نحو/, BookOpen, dk(th, "#1B7A5E", "fg")],
  [/علوم|فيزياء|كيمياء|أحياء/, FlaskConical, dk(th, "#1B9E8F", "fg")],
  [/إنجليزية|انجليزية|English/i, Globe, dk(th, "#7C5CD6", "fg")],
  [/إسلامية|قرآن|حديث|فقه|توحيد/, StarIcon, dk(th, "#C2610C", "fg")],
  [/اجتماعية|اجتماعيات|تاريخ|جغرافيا/, MapPin, dk(th, "#C93B33", "fg")],
]; };
export const subjectStyle = (name: string, i: number, th: Theme): [unknown, string] => {
  const hit = mk_SUBJ_STYLE(th).find(([re]) => re.test(name));
  if (hit) return [hit[1], hit[2]];
  const palette = ["#2D5BD7", "#1B7A5E", "#1B9E8F", "#7C5CD6", "#C2610C", "#C93B33"].map((c) => dk(th, c, "fg"));
  return [BookOpen, palette[i % palette.length]!];
};
const rating = (avg: number) => (avg >= 90 ? tt("gEval.19") : avg >= 80 ? tt("gEval.20") : avg >= 70 ? tt("gEval.21") : avg >= 60 ? tt("gEval.22") : tt("gEval.23"));

const Ring: React.FC<{ pct: number }> = ({ pct }) => { const th = useTheme(); const G = th.s; 
  const size = 116; const r = 46; const c = 2 * Math.PI * r;
  return (
    <View style={{ width: size, height: size, alignItems: "center", justifyContent: "center" }}>
      <Svg width={size} height={size}>
        <Circle cx={size / 2} cy={size / 2} r={r} stroke={dk(th, "#CFE8DD", "line")} strokeWidth={13} fill="none" />
        <Circle cx={size / 2} cy={size / 2} r={r} stroke={G.primary} strokeWidth={13} fill="none" strokeDasharray={`${(c * Math.min(100, Math.max(0, pct))) / 100} ${c}`} strokeLinecap="round" rotation={-90} origin={`${size / 2}, ${size / 2}`} />
      </Svg>
      <View style={{ position: "absolute", alignItems: "center" }}>
        <AppText weight="extrabold" color={G.primary} style={{ fontSize: 24, lineHeight: 30 }}>{`${Math.round(pct)}%`}</AppText>
        <AppText variant="micro" weight="semibold" color={G.primary}>{tt("gEval.24")}</AppText>
      </View>
    </View>
  );
};

export type PreviewEval = { icon: "quiz" | "heart"; title: string; date: string; badge: string; tone: "blue" | "mint" };

/** درجات الابن المنشورة (grade_results) بعرض موك أب «التقييم والدرجات». الترتيب والاتجاه وآخر التقييمات لا تُرسم إلا ببيانات حقيقية أو معاينة. */
/** درجات الابن المنشورة (grade_results) بعرض موك أب «التقييم والدرجات». الترتيب والاتجاه وآخر التقييمات لا تُرسم إلا ببيانات حقيقية أو معاينة. */
export const GuardianGrades: React.FC<{
  onBack: () => void;
  childName?: string;
  kids?: FamilyChild[];
  kid?: string;
  onKid?: (id: string) => void;
  rank?: string;
  trend?: string;
  heroNote?: string;
  previewEvals?: PreviewEval[];
  previewRows?: ResultRow[];
}> = ({ onBack, childName, kids, kid, onKid, rank, trend, heroNote, previewEvals, previewRows }) => { const th = useTheme(); const G = th.s; 
  const { active } = useAuth();
  const q = useStudentQuery((ctx, id) => fetchResults(active?.schoolId ?? "", id), []);
  const rows = ((previewRows ?? q.data ?? []) as ResultRow[]).filter((r): r is GradedRow => (r.max_total ?? 0) > 0 && r.total != null);
  const avg = rows.length ? rows.reduce((s, r) => s + (100 * r.total) / r.max_total, 0) / rows.length : 0;
  const period = rows[0]?.period_name ?? tt("gEval.25");
  return (
    <SScreen topInset>
      <SSubBar card title={tt("gEval.26")} subtitle={[childName, period].filter(Boolean).join(" · ")} onBack={onBack} />
      {kids && kids.length > 1 && kid != null && onKid ? <GKidChips label={tt("gEval.13")} value={kid} onChange={onKid} items={kids.map((k) => ({ key: k.student_id, label: k.student ?? "" }))} /> : null}
      <DataState loading={q.loading && !previewRows} error={q.error} missing={q.missing} empty={!rows.length} emptyTitle={tt("gEval.27")} onRetry={q.reload}>
        <View style={{ backgroundColor: dk(th, "#EAF6F1", "bg"), borderWidth: 1, borderColor: dk(th, "#D6ECE3", "line"), borderRadius: 28, paddingHorizontal: 20, paddingVertical: 24, overflow: "hidden", gap: 6 }}>
          <View pointerEvents="none" style={{ position: "absolute", top: -60, start: -50, width: 170, height: 170, borderRadius: 85, backgroundColor: dk(th, "#DDF0E8", "bg"), opacity: 0.7 }} />
          <View pointerEvents="none" style={{ position: "absolute", bottom: -70, end: 40, width: 150, height: 150, borderRadius: 75, backgroundColor: dk(th, "#DDF0E8", "bg"), opacity: 0.5 }} />
          <View style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
            <Ring pct={avg} />
            <View style={{ flex: 1, gap: 8 }}>
              <AppText weight="extrabold" color={G.ink} style={{ fontSize: 20, lineHeight: 28 }}>{tt("gEval.28", { v0: rating(avg) })}</AppText>
              <AppText variant="caption" color={G.text2}>{heroNote ?? tt("gEval.29")}</AppText>
              <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
                {trend ? <SBadge label={trend} icon={TrendingUp} tone="blue" /> : null}
                {rank ? <View style={{ flexDirection: "row", alignItems: "center", gap: 5 }}><Trophy size={15} color={G.primary} /><AppText variant="caption" weight="bold" color={G.primary}>{rank}</AppText></View> : null}
              </View>
            </View>
          </View>
        </View>
        <View style={{ marginTop: 10 }}><SSection title={tt("gEval.30")} /></View>
        <SCard style={{ borderRadius: 28, padding: 0, overflow: "hidden" }}>
          {rows.map((r, i) => {
            const [Icon, color] = subjectStyle(r.subject_name, i, th) as [React.ComponentType<{ size?: number; color?: string }>, string];
            const pct = Math.min(100, (100 * r.total) / r.max_total);
            return (
              <View key={r.id} style={{ flexDirection: "row", alignItems: "center", gap: 12, paddingHorizontal: 16, paddingVertical: 12, borderTopWidth: i ? 1 : 0, borderTopColor: G.border }}>
                <View style={{ width: 52, height: 52, borderRadius: 16, backgroundColor: `${color}1A`, alignItems: "center", justifyContent: "center" }}><Icon size={24} color={color} /></View>
                <View style={{ flex: 1, gap: 5 }}>
                  <AppText weight="extrabold" color={G.ink} style={{ fontSize: 16, lineHeight: 24 }}>{r.subject_name}</AppText>
                  {r.section_name ? <AppText variant="caption" color={G.text2}>{r.section_name}</AppText> : null}
                  <View style={{ height: 6, borderRadius: 3, backgroundColor: dk(th, "#E2EEE9", "bg"), overflow: "hidden" }}>
                    <View style={{ height: 6, borderRadius: 3, backgroundColor: color, width: `${pct}%` }} />
                  </View>
                </View>
                <View style={{ gap: 2 }}>
                  <AppText weight="extrabold" style={{ fontSize: 17, lineHeight: 24, color }}>{`${r.total}`}<AppText variant="caption" weight="bold" color={G.text2}>{`/${r.max_total}`}</AppText></AppText>
                </View>
              </View>
            );
          })}
        </SCard>
        {previewEvals?.length ? <>
          <SSection title={tt("gEval.31")} />
          <SCard style={{ borderRadius: 28, padding: 0, overflow: "hidden" }}>
            {previewEvals.map((e, i) => (
              <View key={e.title} style={{ flexDirection: "row", alignItems: "center", gap: 12, padding: 16, borderTopWidth: i ? 1 : 0, borderTopColor: G.border }}>
                <SWell icon={e.icon === "quiz" ? Pencil : Heart} tone={e.tone === "blue" ? "blue" : "mint"} size={52} />
                <View style={{ flex: 1 }}>
                  <AppText weight="extrabold" color={G.ink} style={{ fontSize: 16, lineHeight: 24 }}>{e.title}</AppText>
                  <AppText variant="caption" color={G.text2}>{e.date}</AppText>
                </View>
                <SBadge label={e.badge} tone={e.tone === "blue" ? "blue" : "mint"} />
              </View>
            ))}
          </SCard>
        </> : null}
      </DataState>
    </SScreen>
  );
};
