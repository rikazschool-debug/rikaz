import { ChevronNext, ChevronPrev } from "../../i18n/rtl";
import { ReportBar } from "../shared/HomeworkExtras";
import { SelectField } from "../../components/SelectField";
import { fetchCopyCourses } from "../../api/homework";
import { ScaledTextInput } from "../../components/Scaled";
import { SectionToday } from "../staff/attendance/SectionToday";
import React, { useEffect, useMemo, useState } from "react";
import { dayMonth } from "./hr/HrKit";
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
const TINTS_f = (th: Theme) => ([{ bg: dk(th, "#E3F2EC", "bg"), fg: th.isDark ? th.x.link : th.s.primary }, { bg: dk(th, "#FFEBD3", "bg"), fg: th.s.amberText }, { bg: dk(th, "#EFE7FD", "bg"), fg: dk(th, "#6D3FD1", "fg") }, { bg: dk(th, "#E4ECFD", "bg"), fg: dk(th, "#2F55C8", "fg") }, { bg: dk(th, "#FCE4E6", "bg"), fg: dk(th, "#C0283A", "fg") }]);
import { HomeworkDetail } from "../shared/HomeworkDetail";
import { NewHomework } from "./NewHomework";
import { NewTest } from "./NewTest";
import { MeetingRoom } from "./MeetingRoom";
import { fetchSlots, fetchVisits, visitAction, VISIT_REASON, VISIT_SOURCE, VISIT_STATUS, type Visit } from "../../api/family";
import { t as tr, getLang, localeOf } from "../../i18n";
import { useTheme, type Theme } from "../../theme/ThemeProvider";
import { dk } from "../../theme/dk";

const addDays = (d: string, n: number) => new Date(Date.parse(d + "T00:00:00Z") + n * 864e5).toISOString().slice(0, 10);
const OverflowBtn = () => {
  const th = useTheme(); const styles = use_styles(th);
  return (
  <Pressable accessibilityRole="button" accessibilityLabel={tr("wp10.TeacherSections.1")} onPress={() => undefined} style={styles.ovf}><MoreVertical size={20} color={th.isDark ? th.x.link : th.s.primary} /></Pressable>
);
};
const MARK_TONE: Record<MarkStatus, "success" | "danger" | "accent" | "muted"> = { present: "success", absent: "danger", late: "accent", excused: "muted" };
const PERIOD_NUM_f = (): Record<string, string> => ({ "الأولى": "1", "الثانية": "2", "الثالثة": "3", "الرابعة": "4", "الخامسة": "5", "السادسة": "6", "السابعة": "7", "الثامنة": "8" });
const t12 = (t: string | null | undefined) => { const h = Number.parseInt(t ?? "", 10); if (Number.isNaN(h)) return ""; return `${h % 12 || 12}:${(t ?? "").slice(3, 5)} ${h < 12 ? tr("wp10.TeacherSections.2") : tr("wp10.TeacherSections.3")}`; };

/* ---------- حصص اليوم ---------- */
export const LessonCard: React.FC<{ l: Lesson; onOpen: (l: Lesson) => void; first?: boolean }> = ({ l, onOpen, first }) => {
  const th = useTheme(); const styles = use_styles(th);
  return (
  <Pressable accessibilityRole="button" accessibilityLabel={`${l.subject} ${l.section}`} onPress={() => onOpen(l)} style={({ pressed }) => [styles.row, !first && styles.border, pressed && { opacity: 0.8 }]}>
    <View style={styles.time}><AppText variant="label" weight="extrabold" color={th.isDark ? th.x.link : th.s.primary}>{hm(l.start)}</AppText><AppText variant="micro" color={th.s.text2}>{l.period}</AppText></View>
    <View style={styles.flex}>
      <AppText variant="bodyStrong" numberOfLines={2}>{l.kind === "daily" ? tr("wp10.TeacherSections.4") : l.subject}</AppText>
      <AppText variant="micro" color={th.s.text2} numberOfLines={2}>{`${l.section}${l.substitute ? tr("wp10.TeacherSections.5") : ""}${l.absent ? tr("wp10.TeacherSections.6", { p0: l.absent }) : ""}${l.late ? tr("wp10.TeacherSections.7", { p0: l.late }) : ""}`}</AppText>
    </View>
    <Pill label={LESSON_STATUS[l.status ?? "none"] ?? tr("wp10.TeacherSections.8")} tone={l.status === "approved" ? "success" : l.status === "draft" ? "accent" : "muted"} />
  </Pressable>
);
};

const hmShort = (t: string | null) => hm(t).replace(/^0/, "");

export const TodayLessons: React.FC<{ onBack?: () => void; embedded?: boolean; onOpen: (l: Lesson) => void }> = ({ onBack, embedded, onOpen }) => {
  const th = useTheme(); const styles = use_styles(th);
  const today = riyadhToday();
  const q = useLoad(() => fetchMyLessons(today), [today]);
  const list = q.data ?? [];
  const done = list.filter((l) => l.status === "approved").length;
  const ratio = list.length ? done / list.length : 0;
  const [ty, tm, td] = today.split("-");
  const body = (
    <DataState loading={q.loading} error={q.error} empty={!list.length} emptyTitle={tr("wp10.TeacherSections.9")} onRetry={q.reload}>
      <View style={styles.hero}>
        <View pointerEvents="none" style={styles.heroC1} /><View pointerEvents="none" style={styles.heroC2} />
        <View style={styles.heroTop}>
          <View style={styles.heroTitle}><View style={styles.heroIcon}><CalendarCheck size={18} color={th.isDark ? th.x.link : th.s.primary} /></View><AppText weight="extrabold" color={dk(th, "#0F2A25", "fg")} style={{ fontSize: 20, lineHeight: 28 }}>{tr("wp10.TeacherSections.10")}</AppText></View>
          <View style={styles.dateChip}><AppText weight="extrabold" color="#FFFFFF" style={{ fontSize: 14, lineHeight: 20 }}>{`${displayDays()[riyadhWeekday(new Date())] ?? ""} ${ty}/${tm}/${td}`}</AppText></View>
        </View>
        <View style={styles.heroMid}>
          <View style={styles.heroCount}>
            <AppText weight="extrabold" color={dk(th, "#0F2A25", "fg")} style={{ fontSize: 26, lineHeight: 32 }}>{done}</AppText>
            <AppText color={dk(th, "#6B7F79", "fg")} style={{ fontSize: 14, lineHeight: 32 }}>{tr("wp10.TeacherSections.11")}</AppText>
            <AppText weight="extrabold" color={dk(th, "#0F2A25", "fg")} style={{ fontSize: 26, lineHeight: 32 }}>{list.length}</AppText>
            <AppText color={dk(th, "#6B7F79", "fg")} style={{ fontSize: 14, lineHeight: 32 }}>{tr("wp10.TeacherSections.12")}</AppText>
          </View>
          <AppText weight="extrabold" color={th.isDark ? th.x.link : th.s.primary} style={{ fontSize: 14, lineHeight: 20 }}>{tr("wp10.TeacherSections.13", { p0: Math.round(ratio * 100) })}</AppText>
        </View>
        <View style={styles.hTrack}><View style={[styles.hFill, { width: `${Math.max(ratio, 0.04) * 100}%` }]} /></View>
      </View>
      <View style={styles.secRow}><View style={styles.secBar} /><AppText weight="extrabold" color={dk(th, "#0F2A25", "fg")} style={{ fontSize: 17, lineHeight: 24 }}>{tr("wp10.TeacherSections.14")}</AppText></View>
      <View style={{ gap: 12 }}>
        {list.map((l, i) => {
          const st2 = l.status === "approved" ? { t: tr("wp10.TeacherSections.15"), bg: dk(th, "#E3F2EC", "bg"), fg: th.isDark ? th.x.link : th.s.primary } : l.status === "draft" ? { t: tr("wp10.TeacherSections.16"), bg: dk(th, "#FFEBD3", "bg"), fg: th.s.amberText } : { t: tr("wp10.TeacherSections.17"), bg: dk(th, "#EEF1F0", "bg"), fg: dk(th, "#6B7F79", "fg") };
          const mins = l.end ? Math.max(0, Math.round((Date.parse(`1970-01-01T${l.end}`) - Date.parse(`1970-01-01T${l.start}`)) / 60000)) : 0;
          const foot = l.status === "approved"
            ? (l.present != null ? tr("wp10.TeacherSections.18", { p0: l.present, p1: l.absent, p2: l.late }) : [l.absent ? tr("wp10.TeacherSections.19", { p0: l.absent }) : "", l.late ? tr("wp10.TeacherSections.20", { p0: l.late }) : ""].filter(Boolean).join(" · ") || tr("wp10.TeacherSections.21"))
            : l.status === "draft" ? (l.total != null ? tr("wp10.TeacherSections.22", { p0: l.total }) : tr("wp10.TeacherSections.23"))
            : [mins ? tr("wp10.TeacherSections.24", { p0: mins }) : "", l.total != null ? tr("wp10.TeacherSections.25", { p0: l.total }) : ""].filter(Boolean).join(" · ") || tr("wp10.TeacherSections.23");
          return (
            <View key={l.slot_id + (l.kind ?? "")} style={styles.lcard}>
              <View style={styles.lrow}>
                <View style={styles.pcol}><View style={styles.pdot}><AppText weight="extrabold" color="#FFFFFF" style={{ fontSize: 18, lineHeight: 26 }}>{PERIOD_NUM_f()[l.period] ?? i + 1}</AppText></View><AppText color={dk(th, "#6B7F79", "fg")} style={{ fontSize: 11, lineHeight: 16 }}>{hmShort(l.start)}</AppText></View>
                <View style={styles.sicon}>{l.subject.includes("رياض") ? <Calculator size={22} color={th.isDark ? th.x.link : th.s.primary} /> : <BookOpen size={22} color={th.isDark ? th.x.link : th.s.primary} />}</View>
                <View style={styles.flex}>
                  <AppText weight="extrabold" color={dk(th, "#0F2A25", "fg")} numberOfLines={1} style={{ fontSize: 17, lineHeight: 24 }}>{l.kind === "daily" ? tr("wp10.TeacherSections.4") : l.subject}</AppText>
                  <AppText color={dk(th, "#6B7F79", "fg")} numberOfLines={1} style={{ fontSize: 13, lineHeight: 19 }}>{[l.section, l.room ? tr("wp10.TeacherSections.26", { p0: l.room }) : null, l.substitute ? tr("wp10.TeacherSections.27") : null].filter(Boolean).join(" · ")}</AppText>
                </View>
                <View style={[styles.badge, { backgroundColor: st2.bg }]}><AppText weight="bold" color={st2.fg} style={{ fontSize: 12, lineHeight: 18 }}>{st2.t}</AppText></View>
              </View>
              <View style={styles.lfoot}>
                <AppText color={dk(th, "#6B7F79", "fg")} style={[styles.flex, { fontSize: 13, lineHeight: 19 }]}>{foot}</AppText>
                <Pressable onPress={() => onOpen(l)} accessibilityRole="button" style={[styles.lbtn, l.status === "approved" ? styles.lbtnSoft : null]}>
                  <AppText weight="extrabold" color={l.status === "approved" ? th.s.primary : "#FFFFFF"} style={{ fontSize: 14, lineHeight: 20 }}>{l.status === "approved" ? tr("wp10.TeacherSections.28") : l.status === "draft" ? tr("wp10.TeacherSections.29") : tr("wp10.TeacherSections.30")}</AppText>
                </Pressable>
              </View>
            </View>
          );
        })}
      </View>
    </DataState>
  );
  if (embedded) return body;
  return <SubScreen title={tr("wp10.TeacherSections.31")} eyebrow={tr("wp10.TeacherSections.32")} onBack={onBack} refreshing={q.loading} onRefresh={q.reload}>{body}</SubScreen>;
};

