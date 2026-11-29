import { ReportBar } from "../shared/HomeworkExtras";
import { SelectField } from "../../components/SelectField";
import { fetchCopyCourses } from "../../api/homework";
import { ScaledTextInput } from "../../components/Scaled";
import { SectionToday } from "../staff/attendance/SectionToday";
import React, { useEffect, useMemo, useState } from "react";
import { dayMonth } from "../../lib/teacherDay";
import { Pressable, RefreshControl, ScrollView, StyleSheet, TextInput, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { AppText, Notice } from "../../components/ui";
import { Button, TextField, Chips, DataState, Panel, Pill, SegmentTabs, SubScreen, TC as COLORS } from "../../components/teacher/TInner";
import {
  ackDuty, approveLesson, execDuty, fetchEdu, fetchLesson, fetchMyDuties, fetchMyLessons, fetchMyMeetings, fetchMyTasks, fetchMyTimetable,
  fetchTeacherHomework, openLesson, saveLesson, type Duty, type Lesson,
} from "../../api/teacher";
import { useAuth } from "../../hooks/useAuth";
import { errorText, useLoad } from "../../hooks/useLoad";
import { DAY_NAMES, hm, riyadhToday, riyadhWeekday, schoolDate, schoolTime } from "../../lib/studentData";
import {
  changedMarks, countMarks, DUTY_STATUS, dutyActions, EDU_STATUS, EDU_TITLE, EXEC_STATUS, HW_STATUS, LESSON_STATUS, MARK_LABEL, MARK_ORDER,
  MEETING_STATUS, nextMark, PRIORITY, slotsByDay, TASK_STATUS, type EduKind, type MarkStatus,
} from "../../lib/teacherData";
import { BookOpen, Building2, Calculator, CalendarCheck, CalendarDays, Check, ChevronDown, ChevronLeft, ClipboardList, Clock3, FileText, Flag, MessageSquare, Mic, MoreVertical, Paperclip, Plus, ShieldCheck, UserRound, Users, X } from "../../lib/icons";
import { SPACING } from "../../theme/tokens";
const TINTS = [{ bg: "#E3F2EC", fg: "#0F5145" }, { bg: "#FFEBD3", fg: "#B45309" }, { bg: "#EFE7FD", fg: "#6D3FD1" }, { bg: "#E4ECFD", fg: "#2F55C8" }, { bg: "#FCE4E6", fg: "#C0283A" }];
import { HomeworkDetail } from "../shared/HomeworkDetail";
import { NewHomework } from "./NewHomework";
import { NewTest } from "./NewTest";
import { MeetingRoom } from "./MeetingRoom";
import { fetchSlots, fetchVisits, visitAction, VISIT_REASON, VISIT_SOURCE, VISIT_STATUS, type Visit } from "../../api/family";

const addDays = (d: string, n: number) => new Date(Date.parse(d + "T00:00:00Z") + n * 864e5).toISOString().slice(0, 10);
const OverflowBtn = () => (
  <Pressable accessibilityRole="button" accessibilityLabel="خيارات" onPress={() => undefined} style={styles.ovf}><MoreVertical size={20} color="#0F5145" /></Pressable>
);
const MARK_TONE: Record<MarkStatus, "success" | "danger" | "accent" | "muted"> = { present: "success", absent: "danger", late: "accent", excused: "muted" };
const PERIOD_NUM: Record<string, string> = { "الأولى": "1", "الثانية": "2", "الثالثة": "3", "الرابعة": "4", "الخامسة": "5", "السادسة": "6", "السابعة": "7", "الثامنة": "8" };
const t12 = (t: string | null | undefined) => { const h = Number.parseInt(t ?? "", 10); if (Number.isNaN(h)) return ""; return `${h % 12 || 12}:${(t ?? "").slice(3, 5)} ${h < 12 ? "ص" : "م"}`; };

/* ---------- حصص اليوم ---------- */
export const LessonCard: React.FC<{ l: Lesson; onOpen: (l: Lesson) => void; first?: boolean }> = ({ l, onOpen, first }) => (
  <Pressable accessibilityRole="button" accessibilityLabel={`${l.subject} ${l.section}`} onPress={() => onOpen(l)} style={({ pressed }) => [styles.row, !first && styles.border, pressed && { opacity: 0.8 }]}>
    <View style={styles.time}><AppText variant="label" weight="extrabold" color={COLORS.primary}>{hm(l.start)}</AppText><AppText variant="micro" color={COLORS.mutedForeground}>{l.period}</AppText></View>
    <View style={styles.flex}>
      <AppText variant="bodyStrong" numberOfLines={2}>{l.kind === "daily" ? "التحضير اليومي" : l.subject}</AppText>
      <AppText variant="micro" color={COLORS.mutedForeground} numberOfLines={2}>{`${l.section}${l.substitute ? " · حصة بديلة" : ""}${l.absent ? ` · ${l.absent} غائب` : ""}${l.late ? ` · ${l.late} متأخر` : ""}`}</AppText>
    </View>
    <Pill label={LESSON_STATUS[l.status ?? "none"] ?? "لم يُرصد"} tone={l.status === "approved" ? "success" : l.status === "draft" ? "accent" : "muted"} />
  </Pressable>
);

const hmShort = (t: string | null) => hm(t).replace(/^0/, "");

export const TodayLessons: React.FC<{ onBack?: () => void; embedded?: boolean; onOpen: (l: Lesson) => void }> = ({ onBack, embedded, onOpen }) => {
  const today = riyadhToday();
  const q = useLoad(() => fetchMyLessons(today), [today]);
  const list = q.data ?? [];
  const done = list.filter((l) => l.status === "approved").length;
  const ratio = list.length ? done / list.length : 0;
  const [ty, tm, td] = today.split("-");
  const body = (
    <DataState loading={q.loading} error={q.error} empty={!list.length} emptyTitle="لا توجد حصص لك اليوم" onRetry={q.reload}>
      <View style={styles.hero}>
        <View pointerEvents="none" style={styles.heroC1} /><View pointerEvents="none" style={styles.heroC2} />
        <View style={styles.heroTop}>
          <View style={styles.heroTitle}><View style={styles.heroIcon}><CalendarCheck size={18} color="#0F5145" /></View><AppText weight="extrabold" color="#0F2A25" style={{ fontSize: 20, lineHeight: 28 }}>تحضير اليوم</AppText></View>
          <View style={styles.dateChip}><AppText weight="extrabold" color="#FFFFFF" style={{ fontSize: 14, lineHeight: 20 }}>{`${DAY_NAMES[riyadhWeekday(new Date())] ?? ""} ${ty}/${tm}/${td}`}</AppText></View>
        </View>
        <View style={styles.heroMid}>
          <View style={styles.heroCount}>
            <AppText weight="extrabold" color="#0F2A25" style={{ fontSize: 26, lineHeight: 32 }}>{done}</AppText>
            <AppText color="#6B7F79" style={{ fontSize: 14, lineHeight: 32 }}>{" من "}</AppText>
            <AppText weight="extrabold" color="#0F2A25" style={{ fontSize: 26, lineHeight: 32 }}>{list.length}</AppText>
            <AppText color="#6B7F79" style={{ fontSize: 14, lineHeight: 32 }}>{" حصص"}</AppText>
          </View>
          <AppText weight="extrabold" color="#0F5145" style={{ fontSize: 14, lineHeight: 20 }}>{`${Math.round(ratio * 100)}% مكتمل`}</AppText>
        </View>
        <View style={styles.hTrack}><View style={[styles.hFill, { width: `${Math.max(ratio, 0.04) * 100}%` }]} /></View>
      </View>
      <View style={styles.secRow}><View style={styles.secBar} /><AppText weight="extrabold" color="#0F2A25" style={{ fontSize: 17, lineHeight: 24 }}>حصص اليوم</AppText></View>
      <View style={{ gap: 12 }}>
        {list.map((l, i) => {
          const st2 = l.status === "approved" ? { t: "تم التحضير", bg: "#E3F2EC", fg: "#0F5145" } : l.status === "draft" ? { t: "قيد الرصد", bg: "#FFEBD3", fg: "#B45309" } : { t: "لم يبدأ", bg: "#EEF1F0", fg: "#6B7F79" };
          const mins = l.end ? Math.max(0, Math.round((Date.parse(`1970-01-01T${l.end}`) - Date.parse(`1970-01-01T${l.start}`)) / 60000)) : 0;
          const foot = l.status === "approved"
            ? (l.present != null ? `${l.present} حاضر · ${l.absent} غائب · ${l.late} متأخر` : [l.absent ? `${l.absent} غائب` : "", l.late ? `${l.late} متأخر` : ""].filter(Boolean).join(" · ") || "لا غياب")
            : l.status === "draft" ? (l.total != null ? `${l.total} طالباً بانتظار الرصد` : "بانتظار الرصد")
            : [mins ? `${mins} دقيقة` : "", l.total != null ? `${l.total} طالباً` : ""].filter(Boolean).join(" · ") || "بانتظار الرصد";
          return (
            <View key={l.slot_id + (l.kind ?? "")} style={styles.lcard}>
              <View style={styles.lrow}>
                <View style={styles.pcol}><View style={styles.pdot}><AppText weight="extrabold" color="#FFFFFF" style={{ fontSize: 18, lineHeight: 26 }}>{PERIOD_NUM[l.period] ?? i + 1}</AppText></View><AppText color="#6B7F79" style={{ fontSize: 11, lineHeight: 16 }}>{hmShort(l.start)}</AppText></View>
                <View style={styles.sicon}>{l.subject.includes("رياض") ? <Calculator size={22} color="#0F5145" /> : <BookOpen size={22} color="#0F5145" />}</View>
                <View style={styles.flex}>
                  <AppText weight="extrabold" color="#0F2A25" numberOfLines={1} style={{ fontSize: 17, lineHeight: 24 }}>{l.kind === "daily" ? "التحضير اليومي" : l.subject}</AppText>
                  <AppText color="#6B7F79" numberOfLines={1} style={{ fontSize: 13, lineHeight: 19 }}>{[l.section, l.room ? `قاعة ${l.room}` : null, l.substitute ? "حصة بديلة" : null].filter(Boolean).join(" · ")}</AppText>
                </View>
                <View style={[styles.badge, { backgroundColor: st2.bg }]}><AppText weight="bold" color={st2.fg} style={{ fontSize: 12, lineHeight: 18 }}>{st2.t}</AppText></View>
              </View>
              <View style={styles.lfoot}>
                <AppText color="#6B7F79" style={[styles.flex, { fontSize: 13, lineHeight: 19 }]}>{foot}</AppText>
                <Pressable onPress={() => onOpen(l)} accessibilityRole="button" style={[styles.lbtn, l.status === "approved" ? styles.lbtnSoft : null]}>
                  <AppText weight="extrabold" color={l.status === "approved" ? "#0F5145" : "#FFFFFF"} style={{ fontSize: 14, lineHeight: 20 }}>{l.status === "approved" ? "عرض" : l.status === "draft" ? "متابعة الرصد" : "بدء التحضير"}</AppText>
                </Pressable>
              </View>
            </View>
          );
        })}
      </View>
    </DataState>
  );
  if (embedded) return body;
  return <SubScreen title="تحضير الحصص" eyebrow="رصد حضور حصص اليوم" onBack={onBack} refreshing={q.loading} onRefresh={q.reload}>{body}</SubScreen>;
};

/** رصد حضور حصة: المسودة تبدأ بالجميع حاضرين، المعلم يغيّر ثم يعتمد — القواعد كلها في دوال la_* بالخادم. */
export const LessonAttendance: React.FC<{ lesson: Lesson; onBack: () => void }> = ({ lesson, onBack }) => {
  const today = riyadhToday();
  const [id, setId] = useState<string | null>(lesson.session_id);
  const [openErr, setOpenErr] = useState<string | null>(null);
  useEffect(() => {
    if (id) return;
    openLesson(lesson.slot_id, today).then(setId).catch((e) => setOpenErr(errorText(e)));
  }, [id, lesson.slot_id, today]);
  const q = useLoad(() => (id ? fetchLesson(id) : Promise.resolve(null)), [id]);
  const [marks, setMarks] = useState<Record<string, MarkStatus>>({});
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ tone: "success" | "error"; text: string } | null>(null);
  const [showAll, setShowAll] = useState(false);
  useEffect(() => { if (q.data) setMarks(Object.fromEntries(q.data.marks.map((m) => [m.student_id, m.status]))); }, [q.data]);
  const d = q.data;
  const counts = useMemo(() => countMarks(marks), [marks]);
  const changes = d ? changedMarks(d.marks, marks) : [];
  const approved = d?.status === "approved";

  async function run(approve: boolean) {
    if (!d) return;
    if (approved && changes.length && !reason.trim()) { setMsg({ tone: "error", text: "اكتب سبب التعديل بعد الاعتماد" }); return; }
    setBusy(true); setMsg(null);
    try {
      let rev = d.rev;
      if (changes.length) rev = await saveLesson(d.id, d.rev, changes, approved ? reason.trim() : null);
      if (approve && !approved) await approveLesson(d.id, rev);
      setMsg({ tone: "success", text: approve ? "اعتُمد التحضير" : "حُفظت التغييرات" }); setReason(""); q.reload();
    } catch (e) { setMsg({ tone: "error", text: errorText(e) }); } finally { setBusy(false); }
  }

  const [lessonNote, setLessonNote] = useState("");
  const insets = useSafeAreaInsets();
  const eyebrow = lesson.kind === "daily" ? `${lesson.section} · ${lesson.period}` : [lesson.subject, lesson.section.trim() ? `الصف ${lesson.section}` : "", PERIOD_NUM[lesson.period] ? `الحصة ${PERIOD_NUM[lesson.period]}` : lesson.period, t12(lesson.start)].filter(Boolean).join(" · ");
  const approveFooter = d && d.can_edit && !approved ? (
    <View style={[styles.footerBar, { paddingBottom: insets.bottom + 12 }]}>
      <Pressable onPress={() => void run(true)} disabled={busy} accessibilityRole="button" accessibilityLabel="اعتماد التحضير" style={({ pressed }) => [styles.footerBtn, pressed && { opacity: 0.88 }]}>
        <Check size={20} color="#FFFFFF" /><AppText weight="extrabold" color="#FFFFFF" style={{ fontSize: 16, lineHeight: 22 }}>اعتماد التحضير</AppText>
      </Pressable>
    </View>
  ) : null;
  return (
    <SubScreen title={lesson.kind === "daily" ? "التحضير اليومي" : "تحضير الحصة"} eyebrow={eyebrow} onBack={onBack} refreshing={q.loading} onRefresh={q.reload} footer={approveFooter}
      action={<Pressable onPress={q.reload} accessibilityRole="button" accessibilityLabel="خيارات التحضير" style={({ pressed }) => [styles.menuBtn, pressed && { backgroundColor: "#DCEFE7" }]}><MoreVertical size={20} color="#0F2A25" /></Pressable>}>
      {openErr ? <Notice tone="error">{openErr}</Notice> : null}
      <DataState loading={!openErr && (!id || q.loading) && !d} error={q.error} empty={!!d && !d.marks.length} emptyTitle="لا يوجد طلاب في هذه الشعبة" onRetry={q.reload}>
        {d ? (
          <>
            <View style={styles.statRow}>
              {([["present", "حاضر", Check, "#E3F2EC", "#0F5145"], ["absent", "غائب", X, "#FCE4E6", "#C0283A"], ["late", "متأخر", Clock3, "#FFEBD3", "#B45309"]] as const).map(([k, label, Ic, bg, fg]) => (
                <View key={k} style={styles.statTile}><View style={[styles.statIcon, { backgroundColor: bg }]}><Ic size={20} color={fg} /></View><AppText weight="extrabold" color="#0F2A25" style={{ fontSize: 26, lineHeight: 34 }}>{counts[k]}</AppText><AppText color="#6B7F79" style={{ fontSize: 13, lineHeight: 19 }}>{label}</AppText></View>
              ))}
            </View>
            {approved ? <Notice tone="success">التحضير معتمد. أي تعديل الآن يحتاج سببًا ويُسجّل في السجل.</Notice> : null}
            <View style={styles.secRow}><View style={styles.secBar} /><AppText weight="extrabold" color="#0F2A25" style={{ fontSize: 17, lineHeight: 24 }}>{`الطلاب (${d.marks.length})`}</AppText></View>
            <View style={styles.panel}>
              {(showAll ? d.marks : d.marks.slice(0, 9)).map((m, i) => {
                const s2 = marks[m.student_id] ?? m.status;
                const SEQ = [2, 3, 1, 0, 4, 3, 2, 1, 0];
                const tint = TINTS[SEQ[i] ?? i % TINTS.length]!;
                return (
                  <View key={m.student_id} style={i > 0 && styles.sborder}>
                  <View style={styles.srow}>
                    <View style={[styles.av, { backgroundColor: tint.bg }]}><AppText weight="extrabold" color={tint.fg} style={{ fontSize: 18, lineHeight: 26 }}>{m.name.trim().charAt(0)}</AppText></View>
                    <AppText weight="extrabold" color="#0F2A25" numberOfLines={1} style={[styles.flex, { fontSize: 16, lineHeight: 22 }]}>{m.name}</AppText>
                    <View style={styles.segs}>
                      {([["present", "حاضر", "#E3F2EC", "#0F5145", "#0F5145"], ["absent", "غائب", "#FCE4E6", "#C0283A", "#C0283A"], ["late", "متأخر", "#FFEBD3", "#B45309", "#B45309"]] as const).map(([k, label, bg, fg, bd]) => {
                        const on = s2 === k;
                        return (
                          <Pressable key={k} disabled={!d.can_edit || busy} accessibilityRole="button" accessibilityState={{ selected: on }} accessibilityLabel={`${m.name}: ${label}`}
                            onPress={() => setMarks((x) => ({ ...x, [m.student_id]: k }))} style={[styles.seg, on && { backgroundColor: bg, borderColor: bd }]}>
                            <AppText weight={on ? "extrabold" : "medium"} color={on ? fg : "#8A9B96"} style={{ fontSize: 13, lineHeight: 18 }}>{label}</AppText>
                          </Pressable>
                        );
                      })}
                    </View>
                  </View>
                  {m.note ? <View style={styles.noteBar}><MessageSquare size={14} color="#B45309" /><AppText color="#B45309" style={{ fontSize: 12, lineHeight: 18 }}>{m.note}</AppText></View> : null}
                  </View>
                );
              })}
              {!showAll && d.marks.length > 9 ? (
                <Pressable onPress={() => setShowAll(true)} accessibilityRole="button" accessibilityLabel={`عرض باقي الطلاب (${d.marks.length - 9})`} style={[styles.srow, styles.sborder, { justifyContent: "center" }]}>
                  <AppText weight="bold" color="#0F5145" style={{ fontSize: 14, lineHeight: 20 }}>{`عرض باقي الطلاب (${d.marks.length - 9})`}</AppText>
                  <ChevronDown size={18} color="#0F5145" />
                </Pressable>
              ) : null}
            </View>
            <View style={styles.secRow}><View style={styles.secBar} /><AppText weight="extrabold" color="#0F2A25" style={{ fontSize: 17, lineHeight: 24 }}>ملاحظات الحصة</AppText></View>
            <View style={styles.notesCard}>
              <ScaledTextInput multiline value={lessonNote} onChangeText={setLessonNote} placeholder="أضف ملاحظة عامة عن الحصة (اختياري)" placeholderTextColor="#8A9B96" accessibilityLabel="ملاحظات الحصة" style={styles.notesInput} />
            </View>
            {lesson.kind === "lesson" ? <SectionToday slot={lesson.slot_id} /> : null}
            {approved && changes.length ? <TextField label="سبب التعديل" value={reason} onChangeText={setReason} /> : null}
            {msg ? <Notice tone={msg.tone}>{msg.text}</Notice> : null}
            {d.can_edit ? (
              <View style={styles.actions}>
                {approved && changes.length ? <Button title={`حفظ ${changes.length} تغيير`} variant="secondary" disabled={busy} onPress={() => void run(false)} /> : null}
              </View>
            ) : <Notice tone="info">لا يمكنك تعديل هذا التحضير.</Notice>}
          </>
        ) : null}
      </DataState>
    </SubScreen>
  );
};

