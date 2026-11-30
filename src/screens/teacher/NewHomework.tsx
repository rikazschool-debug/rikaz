import React, { useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { CalendarDays, Check, ChevronDown, Star } from "../../lib/icons";
import { AppText, Notice } from "../../components/ui";
import { Button, TextField, Chips, DataState, Panel, SubScreen, TC as COLORS } from "../../components/teacher/TInner";
import { fetchHomeworkForEdit } from "../../api/homework";
import { createHomework, fetchMyCourses, fetchRoster, type MyCourse } from "../../api/teacher";
import { useAuth } from "../../hooks/useAuth";
import { errorText, useLoad } from "../../hooks/useLoad";
import { DAY_NAMES, riyadhToday } from "../../lib/studentData";
import { criteriaTotal, hwFormError, hwFormFromRow, hwPayload, nextDays, riyadhIso, usedCriteria, type HwForm } from "../../lib/homeworkRules";
import { schoolTime } from "../../lib/studentData";
import { SPACING } from "../../theme/tokens";
import { t as tr, getLang, fmtWeekday } from "../../i18n";
import { useTheme, type Theme } from "../../theme/ThemeProvider";
import { dk } from "../../theme/dk";

const TYPES_f = (): [string, string][] => ([["text", tr("wp10.NewHomework.1")], ["file", tr("wp10.NewHomework.2")], ["link", tr("wp10.NewHomework.3")], ["paper", tr("wp10.NewHomework.4")]]);
const LATE_f = (): [HwForm["late_policy"], string][] => ([["none", tr("wp10.NewHomework.5")], ["allow", tr("wp10.NewHomework.6")], ["until", tr("wp10.NewHomework.7")]]);
const TIMES = ["07:00", "08:00", "10:00", "12:00", "14:00", "16:00", "18:00", "20:00", "22:00", "23:59"];
const short = (d: string) => fmtWeekday(d + "T12:00:00+03:00");

/** اختيار موعد بتوقيت المدرسة: يوم من الأسابيع الثلاثة القادمة ثم ساعة. */
export const When: React.FC<{ label: string; value: { d: string; t: string } | null; onChange: (v: { d: string; t: string } | null) => void; allowNone?: string }> = ({ label, value, onChange, allowNone }) => {
  const th = useTheme(); const styles = use_styles(th);
  const days = nextDays(riyadhToday(), 21);
  const dayList = value && !days.includes(value.d) ? [value.d, ...days].sort() : days;
  const times = value && !TIMES.includes(value.t) ? [...TIMES, value.t].sort() : TIMES;
  return (
    <View style={styles.gapSm}>
      <AppText variant="label" weight="bold">{label}</AppText>
      <Chips label={label} value={value?.d ?? "none"} onChange={(d) => onChange(d === "none" ? null : { d, t: value?.t ?? "23:59" })}
        items={[...(allowNone ? [{ key: "none", label: allowNone }] : []), ...dayList.map((d) => { const i = days.indexOf(d); return { key: d, label: i === 0 ? tr("wp10.NewHomework.8") : i === 1 ? tr("wp10.NewHomework.9") : `${short(d)} ${d.slice(8)}/${d.slice(5, 7)}` }; })]} />
      {value ? <Chips label={tr("wp10.NewHomework.10", { p0: label })} value={value.t} onChange={(t) => onChange({ d: value.d, t })} items={times.map((t) => ({ key: t, label: t }))} /> : null}
    </View>
  );
};

export const Toggle: React.FC<{ on: boolean; label: string; onPress: () => void; plain?: boolean }> = ({ on, label, onPress, plain }) => {
  const th = useTheme(); const styles = use_styles(th);
  return (
  <Pressable accessibilityRole="switch" accessibilityState={{ checked: on }} onPress={onPress} style={[styles.toggle, on && styles.toggleOn, plain && styles.togglePlain]}>
    <AppText weight="extrabold" color={dk(th, "#0F2A25", "fg")} style={[styles.flex, { fontSize: 15, lineHeight: 22 }]}>{label}</AppText>
    <View style={[styles.sw, on && styles.swOn]}><View style={[styles.knob, on && styles.knobOn]} /></View>
  </Pressable>
);
};

/** المستهدفون: كل الشعبة أو طلاب محددون من قائمة الشعبة النشطة. */
export const AudiencePicker: React.FC<{ course: MyCourse | undefined; audience: "all" | "selected"; students: string[]; onChange: (a: "all" | "selected", s: string[]) => void; searchable?: boolean }> = ({ course, audience, students, onChange, searchable }) => {
  const th = useTheme(); const styles = use_styles(th);
  const [q, setQ] = useState("");
  const roster = useLoad(() => (course && audience === "selected" ? fetchRoster(course) : Promise.resolve([])), [course?.id, audience]);
  return (
    <View style={styles.gapSm}>
      <AppText variant="label" weight="bold">{tr("wp10.NewHomework.11")}</AppText>
      <Chips label={tr("wp10.NewHomework.11")} value={audience} onChange={(a) => onChange(a, a === "all" ? [] : students)} items={[{ key: "all", label: tr("wp10.NewHomework.12") }, { key: "selected", label: tr("wp10.NewHomework.13") }]} />
      {audience === "selected" ? (
        !course ? <AppText variant="micro" color={th.s.text2}>{tr("wp10.NewHomework.14")}</AppText> : (
          <DataState loading={roster.loading} error={roster.error} empty={!roster.data?.length} emptyTitle={tr("wp10.NewHomework.15")} onRetry={roster.reload}>
            <AppText variant="micro" color={th.s.text2}>{tr("wp10.NewHomework.16", { p0: students.length, p1: roster.data?.length ?? 0 })}</AppText>
            {searchable ? <TextField label={tr("wp10.NewHomework.17")} placeholder={tr("wp10.NewHomework.18")} value={q} onChangeText={setQ} /> : null}
            {searchable && q.trim() && !(roster.data ?? []).some((r) => `${r.name} ${r.csmart_no ?? ""}`.includes(q.trim())) ? <AppText variant="micro" color={th.s.text2}>{tr("wp10.NewHomework.19")}</AppText> : null}
            <View style={styles.wrap}>
              {(roster.data ?? []).filter((r) => !searchable || `${r.name} ${r.csmart_no ?? ""}`.includes(q.trim())).map((r) => <Toggle key={r.id} on={students.includes(r.id)} label={r.name} onPress={() => onChange("selected", students.includes(r.id) ? students.filter((x) => x !== r.id) : [...students, r.id])} />)}
            </View>
          </DataState>
        )
      ) : null}
    </View>
  );
};

/** قائمة منسدلة بسيطة بشكل حقول النموذج. */
export const Select: React.FC<{ label: string; value: string; options: { key: string; label: string }[]; onChange: (k: string) => void; icon?: React.ReactNode }> = ({ label, value, options, onChange, icon }) => {
  const th = useTheme(); const styles = use_styles(th);
  const [open, setOpen] = useState(false);
  const cur = options.find((o) => o.key === value);
  return (
    <View style={styles.selWrap}>
      <AppText weight="bold" color={dk(th, "#0F2A25", "fg")} style={{ fontSize: 13, lineHeight: 20 }}>{label}</AppText>
      <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={() => setOpen(!open)} style={styles.sel}>
        <AppText weight="semibold" color={dk(th, "#0F2A25", "fg")} style={[styles.flex, { fontSize: 15 }]} numberOfLines={1}>{cur?.label ?? tr("wp10.NewHomework.20")}</AppText>
        {icon}
        {icon ? null : <ChevronDown size={18} color={dk(th, "#6B7F79", "fg")} />}
      </Pressable>
      {open ? <View style={styles.menu}>{options.map((o) => (
        <Pressable key={o.key} accessibilityRole="button" onPress={() => { onChange(o.key); setOpen(false); }} style={styles.menuItem}><AppText weight={o.key === value ? "extrabold" : "regular"} color={dk(th, "#0F2A25", "fg")}>{o.label}</AppText></Pressable>
      ))}</View> : null}
    </View>
  );
};


/** حقل بأيقونة داخلية عند الطرف الأيسر كما في التصميم (الدرجة/المدة). */
export const IconField: React.FC<React.ComponentProps<typeof TextField> & { icon: React.ReactNode }> = ({ icon, inputStyle, ...p }) => {
  const th = useTheme(); const styles = use_styles(th);
  return (
  <View>
    <TextField {...p} inputStyle={[inputStyle as never, { paddingLeft: 48 }]} />
    <View style={styles.fieldIcon} pointerEvents="none">{icon}</View>
  </View>
);
};

/** نوع التسليم متعدد الاختيار كما في المنصة. */
const TypePills: React.FC<{ value: string[]; onChange: (v: string[]) => void }> = ({ value, onChange }) => {
  const th = useTheme(); const styles = use_styles(th);
  return (
  <View style={styles.wrap}>{TYPES_f().map(([k, l]) => { const on = value.includes(k); return (
    <Pressable key={k} accessibilityRole="button" accessibilityLabel={l} accessibilityState={{ selected: on }} onPress={() => onChange(on ? value.filter((x) => x !== k) : [...value, k])} style={[styles.pill, on && styles.segOn]}>
      <AppText weight="extrabold" color={on ? "#FFFFFF" : dk(th, "#0F2A25", "fg")} style={{ fontSize: 14 }}>{l}</AppText>
    </Pressable>); })}</View>
);
};

/** إنشاء واجب أو تعديل مسودة (editId): نفس صفحة homework/new?edit= في المنصة. */
export const NewHomework: React.FC<{ onBack: () => void; onCreated: (id: string, msg: string) => void; preview?: Partial<HwForm>; editId?: string | null }> = ({ onBack, onCreated, preview, editId }) => {
  const th = useTheme(); const styles = use_styles(th);
  const { active } = useAuth();
  const courses = useLoad(() => fetchMyCourses(active?.schoolId ?? ""), [active?.schoolId]);
  const days = React.useMemo(() => nextDays(riyadhToday(), 21), []);
  const [f, setF] = useState<HwForm>({ course_id: "", title: "", instructions: "", types: ["file"], from: null, due: { d: days[1] ?? days[0]!, t: "23:59" }, late_policy: "none", late_until: null, graded: true, max_score: "10", allow_resubmit: false, max_attempts: "2", audience: "all", students: [], criteria: [], ...preview });
  const set = <K extends keyof HwForm>(k: K, v: HwForm[K]) => setF((p) => ({ ...p, [k]: v }));
  const existing = useLoad(() => (editId ? fetchHomeworkForEdit(editId) : Promise.resolve(null)), [editId]);
  const [kind, setKind] = useState("homework");
  const loaded = React.useRef(false);
  React.useEffect(() => {
    if (!existing.data || loaded.current) return;
    loaded.current = true; setKind(existing.data.kind ?? "homework"); setF(hwFormFromRow(existing.data));
  }, [existing.data]);
  const [subject, setSubject] = useState("");
  const [busy, setBusy] = useState<"draft" | "pub" | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [showPreview, setShowPreview] = useState(false);
  const list = courses.data ?? [];
  const editing = !!editId;
  const curCourse = list.find((c) => c.id === f.course_id);
  const subjects = [...new Set(list.map((c) => c.subject))];
  const subj = subject || subjects[0] || "";
  const sections = list.filter((c) => c.subject === subj);
  React.useEffect(() => { if (!editing && !f.course_id && sections[0]) setF((p) => ({ ...p, course_id: sections[0]!.id })); }, [sections.length, subj]); // eslint-disable-line react-hooks/exhaustive-deps
  const save = async (publish: boolean) => {
    const e = hwFormError(f);
    if (e) return setErr(e);
    setBusy(publish ? "pub" : "draft"); setErr(null);
    try {
      const r = await createHomework(hwPayload(f), publish, editId ?? null, kind);
      onCreated(r.id, !publish ? tr("wp10.NewHomework.21") : r.published === "scheduled" ? tr("wp10.NewHomework.22") : tr("wp10.NewHomework.23"));
    } catch (x) {
      const id = (x as { id?: string }).id;
      if (id) onCreated(id, tr("wp10.NewHomework.24", { p0: errorText((x as { cause?: unknown }).cause) }));
      else setErr(errorText(x));
    } finally { setBusy(null); }
  };
  if (showPreview) {
    const crit = usedCriteria(f);
    return (
      <SubScreen title={tr("wp10.NewHomework.25")} eyebrow={editing ? tr("wp10.NewHomework.26") : tr("wp10.NewHomework.27")} onBack={() => setShowPreview(false)}>
        <Panel style={styles.gapSm}>
          <AppText variant="micro" color={dk(th, "#6B7F79", "fg")}>{tr("wp10.NewHomework.25")}</AppText>
          <AppText weight="extrabold" color={dk(th, "#0F2A25", "fg")} style={{ fontSize: 20, lineHeight: 28 }}>{f.title || tr("wp10.NewHomework.28")}</AppText>
          <AppText color={dk(th, "#6B7F79", "fg")} style={{ fontSize: 13.5, lineHeight: 20 }}>{curCourse ? tr("wp10.NewHomework.29", { p0: curCourse.subject, p1: curCourse.section }) : ""}</AppText>
          <AppText color={dk(th, "#0F2A25", "fg")} style={{ fontSize: 14, lineHeight: 22 }}>{f.instructions}</AppText>
          <AppText color={dk(th, "#0F2A25", "fg")} style={{ fontSize: 13.5, lineHeight: 21 }}>{tr("wp10.NewHomework.30", { p0: schoolTime(riyadhIso(f.from) ?? new Date().toISOString()), p1: schoolTime(riyadhIso(f.due)) })}</AppText>
          <AppText color={dk(th, "#0F2A25", "fg")} style={{ fontSize: 13.5, lineHeight: 21 }}>{tr("wp10.NewHomework.31", { p0: f.types.map((t) => TYPES_f().find((x) => x[0] === t)?.[1] ?? t).join(getLang() === "ar" ? "، " : ", "), p1: LATE_f().find((x) => x[0] === f.late_policy)?.[1] ?? "" })}</AppText>
          <AppText color={dk(th, "#0F2A25", "fg")} style={{ fontSize: 13.5, lineHeight: 21 }}>{tr("wp10.NewHomework.32", { p0: f.graded ? tr("wp10.NewHomework.33", { p0: f.max_score }) : tr("wp10.NewHomework.34"), p1: f.allow_resubmit ? f.max_attempts : 1 })}</AppText>
          {crit.map((c, i) => <AppText key={i} color={dk(th, "#0F2A25", "fg")} style={{ fontSize: 13.5, lineHeight: 21 }}>{`• ${c.label}: ${c.max}`}</AppText>)}
          <Button title={tr("wp10.NewHomework.35")} variant="secondary" onPress={() => setShowPreview(false)} />
        </Panel>
      </SubScreen>
    );
  }
  return (
    <SubScreen title={editing ? tr("wp10.NewHomework.26") : tr("wp10.NewHomework.27")} eyebrow={editing ? tr("wp10.NewHomework.36") : tr("wp10.NewHomework.37")} onBack={onBack}>
      <DataState loading={courses.loading || (editing && existing.loading)} error={courses.error ?? existing.error} empty={!list.length} emptyTitle={tr("wp10.NewHomework.38")} emptyHint={tr("wp10.NewHomework.39")} onRetry={() => { courses.reload(); existing.reload(); }}>
        <TextField label={tr("wp10.NewHomework.40")} value={f.title} onChangeText={(v) => set("title", v)} maxLength={200} />
        {editing ? (
          <View style={styles.gapSm}>
            <AppText variant="label" weight="bold">{tr("wp10.NewHomework.41")}</AppText>
            <View style={styles.ro}><AppText weight="bold" color={dk(th, "#0F2A25", "fg")} style={{ fontSize: 15 }}>{curCourse ? tr("wp10.NewHomework.29", { p0: curCourse.subject, p1: curCourse.section }) : "—"}</AppText></View>
          </View>
        ) : <View style={styles.pair}>
          <View style={styles.flex}><Select label={tr("wp10.NewHomework.42")} value={subj} options={subjects.map((x) => ({ key: x, label: x }))} onChange={(k) => { setSubject(k); setF((p) => ({ ...p, course_id: list.find((c) => c.subject === k)?.id ?? "" })); }} /></View>
          <View style={styles.flex}><Select label={tr("wp10.NewHomework.43")} value={f.course_id} options={sections.map((c) => ({ key: c.id, label: tr("wp10.NewHomework.44", { p0: c.section }) }))} onChange={(k) => set("course_id", k)} /></View>
        </View>}
        <View style={styles.pair}>
          <View style={styles.flex}><Select label={tr("wp10.NewHomework.45")} value={f.due?.d ?? ""} icon={<CalendarDays size={18} color={th.isDark ? th.x.link : th.s.primary} />} options={[...(f.due && !days.includes(f.due.d) ? [f.due.d] : []), ...days].map((d) => ({ key: d, label: d.replace(/-/g, "/") }))} onChange={(k) => set("due", { d: k, t: f.due?.t ?? "23:59" })} /></View>
          <View style={styles.flex}><IconField label={tr("wp10.NewHomework.46")} icon={<Star size={18} color={th.isDark ? th.x.link : th.s.primary} />} value={f.max_score} onChangeText={(v) => set("max_score", v)} keyboardType="decimal-pad" /></View>
        </View>
        {f.due ? <AppText weight="bold" color={dk(th, "#0F2A25", "fg")} style={{ fontSize: 13, lineHeight: 20 }}>{tr("wp10.NewHomework.47")}</AppText> : null}
        {f.due ? <Chips label={tr("wp10.NewHomework.47")} value={f.due.t} onChange={(t) => set("due", { d: f.due!.d, t })} items={(TIMES.includes(f.due.t) ? TIMES : [...TIMES, f.due.t].sort()).map((t) => ({ key: t, label: t }))} /> : null}
        <TextField label={tr("wp10.NewHomework.48")} value={f.instructions} onChangeText={(v) => set("instructions", v)} multiline maxLength={8000} />
        <AppText weight="bold" color={dk(th, "#0F2A25", "fg")} style={{ fontSize: 13, lineHeight: 20 }}>{tr("wp10.NewHomework.49")}</AppText>
        <TypePills value={f.types} onChange={(v) => set("types", v)} />
        <AudiencePicker course={curCourse} audience={f.audience ?? "all"} students={f.students ?? []} onChange={(a, st) => setF((p) => ({ ...p, audience: a, students: st }))} />
        {f.types.includes("file") ? <TextField label={tr("wp10.NewHomework.50")} value={f.file_max_mb ?? ""} onChangeText={(v) => set("file_max_mb", v)} keyboardType="number-pad" /> : null}
        <When label={tr("wp10.NewHomework.51")} value={f.from} onChange={(v) => set("from", v)} allowNone={tr("wp10.NewHomework.52")} />
        <AppText weight="bold" color={dk(th, "#0F2A25", "fg")} style={{ fontSize: 13, lineHeight: 20 }}>{tr("wp10.NewHomework.53")}</AppText>
        <Chips label={tr("wp10.NewHomework.53")} value={f.late_policy} onChange={(v) => set("late_policy", v as HwForm["late_policy"])} items={LATE_f().map(([k, l]) => ({ key: k, label: l }))} />
        {f.late_policy === "until" ? <When label={tr("wp10.NewHomework.54")} value={f.late_until} onChange={(v) => set("late_until", v)} /> : null}
        <TextField label={tr("wp10.NewHomework.55")} value={f.remind_hours ?? ""} onChangeText={(v) => set("remind_hours", v)} keyboardType="number-pad" />
        <Panel style={styles.switchCard}>
          <Toggle on={f.graded} label={tr("wp10.NewHomework.56")} onPress={() => set("graded", !f.graded)} plain />
          <Toggle on={f.allow_resubmit} label={tr("wp10.NewHomework.57")} onPress={() => set("allow_resubmit", !f.allow_resubmit)} plain />
        </Panel>
        {f.allow_resubmit ? <TextField label={tr("wp10.NewHomework.58")} value={f.max_attempts} onChangeText={(v) => set("max_attempts", v)} keyboardType="number-pad" /> : null}
        {f.graded ? (
          <View style={styles.gapSm}>
            <AppText weight="bold" color={dk(th, "#0F2A25", "fg")} style={{ fontSize: 13, lineHeight: 20 }}>{tr("wp10.NewHomework.59")}</AppText>
            {(f.criteria ?? []).map((c, i) => (
              <View key={i} style={styles.critRow}>
                <View style={styles.flex}><TextField label={tr("wp10.NewHomework.60", { p0: i + 1 })} value={c.label} onChangeText={(v) => set("criteria", (f.criteria ?? []).map((x, j) => (j === i ? { ...x, label: v } : x)))} /></View>
                <View style={styles.critMax}><TextField label={tr("wp10.NewHomework.46")} value={c.max} keyboardType="decimal-pad" onChangeText={(v) => set("criteria", (f.criteria ?? []).map((x, j) => (j === i ? { ...x, max: v } : x)))} /></View>
                <Button title={tr("wp10.NewHomework.61")} variant="secondary" onPress={() => set("criteria", (f.criteria ?? []).filter((_, j) => j !== i))} />
              </View>
            ))}
            <View style={styles.critRow}>
              <Button title={tr("wp10.NewHomework.62")} variant="secondary" onPress={() => set("criteria", [...(f.criteria ?? []), { label: "", max: "" }])} />
              {(f.criteria ?? []).length ? <AppText weight="bold" color={criteriaTotal((f.criteria ?? []).map((c) => c.max)) === Number(f.max_score) ? th.s.primary : dk(th, "#C0392B", "fg")} style={{ fontSize: 13 }}>{tr("wp10.NewHomework.63", { p0: criteriaTotal((f.criteria ?? []).map((c) => c.max)), p1: f.max_score })}</AppText> : null}
            </View>
          </View>
        ) : null}
        <TextField label={tr("wp10.NewHomework.64")} value={f.grading_notes ?? ""} onChangeText={(v) => set("grading_notes", v)} multiline />
        <AppText color={dk(th, "#6B7F79", "fg")} style={{ fontSize: 12.5, lineHeight: 19 }}>{tr("wp10.NewHomework.65")}</AppText>
        {err ? <Notice tone="error">{err}</Notice> : null}
        <Button title={f.from && riyadhIso(f.from)! > new Date().toISOString() ? tr("wp10.NewHomework.66") : tr("wp10.NewHomework.67")} icon={Check} loading={busy === "pub"} disabled={!!busy || !f.course_id} onPress={() => void save(true)} />
        <View style={styles.pair}>
          <View style={styles.flex}><Button title={tr("wp10.NewHomework.68")} variant="secondary" disabled={!!busy} onPress={() => setShowPreview(true)} /></View>
          <View style={styles.flex}><Button title={tr("wp10.NewHomework.69")} variant="secondary" loading={busy === "draft"} disabled={!!busy || !f.course_id} onPress={() => void save(false)} /></View>
        </View>
      </DataState>
    </SubScreen>
  );
};

const mk_styles = (th: Theme) => StyleSheet.create({
  selWrap: { gap: 6 },
  sel: { flexDirection: "row", alignItems: "center", gap: 8, minHeight: 54, borderRadius: 22, borderWidth: 1.5, borderColor: dk(th, "#DCEBE4", "line"), backgroundColor: th.s.surface, paddingHorizontal: 16 },
  menu: { backgroundColor: th.s.surface, borderRadius: 18, borderWidth: 1, borderColor: dk(th, "#DCEBE4", "line"), overflow: "hidden" },
  menuItem: { paddingVertical: 12, paddingHorizontal: 16 },
  pair: { flexDirection: "row", gap: SPACING.md, alignItems: "flex-end" },
  seg: { flexDirection: "row", backgroundColor: dk(th, "#E6F1EC", "bg"), borderRadius: 22, padding: 4 },
  pill: { minHeight: 44, borderRadius: 22, paddingHorizontal: 18, alignItems: "center", justifyContent: "center", borderWidth: 1, borderColor: dk(th, "#DCEBE4", "line"), backgroundColor: th.s.surface },
  ro: { minHeight: 54, borderRadius: 22, backgroundColor: dk(th, "#EDF6F2", "bg"), paddingHorizontal: 16, justifyContent: "center" },
  segItem: { flex: 1, minHeight: 44, borderRadius: 18, alignItems: "center", justifyContent: "center" },
  segOn: { backgroundColor: th.s.primary },
  sw: { width: 52, height: 30, borderRadius: 15, backgroundColor: dk(th, "#CFE0D9", "bg"), padding: 3, justifyContent: "center" },
  swOn: { backgroundColor: th.s.primary },
  knob: { width: 24, height: 24, borderRadius: 12, backgroundColor: th.s.surface, alignSelf: "flex-start" },
  knobOn: { alignSelf: "flex-end" },
  flex: { flex: 1 },
  gapSm: { gap: SPACING.sm },
  critRow: { flexDirection: "row", alignItems: "flex-end", gap: SPACING.sm },
  critMax: { width: 84 },
  card: { paddingVertical: SPACING.md, gap: SPACING.sm },
  wrap: { flexDirection: "row", flexWrap: "wrap", gap: SPACING.sm },
  toggle: { flexDirection: "row", alignItems: "center", gap: SPACING.sm, minHeight: 52, borderWidth: 1, borderColor: dk(th, "#DCEBE4", "line"), borderRadius: 20, paddingHorizontal: SPACING.md, flexGrow: 1 },
  toggleOn: { borderColor: th.s.primary, backgroundColor: th.s.mint },
  togglePlain: { borderWidth: 0, backgroundColor: "transparent", paddingHorizontal: 0, minHeight: 44 },
  switchCard: { paddingVertical: SPACING.sm, paddingHorizontal: SPACING.md, backgroundColor: th.s.surface },
  fieldIcon: { position: "absolute", left: 17, bottom: 17 },
  box: { width: 20, height: 20, borderRadius: 5, borderWidth: 2, borderColor: th.s.border },
  boxOn: { borderColor: th.s.primary, backgroundColor: th.s.primary },
});
const use_styles = (th: Theme) => React.useMemo(() => mk_styles(th), [th]);