/** رصد حضور حصة: المسودة تبدأ بالجميع حاضرين، المعلم يغيّر ثم يعتمد — القواعد كلها في دوال la_* بالخادم. */
export const LessonAttendance: React.FC<{ lesson: Lesson; onBack: () => void }> = ({ lesson, onBack }) => {
  const th = useTheme(); const styles = use_styles(th);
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
    if (approved && changes.length && !reason.trim()) { setMsg({ tone: "error", text: tr("wp10.TeacherSections.33") }); return; }
    setBusy(true); setMsg(null);
    try {
      let rev = d.rev;
      if (changes.length) rev = await saveLesson(d.id, d.rev, changes, approved ? reason.trim() : null);
      if (approve && !approved) await approveLesson(d.id, rev);
      setMsg({ tone: "success", text: approve ? tr("wp10.TeacherSections.34") : tr("wp10.TeacherSections.35") }); setReason(""); q.reload();
    } catch (e) { setMsg({ tone: "error", text: errorText(e) }); } finally { setBusy(false); }
  }

  const [lessonNote, setLessonNote] = useState("");
  const insets = useSafeAreaInsets();
  const eyebrow = lesson.kind === "daily" ? `${lesson.section} · ${lesson.period}` : [lesson.subject, lesson.section.trim() ? tr("wp10.TeacherSections.36", { p0: lesson.section }) : "", PERIOD_NUM_f()[lesson.period] ? tr("wp10.TeacherSections.37", { p0: PERIOD_NUM_f()[lesson.period] }) : lesson.period, t12(lesson.start)].filter(Boolean).join(" · ");
  const approveFooter = d && d.can_edit && !approved ? (
    <View style={[styles.footerBar, { paddingBottom: insets.bottom + 12 }]}>
      <Pressable onPress={() => void run(true)} disabled={busy} accessibilityRole="button" accessibilityLabel={tr("wp10.TeacherSections.38")} style={({ pressed }) => [styles.footerBtn, pressed && { opacity: 0.88 }]}>
        <Check size={20} color="#FFFFFF" /><AppText weight="extrabold" color="#FFFFFF" style={{ fontSize: 16, lineHeight: 22 }}>{tr("wp10.TeacherSections.38")}</AppText>
      </Pressable>
    </View>
  ) : null;
  return (
    <SubScreen title={lesson.kind === "daily" ? tr("wp10.TeacherSections.4") : tr("wp10.TeacherSections.39")} eyebrow={eyebrow} onBack={onBack} refreshing={q.loading} onRefresh={q.reload} footer={approveFooter}
      action={<Pressable onPress={q.reload} accessibilityRole="button" accessibilityLabel={tr("wp10.TeacherSections.40")} style={({ pressed }) => [styles.menuBtn, pressed && { backgroundColor: dk(th, "#DCEFE7", "bg") }]}><MoreVertical size={20} color={dk(th, "#0F2A25", "fg")} /></Pressable>}>
      {openErr ? <Notice tone="error">{openErr}</Notice> : null}
      <DataState loading={!openErr && (!id || q.loading) && !d} error={q.error} empty={!!d && !d.marks.length} emptyTitle={tr("wp10.TeacherSections.41")} onRetry={q.reload}>
        {d ? (
          <>
            <View style={styles.statRow}>
              {([["present", tr("wp10.TeacherSections.42"), Check, dk(th, "#E3F2EC", "bg"), th.s.primary], ["absent", tr("wp10.TeacherSections.43"), X, dk(th, "#FCE4E6", "bg"), dk(th, "#C0283A", "fg")], ["late", tr("wp10.TeacherSections.44"), Clock3, dk(th, "#FFEBD3", "bg"), th.s.amberText]] as const).map(([k, label, Ic, bg, fg]) => (
                <View key={k} style={styles.statTile}><View style={[styles.statIcon, { backgroundColor: bg }]}><Ic size={20} color={fg} /></View><AppText weight="extrabold" color={dk(th, "#0F2A25", "fg")} style={{ fontSize: 26, lineHeight: 34 }}>{counts[k]}</AppText><AppText color={dk(th, "#6B7F79", "fg")} style={{ fontSize: 13, lineHeight: 19 }}>{label}</AppText></View>
              ))}
            </View>
            {approved ? <Notice tone="success">{tr("wp10.TeacherSections.45")}</Notice> : null}
            <View style={styles.secRow}><View style={styles.secBar} /><AppText weight="extrabold" color={dk(th, "#0F2A25", "fg")} style={{ fontSize: 17, lineHeight: 24 }}>{tr("wp10.TeacherSections.46", { p0: d.marks.length })}</AppText></View>
            <View style={styles.panel}>
              {(showAll ? d.marks : d.marks.slice(0, 9)).map((m, i) => {
                const s2 = marks[m.student_id] ?? m.status;
                const SEQ = [2, 3, 1, 0, 4, 3, 2, 1, 0];
                const tint = TINTS_f(th)[SEQ[i] ?? i % TINTS_f(th).length]!;
                return (
                  <View key={m.student_id} style={i > 0 && styles.sborder}>
                  <View style={styles.srow}>
                    <View style={[styles.av, { backgroundColor: tint.bg }]}><AppText weight="extrabold" color={tint.fg} style={{ fontSize: 18, lineHeight: 26 }}>{m.name.trim().charAt(0)}</AppText></View>
                    <AppText weight="extrabold" color={dk(th, "#0F2A25", "fg")} numberOfLines={1} style={[styles.flex, { fontSize: 16, lineHeight: 22 }]}>{m.name}</AppText>
                    <View style={styles.segs}>
                      {([["present", tr("wp10.TeacherSections.42"), "#E3F2EC", "#0F5145", "#0F5145"], ["absent", tr("wp10.TeacherSections.43"), "#FCE4E6", "#C0283A", "#C0283A"], ["late", tr("wp10.TeacherSections.44"), "#FFEBD3", "#B45309", "#B45309"]] as const).map(([k, label, bg, fg, bd]) => {
                        const on = s2 === k;
                        return (
                          <Pressable key={k} disabled={!d.can_edit || busy} accessibilityRole="button" accessibilityState={{ selected: on }} accessibilityLabel={`${m.name}: ${label}`}
                            onPress={() => setMarks((x) => ({ ...x, [m.student_id]: k }))} style={[styles.seg, on && { backgroundColor: bg, borderColor: bd }]}>
                            <AppText weight={on ? "extrabold" : "medium"} color={on ? fg : dk(th, "#8A9B96", "fg")} style={{ fontSize: 13, lineHeight: 18 }}>{label}</AppText>
                          </Pressable>
                        );
                      })}
                    </View>
                  </View>
                  {m.note ? <View style={styles.noteBar}><MessageSquare size={14} color={th.s.amberText} /><AppText color={th.s.amberText} style={{ fontSize: 12, lineHeight: 18 }}>{m.note}</AppText></View> : null}
                  </View>
                );
              })}
              {!showAll && d.marks.length > 9 ? (
                <Pressable onPress={() => setShowAll(true)} accessibilityRole="button" accessibilityLabel={tr("wp10.TeacherSections.47", { p0: d.marks.length - 9 })} style={[styles.srow, styles.sborder, { justifyContent: "center" }]}>
                  <AppText weight="bold" color={th.isDark ? th.x.link : th.s.primary} style={{ fontSize: 14, lineHeight: 20 }}>{tr("wp10.TeacherSections.47", { p0: d.marks.length - 9 })}</AppText>
                  <ChevronDown size={18} color={th.isDark ? th.x.link : th.s.primary} />
                </Pressable>
              ) : null}
            </View>
            <View style={styles.secRow}><View style={styles.secBar} /><AppText weight="extrabold" color={dk(th, "#0F2A25", "fg")} style={{ fontSize: 17, lineHeight: 24 }}>{tr("wp10.TeacherSections.48")}</AppText></View>
            <View style={styles.notesCard}>
              <ScaledTextInput multiline value={lessonNote} onChangeText={setLessonNote} placeholder={tr("wp10.TeacherSections.49")} placeholderTextColor={dk(th, "#8A9B96", "fg")} accessibilityLabel={tr("wp10.TeacherSections.48")} style={styles.notesInput} />
            </View>
            {lesson.kind === "lesson" ? <SectionToday slot={lesson.slot_id} /> : null}
            {approved && changes.length ? <TextField label={tr("wp10.TeacherSections.50")} value={reason} onChangeText={setReason} /> : null}
            {msg ? <Notice tone={msg.tone}>{msg.text}</Notice> : null}
            {d.can_edit ? (
              <View style={styles.actions}>
                {approved && changes.length ? <Button title={tr("wp10.TeacherSections.51", { p0: changes.length })} variant="secondary" disabled={busy} onPress={() => void run(false)} /> : null}
              </View>
            ) : <Notice tone="info">{tr("wp10.TeacherSections.52")}</Notice>}
          </>
        ) : null}
      </DataState>
    </SubScreen>
  );
};