/* ---------- جدولي ---------- */
export const TeacherSchedule: React.FC<{ onBack?: () => void }> = ({ onBack }) => {
  const { active } = useAuth();
  const today = riyadhToday();
  const q = useLoad(() => fetchMyTimetable(active?.schoolId ?? "", today), [active?.schoolId, today]);
  const byDay = useMemo(() => slotsByDay(q.data ?? []), [q.data]);
  const days = [...byDay.keys()];
  const wd = riyadhWeekday(new Date());
  const [day, setDay] = useState<string>("");
  useEffect(() => { if (days.length && !days.includes(Number(day))) setDay(String(days.includes(wd) ? wd : days[0])); }, [days.join(","), wd]);
  const rows = byDay.get(Number(day)) ?? [];
  return (
    <SubScreen title="جدولي" eyebrow="الجدول المنشور الساري" onBack={onBack} refreshing={q.loading} onRefresh={q.reload}>
      <DataState loading={q.loading} error={q.error} empty={!q.data?.length} emptyTitle="لا توجد حصص لك في الجدول المنشور" onRetry={q.reload}>
        <Chips label="الأيام" value={day} onChange={setDay} items={days.map((d) => ({ key: String(d), label: DAY_NAMES[d] ?? "" }))} />
        <AppText variant="caption" color={COLORS.mutedForeground}>{`${q.data?.length ?? 0} حصة أسبوعيًا · ${rows.length} في هذا اليوم`}</AppText>
        <Panel>
          {rows.map((s, i) => (
            <View key={s.id} style={[styles.row, i > 0 && styles.border]}>
              <View style={styles.time}><AppText variant="label" weight="extrabold" color={COLORS.primary}>{hm(s.start)}</AppText><AppText variant="micro" color={COLORS.mutedForeground}>{s.period}</AppText></View>
              <View style={styles.flex}>
                <AppText variant="bodyStrong" numberOfLines={2}>{s.subject}</AppText>
                <AppText variant="micro" color={COLORS.mutedForeground} numberOfLines={2}>{[s.section, s.room].filter((x) => x.trim()).join(" · ")}</AppText>
              </View>
            </View>
          ))}
        </Panel>
      </DataState>
    </SubScreen>
  );
};

