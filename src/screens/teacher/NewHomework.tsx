import React, { useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { CalendarDays, Check, ChevronDown, Star, Upload } from "../../lib/icons";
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

const TYPES: [string, string][] = [["text", "نص"], ["file", "ملفات"], ["link", "رابط"], ["paper", "ورقي"]];
const LATE: [HwForm["late_policy"], string][] = [["none", "لا يُقبل التأخر"], ["allow", "حتى إغلاق التسليم"], ["until", "حتى موعد إضافي"]];
const TIMES = ["07:00", "08:00", "10:00", "12:00", "14:00", "16:00", "18:00", "20:00", "22:00", "23:59"];
const short = (d: string) => DAY_NAMES[new Date(d + "T00:00:00Z").getUTCDay()] ?? "";

/** اختيار موعد بتوقيت المدرسة: يوم من الأسابيع الثلاثة القادمة ثم ساعة. */
export const When: React.FC<{ label: string; value: { d: string; t: string } | null; onChange: (v: { d: string; t: string } | null) => void; allowNone?: string }> = ({ label, value, onChange, allowNone }) => {
  const days = nextDays(riyadhToday(), 21);
  const dayList = value && !days.includes(value.d) ? [value.d, ...days].sort() : days;
  const times = value && !TIMES.includes(value.t) ? [...TIMES, value.t].sort() : TIMES;
  return (
    <View style={styles.gapSm}>
      <AppText variant="label" weight="bold">{label}</AppText>
      <Chips label={label} value={value?.d ?? "none"} onChange={(d) => onChange(d === "none" ? null : { d, t: value?.t ?? "23:59" })}
        items={[...(allowNone ? [{ key: "none", label: allowNone }] : []), ...dayList.map((d) => { const i = days.indexOf(d); return { key: d, label: i === 0 ? "اليوم" : i === 1 ? "غدًا" : `${short(d)} ${d.slice(8)}/${d.slice(5, 7)}` }; })]} />
      {value ? <Chips label={`${label} — الساعة`} value={value.t} onChange={(t) => onChange({ d: value.d, t })} items={times.map((t) => ({ key: t, label: t }))} /> : null}
    </View>
  );
};

export const Toggle: React.FC<{ on: boolean; label: string; onPress: () => void; plain?: boolean }> = ({ on, label, onPress, plain }) => (
  <Pressable accessibilityRole="switch" accessibilityState={{ checked: on }} onPress={onPress} style={[styles.toggle, on && styles.toggleOn, plain && styles.togglePlain]}>
    <AppText weight="extrabold" color="#0F2A25" style={[styles.flex, { fontSize: 15, lineHeight: 22 }]}>{label}</AppText>
    <View style={[styles.sw, on && styles.swOn]}><View style={[styles.knob, on && styles.knobOn]} /></View>
  </Pressable>
);

/** المستهدفون: كل الشعبة أو طلاب محددون من قائمة الشعبة النشطة. */
export const AudiencePicker: React.FC<{ course: MyCourse | undefined; audience: "all" | "selected"; students: string[]; onChange: (a: "all" | "selected", s: string[]) => void }> = ({ course, audience, students, onChange }) => {
  const roster = useLoad(() => (course && audience === "selected" ? fetchRoster(course) : Promise.resolve([])), [course?.id, audience]);
  return (
    <View style={styles.gapSm}>
      <AppText variant="label" weight="bold">المستهدفون</AppText>
      <Chips label="المستهدفون" value={audience} onChange={(a) => onChange(a, a === "all" ? [] : students)} items={[{ key: "all", label: "جميع طلاب الشعبة" }, { key: "selected", label: "طلاب محددون" }]} />
      {audience === "selected" ? (
        !course ? <AppText variant="micro" color={COLORS.mutedForeground}>اختر المقرر أولًا لعرض الطلاب.</AppText> : (
          <DataState loading={roster.loading} error={roster.error} empty={!roster.data?.length} emptyTitle="لا يوجد طلاب نشطون في الشعبة" onRetry={roster.reload}>
            <AppText variant="micro" color={COLORS.mutedForeground}>{`اختير ${students.length} من ${roster.data?.length ?? 0}`}</AppText>
            <View style={styles.wrap}>
              {(roster.data ?? []).map((r) => <Toggle key={r.id} on={students.includes(r.id)} label={r.name} onPress={() => onChange("selected", students.includes(r.id) ? students.filter((x) => x !== r.id) : [...students, r.id])} />)}
            </View>
          </DataState>
        )
      ) : null}
    </View>
  );
};

/** قائمة منسدلة بسيطة بشكل حقول النموذج. */
export const Select: React.FC<{ label: string; value: string; options: { key: string; label: string }[]; onChange: (k: string) => void; icon?: React.ReactNode }> = ({ label, value, options, onChange, icon }) => {
  const [open, setOpen] = useState(false);
  const cur = options.find((o) => o.key === value);
  return (
    <View style={styles.selWrap}>
      <AppText weight="bold" color="#0F2A25" style={{ fontSize: 13, lineHeight: 20 }}>{label}</AppText>
      <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={() => setOpen(!open)} style={styles.sel}>
        <AppText weight="semibold" color="#0F2A25" style={[styles.flex, { fontSize: 15 }]} numberOfLines={1}>{cur?.label ?? "اختر"}</AppText>
        {icon}
        {icon ? null : <ChevronDown size={18} color="#6B7F79" />}
      </Pressable>
      {open ? <View style={styles.menu}>{options.map((o) => (
        <Pressable key={o.key} accessibilityRole="button" onPress={() => { onChange(o.key); setOpen(false); }} style={styles.menuItem}><AppText weight={o.key === value ? "extrabold" : "regular"} color="#0F2A25">{o.label}</AppText></Pressable>
      ))}</View> : null}
    </View>
  );
};


/** حقل بأيقونة داخلية عند الطرف الأيسر كما في التصميم (الدرجة/المدة). */
export const IconField: React.FC<React.ComponentProps<typeof TextField> & { icon: React.ReactNode }> = ({ icon, inputStyle, ...p }) => (
  <View>
    <TextField {...p} inputStyle={[inputStyle as never, { paddingLeft: 48 }]} />
    <View style={styles.fieldIcon} pointerEvents="none">{icon}</View>
  </View>
);

/** نوع التسليم متعدد الاختيار كما في المنصة. */
const TypePills: React.FC<{ value: string[]; onChange: (v: string[]) => void }> = ({ value, onChange }) => (
  <View style={styles.wrap}>{TYPES.map(([k, l]) => { const on = value.includes(k); return (
    <Pressable key={k} accessibilityRole="button" accessibilityLabel={l} accessibilityState={{ selected: on }} onPress={() => onChange(on ? value.filter((x) => x !== k) : [...value, k])} style={[styles.pill, on && styles.segOn]}>
      <AppText weight="extrabold" color={on ? "#FFFFFF" : "#0F2A25"} style={{ fontSize: 14 }}>{l}</AppText>
    </Pressable>); })}</View>
);

/** إنشاء واجب أو تعديل مسودة (editId): نفس صفحة homework/new?edit= في المنصة. */
export const NewHomework: React.FC<{ onBack: () => void; onCreated: (id: string, msg: string) => void; preview?: Partial<HwForm>; editId?: string | null }> = ({ onBack, onCreated, preview, editId }) => {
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
  const [notify, setNotify] = useState(true);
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
      onCreated(r.id, !publish ? "حُفظت المسودة (لم يُرسل أي إشعار)" : r.published === "scheduled" ? "جُدول الواجب وسيظهر للطلاب في وقت الإتاحة" : "نُشر الواجب وأُبلغ الطلاب");
    } catch (x) {
      const id = (x as { id?: string }).id;
      if (id) onCreated(id, `حُفظت المسودة لكن تعذر النشر: ${errorText((x as { cause?: unknown }).cause)}`);
      else setErr(errorText(x));
    } finally { setBusy(null); }
  };
  if (showPreview) {
    const crit = usedCriteria(f);
    return (
      <SubScreen title="معاينة كما يراها الطالب" eyebrow={editing ? "تعديل مسودة الواجب" : "واجب جديد"} onBack={() => setShowPreview(false)}>
        <Panel style={styles.gapSm}>
          <AppText variant="micro" color="#6B7F79">معاينة كما يراها الطالب</AppText>
          <AppText weight="extrabold" color="#0F2A25" style={{ fontSize: 20, lineHeight: 28 }}>{f.title || "بلا عنوان"}</AppText>
          <AppText color="#6B7F79" style={{ fontSize: 13.5, lineHeight: 20 }}>{curCourse ? `${curCourse.subject} — الصف ${curCourse.section}` : ""}</AppText>
          <AppText color="#0F2A25" style={{ fontSize: 14, lineHeight: 22 }}>{f.instructions}</AppText>
          <AppText color="#0F2A25" style={{ fontSize: 13.5, lineHeight: 21 }}>{`الإتاحة: ${schoolTime(riyadhIso(f.from) ?? new Date().toISOString())} · الموعد: ${schoolTime(riyadhIso(f.due))}`}</AppText>
          <AppText color="#0F2A25" style={{ fontSize: 13.5, lineHeight: 21 }}>{`التسليم: ${f.types.map((t) => TYPES.find((x) => x[0] === t)?.[1] ?? t).join("، ")} · ${LATE.find((x) => x[0] === f.late_policy)?.[1] ?? ""}`}</AppText>
          <AppText color="#0F2A25" style={{ fontSize: 13.5, lineHeight: 21 }}>{`${f.graded ? `الدرجة القصوى ${f.max_score}` : "واجب دون درجة"} · المحاولات: ${f.allow_resubmit ? f.max_attempts : 1}`}</AppText>
          {crit.map((c, i) => <AppText key={i} color="#0F2A25" style={{ fontSize: 13.5, lineHeight: 21 }}>{`• ${c.label}: ${c.max}`}</AppText>)}
          <Button title="عودة للتعديل" variant="secondary" onPress={() => setShowPreview(false)} />
        </Panel>
      </SubScreen>
    );
  }
  return (
    <SubScreen title={editing ? "تعديل مسودة الواجب" : "واجب جديد"} eyebrow={editing ? "الأوقات بتوقيت المدرسة (الرياض)" : "أنشئ واجباً لطلاب شعبتك"} onBack={onBack}>
      <DataState loading={courses.loading || (editing && existing.loading)} error={courses.error ?? existing.error} empty={!list.length} emptyTitle="لا توجد مقررات بتكليف ساري لك" emptyHint="يُنشأ الواجب فقط على مقرر اعتُمد تكليفك فيه." onRetry={() => { courses.reload(); existing.reload(); }}>
        <TextField label="عنوان الواجب" value={f.title} onChangeText={(v) => set("title", v)} maxLength={200} />
        {editing ? (
          <View style={styles.gapSm}>
            <AppText variant="label" weight="bold">المقرر والشعبة</AppText>
            <View style={styles.ro}><AppText weight="bold" color="#0F2A25" style={{ fontSize: 15 }}>{curCourse ? `${curCourse.subject} — الصف ${curCourse.section}` : "—"}</AppText></View>
          </View>
        ) : <View style={styles.pair}>
          <View style={styles.flex}><Select label="المادة" value={subj} options={subjects.map((x) => ({ key: x, label: x }))} onChange={(k) => { setSubject(k); setF((p) => ({ ...p, course_id: list.find((c) => c.subject === k)?.id ?? "" })); }} /></View>
          <View style={styles.flex}><Select label="الشعبة" value={f.course_id} options={sections.map((c) => ({ key: c.id, label: `الصف ${c.section}` }))} onChange={(k) => set("course_id", k)} /></View>
        </View>}
        <View style={styles.pair}>
          <View style={styles.flex}><Select label="تاريخ التسليم" value={f.due?.d ?? ""} icon={<CalendarDays size={18} color="#0F5145" />} options={[...(f.due && !days.includes(f.due.d) ? [f.due.d] : []), ...days].map((d) => ({ key: d, label: d.replace(/-/g, "/") }))} onChange={(k) => set("due", { d: k, t: f.due?.t ?? "23:59" })} /></View>
          <View style={styles.flex}><IconField label="الدرجة" icon={<Star size={18} color="#0F5145" />} value={f.max_score} onChangeText={(v) => set("max_score", v)} keyboardType="decimal-pad" /></View>
        </View>
        {f.due ? <AppText weight="bold" color="#0F2A25" style={{ fontSize: 13, lineHeight: 20 }}>ساعة التسليم</AppText> : null}
        {f.due ? <Chips label="ساعة التسليم" value={f.due.t} onChange={(t) => set("due", { d: f.due!.d, t })} items={(TIMES.includes(f.due.t) ? TIMES : [...TIMES, f.due.t].sort()).map((t) => ({ key: t, label: t }))} /> : null}
        <TextField label="وصف الواجب" value={f.instructions} onChangeText={(v) => set("instructions", v)} multiline maxLength={8000} />
        <AppText weight="bold" color="#0F2A25" style={{ fontSize: 13, lineHeight: 20 }}>نوع التسليم</AppText>
        <TypePills value={f.types} onChange={(v) => set("types", v)} />
        <AudiencePicker course={curCourse} audience={f.audience ?? "all"} students={f.students ?? []} onChange={(a, st) => setF((p) => ({ ...p, audience: a, students: st }))} />
        {f.types.includes("file") ? <TextField label="حد حجم الملف (ميغابايت، ضمن سياسة المدرسة)" value={f.file_max_mb ?? ""} onChangeText={(v) => set("file_max_mb", v)} keyboardType="number-pad" /> : null}
        <When label="وقت الإتاحة" value={f.from} onChange={(v) => set("from", v)} allowNone="عند النشر" />
        <AppText weight="bold" color="#0F2A25" style={{ fontSize: 13, lineHeight: 20 }}>سياسة التأخر</AppText>
        <Chips label="سياسة التأخر" value={f.late_policy} onChange={(v) => set("late_policy", v as HwForm["late_policy"])} items={LATE.map(([k, l]) => ({ key: k, label: l }))} />
        {f.late_policy === "until" ? <When label="الموعد النهائي الإضافي" value={f.late_until} onChange={(v) => set("late_until", v)} /> : null}
        <TextField label="تذكير قبل الموعد بساعات (اختياري)" value={f.remind_hours ?? ""} onChangeText={(v) => set("remind_hours", v)} keyboardType="number-pad" />
        <Panel style={styles.switchCard}>
          <Toggle on={f.graded} label="واجب مقيّم بدرجة" onPress={() => set("graded", !f.graded)} plain />
          <Toggle on={f.allow_resubmit} label="السماح بإعادة التسليم" onPress={() => set("allow_resubmit", !f.allow_resubmit)} plain />
        </Panel>
        {f.allow_resubmit ? <TextField label="حد المحاولات" value={f.max_attempts} onChangeText={(v) => set("max_attempts", v)} keyboardType="number-pad" /> : null}
        {f.graded ? (
          <View style={styles.gapSm}>
            <AppText weight="bold" color="#0F2A25" style={{ fontSize: 13, lineHeight: 20 }}>معايير التصحيح (اختياري، مجموعها = الدرجة القصوى)</AppText>
            {(f.criteria ?? []).map((c, i) => (
              <View key={i} style={styles.critRow}>
                <View style={styles.flex}><TextField label={`البند ${i + 1}`} value={c.label} onChangeText={(v) => set("criteria", (f.criteria ?? []).map((x, j) => (j === i ? { ...x, label: v } : x)))} /></View>
                <View style={styles.critMax}><TextField label="الدرجة" value={c.max} keyboardType="decimal-pad" onChangeText={(v) => set("criteria", (f.criteria ?? []).map((x, j) => (j === i ? { ...x, max: v } : x)))} /></View>
                <Button title="حذف" variant="secondary" onPress={() => set("criteria", (f.criteria ?? []).filter((_, j) => j !== i))} />
              </View>
            ))}
            <View style={styles.critRow}>
              <Button title="إضافة بند" variant="secondary" onPress={() => set("criteria", [...(f.criteria ?? []), { label: "", max: "" }])} />
              {(f.criteria ?? []).length ? <AppText weight="bold" color={criteriaTotal((f.criteria ?? []).map((c) => c.max)) === Number(f.max_score) ? "#0F5145" : "#C0392B"} style={{ fontSize: 13 }}>{`المجموع ${criteriaTotal((f.criteria ?? []).map((c) => c.max))} / ${f.max_score}`}</AppText> : null}
            </View>
          </View>
        ) : null}
        <TextField label="ملاحظات التصحيح (للمعلم فقط)" value={f.grading_notes ?? ""} onChangeText={(v) => set("grading_notes", v)} multiline />
        <AppText weight="bold" color="#0F2A25" style={{ fontSize: 13, lineHeight: 20 }}>المرفقات (اختياري)</AppText>
        <Pressable accessibilityRole="button" accessibilityLabel="إرفاق ورقة أو صورة" onPress={() => undefined} style={styles.attach}>
          <View style={styles.attachIcon}><Upload size={22} color="#0F5145" /></View>
          <View style={styles.flex}>
            <AppText weight="extrabold" color="#0F2A25" style={{ fontSize: 15, lineHeight: 22 }}>إرفاق ورقة أو صورة</AppText>
            <AppText color="#6B7F79" style={{ fontSize: 12, lineHeight: 18 }}>PDF أو صورة حتى 10 م.ب</AppText>
          </View>
        </Pressable>
        <Panel style={styles.switchCard}>
          <Toggle on={notify} label="إشعار أولياء الأمور عند النشر" onPress={() => setNotify(!notify)} plain />
        </Panel>
        {err ? <Notice tone="error">{err}</Notice> : null}
        <View style={styles.pair}>
          <View style={styles.flex}><Button title={f.from && riyadhIso(f.from)! > new Date().toISOString() ? "جدولة النشر" : "نشر الواجب"} icon={Check} loading={busy === "pub"} disabled={!!busy || !f.course_id} onPress={() => void save(true)} /></View>
          <Button title="معاينة كالطالب" variant="secondary" disabled={!!busy} onPress={() => setShowPreview(true)} />
          <Button title="حفظ مسودة" variant="secondary" loading={busy === "draft"} disabled={!!busy || !f.course_id} onPress={() => void save(false)} />
        </View>
      </DataState>
    </SubScreen>
  );
};