/* ---------- جدولي ---------- */
export const TeacherSchedule: React.FC<{ onBack?: () => void }> = ({ onBack }) => {
  const th = useTheme(); const styles = use_styles(th);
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
    <SubScreen title={tr("wp10.TeacherSections.53")} eyebrow={tr("wp10.TeacherSections.54")} onBack={onBack} refreshing={q.loading} onRefresh={q.reload}>
      <DataState loading={q.loading} error={q.error} empty={!q.data?.length} emptyTitle={tr("wp10.TeacherSections.55")} onRetry={q.reload}>
        <Chips label={tr("wp10.TeacherSections.56")} value={day} onChange={setDay} items={days.map((d) => ({ key: String(d), label: displayDays()[d] ?? "" }))} />
        <AppText variant="caption" color={th.s.text2}>{tr("wp10.TeacherSections.57", { p0: q.data?.length ?? 0, p1: rows.length })}</AppText>
        <Panel>
          {rows.map((s, i) => (
            <View key={s.id} style={[styles.row, i > 0 && styles.border]}>
              <View style={styles.time}><AppText variant="label" weight="extrabold" color={th.isDark ? th.x.link : th.s.primary}>{hm(s.start)}</AppText><AppText variant="micro" color={th.s.text2}>{s.period}</AppText></View>
              <View style={styles.flex}>
                <AppText variant="bodyStrong" numberOfLines={2}>{s.subject}</AppText>
                <AppText variant="micro" color={th.s.text2} numberOfLines={2}>{[s.section, s.room].filter((x) => x.trim()).join(" · ")}</AppText>
              </View>
            </View>
          ))}
        </Panel>
      </DataState>
    </SubScreen>
  );
};