/* ---------- الواجبات والاختبارات ---------- */
const hourLabel = (v: string) => { try { return new Intl.DateTimeFormat("ar-SA-u-ca-gregory-nu-latn", { timeZone: "Asia/Riyadh", hour: "numeric", minute: "2-digit" }).format(new Date(v)); } catch { return ""; } };
const dueLabel = (v: string) => { try { return new Intl.DateTimeFormat("ar-SA-u-ca-gregory-nu-latn", { timeZone: "Asia/Riyadh", weekday: "long", day: "numeric", month: "long" }).format(new Date(v)).replace(/،/g, " "); } catch { return ""; } };
export const TeacherHomework: React.FC<{ onBack: () => void }> = ({ onBack }) => {
  const { active } = useAuth();
  const [filter, setFilter] = useState<"all" | "homework" | "test">("all");
  const [open, setOpen] = useState<string | null>(null);
  const [creating, setCreating] = useState<null | "homework" | "test">(null);
  const [note, setNote] = useState<string | null>(null);
  const hq = useLoad(() => fetchTeacherHomework(active?.schoolId ?? "", "homework"), [active?.schoolId, open, creating]);
  const tq = useLoad(() => fetchTeacherHomework(active?.schoolId ?? "", "test"), [active?.schoolId, open, creating]);
  const courses = useLoad(() => fetchCopyCourses(active?.schoolId ?? ""), [active?.schoolId]);
  const [rcourse, setRcourse] = useState("");
  const loading = hq.loading || tq.loading;
  const err = hq.error || tq.error;
  const all = [...(hq.data ?? []).map((h) => ({ ...h, k: "homework" as const })), ...(tq.data ?? []).map((h) => ({ ...h, k: "test" as const }))];
  const rows = all.filter((h) => filter === "all" || h.k === filter);
  const nOpen = all.filter((h) => h.status === "published" && !h.to_grade).length;
  const nWait = all.filter((h) => (h.to_grade ?? 0) > 0).length;
  const nDone = all.length - nOpen - nWait;
  if (creating === "test") return <NewTest onBack={() => setCreating(null)} onCreated={(id, m) => { setCreating(null); setNote(m); setOpen(id); }} />;
  if (creating) return <NewHomework onBack={() => setCreating(null)} onCreated={(id, m) => { setCreating(null); setNote(m); setOpen(id); }} />;
  if (open) return <HomeworkDetail id={open} role="teacher" onBack={() => setOpen(null)} />;
  const reload = () => { hq.reload(); tq.reload(); };
  const insets = useSafeAreaInsets();
  const sorted = [...rows].sort((a, b) => (b.created_at ?? "").localeCompare(a.created_at ?? ""));
  return (
    <View style={styles.hwPage}>
      <ScrollView style={styles.flex} keyboardShouldPersistTaps="handled"
        refreshControl={<RefreshControl refreshing={loading} onRefresh={reload} tintColor="#0F5145" />}
        contentContainerStyle={[styles.hwContent, { paddingTop: insets.top + 12 }]}>
      <View style={styles.hwHead}>
        <View style={styles.flex}>
          <AppText weight="extrabold" color="#0F2A25" numberOfLines={1} style={{ fontSize: 24, lineHeight: 32 }}>الواجبات والاختبارات</AppText>
          <AppText color="#6B7F79" numberOfLines={1} style={{ fontSize: 13, lineHeight: 19 }}>التقييمات والتصحيح</AppText>
        </View>
        <Pressable onPress={() => { setNote(null); setCreating("homework"); }} accessibilityRole="button" accessibilityLabel="إضافة واجب أو اختبار" style={({ pressed }) => [styles.addBtn, pressed && { opacity: 0.88 }]}><Plus size={24} color="#FFFFFF" /></Pressable>
      </View>
      <View style={styles.statRow}>
        {([[nOpen, "مفتوحة", "#0F5145"], [nWait, "بانتظار التصحيح", "#B45309"], [nDone, "مصححة", "#2F55C8"]] as const).map(([n, l, c]) => (
          <View key={l} style={[styles.statTile, { paddingVertical: 14 }]}><AppText weight="extrabold" color={c} style={{ fontSize: 32, lineHeight: 40 }}>{n}</AppText><AppText color="#6B7F79" style={{ fontSize: 12, lineHeight: 18 }}>{l}</AppText></View>
        ))}
      </View>
      <View style={styles.newRow}>
        <Pressable onPress={() => { setNote(null); setCreating("homework"); }} accessibilityRole="button" style={[styles.newBtn, { backgroundColor: "#0F5145" }]}><Plus size={20} color="#FFFFFF" /><AppText weight="extrabold" color="#FFFFFF" style={{ fontSize: 16, lineHeight: 22 }}>واجب جديد</AppText></Pressable>
        <Pressable onPress={() => { setNote(null); setCreating("test"); }} accessibilityRole="button" style={[styles.newBtn, { backgroundColor: "#FFFFFF" }]}><Plus size={20} color="#0F2A25" /><AppText weight="extrabold" color="#0F2A25" style={{ fontSize: 16, lineHeight: 22 }}>اختبار جديد</AppText></Pressable>
      </View>
      <View style={styles.pills}>
        {([["all", "الكل"], ["homework", "الواجبات"], ["test", "الاختبارات"]] as const).map(([k, l]) => (
          <Pressable key={k} onPress={() => setFilter(k)} accessibilityRole="button" accessibilityState={{ selected: filter === k }} style={[styles.pill, filter === k && styles.pillOn]}><AppText weight="extrabold" color={filter === k ? "#0F5145" : "#0F2A25"} style={{ fontSize: 15, lineHeight: 22 }}>{l}</AppText></Pressable>
        ))}
      </View>
      {note ? <Notice tone="success">{note}</Notice> : null}
      <View style={{ gap: 10 }}>
        <SelectField label="تقارير الواجبات: المقرر" value={rcourse || null} onChange={setRcourse} placeholder="اختر مقررًا لتصدير تقاريره"
          options={(courses.data ?? []).map((c) => ({ value: c.id, label: `${c.subjects?.name ?? ""} — ${c.sections?.name ?? ""}` }))} />
        {rcourse ? <ReportBar key={rcourse} course={rcourse} kinds={["homework", "submissions", "pending", "results"]} /> : <AppText color="#6B7F79" style={{ fontSize: 12, lineHeight: 18 }}>اختر مقررًا لتصدير تقاريره.</AppText>}
      </View>
      <View style={styles.secRow}><View style={styles.secBar} /><AppText weight="extrabold" color="#0F2A25" style={{ fontSize: 17, lineHeight: 24 }}>الأحدث</AppText></View>
      <DataState loading={loading && !all.length} error={err} empty={!rows.length} emptyTitle="لا توجد عناصر" onRetry={reload}>
        <View style={{ gap: 12 }}>
          {sorted.map((h) => {
            const t = h.targets ?? 0; const sub = h.submitted ?? 0; const ratio = t ? sub / t : 0;
            const fullGraded = t > 0 && sub >= t && !(h.to_grade ?? 0);
            const doneState = h.status === "closed" || (h.status === "published" && fullGraded);
            const badge = (h.to_grade ?? 0) > 0 ? { t: "بانتظار التصحيح", bg: "#FFEBD3", fg: "#B45309" } : doneState ? { t: "تم التصحيح", bg: "#EEF1F0", fg: "#6B7F79" } : h.status === "published" ? { t: "مفتوح", bg: "#E3F2EC", fg: "#0F5145" } : h.status === "scheduled" ? { t: "مجدول", bg: "#E4ECFD", fg: "#2F55C8" } : { t: HW_STATUS[h.status] ?? h.status, bg: "#EEF1F0", fg: "#6B7F79" };
            const pastDue = h.due_at ? h.due_at.slice(0, 10) < riyadhToday() : false;
            const isTest = h.k === "test";
            const due = h.due_at ? (isTest ? dueLabel(h.due_at) : pastDue ? `انتهى ${dayMonth(h.due_at.slice(0, 10))}` : `التسليم ${dueLabel(h.due_at)}`) : null;
            return (
              <Pressable key={h.id} accessibilityRole="button" accessibilityLabel={h.title} onPress={() => setOpen(h.id)} style={[styles.lcard, { paddingVertical: 15 }]}>
                <View style={styles.lrow}>
                  <View style={[styles.sicon, { backgroundColor: isTest ? "#EFE7FD" : "#FFEBD3", width: 48, height: 48, borderRadius: 16 }]}>{isTest ? <FileText size={22} color="#6D3FD1" /> : <ClipboardList size={22} color="#B45309" />}</View>
                  <View style={styles.flex}>
                    <AppText weight="extrabold" color="#0F2A25" numberOfLines={2} style={{ fontSize: 17, lineHeight: 24 }}>{h.title}</AppText>
                    <AppText color="#6B7F79" numberOfLines={2} style={{ fontSize: 13, lineHeight: 19 }}>{[h.section ? `الصف ${h.section}` : null, due].filter(Boolean).join(" · ")}</AppText>
                  </View>
                  <View style={[styles.badge, { backgroundColor: badge.bg }]}><AppText weight="bold" color={badge.fg} style={{ fontSize: 12, lineHeight: 18 }}>{badge.t}</AppText></View>
                </View>
                <View style={styles.heroMid}>
                  <AppText color="#6B7F79" style={{ fontSize: 14, lineHeight: 20 }}>{h.status === "scheduled" || !t ? "لم يبدأ بعد" : `${sub} من ${t} ${doneState ? "مصحح" : "تسليم"}`}</AppText>
                  <AppText weight="extrabold" color="#0F5145" style={{ fontSize: 13, lineHeight: 18 }}>{`${Math.round(ratio * 100)}%`}</AppText>
                </View>
                <View style={styles.hTrack}><View style={[styles.hFill, { width: `${Math.max(ratio, 0.03) * 100}%` }]} /></View>
              </Pressable>
            );
          })}
        </View>
      </DataState>
      </ScrollView>
    </View>
  );
};