const styles = StyleSheet.create({
  selWrap: { gap: 6 },
  sel: { flexDirection: "row", alignItems: "center", gap: 8, minHeight: 54, borderRadius: 22, borderWidth: 1.5, borderColor: "#DCEBE4", backgroundColor: "#FFFFFF", paddingHorizontal: 16 },
  menu: { backgroundColor: "#FFFFFF", borderRadius: 18, borderWidth: 1, borderColor: "#DCEBE4", overflow: "hidden" },
  menuItem: { paddingVertical: 12, paddingHorizontal: 16 },
  pair: { flexDirection: "row", gap: SPACING.md, alignItems: "flex-end" },
  seg: { flexDirection: "row", backgroundColor: "#E6F1EC", borderRadius: 22, padding: 4 },
  pill: { minHeight: 44, borderRadius: 22, paddingHorizontal: 18, alignItems: "center", justifyContent: "center", borderWidth: 1, borderColor: "#DCEBE4", backgroundColor: "#FFFFFF" },
  ro: { minHeight: 54, borderRadius: 22, backgroundColor: "#EDF6F2", paddingHorizontal: 16, justifyContent: "center" },
  segItem: { flex: 1, minHeight: 44, borderRadius: 18, alignItems: "center", justifyContent: "center" },
  segOn: { backgroundColor: "#0F5145" },
  sw: { width: 52, height: 30, borderRadius: 15, backgroundColor: "#CFE0D9", padding: 3, justifyContent: "center" },
  swOn: { backgroundColor: "#0F5145" },
  knob: { width: 24, height: 24, borderRadius: 12, backgroundColor: "#FFFFFF", alignSelf: "flex-start" },
  knobOn: { alignSelf: "flex-end" },
  flex: { flex: 1 },
  gapSm: { gap: SPACING.sm },
  critRow: { flexDirection: "row", alignItems: "flex-end", gap: SPACING.sm },
  critMax: { width: 84 },
  card: { paddingVertical: SPACING.md, gap: SPACING.sm },
  wrap: { flexDirection: "row", flexWrap: "wrap", gap: SPACING.sm },
  toggle: { flexDirection: "row", alignItems: "center", gap: SPACING.sm, minHeight: 52, borderWidth: 1, borderColor: "#DCEBE4", borderRadius: 20, paddingHorizontal: SPACING.md, flexGrow: 1 },
  toggleOn: { borderColor: COLORS.primary, backgroundColor: COLORS.primaryTint },
  togglePlain: { borderWidth: 0, backgroundColor: "transparent", paddingHorizontal: 0, minHeight: 44 },
  switchCard: { paddingVertical: SPACING.sm, paddingHorizontal: SPACING.md, backgroundColor: "#FFFFFF" },
  attach: { flexDirection: "row", alignItems: "center", gap: 12, borderWidth: 1.5, borderStyle: "dashed", borderColor: "#B9D8CD", backgroundColor: "#EDF6F2", borderRadius: 22, padding: 16 },
  attachIcon: { width: 46, height: 46, borderRadius: 14, backgroundColor: "#FFFFFF", alignItems: "center", justifyContent: "center" },
  fieldIcon: { position: "absolute", left: 17, bottom: 17 },
  box: { width: 20, height: 20, borderRadius: 5, borderWidth: 2, borderColor: COLORS.border },
  boxOn: { borderColor: COLORS.primary, backgroundColor: COLORS.primary },
});