/* ---------- الواجبات والاختبارات ---------- */
const hourLabel = (v: string) => { try { return new Intl.DateTimeFormat(localeOf(undefined, true), { timeZone: "Asia/Riyadh", hour: "numeric", minute: "2-digit" }).format(new Date(v)); } catch { return ""; } };
const dueLabel = (v: string) => { try { return new Intl.DateTimeFormat(localeOf(undefined, true), { timeZone: "Asia/Riyadh", weekday: "long", day: "numeric", month: "long" }).format(new Date(v)).replace(/،/g, " "); } catch { return ""; } };
export const TeacherHomework: React.FC<{ onBack: () => void }> = ({ onBack }) => {
  const th = useTheme(); const styles = use_styles(th);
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
        refreshControl={<RefreshControl refreshing={loading} onRefresh={reload} tintColor={th.s.primary} />}
        contentContainerStyle={[styles.hwContent, { paddingTop: insets.top + 12 }]}>
      <View style={styles.hwHead}>
        <View style={styles.flex}>
          <AppText weight="extrabold" color={dk(th, "#0F2A25", "fg")} numberOfLines={1} style={{ fontSize: 24, lineHeight: 32 }}>{tr("wp10.TeacherSections.58")}</AppText>
          <AppText color={dk(th, "#6B7F79", "fg")} numberOfLines={1} style={{ fontSize: 13, lineHeight: 19 }}>{tr("wp10.TeacherSections.59")}</AppText>
        </View>
        <Pressable onPress={() => { setNote(null); setCreating("homework"); }} accessibilityRole="button" accessibilityLabel={tr("wp10.TeacherSections.60")} style={({ pressed }) => [styles.addBtn, pressed && { opacity: 0.88 }]}><Plus size={24} color="#FFFFFF" /></Pressable>
      </View>
      <View style={styles.statRow}>
        {([[nOpen, tr("wp10.TeacherSections.61"), "#0F5145"], [nWait, tr("wp10.TeacherSections.62"), "#B45309"], [nDone, tr("wp10.TeacherSections.63"), "#2F55C8"]] as const).map(([n, l, c]) => (
          <View key={l} style={[styles.statTile, { paddingVertical: 14 }]}><AppText weight="extrabold" color={c} style={{ fontSize: 32, lineHeight: 40 }}>{n}</AppText><AppText color={dk(th, "#6B7F79", "fg")} style={{ fontSize: 12, lineHeight: 18 }}>{l}</AppText></View>
        ))}
      </View>
      <View style={styles.newRow}>
        <Pressable onPress={() => { setNote(null); setCreating("homework"); }} accessibilityRole="button" style={[styles.newBtn, { backgroundColor: th.s.primary }]}><Plus size={20} color="#FFFFFF" /><AppText weight="extrabold" color="#FFFFFF" style={{ fontSize: 16, lineHeight: 22 }}>{tr("wp10.TeacherSections.64")}</AppText></Pressable>
        <Pressable onPress={() => { setNote(null); setCreating("test"); }} accessibilityRole="button" style={[styles.newBtn, { backgroundColor: th.s.surface }]}><Plus size={20} color={dk(th, "#0F2A25", "fg")} /><AppText weight="extrabold" color={dk(th, "#0F2A25", "fg")} style={{ fontSize: 16, lineHeight: 22 }}>{tr("wp10.TeacherSections.65")}</AppText></Pressable>
      </View>
      <View style={styles.pills}>
        {([["all", tr("wp10.TeacherSections.66")], ["homework", tr("wp10.TeacherSections.67")], ["test", tr("wp10.TeacherSections.68")]] as const).map(([k, l]) => (
          <Pressable key={k} onPress={() => setFilter(k)} accessibilityRole="button" accessibilityState={{ selected: filter === k }} style={[styles.pill, filter === k && styles.pillOn]}><AppText weight="extrabold" color={filter === k ? th.s.primary : dk(th, "#0F2A25", "fg")} style={{ fontSize: 15, lineHeight: 22 }}>{l}</AppText></Pressable>
        ))}
      </View>
      {note ? <Notice tone="success">{note}</Notice> : null}
      <View style={{ gap: 10 }}>
        <SelectField label={tr("wp10.TeacherSections.69")} value={rcourse || null} onChange={setRcourse} placeholder={tr("wp10.TeacherSections.70")}
          options={(courses.data ?? []).map((c) => ({ value: c.id, label: `${c.subjects?.name ?? ""} — ${c.sections?.name ?? ""}` }))} />
        {rcourse ? <ReportBar key={rcourse} course={rcourse} kinds={["homework", "submissions", "pending", "results"]} /> : <AppText color={dk(th, "#6B7F79", "fg")} style={{ fontSize: 12, lineHeight: 18 }}>{tr("wp10.TeacherSections.71")}</AppText>}
      </View>
      <View style={styles.secRow}><View style={styles.secBar} /><AppText weight="extrabold" color={dk(th, "#0F2A25", "fg")} style={{ fontSize: 17, lineHeight: 24 }}>{tr("wp10.TeacherSections.72")}</AppText></View>
      <DataState loading={loading && !all.length} error={err} empty={!rows.length} emptyTitle={tr("wp10.TeacherSections.73")} onRetry={reload}>
        <View style={{ gap: 12 }}>
          {sorted.map((h) => {
            const t = h.targets ?? 0; const sub = h.submitted ?? 0; const ratio = t ? sub / t : 0;
            const fullGraded = t > 0 && sub >= t && !(h.to_grade ?? 0);
            const doneState = h.status === "closed" || (h.status === "published" && fullGraded);
            const badge = (h.to_grade ?? 0) > 0 ? { t: tr("wp10.TeacherSections.62"), bg: dk(th, "#FFEBD3", "bg"), fg: th.s.amberText } : doneState ? { t: tr("wp10.TeacherSections.74"), bg: dk(th, "#EEF1F0", "bg"), fg: dk(th, "#6B7F79", "fg") } : h.status === "published" ? { t: tr("wp10.TeacherSections.75"), bg: dk(th, "#E3F2EC", "bg"), fg: th.isDark ? th.x.link : th.s.primary } : h.status === "scheduled" ? { t: tr("wp10.TeacherSections.76"), bg: dk(th, "#E4ECFD", "bg"), fg: dk(th, "#2F55C8", "fg") } : { t: HW_STATUS[h.status] ?? h.status, bg: dk(th, "#EEF1F0", "bg"), fg: dk(th, "#6B7F79", "fg") };
            const pastDue = h.due_at ? h.due_at.slice(0, 10) < riyadhToday() : false;
            const isTest = h.k === "test";
            const due = h.due_at ? (isTest ? dueLabel(h.due_at) : pastDue ? tr("wp10.TeacherSections.77", { p0: dayMonth(h.due_at.slice(0, 10)) }) : tr("wp10.TeacherSections.78", { p0: dueLabel(h.due_at) })) : null;
            return (
              <Pressable key={h.id} accessibilityRole="button" accessibilityLabel={h.title} onPress={() => setOpen(h.id)} style={[styles.lcard, { paddingVertical: 15 }]}>
                <View style={styles.lrow}>
                  <View style={[styles.sicon, { backgroundColor: isTest ? dk(th, "#EFE7FD", "bg") : dk(th, "#FFEBD3", "bg"), width: 48, height: 48, borderRadius: 16 }]}>{isTest ? <FileText size={22} color={dk(th, "#6D3FD1", "fg")} /> : <ClipboardList size={22} color={th.s.amberText} />}</View>
                  <View style={styles.flex}>
                    <AppText weight="extrabold" color={dk(th, "#0F2A25", "fg")} numberOfLines={2} style={{ fontSize: 17, lineHeight: 24 }}>{h.title}</AppText>
                    <AppText color={dk(th, "#6B7F79", "fg")} numberOfLines={2} style={{ fontSize: 13, lineHeight: 19 }}>{[h.section ? tr("wp10.TeacherSections.36", { p0: h.section }) : null, due].filter(Boolean).join(" · ")}</AppText>
                  </View>
                  <View style={[styles.badge, { backgroundColor: badge.bg }]}><AppText weight="bold" color={badge.fg} style={{ fontSize: 12, lineHeight: 18 }}>{badge.t}</AppText></View>
                </View>
                <View style={styles.heroMid}>
                  <AppText color={dk(th, "#6B7F79", "fg")} style={{ fontSize: 14, lineHeight: 20 }}>{h.status === "scheduled" || !t ? tr("wp10.TeacherSections.79") : tr("wp10.TeacherSections.80", { p0: sub, p1: t, p2: doneState ? tr("wp10.TeacherSections.81") : tr("wp10.TeacherSections.82") })}</AppText>
                  <AppText weight="extrabold" color={th.isDark ? th.x.link : th.s.primary} style={{ fontSize: 13, lineHeight: 18 }}>{`${Math.round(ratio * 100)}%`}</AppText>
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
  const th = useTheme(); const styles = use_styles(th);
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
    <SubScreen title={tr("wp10.TeacherSections.83")} eyebrow={tr("wp10.TeacherSections.84")} onBack={onBack} refreshing={q.loading} onRefresh={q.reload} action={<OverflowBtn />}>
      <View style={[styles.hero, { marginTop: 12 }]}>
        <View style={styles.statRow}>
          {([[all.length, tr("wp10.TeacherSections.85"), "#0F5145"], [nDo, tr("wp10.TeacherSections.86"), "#2F55C8"], [nLate, tr("wp10.TeacherSections.87"), "#C0283A"]] as const).map(([n, l, c]) => (
            <View key={l} style={[styles.statTile, { paddingVertical: 18, backgroundColor: dk(th, "#F5FAF8", "bg") }]}><AppText weight="extrabold" color={c} style={{ fontSize: 30, lineHeight: 38 }}>{n}</AppText><AppText color={dk(th, "#6B7F79", "fg")} style={{ fontSize: 12, lineHeight: 18 }}>{l}</AppText></View>
          ))}
        </View>
      </View>
      <View style={styles.pills}>
        {([["all", tr("wp10.TeacherSections.66")], ["task", tr("wp10.TeacherSections.88")], ["committee", tr("wp10.TeacherSections.89")], ["late", tr("wp10.TeacherSections.90")]] as const).map(([k, l]) => (
          <Pressable key={l} onPress={() => setF(k)} accessibilityRole="button" accessibilityState={{ selected: f === k }} style={[styles.pill, { paddingHorizontal: 16 }, f === k && styles.pillOn]}><AppText weight="extrabold" color={f === k ? th.s.primary : dk(th, "#0F2A25", "fg")} style={{ fontSize: 15, lineHeight: 22 }}>{l}</AppText></Pressable>
        ))}
      </View>
      <View style={styles.secRow}><View style={styles.secBar} /><AppText weight="extrabold" color={dk(th, "#0F2A25", "fg")} style={{ fontSize: 17, lineHeight: 24 }}>{tr("wp10.TeacherSections.91")}</AppText></View>
      <DataState loading={q.loading} error={q.error} empty={!rows.length} emptyTitle={tr("wp10.TeacherSections.92")} onRetry={q.reload}>
        <View style={{ gap: 12 }}>
          {rows.map((t) => {
            const l2 = isLate(t); const pr = Math.max(0, Math.min(100, t.progress ?? 0));
            const badge = l2 ? { t: tr("wp10.TeacherSections.87"), bg: dk(th, "#FCE4E6", "bg"), fg: dk(th, "#C0283A", "fg") } : t.status === "done" ? { t: tr("wp10.TeacherSections.93"), bg: dk(th, "#E3F2EC", "bg"), fg: th.isDark ? th.x.link : th.s.primary } : t.status === "new" ? { t: tr("wp10.TeacherSections.94"), bg: dk(th, "#FFF4DE", "bg"), fg: th.s.amberText } : { t: TASK_STATUS[t.status] ?? t.status, bg: dk(th, "#E4ECFD", "bg"), fg: dk(th, "#2F55C8", "fg") };
            const when = t.due_date ? `${l2 ? tr("wp10.TeacherSections.95") : t.status === "done" ? tr("wp10.TeacherSections.93") : t.status === "new" ? tr("wp10.TeacherSections.96") : tr("wp10.TeacherSections.97")} ${dayMonth(t.due_date)}` : tr("wp10.TeacherSections.98");
            return (
              <View key={t.id} style={styles.lcard}>
                <View style={styles.lrow}>
                  <View style={[styles.sicon, { width: 52, height: 52, borderRadius: 18, backgroundColor: l2 ? dk(th, "#FCE4E6", "bg") : t.status === "done" ? dk(th, "#E3F2EC", "bg") : t.status === "new" ? dk(th, "#FFEBD3", "bg") : isCommittee(t) ? dk(th, "#EFE7FD", "bg") : dk(th, "#FFEBD3", "bg") }]}>{l2 ? <FileText size={24} color={dk(th, "#C0283A", "fg")} /> : t.status === "done" ? <ShieldCheck size={24} color={th.isDark ? th.x.link : th.s.primary} /> : t.status === "new" ? <Flag size={24} color={th.s.amberText} /> : isCommittee(t) ? <Users size={24} color={dk(th, "#6D3FD1", "fg")} /> : <ClipboardList size={24} color={th.s.amberText} />}</View>
                  <View style={styles.flex}>
                    <AppText weight="extrabold" color={dk(th, "#0F2A25", "fg")} numberOfLines={2} style={{ fontSize: 17, lineHeight: 24 }}>{t.title}</AppText>
                    <AppText color={dk(th, "#6B7F79", "fg")} numberOfLines={1} style={{ fontSize: 13, lineHeight: 19 }}>{t.assigner_name ? `${isCommittee(t) ? tr("wp10.TeacherSections.99") : tr("wp10.TeacherSections.100")} · ${t.assigner_name}` : tr("wp10.TeacherSections.100")}</AppText>
                  </View>
                  <View style={[styles.badge, { backgroundColor: badge.bg }]}><AppText weight="bold" color={badge.fg} style={{ fontSize: 12, lineHeight: 18 }}>{badge.t}</AppText></View>
                </View>
                <View style={styles.heroMid}>
                  <View style={styles.whenRow}><AppText color={dk(th, "#6B7F79", "fg")} style={{ fontSize: 14, lineHeight: 20 }}>{when}</AppText><Clock3 size={15} color={dk(th, "#6B7F79", "fg")} /></View>
                  <AppText weight="extrabold" color={th.isDark ? th.x.link : th.s.primary} style={{ fontSize: 13, lineHeight: 18 }}>{`${pr}%`}</AppText>
                </View>
                <View style={styles.hTrack}><View style={[styles.hFill, { width: `${Math.max(pr, 3)}%`, backgroundColor: l2 ? dk(th, "#E5483D", "bg") : th.s.primary }]} /></View>
              </View>
            );
          })}
        </View>
      </DataState>
    </SubScreen>
  );
};

/* ---------- المناوبات ---------- */
const dClock = (t: string | null, suf = true) => { if (!t) return ""; const h = Number(t.slice(0, 2)); return `${(h % 12) || 12}:${t.slice(3, 5)}${suf ? ` ${h < 12 ? tr("wp10.TeacherSections.2") : tr("wp10.TeacherSections.3")}` : ""}`; };
const dRange = (d: Duty) => (d.start_time && d.end_time ? `${dClock(d.start_time, false)} - ${dClock(d.end_time)}` : dClock(d.start_time));
const dDay = (d: string) => displayDays()[new Date(d + "T00:00:00Z").getUTCDay()];

export const TeacherDuties: React.FC<{ onBack: () => void }> = ({ onBack }) => {
  const th = useTheme(); const styles = use_styles(th);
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
    ? { t: tr("wp10.TeacherSections.101"), bg: dk(th, "#E3F2EC", "bg"), fg: th.isDark ? th.x.link : th.s.primary }
    : { t: tr("wp10.TeacherSections.102"), bg: dk(th, "#EEF1F0", "bg"), fg: dk(th, "#6B7F79", "fg") };
  return (
    <SubScreen title={tr("wp10.TeacherSections.103")} eyebrow={tr("wp10.TeacherSections.104")} onBack={onBack} refreshing={q.loading} onRefresh={q.reload} action={<OverflowBtn />}>
      {err ? <Notice tone="error">{err}</Notice> : null}
      <View style={styles.dayStrip}>
        {[0, 1, 2, 3, 4].map((i) => { const d = addDays(today, i); const on = i === 0; return (
          <View key={d} style={[styles.dayTile, on && styles.dayTileOn]}>
            <AppText weight="bold" color={on ? "#FFFFFF" : dk(th, "#0F2A25", "fg")} style={{ fontSize: 12, lineHeight: 18 }}>{dDay(d)}</AppText>
            <AppText weight="extrabold" color={on ? "#FFFFFF" : dk(th, "#0F2A25", "fg")} style={{ fontSize: 20, lineHeight: 28 }}>{Number(d.slice(8))}</AppText>
          </View> ); })}
      </View>
      <DataState loading={q.loading} error={q.error} empty={!duties.length} emptyTitle={tr("wp10.TeacherSections.105")} emptyHint={tr("wp10.TeacherSections.106")} onRetry={q.reload}>
        {todayDuty ? (
          <View style={[styles.hero, { backgroundColor: th.s.surface, borderColor: dk(th, "#EDF3F0", "line") }]}>
            <View style={styles.lrow}>
              <View style={[styles.badge, { backgroundColor: chip(todayDuty).bg, flexDirection: "row", alignItems: "center", gap: 4 }]}>{documented(todayDuty) ? <Check size={12} color={chip(todayDuty).fg} /> : null}<AppText weight="bold" color={chip(todayDuty).fg} style={{ fontSize: 12, lineHeight: 18 }}>{chip(todayDuty).t}</AppText></View>
              <AppText color={dk(th, "#6B7F79", "fg")} style={[styles.flex, { fontSize: 13, lineHeight: 19, textAlign: (getLang() === "ar" ? "right" : "left") }]}>{tr("wp10.TeacherSections.107", { p0: dDay(todayDuty.date), p1: dayMonth(todayDuty.date) })}</AppText>
            </View>
            <AppText weight="extrabold" color={dk(th, "#0F2A25", "fg")} style={{ fontSize: 24, lineHeight: 32 }}>{todayDuty.post}</AppText>
            <View style={styles.whenRow}><AppText color={dk(th, "#0F2A25", "fg")} style={{ fontSize: 15, lineHeight: 22 }}>{dRange(todayDuty)}</AppText><Clock3 size={17} color={th.isDark ? th.x.link : th.s.primary} /></View>
          </View>
        ) : null}
        {week.length ? (
          <>
            <View style={styles.secRow}><View style={styles.secBar} /><AppText weight="extrabold" color={dk(th, "#0F2A25", "fg")} style={{ fontSize: 17, lineHeight: 24 }}>{tr("wp10.TeacherSections.108")}</AppText></View>
            <View style={{ gap: 12 }}>
              {week.map((d) => { const a = dutyActions(d, today); const c = chip(d); return (
                <View key={d.id} style={styles.lcard}>
                  <View style={styles.lrow}>
                    <View style={[styles.sicon, { width: 52, height: 52, borderRadius: 18 }]}><Clock3 size={24} color={th.isDark ? th.x.link : th.s.primary} /></View>
                    <View style={styles.flex}>
                      <AppText weight="extrabold" color={dk(th, "#0F2A25", "fg")} numberOfLines={2} style={{ fontSize: 17, lineHeight: 24 }}>{d.post}</AppText>
                      <AppText color={dk(th, "#6B7F79", "fg")} numberOfLines={1} style={{ fontSize: 13, lineHeight: 19 }}>{`${dDay(d.date)} · ${dRange(d)}${d.substitute ? tr("wp10.TeacherSections.109") : ""}`}</AppText>
                    </View>
                    <View style={[styles.badge, { backgroundColor: c.bg }]}><AppText weight="bold" color={c.fg} style={{ fontSize: 12, lineHeight: 18 }}>{c.t}</AppText></View>
                  </View>
                  {d.cancel_reason ? <AppText variant="caption" color={th.s.text2}>{tr("wp10.TeacherSections.110", { p0: d.cancel_reason })}</AppText> : null}
                  {a.ack ? <Button title={tr("wp10.TeacherSections.111")} variant="secondary" loading={busy === d.id} onPress={() => void act(d, () => ackDuty(d.id))} /> : null}
                </View> ); })}
            </View>
          </>
        ) : null}
        {sel ? (
          <>
            <View style={styles.secRow}><View style={styles.secBar} /><AppText weight="extrabold" color={dk(th, "#0F2A25", "fg")} style={{ fontSize: 17, lineHeight: 24 }}>{tr("wp10.TeacherSections.112")}</AppText></View>
            <Panel style={styles.card}>
              <AppText weight="bold" color={dk(th, "#0F2A25", "fg")} style={{ fontSize: 13, lineHeight: 20 }}>{tr("wp10.TeacherSections.113")}</AppText>
              <View style={styles.pillsWrap}>
                {targets.map((d) => (
                  <Pressable key={d.id} accessibilityRole="button" accessibilityState={{ selected: sel.id === d.id }} onPress={() => setPick(d.id)} style={[styles.pill, { height: 40, paddingHorizontal: 14 }, sel.id === d.id && styles.pillOn]}>
                    <AppText weight="extrabold" color={sel.id === d.id ? th.s.primary : dk(th, "#0F2A25", "fg")} style={{ fontSize: 13, lineHeight: 18 }}>{`${d.post} · ${dDay(d.date)} ${dayMonth(d.date)}`}</AppText>
                  </Pressable>
                ))}
              </View>
              <TextField label={tr("wp10.TeacherSections.114")} value={note} onChangeText={setNote} multiline placeholder={tr("wp10.TeacherSections.115")} />
              <View style={styles.pairRow}>
                <View style={styles.flex}><Button title={tr("wp10.TeacherSections.116")} loading={busy === sel.id} onPress={() => void act(sel, () => execDuty(sel, true, note))} /></View>
                <Button title={tr("wp10.TeacherSections.117")} variant="ghost" disabled={busy === sel.id || !note.trim()} onPress={() => void act(sel, () => execDuty(sel, false, note))} />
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
  const th = useTheme(); const styles = use_styles(th);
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
  const clock = (iso: string, suf = true) => { const d = new Date(new Date(iso).getTime() + 3 * 3600_000); const h = d.getUTCHours(); return `${(h % 12) || 12}:${String(d.getUTCMinutes()).padStart(2, "0")}${suf ? ` ${h < 12 ? tr("wp10.TeacherSections.2") : tr("wp10.TeacherSections.3")}` : ""}`; };
  const whenLine = (m: (typeof all)[number]) => {
    const part = live_part(m);
    if (day(m) === today) {
      const end = m.duration_min ? new Date(new Date(m.starts_at).getTime() + m.duration_min * 60000).toISOString() : null;
      return [end ? `${clock(m.starts_at, false)} - ${clock(end)}` : clock(m.starts_at), part].filter(Boolean).join(" · ");
    }
    return `${displayDays()[new Date(new Date(m.starts_at).getTime() + 3 * 3600_000).getUTCDay()]} ${dayMonth(day(m))} · ${clock(m.starts_at)}`;
  };
  const live_part = (m: (typeof all)[number]) => (m.live_status === "live" && m.participants ? tr("wp10.TeacherSections.118", { p0: m.participants }) : null);
  const card = (m: (typeof all)[number]) => {
    const live = m.live_status === "live";
    const virtual = m.mode === "virtual";
    return (
      <View key={m.id} style={styles.lcard}>
        <View style={styles.lrow}>
          <View style={[styles.sicon, { width: 52, height: 52, borderRadius: 18, backgroundColor: live ? dk(th, "#FCE4E6", "bg") : m.title.startsWith("لجنة") ? dk(th, "#E3F2EC", "bg") : m.title.includes("الإدارة") ? dk(th, "#E4ECFD", "bg") : dk(th, "#EFE7FD", "bg") }]}>{live ? <Mic size={24} color={dk(th, "#C0283A", "fg")} /> : m.title.startsWith("لجنة") ? <Users size={24} color={th.isDark ? th.x.link : th.s.primary} /> : m.title.includes("الإدارة") ? <Building2 size={24} color={dk(th, "#2F55C8", "fg")} /> : <Users size={24} color={dk(th, "#6D3FD1", "fg")} />}</View>
          <View style={styles.flex}>
            <AppText weight="extrabold" color={dk(th, "#0F2A25", "fg")} numberOfLines={2} style={{ fontSize: 17, lineHeight: 24 }}>{m.title}</AppText>
            <AppText color={dk(th, "#6B7F79", "fg")} numberOfLines={1} style={{ fontSize: 13, lineHeight: 19 }}>{[virtual ? tr("wp10.TeacherSections.119") : m.location || tr("wp10.TeacherSections.120"), m.organizer_name ? tr("wp10.TeacherSections.121", { p0: m.organizer_name }) : null].filter(Boolean).join(" · ")}</AppText>
          </View>
          {live ? <View style={[styles.badge, { backgroundColor: dk(th, "#FCE4E6", "bg"), flexDirection: "row", alignItems: "center", gap: 4 }]}><Mic size={12} color={dk(th, "#C0283A", "fg")} /><AppText weight="bold" color={dk(th, "#C0283A", "fg")} style={{ fontSize: 12, lineHeight: 18 }}>{tr("wp10.TeacherSections.122")}</AppText></View> : m.status !== "scheduled" ? <View style={[styles.badge, { backgroundColor: dk(th, "#EEF1F0", "bg") }]}><AppText weight="bold" color={dk(th, "#6B7F79", "fg")} style={{ fontSize: 12, lineHeight: 18 }}>{MEETING_STATUS[m.status] ?? m.status}</AppText></View> : null}
        </View>
        <View style={styles.mfoot}>
          {virtual && m.status === "scheduled" && live ? (
            <Pressable onPress={() => setRoom({ id: m.id, title: m.title })} accessibilityRole="button" style={styles.lbtn}>
              <AppText weight="extrabold" color="#FFFFFF" style={{ fontSize: 14, lineHeight: 20 }}>{tr("wp10.TeacherSections.123")}</AppText>
            </Pressable>
          ) : virtual && m.status === "scheduled" && m.am_organizer ? (
            <Pressable onPress={() => setRoom({ id: m.id, title: m.title })} accessibilityRole="button" style={[styles.lbtn, styles.lbtnSoft]}>
              <AppText weight="extrabold" color={th.isDark ? th.x.link : th.s.primary} style={{ fontSize: 14, lineHeight: 20 }}>{tr("wp10.TeacherSections.124")}</AppText>
            </Pressable>
          ) : m.status === "scheduled" ? (
            <Pressable accessibilityRole="button" accessibilityLabel={tr("wp10.TeacherSections.125")} onPress={() => undefined} style={[styles.lbtn, styles.lbtnSoft]}>
              <AppText weight="extrabold" color={th.isDark ? th.x.link : th.s.primary} style={{ fontSize: 14, lineHeight: 20 }}>{tr("wp10.TeacherSections.125")}</AppText>
            </Pressable>
          ) : null}
          <View style={styles.whenRow}><AppText color={dk(th, "#6B7F79", "fg")} style={{ fontSize: 13, lineHeight: 19 }}>{whenLine(m)}</AppText><Clock3 size={15} color={dk(th, "#6B7F79", "fg")} /></View>
        </View>
      </View>
    );
  };
  const section = (t: string, list: typeof all) => list.length ? (
    <>
      <View style={[styles.secRow, { marginTop: 16 }]}><View style={styles.secBar} /><AppText weight="extrabold" color={dk(th, "#0F2A25", "fg")} style={{ fontSize: 17, lineHeight: 24 }}>{t}</AppText></View>
      <View style={{ gap: 12, marginTop: 10 }}>{list.map(card)}</View>
    </>
  ) : null;
  return (
    <SubScreen title={tr("wp10.TeacherSections.126")} eyebrow={tr("wp10.TeacherSections.127")} onBack={onBack} refreshing={q.loading} onRefresh={q.reload} action={<OverflowBtn />}>
      <View style={styles.pills}>
        {([["all", tr("wp10.TeacherSections.66")], ["today", tr("wp10.TeacherSections.128")], ["next", tr("wp10.TeacherSections.129")], ["past", tr("wp10.TeacherSections.130")]] as const).map(([k, l]) => (
          <Pressable key={k} onPress={() => setF(k)} accessibilityRole="button" accessibilityState={{ selected: f === k }} style={[styles.pill, { paddingHorizontal: 16 }, f === k && styles.pillOn]}><AppText weight="extrabold" color={f === k ? th.s.primary : dk(th, "#0F2A25", "fg")} style={{ fontSize: 15, lineHeight: 22 }}>{l}</AppText></Pressable>
        ))}
      </View>
      <DataState loading={q.loading} error={q.error} empty={!rows.length} emptyTitle={tr("wp10.TeacherSections.131")} onRetry={q.reload}>
        {section(tr("wp10.TeacherSections.132"), todayRows)}
        {section(tr("wp10.TeacherSections.133"), nextRows)}
        {section(tr("wp10.TeacherSections.134"), pastRows)}
      </DataState>
    </SubScreen>
  );
};

/* ---------- التوجيه/الموهوبين/الخطط/الإشراف ---------- */
const EDU_TABS: EduKind[] = ["talent", "student_plan", "supervision"];
const eduTint = (th: Theme, s: string) => TINTS_f(th)[[...s].reduce((x, c) => (x + c.charCodeAt(0)) % 997, 0) % TINTS_f(th).length]!;
export const EduRecords: React.FC<{ kind: EduKind; onBack: () => void; eyebrow?: string; readOnly?: boolean }> = ({ kind, onBack, eyebrow, readOnly }) => {
  const th = useTheme(); const estyles = use_estyles(th); const styles = use_styles(th);
  const { active } = useAuth();
  const [k, setK] = useState<EduKind>(EDU_TABS.includes(kind) ? kind : "talent");
  const q = useLoad(() => fetchEdu(active?.schoolId ?? "", k), [active?.schoolId, k]);
  const [open, setOpen] = useState<string | null>(null);
  const [note, setNote] = useState("");
  return (
    <SubScreen title={tr("wp10.TeacherSections.135")} eyebrow={eyebrow ?? EDU_TITLE[k]} onBack={onBack} refreshing={q.loading} onRefresh={q.reload}
      action={readOnly ? undefined : <Pressable accessibilityRole="button" accessibilityLabel={tr("wp10.TeacherSections.1")} style={estyles.menu}><MoreVertical size={20} color={dk(th, "#0F2A25", "fg")} /></Pressable>}>
      {!readOnly ? <View style={estyles.tabs}>
        {EDU_TABS.map((t) => { const on = t === k; return (
          <Pressable key={t} onPress={() => setK(t)} accessibilityRole="tab" accessibilityState={{ selected: on }} style={[estyles.tab, on && estyles.tabOn]}>
            <AppText weight={on ? "extrabold" : "medium"} color={on ? "#FFFFFF" : dk(th, "#40524C", "fg")} style={{ fontSize: 13.5, lineHeight: 20 }}>{EDU_TITLE[t]}</AppText>
          </Pressable> ); })}
      </View> : null}
      <View style={styles.secRow}>
        <View style={styles.secBar} />
        <AppText weight="extrabold" color={dk(th, "#0F2A25", "fg")} style={[styles.flex, { fontSize: 17, lineHeight: 24 }]}>{tr("wp10.TeacherSections.136")}</AppText>
        {!readOnly ? <Pressable accessibilityRole="button"><AppText weight="bold" color={th.isDark ? th.x.link : th.s.primary} style={{ fontSize: 12.5, lineHeight: 18 }}>{tr("wp10.TeacherSections.137")}</AppText></Pressable> : null}
      </View>
      <DataState loading={q.loading} error={q.error} empty={!q.data?.length} emptyTitle={tr("wp10.TeacherSections.138")} onRetry={q.reload}>
        <View style={styles.list}>
          {(q.data ?? []).map((r) => {
            const tint = eduTint(th, r.person || r.title || tr("wp10.TeacherSections.139"));
            return (
            <Pressable key={r.id} accessibilityRole="button" onPress={() => setOpen(open === r.id ? null : r.id)}>
              <Panel style={styles.card}>
                <View style={styles.lrow}>
                  <View style={[styles.av, { width: 52, height: 52, borderRadius: 26, backgroundColor: tint.bg }]}><AppText weight="extrabold" color={tint.fg} style={{ fontSize: 20, lineHeight: 28 }}>{(r.person || r.title || tr("wp10.TeacherSections.139")).trim().charAt(0)}</AppText></View>
                  <View style={styles.flex}>
                    <AppText weight="extrabold" color={dk(th, "#0F2A25", "fg")} numberOfLines={2} style={{ fontSize: 17, lineHeight: 24 }}>{r.person || r.title}</AppText>
                    <AppText color={dk(th, "#6B7F79", "fg")} numberOfLines={2} style={{ fontSize: 13, lineHeight: 19 }}>{[r.title && r.person ? r.title : null, r.course, r.goals?.length ? tr("wp10.TeacherSections.140", { p0: r.goals_done ?? 0, p1: r.goals.length }) : null].filter(Boolean).join(" · ")}</AppText>
                  </View>
                  <View style={{ alignItems: "flex-end", gap: 6 }}>
                    <View style={[styles.badge, { backgroundColor: r.status === "completed" || r.status === "closed" ? dk(th, "#E4ECFD", "bg") : r.status === "active" ? dk(th, "#E3F2EC", "bg") : dk(th, "#FFEBD3", "bg") }]}><AppText weight="bold" color={r.status === "completed" || r.status === "closed" ? dk(th, "#2F55C8", "fg") : r.status === "active" ? th.s.primary : th.s.amberText} style={{ fontSize: 12, lineHeight: 18 }}>{EDU_STATUS[r.status] ?? r.status}</AppText></View>
                    {r.record_date ? <AppText color={dk(th, "#6B7F79", "fg")} style={{ fontSize: 12, lineHeight: 17 }}>{dayMonth(r.record_date)}</AppText> : null}
                  </View>
                </View>
                {open === r.id ? (
                  <View style={styles.list}>
                    {r.description ? <AppText variant="caption">{r.description}</AppText> : null}
                    {r.goals?.map((g, i) => <AppText key={i} variant="caption">{`${i + 1}. ${g}`}</AppText>)}
                    {r.actions ? <AppText variant="caption" color={th.s.text2}>{r.actions}</AppText> : null}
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
        <AppText weight="extrabold" color={dk(th, "#0F2A25", "fg")} style={{ fontSize: 17, lineHeight: 24 }}>{tr("wp10.TeacherSections.141")}</AppText>
      </View>
      <Panel style={estyles.form}>
        <AppText weight="bold" color={dk(th, "#40524C", "fg")} style={estyles.label}>{tr("wp10.TeacherSections.142")}</AppText>
        <Pressable accessibilityRole="button" style={estyles.input}>
          <UserRound size={18} color={dk(th, "#6B7F79", "fg")} />
          <AppText color={dk(th, "#0F2A25", "fg")} style={[styles.flex, { fontSize: 14, lineHeight: 21 }]}>{q.data?.[0] ? `${q.data[0].person}${q.data[0].course ? ` · ${q.data[0].course}` : ""}` : tr("wp10.TeacherSections.143")}</AppText>
          <ChevronNext size={18} color={dk(th, "#6B7F79", "fg")} />
        </Pressable>
        <View style={estyles.row2}>
          <View style={styles.flex}>
            <AppText weight="bold" color={dk(th, "#40524C", "fg")} style={estyles.label}>{tr("wp10.TeacherSections.144")}</AppText>
            <View style={estyles.input}>
              <AppText color={dk(th, "#0F2A25", "fg")} style={[styles.flex, { fontSize: 14, lineHeight: 21 }]}>{riyadhToday().replace(/-/g, "/")}</AppText>
              <CalendarDays size={18} color={th.isDark ? th.x.link : th.s.primary} />
            </View>
          </View>
          <View style={styles.flex}>
            <AppText weight="bold" color={dk(th, "#40524C", "fg")} style={estyles.label}>{tr("wp10.TeacherSections.145")}</AppText>
            <Pressable accessibilityRole="button" style={estyles.input}>
              <AppText color={dk(th, "#0F2A25", "fg")} style={[styles.flex, { fontSize: 14, lineHeight: 21 }]}>{tr("wp10.TeacherSections.146")}</AppText>
              <ChevronNext size={18} color={dk(th, "#6B7F79", "fg")} />
            </Pressable>
          </View>
        </View>
        <TextField label={tr("wp10.TeacherSections.147")} value={note} onChangeText={setNote} placeholder={tr("wp10.TeacherSections.148")} multiline />
        <View style={estyles.row2}>
          <Pressable accessibilityRole="button" style={estyles.attach}>
            <Paperclip size={18} color={th.isDark ? th.x.link : th.s.primary} />
            <AppText weight="bold" color={th.isDark ? th.x.link : th.s.primary} style={{ fontSize: 14, lineHeight: 21 }}>{tr("wp10.TeacherSections.149")}</AppText>
          </Pressable>
          <Pressable accessibilityRole="button" style={({ pressed }) => [estyles.save, pressed && { opacity: 0.9 }]}>
            <AppText weight="extrabold" color="#FFFFFF" style={{ fontSize: 15, lineHeight: 22 }}>{tr("wp10.TeacherSections.150")}</AppText>
          </Pressable>
        </View>
      </Panel>
      </> : null}
    </SubScreen>
  );
};

const mk_estyles = (th: Theme) => StyleSheet.create({
  menu: { width: 46, height: 46, borderRadius: 16, backgroundColor: dk(th, "#E8F3EE", "bg"), alignItems: "center", justifyContent: "center" },
  tabs: { flexDirection: "row", backgroundColor: th.s.surface, borderRadius: 26, padding: 6, gap: 6, shadowColor: "#0F5145", shadowOpacity: 0.07, shadowRadius: 12, shadowOffset: { width: 0, height: 4 }, elevation: 2 },
  tab: { flex: 1, height: 44, borderRadius: 20, alignItems: "center", justifyContent: "center" },
  tabOn: { backgroundColor: th.s.primary },
  form: { borderRadius: 28, padding: 16, gap: 10 },
  label: { fontSize: 13, lineHeight: 19, textAlign: (getLang() === "ar" ? "right" : "left") },
  input: { flexDirection: "row", alignItems: "center", gap: 8, backgroundColor: dk(th, "#F6FAF8", "bg"), borderWidth: 1, borderColor: dk(th, "#E2EDE8", "line"), borderRadius: 18, paddingHorizontal: 14, height: 54 },
  area: { minHeight: 110 },
  row2: { flexDirection: "row", gap: 10 },
  attach: { flex: 1, height: 54, borderRadius: 20, backgroundColor: dk(th, "#E3F2EC", "bg"), flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8 },
  save: { flex: 1, height: 54, borderRadius: 20, backgroundColor: th.s.primary, alignItems: "center", justifyContent: "center" },
});
const use_estyles = (th: Theme) => React.useMemo(() => mk_estyles(th), [th]);

const mk_styles = (th: Theme) => StyleSheet.create({
  newRow: { flexDirection: "row", gap: 12 },
  newBtn: { flex: 1, height: 56, borderRadius: 22, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8 },
  pills: { flexDirection: "row", gap: 10 },
  pillsWrap: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  pairRow: { flexDirection: "row", alignItems: "center", gap: SPACING.sm },
  dayStrip: { flexDirection: "row", gap: 8 },
  ovf: { width: 40, height: 40, borderRadius: 14, backgroundColor: dk(th, "#E3F2EC", "bg"), alignItems: "center", justifyContent: "center" },
  dayTile: { flex: 1, backgroundColor: th.s.surface, borderRadius: 18, paddingVertical: 10, alignItems: "center", gap: 2 },
  dayTileOn: { backgroundColor: th.s.primary },
  pill: { height: 44, paddingHorizontal: 22, borderRadius: 22, backgroundColor: th.s.surface, borderWidth: 2, borderColor: "transparent", alignItems: "center", justifyContent: "center" },
  pillOn: { borderColor: dk(th, "#0F5145", "line") },
  pillSolid: { backgroundColor: th.s.primary, borderColor: dk(th, "#0F5145", "line") },
  addBtn: { width: 52, height: 52, borderRadius: 18, backgroundColor: th.s.primary, alignItems: "center", justifyContent: "center" },
  hwPage: { flex: 1, backgroundColor: th.s.canvas },
  hwContent: { paddingHorizontal: 16, paddingBottom: 110, gap: 16, width: "100%", maxWidth: 600, alignSelf: "center" },
  hwHead: { flexDirection: "row", alignItems: "center", gap: 12, paddingBottom: 4 },
  hero: { backgroundColor: dk(th, "#EAF6F1", "bg"), borderWidth: 1, borderColor: dk(th, "#D6ECE3", "line"), borderRadius: 28, padding: 20, gap: 14, overflow: "hidden" },
  heroC1: { position: "absolute", top: -46, end: -34, width: 140, height: 140, borderRadius: 70, backgroundColor: dk(th, "#DDF0E8", "bg"), opacity: 0.8 },
  heroC2: { position: "absolute", bottom: -56, start: 44, width: 120, height: 120, borderRadius: 60, backgroundColor: dk(th, "#DDF0E8", "bg"), opacity: 0.6 },
  heroCount: { flexDirection: "row", alignItems: "flex-end" },
  heroTop: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  heroTitle: { flexDirection: "row", alignItems: "center", gap: 8 },
  heroIcon: { width: 32, height: 32, borderRadius: 12, backgroundColor: dk(th, "#D7ECE2", "bg"), alignItems: "center", justifyContent: "center" },
  dateChip: { backgroundColor: th.s.primary, borderRadius: 22, paddingHorizontal: 18, paddingVertical: 8 },
  heroMid: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  whenRow: { flexDirection: "row", alignItems: "center", gap: 6 },
  hTrack: { height: 10, borderRadius: 5, backgroundColor: dk(th, "#D7E6DF", "bg"), overflow: "hidden", flexDirection: "row" },
  hFill: { height: 10, borderRadius: 5, backgroundColor: th.s.primary },
  secRow: { flexDirection: "row", alignItems: "center", gap: 10, marginTop: 6 },
  secBar: { width: 4, height: 20, borderRadius: 3, backgroundColor: dk(th, "#176B5D", "bg") },
  lcard: { backgroundColor: th.s.surface, borderRadius: 26, padding: 16, gap: 12 },
  lrow: { flexDirection: "row", alignItems: "center", gap: 12 },
  pcol: { alignItems: "center", gap: 3, width: 46 },
  pdot: { width: 42, height: 42, borderRadius: 21, backgroundColor: th.s.primary, alignItems: "center", justifyContent: "center" },
  sicon: { width: 46, height: 46, borderRadius: 16, backgroundColor: dk(th, "#E3F2EC", "bg"), alignItems: "center", justifyContent: "center" },
  badge: { borderRadius: 16, paddingHorizontal: 12, paddingVertical: 6 },
  mfoot: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 10 },
  lfoot: { flexDirection: "row", alignItems: "center", gap: 10, borderTopWidth: 1, borderTopColor: dk(th, "#E8EFEC", "line"), paddingTop: 12 },
  lbtn: { backgroundColor: th.s.primary, borderRadius: 18, paddingHorizontal: 20, paddingVertical: 10 },
  lbtnSoft: { backgroundColor: dk(th, "#E3F2EC", "bg") },
  statRow: { flexDirection: "row", gap: 10 },
  statTile: { flex: 1, backgroundColor: th.s.surface, borderRadius: 24, paddingVertical: 14, alignItems: "center", gap: 2 },
  statIcon: { width: 40, height: 40, borderRadius: 14, alignItems: "center", justifyContent: "center", marginBottom: 4 },
  panel: { backgroundColor: th.s.surface, borderRadius: 28, paddingHorizontal: 14, paddingVertical: 6 },
  srow: { flexDirection: "row", alignItems: "center", gap: 10, paddingVertical: 10 },
  noteBar: { flexDirection: "row", alignItems: "center", gap: 6, backgroundColor: dk(th, "#FFF1DB", "bg"), borderRadius: 12, paddingHorizontal: 12, paddingVertical: 8, marginBottom: 10 },
  footerBar: { paddingHorizontal: 16, paddingTop: 10 },
  footerBtn: { backgroundColor: th.s.primary, borderRadius: 28, minHeight: 56, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8 },
  menuBtn: { width: 46, height: 46, borderRadius: 16, backgroundColor: dk(th, "#E8F3EE", "bg"), alignItems: "center", justifyContent: "center" },
  notesCard: { backgroundColor: th.s.surface, borderRadius: 24, paddingHorizontal: 18, paddingVertical: 14 },
  notesInput: { minHeight: 96, textAlignVertical: "top", textAlign: (getLang() === "ar" ? "right" : "left"), fontSize: 14, lineHeight: 21, color: dk(th, "#0F2A25", "fg") },
  sborder: { borderTopWidth: 1, borderTopColor: dk(th, "#E8EFEC", "line") },
  av: { width: 44, height: 44, borderRadius: 22, alignItems: "center", justifyContent: "center" },
  segs: { flexDirection: "row", gap: 6 },
  seg: { minWidth: 44, height: 34, borderRadius: 14, backgroundColor: dk(th, "#F1F4F3", "bg"), borderWidth: 1.5, borderColor: "transparent", alignItems: "center", justifyContent: "center", paddingHorizontal: 7 },
  flex: { flex: 1 },
  list: { gap: SPACING.sm },
  card: { paddingVertical: SPACING.md, gap: SPACING.xs },
  head: { flexDirection: "row", alignItems: "center", gap: SPACING.sm },
  row: { flexDirection: "row", alignItems: "center", gap: SPACING.md, paddingVertical: SPACING.md, minHeight: 52 },
  border: { borderTopWidth: 1, borderTopColor: th.s.border },
  time: { width: 56, alignItems: "center" },
  stats: { flexDirection: "row", gap: SPACING.sm },
  stat: { flex: 1, alignItems: "center", backgroundColor: th.s.surface, borderWidth: 1, borderColor: th.s.border, borderRadius: 14, paddingVertical: SPACING.sm },
  actions: { gap: SPACING.sm },
  bar: { height: 6, borderRadius: 3, backgroundColor: th.s.well, overflow: "hidden", marginTop: SPACING.xs },
  fill: { height: 6, backgroundColor: th.s.primary },
});
const use_styles = (th: Theme) => React.useMemo(() => mk_styles(th), [th]);

/* ---------- الزيارات العائلية: مواعيد المعلم المتاحة وحجوزات أولياء الأمور (الاعتماد والتعديل لدى الإدارة كما في المنصة) ---------- */
type VSlot = { day: string; at: string; free: boolean };
const dayName = (d: string) => { try { return new Intl.DateTimeFormat(localeOf(undefined, true), { timeZone: "Asia/Riyadh", weekday: "long" }).format(new Date(d + "T00:00:00Z")); } catch { return ""; } };
const dayNum = (d: string) => String(Number.parseInt(d.slice(8, 10), 10));
const tintOf = (th: Theme, s: string) => TINTS_f(th)[[...s].reduce((x, c) => (x + c.charCodeAt(0)) % 997, 0) % TINTS_f(th).length]!;

export const TeacherVisits: React.FC<{ onBack: () => void; previewSlots?: VSlot[]; previewRows?: Visit[]; initialPick?: string }> = ({ onBack, previewSlots, previewRows, initialPick }) => {
  const th = useTheme(); const vstyles = use_vstyles(th); const styles = use_styles(th);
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
    <SubScreen title={tr("wp10.TeacherSections.151")} eyebrow={tr("wp10.TeacherSections.152")} onBack={onBack} refreshing={q.loading} onRefresh={q.reload}
      action={<Pressable accessibilityRole="button" accessibilityLabel={tr("wp10.TeacherSections.1")} style={vstyles.menu}><MoreVertical size={20} color={dk(th, "#0F2A25", "fg")} /></Pressable>}>
      <View style={vstyles.days}>
        {week.map((d) => { const on = d === day; return (
          <Pressable key={d} onPress={() => { setDay(d); setPick(null); }} accessibilityRole="button" accessibilityState={{ selected: on }} style={[vstyles.dayPill, on && vstyles.dayPillOn]}>
            <AppText weight={on ? "bold" : "medium"} color={on ? "#FFFFFF" : dk(th, "#6B7F79", "fg")} style={vstyles.dayName}>{dayName(d)}</AppText>
            <AppText weight="extrabold" color={on ? "#FFFFFF" : dk(th, "#0F2A25", "fg")} style={vstyles.dayNum}>{dayNum(d)}</AppText>
          </Pressable> ); })}
      </View>
      <View style={styles.secRow}>
        <View style={styles.secBar} />
        <AppText weight="extrabold" color={dk(th, "#0F2A25", "fg")} style={[styles.flex, { fontSize: 17, lineHeight: 24 }]}>{tr("wp10.TeacherSections.153")}</AppText>
        <AppText color={dk(th, "#6B7F79", "fg")} style={{ fontSize: 13, lineHeight: 19 }}>{tr("wp10.TeacherSections.154", { p0: freeCount })}</AppText>
      </View>
      <DataState loading={!previewSlots && sq.loading && !sq.data} error={!previewSlots && !!sq.error} onRetry={sq.reload}>
        <View style={vstyles.slotPanel}>
          <View style={vstyles.slotGrid}>
            {slots.map((s) => {
              const on = s.at === pick;
              return (
                <Pressable key={s.at} disabled={!s.free} onPress={() => setPick(on ? null : s.at)} accessibilityRole="button" accessibilityState={{ selected: on, disabled: !s.free }}
                  style={[vstyles.slot, on ? vstyles.slotOn : s.free ? vstyles.slotFree : vstyles.slotBusy]}>
                  <AppText weight="bold" color={on ? "#FFFFFF" : s.free ? th.s.primary : dk(th, "#9AA9A4", "fg")} style={[vstyles.slotTxt, !s.free && !on ? vstyles.slotBusyTxt : null]}>{t12(s.at)}</AppText>
                </Pressable> );
            })}
            {!slots.length ? <AppText color={dk(th, "#6B7F79", "fg")} style={{ fontSize: 13, lineHeight: 19 }}>{tr("wp10.TeacherSections.155")}</AppText> : null}
          </View>
          <View style={vstyles.legend}>
            <View style={vstyles.legItem}><View style={[vstyles.legDot, { borderWidth: 2, borderColor: dk(th, "#0F5145", "line") }]} /><AppText color={dk(th, "#6B7F79", "fg")} style={vstyles.legTxt}>{tr("wp10.TeacherSections.156")}</AppText></View>
            <View style={vstyles.legItem}><View style={[vstyles.legDot, { backgroundColor: th.s.primary }]} /><AppText color={dk(th, "#6B7F79", "fg")} style={vstyles.legTxt}>{tr("wp10.TeacherSections.157")}</AppText></View>
            <View style={vstyles.legItem}><View style={[vstyles.legDot, { backgroundColor: dk(th, "#C9D4CF", "bg") }]} /><AppText color={dk(th, "#6B7F79", "fg")} style={vstyles.legTxt}>{tr("wp10.TeacherSections.158")}</AppText></View>
          </View>
        </View>
      </DataState>
      <View style={styles.secRow}>
        <View style={styles.secBar} />
        <AppText weight="extrabold" color={dk(th, "#0F2A25", "fg")} style={{ fontSize: 17, lineHeight: 24 }}>{tr("wp10.TeacherSections.159")}</AppText>
      </View>
      <DataState loading={!previewRows && q.loading && !q.data} error={!previewRows && !!q.error} empty={!rows.length} emptyTitle={tr("wp10.TeacherSections.160")} emptyHint={tr("wp10.TeacherSections.161")} onRetry={q.reload}>
        <View style={styles.list}>
          {rows.map((v) => {
            const tone = ["confirmed", "completed", "arrived"].includes(v.status) ? { bg: dk(th, "#E3F2EC", "bg"), fg: th.isDark ? th.x.link : th.s.primary } : ["rejected", "cancelled", "no_show", "expired"].includes(v.status) ? { bg: dk(th, "#FCE4E6", "bg"), fg: dk(th, "#C0283A", "fg") } : { bg: dk(th, "#FFEBD3", "bg"), fg: th.s.amberText };
            const nm = (v.guardian || v.student || tr("wp10.TeacherSections.139")).trim();
            const tint = tintOf(th, nm);
            const pending = ["pending", "proposed"].includes(v.status);
            return (
              <View key={v.id} style={styles.lcard}>
                <View style={styles.lrow}>
                  <View style={[styles.av, { width: 52, height: 52, borderRadius: 26, backgroundColor: tint.bg }]}><AppText weight="extrabold" color={tint.fg} style={{ fontSize: 20, lineHeight: 28 }}>{nm.charAt(0)}</AppText></View>
                  <View style={styles.flex}>
                    <AppText weight="extrabold" color={dk(th, "#0F2A25", "fg")} numberOfLines={1} style={{ fontSize: 17, lineHeight: 24 }}>{v.guardian || tr("wp10.TeacherSections.162", { p0: v.student ?? "" })}</AppText>
                    <AppText color={dk(th, "#6B7F79", "fg")} numberOfLines={2} style={{ fontSize: 13, lineHeight: 19 }}>{[v.student && tr("wp10.TeacherSections.163", { p0: v.student }), v.section, v.reason_cat ? VISIT_REASON[v.reason_cat] : null].filter(Boolean).join(" · ")}</AppText>
                  </View>
                  <View style={[styles.badge, { backgroundColor: tone.bg }]}><AppText weight="bold" color={tone.fg} style={{ fontSize: 12, lineHeight: 18 }}>{VISIT_STATUS[v.status] ?? v.status}</AppText></View>
                </View>
                <View style={vstyles.cardFoot}>
                  <Pressable accessibilityRole="button" onPress={pending ? () => void confirm(v) : undefined} style={vstyles.actBtn}>
                    <AppText weight="bold" color={th.isDark ? th.x.link : th.s.primary} style={{ fontSize: 13, lineHeight: 19 }}>{pending ? tr("wp10.TeacherSections.164") : tr("wp10.TeacherSections.165")}</AppText>
                  </Pressable>
                  <View style={vstyles.when}>
                    <Clock3 size={15} color={dk(th, "#6B7F79", "fg")} />
                    <AppText color={dk(th, "#6B7F79", "fg")} style={{ fontSize: 12.5, lineHeight: 18 }}>{`${dayName(v.slot_date)} ${dayMonth(v.slot_date)} · ${t12(v.slot_time)}`}</AppText>
                  </View>
                </View>
                {v.details ? <AppText color={dk(th, "#0F2A25", "fg")} style={{ fontSize: 14, lineHeight: 21 }}>{v.details}</AppText> : null}
              </View> );
          })}
        </View>
      </DataState>
      <Pressable accessibilityRole="button" accessibilityLabel={tr("wp10.TeacherSections.166")} style={({ pressed }) => [vstyles.addBtn, pressed && { opacity: 0.9 }]}>
        <Plus size={22} color="#FFFFFF" strokeWidth={2.4} />
        <AppText weight="extrabold" color="#FFFFFF" style={{ fontSize: 16, lineHeight: 23 }}>{tr("wp10.TeacherSections.166")}</AppText>
      </Pressable>
    </SubScreen>
  );
};

const mk_vstyles = (th: Theme) => StyleSheet.create({
  menu: { width: 46, height: 46, borderRadius: 16, backgroundColor: dk(th, "#E8F3EE", "bg"), alignItems: "center", justifyContent: "center" },
  days: { flexDirection: "row", gap: 8 },
  dayPill: { flex: 1, backgroundColor: th.s.surface, borderRadius: 22, paddingVertical: 13, alignItems: "center", gap: 2, shadowColor: "#0F5145", shadowOpacity: 0.06, shadowRadius: 8, shadowOffset: { width: 0, height: 3 }, elevation: 1 },
  dayPillOn: { backgroundColor: th.s.primary },
  dayName: { fontSize: 11.5, lineHeight: 17 },
  dayNum: { fontSize: 19, lineHeight: 26 },
  slotPanel: { backgroundColor: th.s.surface, borderRadius: 28, padding: 20, gap: 16, shadowColor: "#0F5145", shadowOpacity: 0.07, shadowRadius: 12, shadowOffset: { width: 0, height: 4 }, elevation: 2 },
  slotGrid: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
  slot: { width: "31%", flexGrow: 1, height: 56, borderRadius: 18, alignItems: "center", justifyContent: "center" },
  slotFree: { backgroundColor: dk(th, "#F1F7F4", "bg") },
  slotOn: { backgroundColor: th.s.primary },
  slotBusy: { backgroundColor: dk(th, "#F1F4F3", "bg") },
  slotTxt: { fontSize: 14, lineHeight: 20 },
  slotBusyTxt: { textDecorationLine: "line-through" },
  legend: { flexDirection: "row", justifyContent: "center", gap: 18 },
  legItem: { flexDirection: "row", alignItems: "center", gap: 6 },
  legDot: { width: 12, height: 12, borderRadius: 6 },
  legTxt: { fontSize: 12, lineHeight: 18 },
  cardFoot: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 10 },
  actBtn: { backgroundColor: dk(th, "#E3F2EC", "bg"), borderRadius: 18, paddingHorizontal: 18, paddingVertical: 9 },
  when: { flexDirection: "row", alignItems: "center", gap: 6 },
  addBtn: { backgroundColor: th.s.primary, borderRadius: 24, height: 58, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, shadowColor: "#0F5145", shadowOpacity: 0.3, shadowRadius: 14, shadowOffset: { width: 0, height: 8 }, elevation: 6 },
});
const use_vstyles = (th: Theme) => React.useMemo(() => mk_vstyles(th), [th]);

const displayDays = () => [tr("wp10.TeacherHr.87"), tr("wp10.TeacherHr.88"), tr("wp10.TeacherHr.89"), tr("wp10.TeacherHr.90"), tr("wp10.TeacherHr.91"), tr("wp10.TeacherHr.92"), tr("wp10.TeacherHr.93")];