/* ---------- التكليفات ---------- */
export const TeacherTasks: React.FC<{ onBack: () => void }> = ({ onBack }) => {
  const { active } = useAuth();
  const q = useLoad(() => fetchMyTasks(active?.schoolId ?? ""), [active?.schoolId]);
  const [f, setF] = useState<"all" | "task" | "committee" | "late">("all");
  const today = riyadhToday();
  const all = q.data ?? [];
  const isLate = (t: (typeof all)[number]) => t.status !== "done" && !!t.due_date && t.due_date < today;
  const isCommittee = (t: (typeof all)[number]) => t.title.startsWith("لجنة");
  const nLate = all.filter(isLate).length;
  const nDo = all.filter((t) => t.status !== "done" && !isLate(t)).length;
  const rows = f === "late" ? all.filter(isLate) : f === "task" ? all.filter((t) => !isCommittee(t)) : f === "committee" ? all.filter(isCommittee) : all;
  return (
    <SubScreen title="التكليفات" eyebrow="مهام ولجان مدرسية" onBack={onBack} refreshing={q.loading} onRefresh={q.reload} action={<OverflowBtn />}>
      <View style={[styles.hero, { marginTop: 12 }]}>
        <View style={styles.statRow}>
          {([[all.length, "إجمالي التكليفات", "#0F5145"], [nDo, "قيد التنفيذ", "#2F55C8"], [nLate, "متأخرة", "#C0283A"]] as const).map(([n, l, c]) => (
            <View key={l} style={[styles.statTile, { paddingVertical: 18, backgroundColor: "#F5FAF8" }]}><AppText weight="extrabold" color={c} style={{ fontSize: 30, lineHeight: 38 }}>{n}</AppText><AppText color="#6B7F79" style={{ fontSize: 12, lineHeight: 18 }}>{l}</AppText></View>
          ))}
        </View>
      </View>
      <View style={styles.pills}>
        {([["all", "الكل"], ["task", "المهام"], ["committee", "اللجان"], ["late", "المتأخرة"]] as const).map(([k, l]) => (
          <Pressable key={l} onPress={() => setF(k)} accessibilityRole="button" accessibilityState={{ selected: f === k }} style={[styles.pill, { paddingHorizontal: 16 }, f === k && styles.pillOn]}><AppText weight="extrabold" color={f === k ? "#0F5145" : "#0F2A25"} style={{ fontSize: 15, lineHeight: 22 }}>{l}</AppText></Pressable>
        ))}
      </View>
      <View style={styles.secRow}><View style={styles.secBar} /><AppText weight="extrabold" color="#0F2A25" style={{ fontSize: 17, lineHeight: 24 }}>تكليفاتي</AppText></View>
      <DataState loading={q.loading} error={q.error} empty={!rows.length} emptyTitle="لا توجد تكليفات مسندة إليك" onRetry={q.reload}>
        <View style={{ gap: 12 }}>
          {rows.map((t) => {
            const l2 = isLate(t); const pr = Math.max(0, Math.min(100, t.progress ?? 0));
            const badge = l2 ? { t: "متأخرة", bg: "#FCE4E6", fg: "#C0283A" } : t.status === "done" ? { t: "مكتملة", bg: "#E3F2EC", fg: "#0F5145" } : t.status === "new" ? { t: "جديدة", bg: "#FFF4DE", fg: "#B45309" } : { t: TASK_STATUS[t.status] ?? t.status, bg: "#E4ECFD", fg: "#2F55C8" };
            const when = t.due_date ? `${l2 ? "انتهى الموعد" : t.status === "done" ? "مكتملة" : t.status === "new" ? "تبدأ" : "آخر موعد"} ${dayMonth(t.due_date)}` : "بلا موعد";
            return (
              <View key={t.id} style={styles.lcard}>
                <View style={styles.lrow}>
                  <View style={[styles.sicon, { width: 52, height: 52, borderRadius: 18, backgroundColor: l2 ? "#FCE4E6" : t.status === "done" ? "#E3F2EC" : t.status === "new" ? "#FFEBD3" : isCommittee(t) ? "#EFE7FD" : "#FFEBD3" }]}>{l2 ? <FileText size={24} color="#C0283A" /> : t.status === "done" ? <ShieldCheck size={24} color="#0F5145" /> : t.status === "new" ? <Flag size={24} color="#B45309" /> : isCommittee(t) ? <Users size={24} color="#6D3FD1" /> : <ClipboardList size={24} color="#B45309" />}</View>
                  <View style={styles.flex}>
                    <AppText weight="extrabold" color="#0F2A25" numberOfLines={2} style={{ fontSize: 17, lineHeight: 24 }}>{t.title}</AppText>
                    <AppText color="#6B7F79" numberOfLines={1} style={{ fontSize: 13, lineHeight: 19 }}>{t.assigner_name ? `${isCommittee(t) ? "لجنة" : "مهمة"} · ${t.assigner_name}` : "مهمة"}</AppText>
                  </View>
                  <View style={[styles.badge, { backgroundColor: badge.bg }]}><AppText weight="bold" color={badge.fg} style={{ fontSize: 12, lineHeight: 18 }}>{badge.t}</AppText></View>
                </View>
                <View style={styles.heroMid}>
                  <View style={styles.whenRow}><AppText color="#6B7F79" style={{ fontSize: 14, lineHeight: 20 }}>{when}</AppText><Clock3 size={15} color="#6B7F79" /></View>
                  <AppText weight="extrabold" color="#0F5145" style={{ fontSize: 13, lineHeight: 18 }}>{`${pr}%`}</AppText>
                </View>
                <View style={styles.hTrack}><View style={[styles.hFill, { width: `${Math.max(pr, 3)}%`, backgroundColor: l2 ? "#E5483D" : "#0F5145" }]} /></View>
              </View>
            );
          })}
        </View>
      </DataState>
    </SubScreen>
  );
};

/* ---------- المناوبات ---------- */
const dClock = (t: string | null, suf = true) => { if (!t) return ""; const h = Number(t.slice(0, 2)); return `${(h % 12) || 12}:${t.slice(3, 5)}${suf ? ` ${h < 12 ? "ص" : "م"}` : ""}`; };
const dRange = (d: Duty) => (d.start_time && d.end_time ? `${dClock(d.start_time, false)} - ${dClock(d.end_time)}` : dClock(d.start_time));
const dDay = (d: string) => DAY_NAMES[new Date(d + "T00:00:00Z").getUTCDay()];

export const TeacherDuties: React.FC<{ onBack: () => void }> = ({ onBack }) => {
  const { active } = useAuth();
  const today = riyadhToday();
  const q = useLoad(() => fetchMyDuties(active?.schoolId ?? "", addDays(today, -7), addDays(today, 30)), [active?.schoolId, today]);
  const [busy, setBusy] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [note, setNote] = useState("");
  const [pick, setPick] = useState<string | null>(null);
  const duties = q.data ?? [];
  const documented = (d: Duty) => d.exec_status === "done";
  const todayDuty = duties.find((d) => d.date === today) ?? null;
  const week = duties.filter((d) => d.date >= today && d.date <= addDays(today, 7));
  const targets = duties.filter((d) => d.status === "assigned" && d.date <= today && !documented(d));
  const sel = targets.find((d) => d.id === pick) ?? targets[0] ?? null;
  async function act(d: Duty, fn: () => Promise<unknown>) {
    setBusy(d.id); setErr(null);
    try { await fn(); setNote(""); q.reload(); } catch (e) { setErr(errorText(e)); } finally { setBusy(null); }
  }
  const chip = (d: Duty) => documented(d)
    ? { t: "تم التوثيق", bg: "#E3F2EC", fg: "#0F5145" }
    : { t: "لم تبدأ", bg: "#EEF1F0", fg: "#6B7F79" };
  return (
    <SubScreen title="المناوبات" eyebrow="جدول المناوبة والتوثيق" onBack={onBack} refreshing={q.loading} onRefresh={q.reload} action={<OverflowBtn />}>
      {err ? <Notice tone="error">{err}</Notice> : null}
      <View style={styles.dayStrip}>
        {[0, 1, 2, 3, 4].map((i) => { const d = addDays(today, i); const on = i === 0; return (
          <View key={d} style={[styles.dayTile, on && styles.dayTileOn]}>
            <AppText weight="bold" color={on ? "#FFFFFF" : "#0F2A25"} style={{ fontSize: 12, lineHeight: 18 }}>{dDay(d)}</AppText>
            <AppText weight="extrabold" color={on ? "#FFFFFF" : "#0F2A25"} style={{ fontSize: 20, lineHeight: 28 }}>{Number(d.slice(8))}</AppText>
          </View> ); })}
      </View>
      <DataState loading={q.loading} error={q.error} empty={!duties.length} emptyTitle="لا توجد مناوبات" emptyHint="ستظهر مناوباتك هنا بعد نشر الجدول." onRetry={q.reload}>
        {todayDuty ? (
          <View style={[styles.hero, { backgroundColor: "#FFFFFF", borderColor: "#EDF3F0" }]}>
            <View style={styles.lrow}>
              <View style={[styles.badge, { backgroundColor: chip(todayDuty).bg, flexDirection: "row", alignItems: "center", gap: 4 }]}>{documented(todayDuty) ? <Check size={12} color={chip(todayDuty).fg} /> : null}<AppText weight="bold" color={chip(todayDuty).fg} style={{ fontSize: 12, lineHeight: 18 }}>{chip(todayDuty).t}</AppText></View>
              <AppText color="#6B7F79" style={[styles.flex, { fontSize: 13, lineHeight: 19, textAlign: "right" }]}>{`مناوبة اليوم · ${dDay(todayDuty.date)} ${dayMonth(todayDuty.date)}`}</AppText>
            </View>
            <AppText weight="extrabold" color="#0F2A25" style={{ fontSize: 24, lineHeight: 32 }}>{todayDuty.post}</AppText>
            <View style={styles.whenRow}><AppText color="#0F2A25" style={{ fontSize: 15, lineHeight: 22 }}>{dRange(todayDuty)}</AppText><Clock3 size={17} color="#0F5145" /></View>
          </View>
        ) : null}
        {week.length ? (
          <>
            <View style={styles.secRow}><View style={styles.secBar} /><AppText weight="extrabold" color="#0F2A25" style={{ fontSize: 17, lineHeight: 24 }}>جدول الأسبوع</AppText></View>
            <View style={{ gap: 12 }}>
              {week.map((d) => { const a = dutyActions(d, today); const c = chip(d); return (
                <View key={d.id} style={styles.lcard}>
                  <View style={styles.lrow}>
                    <View style={[styles.sicon, { width: 52, height: 52, borderRadius: 18 }]}><Clock3 size={24} color="#0F5145" /></View>
                    <View style={styles.flex}>
                      <AppText weight="extrabold" color="#0F2A25" numberOfLines={2} style={{ fontSize: 17, lineHeight: 24 }}>{d.post}</AppText>
                      <AppText color="#6B7F79" numberOfLines={1} style={{ fontSize: 13, lineHeight: 19 }}>{`${dDay(d.date)} · ${dRange(d)}${d.substitute ? " · بديل" : ""}`}</AppText>
                    </View>
                    <View style={[styles.badge, { backgroundColor: c.bg }]}><AppText weight="bold" color={c.fg} style={{ fontSize: 12, lineHeight: 18 }}>{c.t}</AppText></View>
                  </View>
                  {d.cancel_reason ? <AppText variant="caption" color={COLORS.mutedForeground}>{`السبب: ${d.cancel_reason}`}</AppText> : null}
                  {a.ack ? <Button title="إقرار الاستلام" variant="secondary" loading={busy === d.id} onPress={() => void act(d, () => ackDuty(d.id))} /> : null}
                </View> ); })}
            </View>
          </>
        ) : null}
        {sel ? (
          <>
            <View style={styles.secRow}><View style={styles.secBar} /><AppText weight="extrabold" color="#0F2A25" style={{ fontSize: 17, lineHeight: 24 }}>توثيق المناوبة</AppText></View>
            <Panel style={styles.card}>
              <AppText weight="bold" color="#0F2A25" style={{ fontSize: 13, lineHeight: 20 }}>المناوبة</AppText>
              <View style={styles.pillsWrap}>
                {targets.map((d) => (
                  <Pressable key={d.id} accessibilityRole="button" accessibilityState={{ selected: sel.id === d.id }} onPress={() => setPick(d.id)} style={[styles.pill, { height: 40, paddingHorizontal: 14 }, sel.id === d.id && styles.pillOn]}>
                    <AppText weight="extrabold" color={sel.id === d.id ? "#0F5145" : "#0F2A25"} style={{ fontSize: 13, lineHeight: 18 }}>{`${d.post} · ${dDay(d.date)} ${dayMonth(d.date)}`}</AppText>
                  </Pressable>
                ))}
              </View>
              <TextField label="ملاحظات المناوبة" value={note} onChangeText={setNote} multiline placeholder="اكتب ملاحظاتك عن سير المناوبة…" />
              <View style={styles.pairRow}>
                <View style={styles.flex}><Button title="حفظ التوثيق" loading={busy === sel.id} onPress={() => void act(sel, () => execDuty(sel, true, note))} /></View>
                <Button title="تعذر التنفيذ" variant="ghost" disabled={busy === sel.id || !note.trim()} onPress={() => void act(sel, () => execDuty(sel, false, note))} />
              </View>
            </Panel>
          </>
        ) : null}
      </DataState>
    </SubScreen>
  );
};

/* ---------- الاجتماعات ---------- */
export const TeacherMeetings: React.FC<{ onBack: () => void }> = ({ onBack }) => {
  const { active } = useAuth();
  const q = useLoad(() => fetchMyMeetings(active?.schoolId ?? ""), [active?.schoolId]);
  const [room, setRoom] = useState<{ id: string; title: string } | null>(null);
  const [f, setF] = useState<"all" | "today" | "next" | "past">("today");
  if (room) return <MeetingRoom meetingId={room.id} title={room.title} onBack={() => { setRoom(null); q.reload(); }} />;
  const today = riyadhToday();
  const day = (m: { starts_at: string }) => new Date(new Date(m.starts_at).getTime() + 3 * 3600_000).toISOString().slice(0, 10);
  const all = q.data ?? [];
  const rows = all.filter((m) => f === "all" || (f === "today" ? day(m) >= today : f === "next" ? day(m) > today : day(m) < today));
  const todayRows = rows.filter((m) => day(m) === today);
  const nextRows = rows.filter((m) => day(m) > today);
  const pastRows = rows.filter((m) => day(m) < today);
  const clock = (iso: string, suf = true) => { const d = new Date(new Date(iso).getTime() + 3 * 3600_000); const h = d.getUTCHours(); return `${(h % 12) || 12}:${String(d.getUTCMinutes()).padStart(2, "0")}${suf ? ` ${h < 12 ? "ص" : "م"}` : ""}`; };
  const whenLine = (m: (typeof all)[number]) => {
    const part = live_part(m);
    if (day(m) === today) {
      const end = m.duration_min ? new Date(new Date(m.starts_at).getTime() + m.duration_min * 60000).toISOString() : null;
      return [end ? `${clock(m.starts_at, false)} - ${clock(end)}` : clock(m.starts_at), part].filter(Boolean).join(" · ");
    }
    return `${DAY_NAMES[new Date(new Date(m.starts_at).getTime() + 3 * 3600_000).getUTCDay()]} ${dayMonth(day(m))} · ${clock(m.starts_at)}`;
  };
  const live_part = (m: (typeof all)[number]) => (m.live_status === "live" && m.participants ? `${m.participants} مشاركًا` : null);
  const card = (m: (typeof all)[number]) => {
    const live = m.live_status === "live";
    const virtual = m.mode === "virtual";
    return (
      <View key={m.id} style={styles.lcard}>
        <View style={styles.lrow}>
          <View style={[styles.sicon, { width: 52, height: 52, borderRadius: 18, backgroundColor: live ? "#FCE4E6" : m.title.startsWith("لجنة") ? "#E3F2EC" : m.title.includes("الإدارة") ? "#E4ECFD" : "#EFE7FD" }]}>{live ? <Mic size={24} color="#C0283A" /> : m.title.startsWith("لجنة") ? <Users size={24} color="#0F5145" /> : m.title.includes("الإدارة") ? <Building2 size={24} color="#2F55C8" /> : <Users size={24} color="#6D3FD1" />}</View>
          <View style={styles.flex}>
            <AppText weight="extrabold" color="#0F2A25" numberOfLines={2} style={{ fontSize: 17, lineHeight: 24 }}>{m.title}</AppText>
            <AppText color="#6B7F79" numberOfLines={1} style={{ fontSize: 13, lineHeight: 19 }}>{[virtual ? "صوتي" : m.location || "حضوري", m.organizer_name ? `المضيف ${m.organizer_name}` : null].filter(Boolean).join(" · ")}</AppText>
          </View>
          {live ? <View style={[styles.badge, { backgroundColor: "#FCE4E6", flexDirection: "row", alignItems: "center", gap: 4 }]}><Mic size={12} color="#C0283A" /><AppText weight="bold" color="#C0283A" style={{ fontSize: 12, lineHeight: 18 }}>مباشر الآن</AppText></View> : m.status !== "scheduled" ? <View style={[styles.badge, { backgroundColor: "#EEF1F0" }]}><AppText weight="bold" color="#6B7F79" style={{ fontSize: 12, lineHeight: 18 }}>{MEETING_STATUS[m.status] ?? m.status}</AppText></View> : null}
        </View>
        <View style={styles.mfoot}>
          {virtual && m.status === "scheduled" && live ? (
            <Pressable onPress={() => setRoom({ id: m.id, title: m.title })} accessibilityRole="button" style={styles.lbtn}>
              <AppText weight="extrabold" color="#FFFFFF" style={{ fontSize: 14, lineHeight: 20 }}>انضمام</AppText>
            </Pressable>
          ) : virtual && m.status === "scheduled" && m.am_organizer ? (
            <Pressable onPress={() => setRoom({ id: m.id, title: m.title })} accessibilityRole="button" style={[styles.lbtn, styles.lbtnSoft]}>
              <AppText weight="extrabold" color="#0F5145" style={{ fontSize: 14, lineHeight: 20 }}>فتح الغرفة للبدء</AppText>
            </Pressable>
          ) : m.status === "scheduled" ? (
            <Pressable accessibilityRole="button" accessibilityLabel="تذكيري" onPress={() => undefined} style={[styles.lbtn, styles.lbtnSoft]}>
              <AppText weight="extrabold" color="#0F5145" style={{ fontSize: 14, lineHeight: 20 }}>تذكيري</AppText>
            </Pressable>
          ) : null}
          <View style={styles.whenRow}><AppText color="#6B7F79" style={{ fontSize: 13, lineHeight: 19 }}>{whenLine(m)}</AppText><Clock3 size={15} color="#6B7F79" /></View>
        </View>
      </View>
    );
  };
  const section = (t: string, list: typeof all) => list.length ? (
    <>
      <View style={[styles.secRow, { marginTop: 16 }]}><View style={styles.secBar} /><AppText weight="extrabold" color="#0F2A25" style={{ fontSize: 17, lineHeight: 24 }}>{t}</AppText></View>
      <View style={{ gap: 12, marginTop: 10 }}>{list.map(card)}</View>
    </>
  ) : null;
  return (
    <SubScreen title="الاجتماعات" eyebrow="مجالس القسم والإدارة" onBack={onBack} refreshing={q.loading} onRefresh={q.reload} action={<OverflowBtn />}>
      <View style={styles.pills}>
        {([["all", "الكل"], ["today", "اليوم"], ["next", "القادمة"], ["past", "السابقة"]] as const).map(([k, l]) => (
          <Pressable key={k} onPress={() => setF(k)} accessibilityRole="button" accessibilityState={{ selected: f === k }} style={[styles.pill, { paddingHorizontal: 16 }, f === k && styles.pillOn]}><AppText weight="extrabold" color={f === k ? "#0F5145" : "#0F2A25"} style={{ fontSize: 15, lineHeight: 22 }}>{l}</AppText></Pressable>
        ))}
      </View>
      <DataState loading={q.loading} error={q.error} empty={!rows.length} emptyTitle="لا توجد اجتماعات" onRetry={q.reload}>
        {section("اجتماعات اليوم", todayRows)}
        {section("الاجتماعات القادمة", nextRows)}
        {section("الاجتماعات السابقة", pastRows)}
      </DataState>
    </SubScreen>
  );
};

/* ---------- التوجيه/الموهوبين/الخطط/الإشراف ---------- */
const EDU_TABS: EduKind[] = ["talent", "student_plan", "supervision"];
const eduTint = (s: string) => TINTS[[...s].reduce((x, c) => (x + c.charCodeAt(0)) % 997, 0) % TINTS.length]!;
export const EduRecords: React.FC<{ kind: EduKind; onBack: () => void; eyebrow?: string; readOnly?: boolean }> = ({ kind, onBack, eyebrow, readOnly }) => {
  const { active } = useAuth();
  const [k, setK] = useState<EduKind>(EDU_TABS.includes(kind) ? kind : "talent");
  const q = useLoad(() => fetchEdu(active?.schoolId ?? "", k), [active?.schoolId, k]);
  const [open, setOpen] = useState<string | null>(null);
  const [note, setNote] = useState("");
  return (
    <SubScreen title="سجلات التوجيه" eyebrow={eyebrow ?? EDU_TITLE[k]} onBack={onBack} refreshing={q.loading} onRefresh={q.reload}
      action={readOnly ? undefined : <Pressable accessibilityRole="button" accessibilityLabel="خيارات" style={estyles.menu}><MoreVertical size={20} color="#0F2A25" /></Pressable>}>
      {!readOnly ? <View style={estyles.tabs}>
        {EDU_TABS.map((t) => { const on = t === k; return (
          <Pressable key={t} onPress={() => setK(t)} accessibilityRole="tab" accessibilityState={{ selected: on }} style={[estyles.tab, on && estyles.tabOn]}>
            <AppText weight={on ? "extrabold" : "medium"} color={on ? "#FFFFFF" : "#40524C"} style={{ fontSize: 13.5, lineHeight: 20 }}>{EDU_TITLE[t]}</AppText>
          </Pressable> ); })}
      </View> : null}
      <View style={styles.secRow}>
        <View style={styles.secBar} />
        <AppText weight="extrabold" color="#0F2A25" style={[styles.flex, { fontSize: 17, lineHeight: 24 }]}>السجلات الأخيرة</AppText>
        {!readOnly ? <Pressable accessibilityRole="button"><AppText weight="bold" color="#0F5145" style={{ fontSize: 12.5, lineHeight: 18 }}>عرض الكل</AppText></Pressable> : null}
      </View>
      <DataState loading={q.loading} error={q.error} empty={!q.data?.length} emptyTitle="لا توجد سجلات" onRetry={q.reload}>
        <View style={styles.list}>
          {(q.data ?? []).map((r) => {
            const tint = eduTint(r.person || r.title || "؟");
            return (
            <Pressable key={r.id} accessibilityRole="button" onPress={() => setOpen(open === r.id ? null : r.id)}>
              <Panel style={styles.card}>
                <View style={styles.lrow}>
                  <View style={[styles.av, { width: 52, height: 52, borderRadius: 26, backgroundColor: tint.bg }]}><AppText weight="extrabold" color={tint.fg} style={{ fontSize: 20, lineHeight: 28 }}>{(r.person || r.title || "؟").trim().charAt(0)}</AppText></View>
                  <View style={styles.flex}>
                    <AppText weight="extrabold" color="#0F2A25" numberOfLines={2} style={{ fontSize: 17, lineHeight: 24 }}>{r.person || r.title}</AppText>
                    <AppText color="#6B7F79" numberOfLines={2} style={{ fontSize: 13, lineHeight: 19 }}>{[r.title && r.person ? r.title : null, r.course, r.goals?.length ? `${r.goals_done ?? 0}/${r.goals.length} أهداف` : null].filter(Boolean).join(" · ")}</AppText>
                  </View>
                  <View style={{ alignItems: "flex-end", gap: 6 }}>
                    <View style={[styles.badge, { backgroundColor: r.status === "completed" || r.status === "closed" ? "#E4ECFD" : r.status === "active" ? "#E3F2EC" : "#FFEBD3" }]}><AppText weight="bold" color={r.status === "completed" || r.status === "closed" ? "#2F55C8" : r.status === "active" ? "#0F5145" : "#B45309"} style={{ fontSize: 12, lineHeight: 18 }}>{EDU_STATUS[r.status] ?? r.status}</AppText></View>
                    {r.record_date ? <AppText color="#6B7F79" style={{ fontSize: 12, lineHeight: 17 }}>{dayMonth(r.record_date)}</AppText> : null}
                  </View>
                </View>
                {open === r.id ? (
                  <View style={styles.list}>
                    {r.description ? <AppText variant="caption">{r.description}</AppText> : null}
                    {r.goals?.map((g, i) => <AppText key={i} variant="caption">{`${i + 1}. ${g}`}</AppText>)}
                    {r.actions ? <AppText variant="caption" color={COLORS.mutedForeground}>{r.actions}</AppText> : null}
                  </View>
                ) : null}
              </Panel>
            </Pressable> );
          })}
        </View>
      </DataState>
      {!readOnly ? <>
      <View style={styles.secRow}>
        <View style={styles.secBar} />
        <AppText weight="extrabold" color="#0F2A25" style={{ fontSize: 17, lineHeight: 24 }}>سجل جديد</AppText>
      </View>
      <Panel style={estyles.form}>
        <AppText weight="bold" color="#40524C" style={estyles.label}>الطالب</AppText>
        <Pressable accessibilityRole="button" style={estyles.input}>
          <UserRound size={18} color="#6B7F79" />
          <AppText color="#0F2A25" style={[styles.flex, { fontSize: 14, lineHeight: 21 }]}>{q.data?.[0] ? `${q.data[0].person}${q.data[0].course ? ` · ${q.data[0].course}` : ""}` : "اختر الطالب"}</AppText>
          <ChevronLeft size={18} color="#6B7F79" />
        </Pressable>
        <View style={estyles.row2}>
          <View style={styles.flex}>
            <AppText weight="bold" color="#40524C" style={estyles.label}>التاريخ</AppText>
            <View style={estyles.input}>
              <AppText color="#0F2A25" style={[styles.flex, { fontSize: 14, lineHeight: 21 }]}>{riyadhToday().replace(/-/g, "/")}</AppText>
              <CalendarDays size={18} color="#0F5145" />
            </View>
          </View>
          <View style={styles.flex}>
            <AppText weight="bold" color="#40524C" style={estyles.label}>الحالة</AppText>
            <Pressable accessibilityRole="button" style={estyles.input}>
              <AppText color="#0F2A25" style={[styles.flex, { fontSize: 14, lineHeight: 21 }]}>نشط</AppText>
              <ChevronLeft size={18} color="#6B7F79" />
            </Pressable>
          </View>
        </View>
        <TextField label="الملاحظات والإجراءات" value={note} onChangeText={setNote} placeholder="اكتب ملخص الحالة والإجراءات المقترحة..." multiline />
        <View style={estyles.row2}>
          <Pressable accessibilityRole="button" style={estyles.attach}>
            <Paperclip size={18} color="#0F5145" />
            <AppText weight="bold" color="#0F5145" style={{ fontSize: 14, lineHeight: 21 }}>مرفق</AppText>
          </Pressable>
          <Pressable accessibilityRole="button" style={({ pressed }) => [estyles.save, pressed && { opacity: 0.9 }]}>
            <AppText weight="extrabold" color="#FFFFFF" style={{ fontSize: 15, lineHeight: 22 }}>حفظ السجل</AppText>
          </Pressable>
        </View>
      </Panel>
      </> : null}
    </SubScreen>
  );
};

const estyles = StyleSheet.create({
  menu: { width: 46, height: 46, borderRadius: 16, backgroundColor: "#E8F3EE", alignItems: "center", justifyContent: "center" },
  tabs: { flexDirection: "row", backgroundColor: "#FFFFFF", borderRadius: 26, padding: 6, gap: 6, shadowColor: "#0F5145", shadowOpacity: 0.07, shadowRadius: 12, shadowOffset: { width: 0, height: 4 }, elevation: 2 },
  tab: { flex: 1, height: 44, borderRadius: 20, alignItems: "center", justifyContent: "center" },
  tabOn: { backgroundColor: "#0F5145" },
  form: { borderRadius: 28, padding: 16, gap: 10 },
  label: { fontSize: 13, lineHeight: 19, textAlign: "right" },
  input: { flexDirection: "row", alignItems: "center", gap: 8, backgroundColor: "#F6FAF8", borderWidth: 1, borderColor: "#E2EDE8", borderRadius: 18, paddingHorizontal: 14, height: 54 },
  area: { minHeight: 110 },
  row2: { flexDirection: "row", gap: 10 },
  attach: { flex: 1, height: 54, borderRadius: 20, backgroundColor: "#E3F2EC", flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8 },
  save: { flex: 1, height: 54, borderRadius: 20, backgroundColor: "#0F5145", alignItems: "center", justifyContent: "center" },
});

const styles = StyleSheet.create({
  newRow: { flexDirection: "row", gap: 12 },
  newBtn: { flex: 1, height: 56, borderRadius: 22, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8 },
  pills: { flexDirection: "row", gap: 10 },
  pillsWrap: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  pairRow: { flexDirection: "row", alignItems: "center", gap: SPACING.sm },
  dayStrip: { flexDirection: "row", gap: 8 },
  ovf: { width: 40, height: 40, borderRadius: 14, backgroundColor: "#E3F2EC", alignItems: "center", justifyContent: "center" },
  dayTile: { flex: 1, backgroundColor: "#FFFFFF", borderRadius: 18, paddingVertical: 10, alignItems: "center", gap: 2 },
  dayTileOn: { backgroundColor: "#0F5145" },
  pill: { height: 44, paddingHorizontal: 22, borderRadius: 22, backgroundColor: "#FFFFFF", borderWidth: 2, borderColor: "transparent", alignItems: "center", justifyContent: "center" },
  pillOn: { borderColor: "#0F5145" },
  pillSolid: { backgroundColor: "#0F5145", borderColor: "#0F5145" },
  addBtn: { width: 52, height: 52, borderRadius: 18, backgroundColor: "#0F5145", alignItems: "center", justifyContent: "center" },
  hwPage: { flex: 1, backgroundColor: "#F3F9F6" },
  hwContent: { paddingHorizontal: 16, paddingBottom: 110, gap: 16, width: "100%", maxWidth: 600, alignSelf: "center" },
  hwHead: { flexDirection: "row", alignItems: "center", gap: 12, paddingBottom: 4 },
  hero: { backgroundColor: "#EAF6F1", borderWidth: 1, borderColor: "#D6ECE3", borderRadius: 28, padding: 20, gap: 14, overflow: "hidden" },
  heroC1: { position: "absolute", top: -46, end: -34, width: 140, height: 140, borderRadius: 70, backgroundColor: "#DDF0E8", opacity: 0.8 },
  heroC2: { position: "absolute", bottom: -56, start: 44, width: 120, height: 120, borderRadius: 60, backgroundColor: "#DDF0E8", opacity: 0.6 },
  heroCount: { flexDirection: "row", alignItems: "flex-end" },
  heroTop: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  heroTitle: { flexDirection: "row", alignItems: "center", gap: 8 },
  heroIcon: { width: 32, height: 32, borderRadius: 12, backgroundColor: "#D7ECE2", alignItems: "center", justifyContent: "center" },
  dateChip: { backgroundColor: "#0F5145", borderRadius: 22, paddingHorizontal: 18, paddingVertical: 8 },
  heroMid: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  whenRow: { flexDirection: "row", alignItems: "center", gap: 6 },
  hTrack: { height: 10, borderRadius: 5, backgroundColor: "#D7E6DF", overflow: "hidden", flexDirection: "row" },
  hFill: { height: 10, borderRadius: 5, backgroundColor: "#0F5145" },
  secRow: { flexDirection: "row", alignItems: "center", gap: 10, marginTop: 6 },
  secBar: { width: 4, height: 20, borderRadius: 3, backgroundColor: "#176B5D" },
  lcard: { backgroundColor: "#FFFFFF", borderRadius: 26, padding: 16, gap: 12 },
  lrow: { flexDirection: "row", alignItems: "center", gap: 12 },
  pcol: { alignItems: "center", gap: 3, width: 46 },
  pdot: { width: 42, height: 42, borderRadius: 21, backgroundColor: "#0F5145", alignItems: "center", justifyContent: "center" },
  sicon: { width: 46, height: 46, borderRadius: 16, backgroundColor: "#E3F2EC", alignItems: "center", justifyContent: "center" },
  badge: { borderRadius: 16, paddingHorizontal: 12, paddingVertical: 6 },
  mfoot: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 10 },
  lfoot: { flexDirection: "row", alignItems: "center", gap: 10, borderTopWidth: 1, borderTopColor: "#E8EFEC", paddingTop: 12 },
  lbtn: { backgroundColor: "#0F5145", borderRadius: 18, paddingHorizontal: 20, paddingVertical: 10 },
  lbtnSoft: { backgroundColor: "#E3F2EC" },
  statRow: { flexDirection: "row", gap: 10 },
  statTile: { flex: 1, backgroundColor: "#FFFFFF", borderRadius: 24, paddingVertical: 14, alignItems: "center", gap: 2 },
  statIcon: { width: 40, height: 40, borderRadius: 14, alignItems: "center", justifyContent: "center", marginBottom: 4 },
  panel: { backgroundColor: "#FFFFFF", borderRadius: 28, paddingHorizontal: 14, paddingVertical: 6 },
  srow: { flexDirection: "row", alignItems: "center", gap: 10, paddingVertical: 10 },
  noteBar: { flexDirection: "row", alignItems: "center", gap: 6, backgroundColor: "#FFF1DB", borderRadius: 12, paddingHorizontal: 12, paddingVertical: 8, marginBottom: 10 },
  footerBar: { paddingHorizontal: 16, paddingTop: 10 },
  footerBtn: { backgroundColor: "#0F5145", borderRadius: 28, minHeight: 56, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8 },
  menuBtn: { width: 46, height: 46, borderRadius: 16, backgroundColor: "#E8F3EE", alignItems: "center", justifyContent: "center" },
  notesCard: { backgroundColor: "#FFFFFF", borderRadius: 24, paddingHorizontal: 18, paddingVertical: 14 },
  notesInput: { minHeight: 96, textAlignVertical: "top", textAlign: "right", fontSize: 14, lineHeight: 21, color: "#0F2A25" },
  sborder: { borderTopWidth: 1, borderTopColor: "#E8EFEC" },
  av: { width: 44, height: 44, borderRadius: 22, alignItems: "center", justifyContent: "center" },
  segs: { flexDirection: "row", gap: 6 },
  seg: { minWidth: 44, height: 34, borderRadius: 14, backgroundColor: "#F1F4F3", borderWidth: 1.5, borderColor: "transparent", alignItems: "center", justifyContent: "center", paddingHorizontal: 7 },
  flex: { flex: 1 },
  list: { gap: SPACING.sm },
  card: { paddingVertical: SPACING.md, gap: SPACING.xs },
  head: { flexDirection: "row", alignItems: "center", gap: SPACING.sm },
  row: { flexDirection: "row", alignItems: "center", gap: SPACING.md, paddingVertical: SPACING.md, minHeight: 52 },
  border: { borderTopWidth: 1, borderTopColor: COLORS.border },
  time: { width: 56, alignItems: "center" },
  stats: { flexDirection: "row", gap: SPACING.sm },
  stat: { flex: 1, alignItems: "center", backgroundColor: COLORS.card, borderWidth: 1, borderColor: COLORS.border, borderRadius: 14, paddingVertical: SPACING.sm },
  actions: { gap: SPACING.sm },
  bar: { height: 6, borderRadius: 3, backgroundColor: COLORS.muted, overflow: "hidden", marginTop: SPACING.xs },
  fill: { height: 6, backgroundColor: COLORS.primary },
});

/* ---------- الزيارات العائلية: مواعيد المعلم المتاحة وحجوزات أولياء الأمور (الاعتماد والتعديل لدى الإدارة كما في المنصة) ---------- */
type VSlot = { day: string; at: string; free: boolean };
const dayName = (d: string) => { try { return new Intl.DateTimeFormat("ar-SA-u-ca-gregory", { timeZone: "Asia/Riyadh", weekday: "long" }).format(new Date(d + "T00:00:00Z")); } catch { return ""; } };
const dayNum = (d: string) => String(Number.parseInt(d.slice(8, 10), 10));
const tintOf = (s: string) => TINTS[[...s].reduce((x, c) => (x + c.charCodeAt(0)) % 997, 0) % TINTS.length]!;

export const TeacherVisits: React.FC<{ onBack: () => void; previewSlots?: VSlot[]; previewRows?: Visit[]; initialPick?: string }> = ({ onBack, previewSlots, previewRows, initialPick }) => {
  const { active } = useAuth();
  const today = riyadhToday();
  const week = useMemo(() => { const dow = new Date(Date.now() + 3 * 3600_000).getUTCDay(); const start = addDays(today, -dow); return Array.from({ length: 5 }, (_, i) => addDays(start, i)); }, [today]);
  const [day, setDay] = useState(today);
  const [pick, setPick] = useState<string | null>(initialPick ?? null);
  const q = useLoad(() => fetchVisits(active?.schoolId ?? ""), [active?.schoolId]);
  const sq = useLoad(() => fetchSlots(active?.schoolId ?? "", week[0]!, week[4]!), [active?.schoolId, week]);
  const slots = useMemo(() => (previewSlots ?? sq.data ?? []).filter((s) => s.day === day).sort((a, b) => a.at.localeCompare(b.at)), [previewSlots, sq.data, day]);
  const freeCount = slots.filter((s) => s.free && s.at !== pick).length;
  const live = ["pending", "proposed", "confirmed", "arrived"];
  const rows = (previewRows ?? q.data ?? []).filter((v) => live.includes(v.status))
    .sort((a, b) => `${a.slot_date}${a.slot_time}`.localeCompare(`${b.slot_date}${b.slot_time}`));
  const confirm = async (v: Visit) => { try { await visitAction(v, "confirm"); q.reload(); } catch { /* يظهر الخطأ عند إعادة المحاولة */ } };
  return (
    <SubScreen title="زيارات الأسر" eyebrow="حجز لقاءات أولياء الأمور" onBack={onBack} refreshing={q.loading} onRefresh={q.reload}
      action={<Pressable accessibilityRole="button" accessibilityLabel="خيارات" style={vstyles.menu}><MoreVertical size={20} color="#0F2A25" /></Pressable>}>
      <View style={vstyles.days}>
        {week.map((d) => { const on = d === day; return (
          <Pressable key={d} onPress={() => { setDay(d); setPick(null); }} accessibilityRole="button" accessibilityState={{ selected: on }} style={[vstyles.dayPill, on && vstyles.dayPillOn]}>
            <AppText weight={on ? "bold" : "medium"} color={on ? "#FFFFFF" : "#6B7F79"} style={vstyles.dayName}>{dayName(d)}</AppText>
            <AppText weight="extrabold" color={on ? "#FFFFFF" : "#0F2A25"} style={vstyles.dayNum}>{dayNum(d)}</AppText>
          </Pressable> ); })}
      </View>
      <View style={styles.secRow}>
        <View style={styles.secBar} />
        <AppText weight="extrabold" color="#0F2A25" style={[styles.flex, { fontSize: 17, lineHeight: 24 }]}>المواعيد المتاحة</AppText>
        <AppText color="#6B7F79" style={{ fontSize: 13, lineHeight: 19 }}>{`${freeCount} متاحة`}</AppText>
      </View>
      <DataState loading={!previewSlots && sq.loading && !sq.data} error={!previewSlots && !!sq.error} onRetry={sq.reload}>
        <View style={vstyles.slotPanel}>
          <View style={vstyles.slotGrid}>
            {slots.map((s) => {
              const on = s.at === pick;
              return (
                <Pressable key={s.at} disabled={!s.free} onPress={() => setPick(on ? null : s.at)} accessibilityRole="button" accessibilityState={{ selected: on, disabled: !s.free }}
                  style={[vstyles.slot, on ? vstyles.slotOn : s.free ? vstyles.slotFree : vstyles.slotBusy]}>
                  <AppText weight="bold" color={on ? "#FFFFFF" : s.free ? "#0F5145" : "#9AA9A4"} style={[vstyles.slotTxt, !s.free && !on ? vstyles.slotBusyTxt : null]}>{t12(s.at)}</AppText>
                </Pressable> );
            })}
            {!slots.length ? <AppText color="#6B7F79" style={{ fontSize: 13, lineHeight: 19 }}>لا توجد مواعيد لهذا اليوم</AppText> : null}
          </View>
          <View style={vstyles.legend}>
            <View style={vstyles.legItem}><View style={[vstyles.legDot, { borderWidth: 2, borderColor: "#0F5145" }]} /><AppText color="#6B7F79" style={vstyles.legTxt}>متاح</AppText></View>
            <View style={vstyles.legItem}><View style={[vstyles.legDot, { backgroundColor: "#0F5145" }]} /><AppText color="#6B7F79" style={vstyles.legTxt}>محدد</AppText></View>
            <View style={vstyles.legItem}><View style={[vstyles.legDot, { backgroundColor: "#C9D4CF" }]} /><AppText color="#6B7F79" style={vstyles.legTxt}>محجوز</AppText></View>
          </View>
        </View>
      </DataState>
      <View style={styles.secRow}>
        <View style={styles.secBar} />
        <AppText weight="extrabold" color="#0F2A25" style={{ fontSize: 17, lineHeight: 24 }}>الحجوزات</AppText>
      </View>
      <DataState loading={!previewRows && q.loading && !q.data} error={!previewRows && !!q.error} empty={!rows.length} emptyTitle="لا توجد حجوزات قادمة" emptyHint="تحدد إدارة المدرسة المسؤول عن كل زيارة." onRetry={q.reload}>
        <View style={styles.list}>
          {rows.map((v) => {
            const tone = ["confirmed", "completed", "arrived"].includes(v.status) ? { bg: "#E3F2EC", fg: "#0F5145" } : ["rejected", "cancelled", "no_show", "expired"].includes(v.status) ? { bg: "#FCE4E6", fg: "#C0283A" } : { bg: "#FFEBD3", fg: "#B45309" };
            const nm = (v.guardian || v.student || "؟").trim();
            const tint = tintOf(nm);
            const pending = ["pending", "proposed"].includes(v.status);
            return (
              <View key={v.id} style={styles.lcard}>
                <View style={styles.lrow}>
                  <View style={[styles.av, { width: 52, height: 52, borderRadius: 26, backgroundColor: tint.bg }]}><AppText weight="extrabold" color={tint.fg} style={{ fontSize: 20, lineHeight: 28 }}>{nm.charAt(0)}</AppText></View>
                  <View style={styles.flex}>
                    <AppText weight="extrabold" color="#0F2A25" numberOfLines={1} style={{ fontSize: 17, lineHeight: 24 }}>{v.guardian || `زيارة ${v.student ?? ""}`}</AppText>
                    <AppText color="#6B7F79" numberOfLines={2} style={{ fontSize: 13, lineHeight: 19 }}>{[v.student && `ولي أمر ${v.student}`, v.section, v.reason_cat ? VISIT_REASON[v.reason_cat] : null].filter(Boolean).join(" · ")}</AppText>
                  </View>
                  <View style={[styles.badge, { backgroundColor: tone.bg }]}><AppText weight="bold" color={tone.fg} style={{ fontSize: 12, lineHeight: 18 }}>{VISIT_STATUS[v.status] ?? v.status}</AppText></View>
                </View>
                <View style={vstyles.cardFoot}>
                  <Pressable accessibilityRole="button" onPress={pending ? () => void confirm(v) : undefined} style={vstyles.actBtn}>
                    <AppText weight="bold" color="#0F5145" style={{ fontSize: 13, lineHeight: 19 }}>{pending ? "تأكيد الموعد" : "إعادة جدولة"}</AppText>
                  </Pressable>
                  <View style={vstyles.when}>
                    <Clock3 size={15} color="#6B7F79" />
                    <AppText color="#6B7F79" style={{ fontSize: 12.5, lineHeight: 18 }}>{`${dayName(v.slot_date)} ${dayMonth(v.slot_date)} · ${t12(v.slot_time)}`}</AppText>
                  </View>
                </View>
                {v.details ? <AppText color="#0F2A25" style={{ fontSize: 14, lineHeight: 21 }}>{v.details}</AppText> : null}
              </View> );
          })}
        </View>
      </DataState>
      <Pressable accessibilityRole="button" accessibilityLabel="إضافة موعد متاح" style={({ pressed }) => [vstyles.addBtn, pressed && { opacity: 0.9 }]}>
        <Plus size={22} color="#FFFFFF" strokeWidth={2.4} />
        <AppText weight="extrabold" color="#FFFFFF" style={{ fontSize: 16, lineHeight: 23 }}>إضافة موعد متاح</AppText>
      </Pressable>
    </SubScreen>
  );
};

const vstyles = StyleSheet.create({
  menu: { width: 46, height: 46, borderRadius: 16, backgroundColor: "#E8F3EE", alignItems: "center", justifyContent: "center" },
  days: { flexDirection: "row", gap: 8 },
  dayPill: { flex: 1, backgroundColor: "#FFFFFF", borderRadius: 22, paddingVertical: 13, alignItems: "center", gap: 2, shadowColor: "#0F5145", shadowOpacity: 0.06, shadowRadius: 8, shadowOffset: { width: 0, height: 3 }, elevation: 1 },
  dayPillOn: { backgroundColor: "#0F5145" },
  dayName: { fontSize: 11.5, lineHeight: 17 },
  dayNum: { fontSize: 19, lineHeight: 26 },
  slotPanel: { backgroundColor: "#FFFFFF", borderRadius: 28, padding: 20, gap: 16, shadowColor: "#0F5145", shadowOpacity: 0.07, shadowRadius: 12, shadowOffset: { width: 0, height: 4 }, elevation: 2 },
  slotGrid: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
  slot: { width: "31%", flexGrow: 1, height: 56, borderRadius: 18, alignItems: "center", justifyContent: "center" },
  slotFree: { backgroundColor: "#F1F7F4" },
  slotOn: { backgroundColor: "#0F5145" },
  slotBusy: { backgroundColor: "#F1F4F3" },
  slotTxt: { fontSize: 14, lineHeight: 20 },
  slotBusyTxt: { textDecorationLine: "line-through" },
  legend: { flexDirection: "row", justifyContent: "center", gap: 18 },
  legItem: { flexDirection: "row", alignItems: "center", gap: 6 },
  legDot: { width: 12, height: 12, borderRadius: 6 },
  legTxt: { fontSize: 12, lineHeight: 18 },
  cardFoot: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 10 },
  actBtn: { backgroundColor: "#E3F2EC", borderRadius: 18, paddingHorizontal: 18, paddingVertical: 9 },
  when: { flexDirection: "row", alignItems: "center", gap: 6 },
  addBtn: { backgroundColor: "#0F5145", borderRadius: 24, height: 58, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, shadowColor: "#0F5145", shadowOpacity: 0.3, shadowRadius: 14, shadowOffset: { width: 0, height: 8 }, elevation: 6 },
});
