import { ScaledTextInput } from "../../components/Scaled";
import React, { useMemo, useState } from "react";
import { Linking, Pressable, ScrollView, StyleSheet, View } from "react-native";
import { CalendarDays, Check, ChevronDown, ClipboardList, Clock3, Download, FileText, MessageCircle, MoreVertical, Paperclip, Send, UserRound, X } from "../../lib/icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { SSection, SSubBar } from "../../components/student/SKit";
import { subjectStyle } from "../../lib/subjectStyle";
import { AppText, Button, Notice, TextField } from "../../components/ui";
import { Chips, DataState, Panel, Pill } from "../../components/StudentKit";
import { fileUrl, newKey } from "../../api/family";
import {
  examResultAction, fetchHomeworkDetail, fetchMySubmission, fetchSubmissions, gradeSubmission, publishResults, removeSubmissionFile, type MySubmission,
  returnSubmission, saveDraft, fetchExam, submitExam, submitHomework, uploadSubmissionFile, type GradedRow, type HwDetail, type HwFile,
} from "../../api/homework";
import { useLoad, errorText } from "../../hooks/useLoad";
import { useStudentQuery } from "../student/useStudentData";
import { riyadhToday, SUB_STATUS } from "../../lib/studentData";
import { CHOICE_TYPES, examAnswers, toggleChoice, unanswered, criteriaTotal, readyToPublish, safeLink, scoreError, submitLabel, submitted, type Att, type TargetRow } from "../../lib/homeworkRules";
import { AttachBar } from "./ChatMedia";
import { ActivityLog, CopyTemplate, FeedbackFiles, HwDetails, LateJoiners } from "./HomeworkExtras";
import { extendHw, publishHw, reviseHw, setHwStatus } from "../../api/teacher";
import { NewHomework, When } from "../teacher/NewHomework";
import { NewTest } from "../teacher/NewTest";
import { riyadhIso } from "../../lib/homeworkRules";
import { toRiyadhPick } from "../../lib/examRules";
import { SPACING } from "../../theme/tokens";
import { tintPair } from "../../theme/palettes";
import { ThemedStatusBar, useTheme, type Theme } from "../../theme/ThemeProvider";
import { localeOf, useT } from "../../i18n";
import { t as tg } from "../../i18n/pure";
import { lazyRecord } from "../../i18n/lazy";
import { lazyObj } from "../../i18n/lib";
import { ChevronPrev } from "../../i18n/rtl";

const TYPE_LABEL: Record<string, string> = lazyRecord("wpx.hwType", ["text", "file", "link", "paper"]);
const subTone = (s: string) => (s === "returned" ? "danger" : ["submitted", "resubmitted", "paper"].includes(s) ? "success" : "accent") as "danger" | "success" | "accent";

const FileRows: React.FC<{ files: HwFile[]; onRemove?: (f: HwFile) => void; cards?: boolean }> = ({ files, onRemove, cards }) => {
  const tr = useT();
  const t = useTheme(); const s = use_s(t);
  return cards ? (
  <View style={s.gapSm}>
    {files.map((f) => (
      <View key={f.id} style={s.fileCard}>
        <View style={s.fileCardIcon}><Paperclip size={20} color={t.s.primary} /></View>
        <View style={s.flex}>
          <AppText weight="extrabold" color={t.x.title} numberOfLines={1} accessibilityRole="link" onPress={async () => { const u = await fileUrl(f); if (u) void Linking.openURL(u); }} style={{ fontSize: 14.5, lineHeight: 22 }}>{f.name}</AppText>
          {kbOf((f as { size_bytes?: number | null }).size_bytes) ? <AppText color={t.x.subtitle} style={{ fontSize: 12.5, lineHeight: 18 }}>{kbOf((f as { size_bytes?: number | null }).size_bytes)}</AppText> : null}
        </View>
        {onRemove ? <Pressable onPress={() => onRemove(f)} accessibilityRole="button" accessibilityLabel={tr("wpx.hwx.removeFile", { name: f.name })} hitSlop={8} style={({ pressed }) => [s.fileCardX, pressed && { opacity: 0.6 }]}><X size={16} color={t.x.subtitle} /></Pressable> : null}
      </View>
    ))}
  </View>
) : (
  <View style={s.gapSm}>
    {files.map((f) => (
      <View key={f.id} style={s.fileRow}>
        <Paperclip size={16} color={t.c.primary} />
        <AppText variant="caption" color={t.c.primary} style={s.flex} numberOfLines={1} accessibilityRole="link"
          onPress={async () => { const u = await fileUrl(f); if (u) void Linking.openURL(u); }}>{f.name}</AppText>
        {onRemove ? <AppText variant="micro" weight="bold" color={t.c.destructive} accessibilityRole="button" onPress={() => onRemove(f)}>{tr("wpx.hw.remove")}</AppText> : null}
      </View>
    ))}
  </View>
  );
};

const AttemptCard: React.FC<{ a: Att; files: HwFile[]; current?: boolean }> = ({ a, files, current }) => {
  const tr = useT();
  const t = useTheme(); const s = use_s(t);
  const link = safeLink(a.link_url);
  return (
    <View style={s.attempt}>
      <AppText variant="micro" color={t.c.mutedForeground}>
        {`${tr("wpx.hw.attempt", { n: a.attempt_no })}${current ? ` ${tr("wpx.hw.attemptCurrent")}` : ""} · ${a.kind === "paper" ? tr("wpx.hw.attemptPaper") : tr("wpx.hw.attemptElectronic")} · ${dtFull(a.submitted_at)}`}
      </AppText>
      {a.is_late ? <AppText variant="micro" color={t.c.destructive}>{tr("wpx.hw.late")}</AppText> : null}
      {a.body ? <AppText variant="body">{a.body}</AppText> : null}
      {link ? <AppText variant="caption" color={t.c.primary} onPress={() => void Linking.openURL(link)}>{a.link_url}</AppText> : null}
      {a.note ? <AppText variant="micro">{tr("wpx.hw.attemptNote", { note: a.note })}</AppText> : null}
      <FileRows files={files} />
    </View>
  );
};

const Hero: React.FC<{ h: HwDetail }> = ({ h }) => {
  const tr = useT();
  const t = useTheme(); const s = use_s(t);
  return (
  <Panel style={[panelBg(t), s.card]}>
    <AppText variant="micro" color={t.c.mutedForeground}>{[h.courses?.subjects?.name, h.sections?.name && tr("wpx.hw.sectionOf", { name: h.sections.name })].filter(Boolean).join(" · ")}</AppText>
    <AppText variant="caption">{tr("wpx.hw.dueAt", { time: dtFull(h.due_at) })}</AppText>
    <AppText variant="caption">{tr("wpx.hw.submissionMeta", { types: h.submission_types.map((x) => TYPE_LABEL[x] ?? x).join(tg("wpx.listSep")), n: h.max_attempts })}</AppText>
    <AppText variant="caption">{tr("wpx.hw.gradingMeta", { score: h.max_score == null ? tr("wpx.hw.noScore") : tr("wpx.hw.outOf", { n: h.max_score }) })}</AppText>
    {h.instructions ? <AppText variant="body" style={s.instr}>{h.instructions}</AppText> : null}
    <FileRows files={h.files} />
  </Panel>
  );
};

const dtFull = (v: string) => { try { return new Intl.DateTimeFormat(localeOf(undefined, true), { timeZone: "Asia/Riyadh", dateStyle: "medium", timeStyle: "short" }).format(new Date(v)); } catch { return v; } };
const clockOf = (v: string) => { try { return new Intl.DateTimeFormat(localeOf(undefined, true), { timeZone: "Asia/Riyadh", hour: "numeric", minute: "2-digit", hour12: true }).format(new Date(v)); } catch { return ""; } };
const dueFmt = () => { try { return new Intl.DateTimeFormat(localeOf(undefined, true), { timeZone: "Asia/Riyadh", weekday: "long", day: "numeric", month: "long" }); } catch { return null; } };
const dueDay = (v: string) => { const d = new Date(v); const f = dueFmt(); return f && !Number.isNaN(d.getTime()) ? f.format(d).replace("،", "") : dtFull(v); };
const kbOf = (n?: number | null) => (n ? n >= 1048576 ? `${(n / 1048576).toFixed(1)} ${tg("wpx.unit.mb")}` : `${Math.max(1, Math.ceil(n / 1024))} ${tg("wpx.unit.kb")}` : "");
/** رأس الواجب للطالب وولي الأمر: بطاقة بيضاء بأيقونة المادة وشارات الموعد والدرجة وحالة التسليم. */
export const HeroS: React.FC<{ h: HwDetail; tiles?: boolean; subStatus?: string }> = ({ h, tiles, subStatus }) => {
  const tr = useT();
  const t = useTheme(); const s = use_s(t);
  const subj = h.courses?.subjects?.name ?? "";
  const sty = subjectStyle(subj, "homework");
  const stc = tintPair(t.isDark, sty.bg, sty.fg);
  const Icon = sty.icon;
  const duePill = tintPair(t.isDark, "#FDEBD3", "#C46A0A");
  const scorePill = tintPair(t.isDark, "#D8EBE3", "#0F5145");
  const stPill = subStatus == null ? null : subStatus === "none" ? { label: tr("wpx.hw.stNew"), ...tintPair(t.isDark, "#E6ECFB", "#2F5BD3") } : subStatus === "draft" ? { label: tr("wpx.hw.stDraft"), ...tintPair(t.isDark, "#E6ECFB", "#2F5BD3") } : ["submitted", "resubmitted", "paper"].includes(subStatus) ? { label: SUB_STATUS[subStatus] ?? subStatus, ...tintPair(t.isDark, "#D8EBE3", "#0F5145") } : { label: SUB_STATUS[subStatus] ?? subStatus, ...tintPair(t.isDark, "#FDEBD3", "#C46A0A") };
  const typePill = tintPair(t.isDark, "#E6ECFB", "#2F5BD3");
  return (
    <>
      <View style={[s.sHero, tiles && s.sHeroWhite]}>
        <View style={s.sBlob} pointerEvents="none" />
        <View style={s.sHeroTop}>
          <View style={[s.sChip, { backgroundColor: stc.bg }]}><Icon size={28} color={stc.fg} /></View>
          <View style={s.flex}>
            <AppText weight="extrabold" color={t.x.title} style={{ fontSize: 19, lineHeight: 28 }}>{h.title}</AppText>
            <AppText color={t.x.subtitle} style={{ fontSize: 13, lineHeight: 20 }}>{[subj, h.sections?.name && tr("wpx.hw.sectionOf", { name: h.sections.name })].filter(Boolean).join(" · ")}</AppText>
          </View>
        </View>
        {tiles ? (
          <View style={s.sTiles}>
            <View style={s.sTile}><AppText weight="semibold" color={t.x.subtitle} style={{ fontSize: 12.5, lineHeight: 18 }}>{tr("wpx.hw.dueDate")}</AppText><AppText weight="extrabold" color={t.x.title} style={{ fontSize: 14.5, lineHeight: 22 }}>{dueDay(h.due_at)}</AppText></View>
            <View style={s.sTile}><AppText weight="semibold" color={t.x.subtitle} style={{ fontSize: 12.5, lineHeight: 18 }}>{tr("wpx.hw.grading")}</AppText><AppText weight="extrabold" color={t.x.title} style={{ fontSize: 14.5, lineHeight: 22 }}>{h.max_score == null ? tr("wpx.hw.noScore") : tr("wpx.hw.points", { n: h.max_score })}</AppText></View>
          </View>
        ) : null}
        {tiles ? null : <View style={s.sPills}>
          <View style={[s.sPill, { backgroundColor: duePill.bg }]}><CalendarDays size={16} color={duePill.fg} /><AppText weight="bold" color={duePill.fg} style={{ fontSize: 13, lineHeight: 20 }}>{tr("wpx.hw.dueShort", { date: dueDay(h.due_at) })}</AppText></View>
          <View style={[s.sPill, { backgroundColor: scorePill.bg }]}><AppText weight="bold" color={scorePill.fg} style={{ fontSize: 13, lineHeight: 20 }}>{h.max_score == null ? tr("wpx.hw.noScore") : tr("wpx.hw.points", { n: h.max_score })}</AppText></View>
          {stPill ? <View style={[s.sPill, { backgroundColor: stPill.bg }]}><AppText weight="bold" color={stPill.fg} style={{ fontSize: 13, lineHeight: 20 }}>{stPill.label}</AppText></View> : <View style={[s.sPill, { backgroundColor: typePill.bg }]}><AppText weight="bold" color={typePill.fg} style={{ fontSize: 13, lineHeight: 20 }}>{tr("wpx.hw.submissionMeta", { types: h.submission_types.map((x) => TYPE_LABEL[x] ?? x).join(tg("wpx.listSep")), n: h.max_attempts })}</AppText></View>}
        </View>}
      </View>
      {h.instructions ? (
        <>
          <SSection title={h.kind === "test" ? tr("wpx.hw.testDesc") : tr("wpx.hw.hwDesc")} />
          <View style={s.sCard}><AppText color={t.x.bubbleOtherText} style={{ fontSize: 15, lineHeight: 28 }}>{h.instructions}</AppText></View>
        </>
      ) : null}
      {tiles && h.files.length ? <SSection title={tr("wpx.hw.attachments")} /> : null}
      {h.files.map((f) => (
        <Pressable key={f.id} accessibilityRole="link" accessibilityLabel={tr("wpx.hw.openFile", { name: f.name })} onPress={async () => { const u = await fileUrl(f); if (u) void Linking.openURL(u); }} style={[s.sCard, s.sFile]}>
          <View style={s.sFileIcon}><FileText size={24} color="#D6453D" /></View>
          <View style={s.flex}>
            <AppText weight="extrabold" color={t.x.title} numberOfLines={1} style={{ fontSize: 15, lineHeight: 22 }}>{f.name}</AppText>
            {kbOf((f as { size_bytes?: number | null }).size_bytes) ? <AppText color={t.x.subtitle} style={{ fontSize: 12.5, lineHeight: 18 }}>{kbOf((f as { size_bytes?: number | null }).size_bytes)}</AppText> : null}
          </View>
          <View style={s.sDl}><Download size={20} color={t.s.primary} /></View>
        </Pressable>
      ))}
    </>
  );
};

/** رأس الطالب مع شارة حالة تسليمه المحمّلة من المنصة. */
const HeroSStatus: React.FC<{ h: HwDetail }> = ({ h }) => {
  const d = useStudentQuery((_, sid) => fetchMySubmission(h.id, sid), [h.id]);
  return <HeroS h={h} subStatus={d.data?.sub?.status ?? "none"} />;
};

/** صفحة الواجب: الطالب يسلّم، ولي الأمر يطّلع، والمعلم يصحّح — كما في المنصة. */
/** يفتح المسودة الناتجة عن «نسخ كقالب» داخل نفس الشاشة، والرجوع منها يعود إلى الأصل. */
const TeacherHost: React.FC<{ id: string; onBack: () => void; previewExpanded?: string }> = ({ id, onBack, previewExpanded }) => {
  const [cur, setCur] = useState(id);
  const [note, setNote] = useState<string | null>(null);
  const [editing, setEditing] = useState<{ id: string; test: boolean } | null>(null);
  const [rev, setRev] = useState(0);
  /** كالمنصة: بعد «نسخ كقالب» تُفتح المسودة الجديدة في نموذج التعديل، وبعد الحفظ تُفتح صفحة الواجب. */
  if (editing) {
    const done = (nid: string, m: string) => { setEditing(null); setNote(m); setCur(nid); setRev((x) => x + 1); };
    const back = () => { setEditing(null); setNote(null); };
    return editing.test ? <NewTest key={editing.id} editId={editing.id} onBack={back} onCreated={done} /> : <NewHomework key={editing.id} editId={editing.id} onBack={back} onCreated={done} />;
  }
  return <TeacherHw key={`${cur}:${rev}`} id={cur} onBack={() => (cur === id ? onBack() : (setNote(null), setCur(id)))} previewExpanded={cur === id ? previewExpanded : undefined} initialNote={cur === id && !note ? null : note} onOpen={(nid, m, test) => { setNote(m); setCur(nid); setEditing({ id: nid, test: !!test }); }} onEdit={(test) => setEditing({ id: cur, test: !!test })} />;
};

export const HomeworkDetail: React.FC<{ id: string; role: "student" | "guardian" | "teacher"; onBack: () => void; previewExpanded?: string; childName?: string; onMessageTeacher?: () => void }> = ({ id, role, onBack, previewExpanded, childName, onMessageTeacher }) => {
  const tr = useT();
  const t = useTheme(); const s = use_s(t);
  const q = useLoad(() => fetchHomeworkDetail(id), [id]);
  const h = q.data;
  if (role === "teacher") return <TeacherHost id={id} onBack={onBack} previewExpanded={previewExpanded} />;
  if (role === "guardian") return <GuardianHw id={id} onBack={onBack} childName={childName} onMessageTeacher={onMessageTeacher} />;
  {
    return (
      <View style={s.flex}>
        <SSubBar title={h?.kind === "test" ? tr("wpx.hw.testDetails") : tr("wpx.hw.hwDetails")} subtitle={h?.courses?.subjects?.name ?? undefined} onBack={onBack} />
        <ScrollView style={s.flex} contentContainerStyle={s.sContent} keyboardShouldPersistTaps="handled">
          <DataState loading={q.loading && !h} error={q.error} onRetry={q.reload}>
            {h ? (<><HeroSStatus h={h} /><MinePanel h={h} readOnly={false} flat /></>) : null}
          </DataState>
        </ScrollView>
      </View>
    );
  }
};

/* ---------- ولي الأمر: حالة تسليم الابن وملاحظة المعلمة كما في الموك أب ---------- */
const G_HW_STATUS = lazyObj<Record<string, string>>(() => ({ none: tg("wpx.hw.ghwInProgress"), draft: tg("wpx.hw.ghwInProgress"), submitted: tg("wpx.hw.ghwSubmitted"), resubmitted: tg("wpx.hw.ghwSubmitted"), paper: tg("wpx.hw.ghwSubmitted"), returned: tg("wpx.hw.ghwReturned") }));
const gPill = (st: string, dark: boolean) => st === "returned"
  ? { label: G_HW_STATUS[st] ?? st, ...tintPair(dark, "#FBE3E1", "#C93B33") }
  : ["submitted", "resubmitted", "paper"].includes(st)
    ? { label: G_HW_STATUS[st] ?? st, ...tintPair(dark, "#D8EBE3", "#0F5145") }
    : { label: G_HW_STATUS[st] ?? st, ...tintPair(dark, "#FDEBD3", "#C46A0A") };
const noteWhen = (v: string) => (riyadhToday(new Date(v)) === riyadhToday() ? tg("wpx.hw.noteToday", { time: clockOf(v) }) : `${dueDay(v)} ${clockOf(v)}`);

const GuardianHw: React.FC<{ id: string; onBack: () => void; childName?: string; onMessageTeacher?: () => void }> = ({ id, onBack, childName, onMessageTeacher }) => {
  const tr = useT();
  const t = useTheme(); const s = use_s(t);
  const q = useLoad(() => fetchHomeworkDetail(id), [id]);
  const h = q.data;
  const d = useStudentQuery((_, sid) => fetchMySubmission(id, sid), [id]);
  const subj = h?.courses?.subjects?.name ?? "";
  const sty = subjectStyle(subj, "homework");
  const stc = tintPair(t.isDark, sty.bg, sty.fg);
  const Icon = sty.icon;
  const pill = gPill(d.data?.sub?.status ?? "none", t.isDark);
  const feedback = d.data?.grade?.feedback ?? null;
  const gradedAt = d.data?.grade?.published_at ?? null;
  return (
    <View style={s.flex}>
      <SSubBar card title={h?.kind === "test" ? tr("wpx.hw.testDetails") : tr("wpx.hw.hwDetails")} subtitle={[subj, childName].filter(Boolean).join(" · ") || undefined} onBack={onBack} />
      <ScrollView style={s.flex} contentContainerStyle={[s.sContent, { gap: 24 }]} keyboardShouldPersistTaps="handled">
        <DataState loading={q.loading && !h} error={q.error} onRetry={q.reload}>
          {h ? (
            <>
              <View style={[s.sHero, s.sHeroWhite]}>
                <View style={s.sHeroTop}>
                  <View style={[s.sChip, { backgroundColor: stc.bg }]}><Icon size={28} color={stc.fg} /></View>
                  <View style={s.flex}>
                    <AppText weight="extrabold" color={t.x.title} style={{ fontSize: 19, lineHeight: 28 }}>{h.title}</AppText>
                    <View style={{ flexDirection: "row", alignItems: "center", gap: 6, marginTop: 4 }}>
                      <View style={{ flexDirection: "row", alignItems: "center", gap: 5, backgroundColor: pill.bg, borderRadius: 999, paddingHorizontal: 10, paddingVertical: 4 }}>
                        <Clock3 size={13} color={pill.fg} />
                        <AppText weight="bold" color={pill.fg} style={{ fontSize: 12.5, lineHeight: 18 }}>{pill.label}</AppText>
                      </View>
                    </View>
                  </View>
                </View>
                <View style={s.sTiles}>
                  <View style={s.sTile}><AppText weight="semibold" color={t.x.subtitle} style={{ fontSize: 12.5, lineHeight: 18 }}>{tr("wpx.hw.grading")}</AppText><AppText weight="extrabold" color={t.x.title} style={{ fontSize: 14.5, lineHeight: 22 }}>{h.max_score == null ? tr("wpx.hw.noScore") : tr("wpx.hw.points", { n: h.max_score })}</AppText></View>
                  <View style={s.sTile}><AppText weight="semibold" color={t.x.subtitle} style={{ fontSize: 12.5, lineHeight: 18 }}>{tr("wpx.hw.dueDate")}</AppText><AppText weight="extrabold" color={t.x.title} style={{ fontSize: 14.5, lineHeight: 22 }}>{dueDay(h.due_at)}</AppText></View>
                </View>
              </View>
              {h.instructions ? (
                <>
                  <SSection title={h.kind === "test" ? tr("wpx.hw.testDesc") : tr("wpx.hw.hwDesc")} />
                  <View style={s.sCard}><AppText color={t.x.bubbleOtherText} style={{ fontSize: 15, lineHeight: 28 }}>{h.instructions}</AppText></View>
                </>
              ) : null}
              {h.files.length ? <SSection title={tr("wpx.hw.attachments")} /> : null}
              {h.files.map((f) => (
                <Pressable key={f.id} accessibilityRole="link" accessibilityLabel={tr("wpx.hw.openFile", { name: f.name })} onPress={async () => { const u = await fileUrl(f); if (u) void Linking.openURL(u); }} style={[s.sCard, s.sFile]}>
                  <View style={s.sFileIcon}><FileText size={24} color="#D6453D" /></View>
                  <View style={s.flex}>
                    <AppText weight="extrabold" color={t.x.title} numberOfLines={1} style={{ fontSize: 15, lineHeight: 22 }}>{f.name}</AppText>
                    {kbOf(f.size_bytes) ? <AppText color={t.x.subtitle} style={{ fontSize: 12.5, lineHeight: 18 }}>{kbOf(f.size_bytes)}</AppText> : null}
                  </View>
                  <View style={s.sDl}><Download size={20} color={t.s.primary} /></View>
                </Pressable>
              ))}
              {feedback ? (
                <>
                  <SSection title={tr("wpx.hw.teacherNote")} />
                  <View style={[s.sCard, { flexDirection: "row", gap: 12, alignItems: "flex-start" }]}>
                    <View style={[s.avatarRound]}><UserRound size={22} color={t.s.primary} /></View>
                    <View style={s.flex}>
                      <AppText color={t.x.bubbleOtherText} style={{ fontSize: 14.5, lineHeight: 24 }}>{feedback}</AppText>
                      {gradedAt ? <AppText color={t.x.subtitle} style={{ fontSize: 12.5, lineHeight: 18, marginTop: 4 }}>{noteWhen(gradedAt)}</AppText> : null}
                    </View>
                  </View>
                </>
              ) : null}
              {onMessageTeacher ? <Button title={tr("wpx.hw.messageTeacher")} icon={MessageCircle} onPress={onMessageTeacher} style={{ borderRadius: 999 }} /> : null}
            </>
          ) : null}
        </DataState>
      </ScrollView>
    </View>
  );
};

/* ---------- إجراءات المعلم: نشر المسودة، التعديل بعد النشر، التمديد، الإغلاق، الأرشفة، الإلغاء ---------- */
type Mode = null | "revise" | "extend" | "cancel" | "copy";
const TeacherActions: React.FC<{ h: HwDetail; onDone: () => void; onCopied: (id: string, msg: string) => void; onEdit?: (test?: boolean) => void }> = ({ h, onDone, onCopied, onEdit }) => {
  const tr = useT();
  const t = useTheme(); const s = use_s(t);
  const [mode, setMode] = useState<Mode>(null);
  const [instr, setInstr] = useState(h.instructions ?? "");
  const [due, setDue] = useState(toRiyadhPick(h.due_at));
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ tone: "success" | "error"; text: string } | null>(null);
  const st = h.status;
  const run = async (fn: () => Promise<unknown>, ok: string) => {
    setBusy(true); setMsg(null);
    try { const r = await fn(); setMsg({ tone: "success", text: r === "scheduled" ? tr("wpx.hw.publishScheduled") : ok }); setMode(null); setReason(""); onDone(); }
    catch (e) { setMsg({ tone: "error", text: errorText(e) }); } finally { setBusy(false); }
  };
  const open = (m: Mode) => { setMsg(null); setReason(""); setInstr(h.instructions ?? ""); setDue(toRiyadhPick(h.due_at)); setMode(mode === m ? null : m); };
  const dueIso = riyadhIso(due);
  if (!["draft", "scheduled", "published", "closed", "archived", "cancelled"].includes(st)) return null;
  return (
    <Panel style={[panelBg(t), s.actions]}>
      <AppText variant="bodyStrong" weight="extrabold">{tr("wpx.hw.manageTitle", { what: h.kind === "test" ? tr("wpx.hw.theTest") : tr("wpx.hw.theHw") })}</AppText>
      <View style={s.actRow}>
        {st === "draft" && onEdit ? <Button title={tr("wpx.hw.editDraft")} variant="secondary" disabled={busy} onPress={() => onEdit(h.kind === "test")} /> : null}
        {st === "draft" ? <Button title={tr("wpx.hw.publish")} loading={busy && !mode} disabled={busy} onPress={() => void run(() => publishHw(h.id), tr("wpx.hw.publishedOk"))} /> : null}
        {["scheduled", "published", "closed"].includes(st) ? <Button title={tr("wpx.hw.revise")} variant="secondary" disabled={busy} onPress={() => open("revise")} /> : null}
        {["published", "closed"].includes(st) ? <Button title={tr("wpx.hw.extendAll")} variant="secondary" disabled={busy} onPress={() => open("extend")} /> : null}
        {st === "published" ? <Button title={tr("wpx.hw.closeSubmissions")} variant="secondary" disabled={busy} onPress={() => void run(() => setHwStatus(h.id, "closed", null), tr("wpx.hw.closedOk"))} /> : null}
        {["published", "closed"].includes(st) ? <Button title={tr("wpx.hw.archive")} variant="secondary" disabled={busy} onPress={() => void run(() => setHwStatus(h.id, "archived", null), tr("wpx.hw.archivedOk"))} /> : null}
        {["draft", "scheduled", "published"].includes(st) ? <Button title={tr("common.cancel")} variant="destructive" disabled={busy} onPress={() => open("cancel")} /> : null}
        <Button title={tr("wpx.hw.copyTemplate")} variant="secondary" disabled={busy} onPress={() => open("copy")} />
      </View>
      {mode === "revise" ? (
        <View style={s.form}>
          <TextField label={tr("wpx.hw.instructions")} value={instr} onChangeText={setInstr} multiline maxLength={8000} />
          <When label={tr("wpx.hw.dueField")} value={due} onChange={setDue} />
          <TextField label={tr("wpx.hw.reviseReason")} value={reason} onChangeText={setReason} maxLength={500} />
          <AppText variant="micro" color={t.c.mutedForeground}>{tr("wpx.hw.reviseNote")}</AppText>
          <Button title={tr("wpx.hw.reviseSave")} loading={busy} disabled={busy || !dueIso} onPress={() => void run(() => reviseHw(h.id, instr, dueIso!, reason.trim()), tr("wpx.hw.reviseOk"))} />
        </View>
      ) : null}
      {mode === "extend" ? (
        <View style={s.form}>
          <When label={tr("wpx.hw.extendDue")} value={due} onChange={setDue} />
          <TextField label={tr("wpx.hw.reason")} value={reason} onChangeText={setReason} maxLength={500} />
          <Button title={tr("wpx.hw.extendBtn")} loading={busy} disabled={busy || !dueIso} onPress={() => void run(() => extendHw(h.id, dueIso!, reason.trim()), tr("wpx.hw.extendOk"))} />
        </View>
      ) : null}
      {mode === "cancel" ? (
        <View style={s.form}>
          <TextField label={tr("wpx.hw.cancelReason")} value={reason} onChangeText={setReason} maxLength={500} />
          <Button title={tr("wpx.hw.cancelConfirm")} variant="destructive" loading={busy} disabled={busy || !reason.trim()} onPress={() => void run(() => setHwStatus(h.id, "cancelled", reason.trim()), tr("wpx.hw.cancelledOk"))} />
        </View>
      ) : null}
      {mode === "copy" ? <CopyTemplate h={h} onCopied={onCopied} /> : null}
      {["published", "scheduled"].includes(st) ? <LateJoiners h={h} onChanged={onDone} /> : null}
      {msg ? <Notice tone={msg.tone}>{msg.text}</Notice> : null}
    </Panel>
  );
};

/* ---------- الطالب / ولي الأمر ---------- */
export const MinePanel: React.FC<{ h: HwDetail; readOnly: boolean; flat?: boolean; preview?: MySubmission }> = ({ h, readOnly, flat, preview }) => {
  const tr = useT();
  const t = useTheme(); const s = use_s(t);
  const [n, setN] = useState(0);
  const d = useStudentQuery((_, sid) => fetchMySubmission(h.id, sid), [h.id, n]);
  const refresh = () => setN((x) => x + 1);
  const [body, setBody] = useState<string | null>(null);
  const [link, setLink] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [msg, setMsg] = useState<{ tone: "success" | "error"; text: string } | null>(null);
  const clientId = useMemo(() => newKey(), [d.data?.sub?.attempt_count]);
  const data = preview ?? d.data;
  if (!data) return <DataState loading={!preview && d.loading} error={!preview && d.error} missing={!preview && d.missing} onRetry={d.reload} />;
  const x = data;
  const st = x.sub?.status ?? "none";
  const types = h.submission_types;
  const b = body ?? x.draft?.body ?? "";
  const l = link ?? x.draft?.link_url ?? "";
  const draftFiles = x.files.filter((f) => f.attempt_no == null).map((f) => f.files);
  const run = async (key: string, fn: () => Promise<unknown>, ok: string) => {
    setBusy(key); setMsg(null);
    try { await fn(); setMsg({ tone: "success", text: ok }); refresh(); } catch (e) { setMsg({ tone: "error", text: errorText(e) }); } finally { setBusy(null); }
  };
  const canEdit = !readOnly && h.kind !== "test" && x.state.can_submit;
  const Wrap: React.FC<{ children: React.ReactNode }> = ({ children }) => (flat ? <View style={s.gap}>{children}</View> : <Panel style={[panelBg(t), s.card]}>{children}</Panel>);
  return (
    <Wrap>
      {flat ? <SSection title={readOnly ? tr("wpx.hw.childSubmission") : tr("wpx.hw.hwSubmission")} end={readOnly ? <Pill label={SUB_STATUS[st] ?? st} tone={subTone(st)} /> : undefined} /> : (
      <View style={s.head}>
        <AppText variant="bodyStrong" weight="extrabold" style={s.flex}>{readOnly ? tr("wpx.hw.childSubmission") : tr("wpx.hw.mySubmission")}</AppText>
        <Pill label={SUB_STATUS[st] ?? st} tone={subTone(st)} />
      </View>)}
      {flat && !readOnly ? null : <AppText variant="caption">{tr("wpx.hw.dueAndAttempts", { time: dtFull(x.state.effective_due), ext: x.state.effective_due !== h.due_at ? ` ${tr("wpx.hw.extended")}` : "", a: x.state.attempts, m: x.state.max_attempts })}</AppText>}
      {st === "returned" ? <Notice tone="error" title={tr("wpx.hw.returnedTitle")}>{x.sub?.returned_reason ?? ""}</Notice> : null}
      {x.grade ? (
        <View style={s.grade}>
          <AppText variant="bodyStrong">{x.grade.score != null ? tr("wpx.hw.scoreLine", { score: x.grade.score, max: h.max_score ?? "" }) : tr("wpx.hw.teacherNotes")}</AppText>
          {x.grade.feedback ? <AppText variant="body">{x.grade.feedback}</AppText> : null}
        </View>
      ) : h.max_score != null && x.attempts.length ? <AppText variant="micro" color={t.c.mutedForeground}>{tr("wpx.hw.notGraded")}</AppText> : null}

      {readOnly ? null : h.kind === "test" ? (
        <ExamSolve h={h} done={x.attempts.length > 0} onDone={refresh} />
      ) : !canEdit ? (
        <Notice tone="warning" title={tr("wpx.hw.cannotSubmit")}>{x.state.reason ?? ""}</Notice>
      ) : (
        <View style={s.gap}>
          {x.state.is_late_now ? <AppText variant="caption" color={t.c.destructive}>{tr("wpx.hw.lateNow")}</AppText> : null}
          {types.includes("text") ? <TextField label={tr("wpx.hw.yourAnswer")} value={b} onChangeText={setBody} multiline placeholder={tr("wpx.hw.answerPh")} inputStyle={{ minHeight: 110, paddingTop: 14, textAlignVertical: "top" }} /> : null}
          {types.includes("link") ? <TextField label={tr("wpx.hw.linkLabel")} value={l} onChangeText={setLink} ltr autoCapitalize="none" placeholder="https://" /> : null}
          {types.includes("file") ? (
            <View style={s.gapSm}>
              <AppText variant="label" weight="bold">{tr("wpx.hw.attachments")}</AppText>
              <AttachBar box disabled={!!busy} onError={(e) => setMsg({ tone: "error", text: e })}
                onPick={(fs) => void run("up", async () => { for (const f of fs) await uploadSubmissionFile(h.id, f); }, tr("wpx.hw.uploadedNotSubmitted"))} />
              <FileRows cards files={draftFiles} onRemove={(f) => void run("rm", () => removeSubmissionFile(f.id), tr("wpx.hwx.fileDeleted"))} />
              {busy === "up" ? <AppText variant="micro" color={t.c.mutedForeground}>{tr("wpx.hwx.uploading")}</AppText> : null}
            </View>
          ) : null}
          {flat ? null : <AppText variant="micro" color={t.c.mutedForeground}>{tr("wpx.hw.submitTimeNote")}</AppText>}
          <Button title={submitLabel(x.state.attempts)} icon={Send} loading={busy === "submit"} disabled={!!busy}
            onPress={() => void run("submit", async () => { await saveDraft(h.id, b, l.trim() || null); await submitHomework(h.id, clientId); setBody(null); setLink(null); }, tr("wpx.hw.submittedOk"))} />
          <Button title={tr("wpx.hw.saveDraft")} variant="secondary" loading={busy === "draft"} disabled={!!busy}
            onPress={() => void run("draft", () => saveDraft(h.id, b, l.trim() || null), tr("wpx.hw.draftSaved"))} />
        </View>
      )}
      {msg ? <Notice tone={msg.tone}>{msg.text}</Notice> : null}
      {x.attempts.length ? <AppText variant="label" weight="bold">{tr("wpx.hw.attemptsLog")}</AppText> : null}
      {x.attempts.map((a) => <AttemptCard key={a.id} a={a} files={x.files.filter((f) => f.attempt_no === a.attempt_no).map((f) => f.files)} />)}
    </Wrap>
  );
};

/* ---------- حل الاختبار الإلكتروني ---------- */
const ExamSolve: React.FC<{ h: HwDetail; done: boolean; onDone: () => void }> = ({ h, done, onDone }) => {
  const tr = useT();
  const t = useTheme(); const s = use_s(t);
  const q = useLoad(() => fetchExam(h.id), [h.id]);
  const [form, setForm] = useState<string>("");
  const [ans, setAns] = useState<Record<number, number[] | string>>({});
  const [busy, setBusy] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const client = useMemo(() => newKey(), []);
  if (done) return <Notice tone="success">{tr("wpx.hw.examDone")}</Notice>;
  if (!q.data) return <DataState loading={q.loading} error={q.error} onRetry={q.reload} />;
  const p = q.data;
  if (p.delivery !== "online" || p.hidden) return <Notice tone="info" title={p.delivery === "bubble" ? tr("wpx.hw.examBubble") : tr("wpx.hw.examPaper")}>{tr("wpx.hw.examOnPaperNote")}</Notice>;
  const forms = p.forms?.length ? p.forms : [{ id: "A", questions: p.questions }];
  const cur = forms.find((f) => f.id === form) ?? forms[0]!;
  const left = unanswered(cur.questions, ans);
  const send = async () => {
    setBusy(true); setErr(null);
    try { await submitExam(h.id, cur.id, examAnswers(cur.questions, ans), client); onDone(); } catch (e) { setErr(errorText(e)); setConfirm(false); } finally { setBusy(false); }
  };
  return (
    <View style={s.gap}>
      <AppText variant="bodyStrong" weight="extrabold">{tr("wpx.hw.examSolveTitle")}</AppText>
      {p.duration_minutes ? <AppText variant="caption">{tr("wpx.hw.examDuration", { n: p.duration_minutes })}</AppText> : null}
      {forms.length > 1 ? <Chips label={tr("wpx.hw.examForm")} value={cur.id} onChange={(v) => { setForm(v); setAns({}); }} items={forms.map((f) => ({ key: f.id, label: tr("wpx.hw.examFormN", { id: f.id }) }))} /> : null}
      {cur.questions.map((qq, i) => (
        <View key={`${cur.id}-${i}`} style={s.attempt}>
          <AppText variant="bodyStrong">{`${i + 1}. ${qq.prompt} (${qq.points})`}</AppText>
          {CHOICE_TYPES.includes(qq.type) ? qq.options.map((o, j) => {
            const on = Array.isArray(ans[i]) && (ans[i] as number[]).includes(j);
            return (
              <Pressable key={j} disabled={busy} onPress={() => setAns((a) => ({ ...a, [i]: toggleChoice(qq.type, a[i], j) }))}
                accessibilityRole={qq.type === "multiple" ? "checkbox" : "radio"} accessibilityState={{ checked: on }} style={[s.opt, on && s.optOn]}>
                <View style={[s.dot, qq.type === "multiple" && s.square, on && s.dotOn]} />
                <AppText variant="body" style={s.flex}>{o}</AppText>
              </Pressable>
            );
          }) : <TextField label={tr("wpx.hw.answerFor", { n: i + 1 })} value={typeof ans[i] === "string" ? (ans[i] as string) : ""} onChangeText={(v) => setAns((a) => ({ ...a, [i]: v }))} multiline editable={!busy} />}
        </View>
      ))}
      {err ? <Notice tone="error">{err}</Notice> : null}
      {confirm ? (
        <Notice tone="warning" title={tr("wpx.hw.examConfirmTitle")}>{`${left ? `${tr("wpx.hw.examUnanswered", { n: left })} ` : ""}${tr("wpx.hw.examNoEdit")}`}</Notice>
      ) : null}
      <Button title={confirm ? tr("wpx.hw.examConfirmBtn") : tr("wpx.hw.examSubmit")} loading={busy} disabled={busy || h.status !== "published"} onPress={() => (confirm ? void send() : setConfirm(true))} />
      {confirm ? <Button title={tr("wpx.hw.examContinue")} variant="ghost" disabled={busy} onPress={() => setConfirm(false)} /> : null}
    </View>
  );
};

/* ---------- المعلم: تصميم «تفاصيل الواجب» (نموذج 19) ---------- */
const AV_TONES: [string, string][] = [["#EAE4FB", "#6D3FD1"], ["#E0E8FB", "#2F55C8"], ["#FBEBD3", "#C2570C"], ["#FBDCE6", "#C2285C"], ["#DDF1EF", "#0F8B7A"], ["#E0F1EB", "#0F5145"]];
const avTone = (name: string) => AV_TONES[[...name].reduce((a, c) => a + c.charCodeAt(0), 0) % AV_TONES.length]!;

type SubFilter = "all" | "submitted" | "missing" | "graded";
const isGraded = (r: TargetRow) => r.grade != null && r.grade.score != null && ["graded", "published"].includes(r.grade.status);
const rowState = (r: TargetRow): "graded" | "to_grade" | "missing" => (isGraded(r) ? "graded" : submitted(r) ? "to_grade" : "missing");
const ST_BADGE_L = lazyObj<Record<string, string>>(() => ({ graded: tg("wpx.hw.stGraded"), to_grade: tg("wpx.hw.stToGrade"), missing: tg("wpx.hw.stMissing") }));
const ST_BADGE_C: Record<string, [string, string]> = { graded: ["#DDF0E2", "#1E7A3C"], to_grade: ["#FDEBD3", "#B45309"], missing: ["#FDE8E8", "#D6453D"] };
const dueShort = () => { try { return new Intl.DateTimeFormat(localeOf(undefined, true), { timeZone: "Asia/Riyadh", day: "numeric", month: "long" }); } catch { return null; } };
const fmtDue = (v: string) => { const d = new Date(v); const f = dueShort(); return f && !Number.isNaN(d.getTime()) ? f.format(d) : dtFull(v); };

const TeacherHw: React.FC<{ id: string; onBack: () => void; previewExpanded?: string; initialNote?: string | null; onOpen?: (id: string, msg: string, test?: boolean) => void; onEdit?: (test?: boolean) => void }> = ({ id, onBack, previewExpanded, initialNote, onOpen, onEdit }) => {
  const tr = useT();
  const t = useTheme(); const s = use_s(t); const th = use_th(t);
  const q = useLoad(() => fetchHomeworkDetail(id), [id]);
  const subs = useLoad(() => (q.data && q.data.status !== "draft" ? fetchSubmissions(id) : Promise.resolve([])), [id, q.data?.status]);
  const h = q.data;
  const insets = useSafeAreaInsets();
  const [filter, setFilter] = useState<SubFilter>("all");
  const [sel, setSel] = useState<string | null>(previewExpanded ?? null);
  const [manage, setManage] = useState(false);
  const [msg, setMsg] = useState<{ tone: "success" | "error"; text: string } | null>(initialNote ? { tone: "success", text: initialNote } : null);
  const [busy, setBusy] = useState(false);
  const rows = useMemo(() => (subs.data ?? []).filter((r) => !r.removed_at), [subs.data]);
  const ranked = useMemo(() => [...rows].sort((a, b) => {
    const rank = (r: TargetRow) => (rowState(r) === "graded" ? 0 : rowState(r) === "to_grade" ? 1 : 2);
    return rank(a) - rank(b) || a.name.localeCompare(b.name, "ar");
  }), [rows]);
  const shown = ranked.filter((r) => filter === "all" ? true : filter === "submitted" ? submitted(r) : filter === "missing" ? !submitted(r) : isGraded(r));
  const submittedN = rows.filter(submitted).length;
  const gradedRows = rows.filter(isGraded);
  const avg = gradedRows.length ? (gradedRows.reduce((a, r) => a + (r.grade!.score ?? 0), 0) / gradedRows.length).toFixed(1) : "—";
  const publishAll = async () => {
    if (!h) return;
    setBusy(true); setMsg(null);
    try { const n = await publishResults(h.id, null); setMsg({ tone: "success", text: tr("wpx.hw.publishedGrades", { n }) }); subs.reload(); }
    catch (e) { setMsg({ tone: "error", text: errorText(e) }); } finally { setBusy(false); }
  };
  const FILTERS: [SubFilter, string][] = [["all", tr("wpx.hw.fAll")], ["submitted", tr("wpx.hw.fSubmitted")], ["missing", tr("wpx.hw.fMissing")], ["graded", tr("wpx.hw.fGraded")]];
  return (
    <View style={s.flex}>
      <ThemedStatusBar />
      <View style={[th.wrap, { paddingTop: insets.top + 8 }]}>
        <View style={th.head}>
          <Pressable onPress={onBack} accessibilityRole="button" accessibilityLabel={tr("common.back")} hitSlop={10} style={th.headBtn}><ChevronPrev size={22} color={t.x.title} /></Pressable>
          <View style={s.flex}>
            <AppText weight="extrabold" color={t.x.title} numberOfLines={1} accessibilityRole="header" style={{ fontSize: 19, lineHeight: 26 }}>{h?.kind === "test" ? tr("wpx.hw.testDetails") : tr("wpx.hw.hwDetails")}</AppText>
            <AppText color={t.x.subtitle} numberOfLines={1} style={{ fontSize: 13, lineHeight: 19 }}>{h?.title ?? " "}</AppText>
          </View>
          <Pressable onPress={() => setManage((m) => !m)} accessibilityRole="button" accessibilityLabel={tr("wpx.hw.manageA11y")} accessibilityState={{ expanded: manage }} hitSlop={10} style={th.headBtn}><MoreVertical size={20} color={t.x.title} /></Pressable>
        </View>
      </View>
      <ScrollView style={s.flex} keyboardShouldPersistTaps="handled" contentContainerStyle={th.content}>
        <DataState loading={q.loading && !h} error={q.error} onRetry={q.reload}>
          {h ? (
            <>
              {manage ? <TeacherActions h={h} onDone={() => { q.reload(); subs.reload(); }} onCopied={(nid, m) => onOpen?.(nid, m, h.kind === "test")} onEdit={onEdit} /> : null}
              {h.status === "draft" ? <Notice tone="info" title={tr("wpx.hw.draftTitle")}>{tr("wpx.hw.draftNote")}</Notice> : null}
              <View style={th.hero}>
                <View style={th.heroTop}>
                  <View style={th.heroChip}><ClipboardList size={28} color={t.isDark ? t.s.amber : "#C2570C"} /></View>
                  <View style={s.flex}>
                    <AppText weight="extrabold" color={t.x.title} style={{ fontSize: 19, lineHeight: 26 }}>{h.title}</AppText>
                    <AppText color={t.x.subtitle} style={{ fontSize: 13, lineHeight: 19 }}>{[h.courses?.subjects?.name, h.sections?.name && tr("wpx.hw.gradeOf", { name: h.sections.name }), h.due_at && tr("wpx.hw.dueInline", { date: fmtDue(h.due_at) })].filter(Boolean).join(" · ")}</AppText>
                  </View>
                </View>
                <View style={th.stats}>
                  <View style={th.stat}><AppText weight="extrabold" color={t.x.title} style={th.statNum}>{submittedN}</AppText><AppText color={t.x.subtitle} style={th.statLbl}>{tr("wpx.hw.statSubmitted")}</AppText></View>
                  <View style={th.statDiv} />
                  <View style={th.stat}><AppText weight="extrabold" color={t.x.title} style={th.statNum}>{gradedRows.length}</AppText><AppText color={t.x.subtitle} style={th.statLbl}>{tr("wpx.hw.statGraded")}</AppText></View>
                  <View style={th.statDiv} />
                  <View style={th.stat}><AppText weight="extrabold" color={t.x.title} style={th.statNum}>{avg}</AppText><AppText color={t.x.subtitle} style={th.statLbl}>{tr("wpx.hw.statAvg")}</AppText></View>
                </View>
                <View style={th.progRow}>
                  <AppText weight="bold" color={t.x.title} style={{ fontSize: 13, lineHeight: 19 }}>{tr("wpx.hw.progressLabel")}</AppText>
                  <AppText color={t.x.subtitle} style={{ fontSize: 12.5, lineHeight: 19 }}>{tr("wpx.hw.progressOf", { a: submittedN, b: rows.length })}</AppText>
                </View>
                <View style={th.track}><View style={[th.fill, { width: `${rows.length ? Math.round((submittedN / rows.length) * 100) : 0}%` }]} /></View>
              </View>
              <HwDetails h={h} onDone={q.reload} />
              <View style={th.chips}>
                {FILTERS.map(([k, lbl]) => (
                  <Pressable key={k} onPress={() => setFilter(k)} accessibilityRole="button" accessibilityState={{ selected: filter === k }} style={[th.chip, filter === k && th.chipOn]}>
                    <AppText weight={filter === k ? "bold" : "medium"} color={filter === k ? t.x.title : t.x.chipOff} style={{ fontSize: 13, lineHeight: 19 }}>{lbl}</AppText>
                  </Pressable>
                ))}
              </View>
              <View style={th.secRow}><View style={th.secBar} /><AppText weight="extrabold" color={t.x.title} accessibilityRole="header" style={{ fontSize: 20, lineHeight: 27 }}>{tr("wpx.hw.submissionsTitle")}</AppText></View>
              {msg ? <Notice tone={msg.tone}>{msg.text}</Notice> : null}
              <DataState loading={subs.loading && !subs.data} error={subs.error} empty={!shown.length} emptyTitle={tr("wpx.hw.noStudents")} onRetry={subs.reload}>
                <View style={th.list}>
                  {shown.map((r, i) => (
                    <TeacherSubRow key={r.student_id} h={h} r={r} last={i === shown.length - 1} open={sel === r.student_id}
                      onToggle={() => setSel(sel === r.student_id ? null : r.student_id)}
                      onDone={(txt) => { setMsg({ tone: "success", text: txt }); subs.reload(); }} />
                  ))}
                </View>
              </DataState>
              <ActivityLog id={h.id} test={h.kind === "test"} />
            </>
          ) : null}
        </DataState>
      </ScrollView>
      {h && h.status !== "draft" ? (
        <View style={[th.ctaWrap, { paddingBottom: insets.bottom + 12 }]}>
          <Pressable onPress={() => void publishAll()} disabled={busy} accessibilityRole="button" style={({ pressed }) => [th.cta, (pressed || busy) && { backgroundColor: t.s.primaryPressed }]}>
            <Check size={20} color="#FFFFFF" />
            <AppText weight="extrabold" color="#FFFFFF" style={{ fontSize: 16, lineHeight: 23 }}>{busy ? tr("wpx.hw.publishing") : tr("wpx.hw.publishGrades")}</AppText>
          </Pressable>
        </View>
      ) : null}
    </View>
  );
};

const TeacherSubRow: React.FC<{ h: HwDetail; r: TargetRow & { files: { submission_id: string; attempt_no: number; files: HwFile }[] }; last: boolean; open: boolean; onToggle: () => void; onDone: (m: string) => void }> = ({ h, r, last, open, onToggle, onDone }) => {
  const tr = useT();
  const t = useTheme(); const th = use_th(t);
  const st = rowState(r);
  const badge = tintPair(t.isDark, ST_BADGE_C[st]![0], ST_BADGE_C[st]![1]);
  const badgeLabel = ST_BADGE_L[st]!;
  const tone = tintPair(t.isDark, ...avTone(r.name));
  const files = [...r.files].sort((a, b) => b.attempt_no - a.attempt_no);
  const fname = files[0]?.files?.name ?? null;
  const isPdf = !!fname && /\.pdf$/i.test(fname);
  return (
    <View style={[!open && !last && th.rowBorder, open && th.rowOpen]}>
      <Pressable onPress={onToggle} accessibilityRole="button" accessibilityState={{ expanded: open }} style={th.row}>
        {open ? <View style={th.chev}><ChevronDown size={16} color={t.s.primary} /></View> : null}
        <View style={[th.av, { backgroundColor: tone.bg }]}><AppText weight="extrabold" color={tone.fg} style={{ fontSize: 18, lineHeight: 26 }}>{(r.name.trim() || "؟").charAt(0)}</AppText></View>
        <View style={use_s(t).flex}>
          <View style={th.nameRow}>
            <AppText weight="extrabold" color={t.x.title} numberOfLines={1} style={{ fontSize: 15.5, lineHeight: 22 }}>{r.name}</AppText>
            <View style={[th.badge, { backgroundColor: badge.bg }]}><AppText weight="bold" color={badge.fg} style={{ fontSize: 11, lineHeight: 16 }}>{badgeLabel}</AppText></View>
          </View>
          <View style={th.fileRow}>
            {fname ? <FileText size={14} color={isPdf ? "#D6453D" : t.s.muted} /> : null}
            <AppText color={t.x.subtitle} numberOfLines={1} style={{ fontSize: 12, lineHeight: 18 }}>{fname ?? (submitted(r) ? tr("wpx.hw.textSubmission") : tr("wpx.hw.notSubmittedYet"))}</AppText>
          </View>
        </View>
        {!open && st === "graded" ? <View style={th.scoreChip}><AppText weight="extrabold" color={t.x.title} style={{ fontSize: 13.5, lineHeight: 20 }}>{`\u200E${r.grade!.score} / ${h.max_score ?? "—"}`}</AppText></View> : null}
        {!open && st === "to_grade" ? <AppText weight="bold" color="#FFFFFF" style={th.gradeBtn}>{tr("wpx.hw.gradeBtn")}</AppText> : null}
        {!open && st === "missing" ? <AppText weight="bold" color={t.s.primary} style={th.remindBtn}>{tr("wpx.hw.remindBtn")}</AppText> : null}
      </Pressable>
      {open ? <QuickGrader h={h} r={r} onDone={onDone} /> : null}
    </View>
  );
};

const QuickGrader: React.FC<{ h: HwDetail; r: TargetRow & { files: { submission_id: string; attempt_no: number; files: HwFile }[] }; onDone: (m: string) => void }> = ({ h, r, onDone }) => {
  const tr = useT();
  const t = useTheme(); const th = use_th(t);
  const [score, setScore] = useState(r.grade?.score?.toString() ?? "");
  const [fb, setFb] = useState(r.grade?.feedback ?? "");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [more, setMore] = useState(false);
  const graded = h.max_score != null;
  const sub = r.sub;
  const save = async () => {
    if (!sub) return;
    if (graded) { const e = scoreError(score, h.max_score!); if (e) return setErr(e); }
    setBusy(true); setErr(null);
    try {
      await gradeSubmission({ sub: sub.id, score: graded ? Number(score) : null, criteria: [], feedback: fb, rev: r.grade?.rev ?? null, final: h.kind !== "test" });
      onDone(tr("wpx.hw.gradeSaved"));
    } catch (e) { setErr(errorText(e)); } finally { setBusy(false); }
  };
  return (
    <View style={th.quick}>
      <View style={th.fields}>
        <View style={th.field}>
          <AppText weight="bold" color={t.x.title} style={th.fieldLbl}>{tr("wpx.hw.scoreLabel")}</AppText>
          <View style={th.scoreBox}>
            <AppText weight="extrabold" color={t.x.title} numberOfLines={1} style={{ fontSize: 13.5, lineHeight: 20, flexShrink: 0 }}>{`\u200E/ ${h.max_score ?? "—"}`}</AppText>
            <ScaledTextInput value={score} onChangeText={setScore} keyboardType="decimal-pad" accessibilityLabel={tr("wpx.hw.scoreLabel")} style={th.scoreIn} />
          </View>
        </View>
        <View style={[th.field, { flex: 1.6 }]}>
          <AppText weight="bold" color={t.x.title} style={th.fieldLbl}>{tr("wpx.hw.noteForStudent")}</AppText>
          <ScaledTextInput value={fb} onChangeText={setFb} accessibilityLabel={tr("wpx.hw.noteForStudent")} style={th.noteIn} />
        </View>
      </View>
      <Pressable onPress={() => void save()} disabled={busy || !sub} accessibilityRole="button" style={({ pressed }) => [th.saveBtn, (pressed || busy || !sub) && { backgroundColor: t.s.primaryPressed }]}>
        <Check size={18} color="#FFFFFF" />
        <AppText weight="extrabold" color="#FFFFFF" style={{ fontSize: 15, lineHeight: 22 }}>{busy ? tr("wpx.hw.saving") : tr("wpx.hw.saveScore")}</AppText>
      </Pressable>
      {err ? <Notice tone="error">{err}</Notice> : null}
      <Pressable onPress={() => setMore((m) => !m)} accessibilityRole="button" accessibilityState={{ expanded: more }} style={th.moreBtn}>
        <AppText weight="bold" color={t.s.primary} style={{ fontSize: 12.5, lineHeight: 18 }}>{more ? tr("wpx.hw.moreHide") : tr("wpx.hw.moreShow")}</AppText>
      </Pressable>
      {more ? <Grader h={h} r={r as never} onDone={onDone} /> : null}
    </View>
  );
};

const Grader: React.FC<{ h: HwDetail; r: GradedRow; onDone: (msg: string) => void }> = ({ h, r, onDone }) => {
  const tr = useT();
  const t = useTheme(); const s = use_s(t);
  const g = r.grade;
  const crit = h.criteria ?? [];
  const graded = h.max_score != null;
  const isTest = h.kind === "test";
  const published = !!g?.published_at;
  const [score, setScore] = useState(g?.score?.toString() ?? "");
  const [fb, setFb] = useState(g?.feedback ?? "");
  const [cs, setCs] = useState<string[]>(crit.map((_, i) => g?.criteria_scores?.[i]?.toString() ?? ""));
  const [ret, setRet] = useState("");
  const [busy, setBusy] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const sub = r.sub;
  const call = async (key: string, fn: () => Promise<unknown>, ok: string) => {
    setBusy(key); setErr(null);
    try { await fn(); onDone(ok); } catch (e) {
      const m = errorText(e);
      setErr(/rev|stale|تعارض|حديث/i.test(m) ? tr("wpx.hw.gradingConflict") : m);
    } finally { setBusy(null); }
  };
  const save = () => {
    if (graded && !crit.length) { const e = scoreError(score, h.max_score!); if (e) return setErr(e); }
    if (crit.some((c, i) => scoreError(cs[i] ?? "", c.max))) return setErr(tr("wpx.hw.checkCriteria"));
    void call("grade", () => gradeSubmission({ sub: sub!.id, score: graded && !crit.length ? Number(score) : null, criteria: crit.length ? cs.map(Number) : [], feedback: fb, rev: g?.rev ?? null, final: !isTest }),
      isTest ? tr("wpx.hw.resultSavedDraft") : published ? tr("wpx.hw.gradeEditSaved") : tr("wpx.hw.gradePublishedOk"));
  };
  const canGrade = !!sub && (sub.attempt_count ?? 0) > 0 && sub.status !== "returned";
  return (
    <View style={s.grader}>
      {!r.atts.length ? <AppText variant="caption" color={t.c.mutedForeground}>{tr("wpx.hw.noSubNoZero")}</AppText> : null}
      {[...r.atts].reverse().map((a) => <AttemptCard key={a.id} a={a} current={a.attempt_no === sub?.attempt_count} files={r.files.filter((f) => f.attempt_no === a.attempt_no).map((f) => f.files)} />)}
      {g ? <FeedbackFiles grade={{ id: g.id, published_at: g.published_at }} editable /> : null}
      {canGrade ? (
        <View style={s.gap}>
          {graded ? (crit.length ? (
            <>
              {crit.map((c, i) => <TextField key={i} label={`${c.label} (0–${c.max})`} value={cs[i] ?? ""} keyboardType="decimal-pad" ltr onChangeText={(v) => setCs(cs.map((x, j) => (j === i ? v : x)))} />)}
              <AppText variant="caption">{tr("wpx.hw.criteriaTotal", { total: criteriaTotal(cs), max: h.max_score ?? "" })}</AppText>
            </>
          ) : <TextField label={tr("wpx.hw.scoreRange", { max: h.max_score ?? "" })} value={score} onChangeText={setScore} keyboardType="decimal-pad" ltr />) : null}
          <TextField label={tr("wpx.hw.notesForStudent")} value={fb} onChangeText={setFb} multiline />
          <Button title={isTest ? tr("wpx.hw.saveResultDraft") : published ? tr("wpx.hw.saveEdit") : tr("wpx.hw.saveAndShow")} loading={busy === "grade"} disabled={!!busy} onPress={save} />
          {isTest && g && !published && !g.needs_review && !g.exam_reviewed_at ? <Button title={tr("wpx.hw.confirmReview")} variant="secondary" disabled={!!busy} onPress={() => void call("rev", () => examResultAction(sub!.id, "review", g.rev ?? null), tr("wpx.hw.reviewedOk"))} /> : null}
          {isTest && g && !published && g.exam_reviewed_at && !g.exam_approved_at ? <Button title={tr("wpx.hw.approveResult")} variant="secondary" disabled={!!busy} onPress={() => void call("app", () => examResultAction(sub!.id, "approve", g.rev ?? null), tr("wpx.hw.approvedOk"))} /> : null}
          {g && readyToPublish(r, isTest) ? <Button title={isTest ? tr("wpx.hw.publishResult") : tr("wpx.hw.showGrading")} variant="secondary" disabled={!!busy} onPress={() => void call("pub", () => publishResults(h.id, [sub!.id]), tr("wpx.hw.resultPublishedOk"))} /> : null}
          <TextField label={tr("wpx.hw.returnReason")} value={ret} onChangeText={setRet} />
          <Button title={tr("wpx.hw.returnBtn")} variant="destructive" disabled={!ret.trim() || !!busy} onPress={() => void call("ret", () => returnSubmission(sub!.id, ret.trim()), tr("wpx.hw.returnedOk"))} />
        </View>
      ) : null}
      {err ? <Notice tone="error">{err}</Notice> : null}
    </View>
  );
};

/** Panel من StudentKit يبقى أبيض في الداكن؛ نغطيه بلون السطح هنا (الفاتح يبقى مطابقًا). */
const panelBg = (t: { isDark: boolean; s: { surface: string; border: string } }) => (t.isDark ? { backgroundColor: t.s.surface, borderColor: t.s.border } : null);

const mk_s = (t: Theme) => StyleSheet.create({
  sContent: { paddingHorizontal: 16, paddingTop: 12, paddingBottom: 40, gap: 16, width: "100%", maxWidth: 600, alignSelf: "center" },
  fileCard: { flexDirection: "row", alignItems: "center", gap: 12, backgroundColor: t.s.surface, borderRadius: 20, padding: 12, shadowColor: "#0F5145", shadowOpacity: 0.06, shadowRadius: 10, shadowOffset: { width: 0, height: 3 }, elevation: 1 },
  fileCardIcon: { width: 44, height: 44, borderRadius: 15, backgroundColor: t.isDark ? t.s.mint : "#E9F4EF", alignItems: "center", justifyContent: "center" },
  fileCardX: { padding: 6 },
  sHero: { backgroundColor: t.s.surface, borderRadius: 30, padding: 16, borderWidth: 1, borderColor: t.s.surface, gap: 14, shadowColor: "#0F5145", shadowOpacity: 0.07, shadowRadius: 12, shadowOffset: { width: 0, height: 4 }, elevation: 2 },
  sBlob: { position: "absolute", top: -70, left: -60, width: 210, height: 210, borderRadius: 105, backgroundColor: t.isDark ? t.s.mint : "rgba(213,236,226,0.95)" },
  sHeroTop: { flexDirection: "row", alignItems: "center", gap: 14 },
  sChip: { width: 60, height: 60, borderRadius: 20, alignItems: "center", justifyContent: "center" },
  sHeroWhite: { backgroundColor: t.s.surface, borderColor: t.s.surface, borderRadius: 28, shadowColor: "#0F5145", shadowOpacity: 0.07, shadowRadius: 12, shadowOffset: { width: 0, height: 4 }, elevation: 2 },
  sTiles: { flexDirection: "row", gap: 10 },
  sTile: { flex: 1, backgroundColor: t.isDark ? t.s.well : "#F1F8F5", borderRadius: 20, paddingVertical: 14, paddingHorizontal: 14, gap: 3 },
  sPills: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  sPill: { flexDirection: "row", alignItems: "center", gap: 5, borderRadius: 999, paddingHorizontal: 9, paddingVertical: 5 },
  sCard: { backgroundColor: t.s.surface, borderRadius: 26, padding: 18, shadowColor: "#0F5145", shadowOpacity: 0.07, shadowRadius: 12, shadowOffset: { width: 0, height: 4 }, elevation: 2 },
  sFile: { flexDirection: "row", alignItems: "center", gap: 14, padding: 12 },
  sFileIcon: { width: 54, height: 54, borderRadius: 18, backgroundColor: t.isDark ? t.s.dangerWash : "#FBE4E2", alignItems: "center", justifyContent: "center" },
  sDl: { width: 46, height: 46, borderRadius: 16, backgroundColor: t.isDark ? t.s.mint : "#E8F3EE", alignItems: "center", justifyContent: "center" },
  avatarRound: { width: 44, height: 44, borderRadius: 22, backgroundColor: t.isDark ? t.s.mint : "#D8EBE3", alignItems: "center", justifyContent: "center" },
  actions: { paddingVertical: SPACING.md, gap: SPACING.sm },
  actRow: { flexDirection: "row", flexWrap: "wrap", gap: SPACING.sm },
  form: { gap: SPACING.sm },
  flex: { flex: 1 },
  gap: { gap: SPACING.md },
  gapSm: { gap: SPACING.sm },
  card: { paddingVertical: SPACING.md, gap: SPACING.sm },
  head: { flexDirection: "row", alignItems: "center", gap: SPACING.sm },
  instr: { marginTop: SPACING.xs },
  fileRow: { flexDirection: "row", alignItems: "center", gap: SPACING.sm, minHeight: 32 },
  attempt: { backgroundColor: t.c.muted, borderRadius: 12, padding: SPACING.md, gap: 4 },
  grade: { backgroundColor: t.c.primaryTint, borderRadius: 12, padding: SPACING.md, gap: 4 },
  opt: { flexDirection: "row", alignItems: "center", gap: SPACING.sm, minHeight: 44, borderWidth: 1, borderColor: t.c.border, borderRadius: 12, paddingHorizontal: SPACING.md, backgroundColor: t.c.card },
  optOn: { borderColor: t.c.primary, backgroundColor: t.c.primaryTint },
  dot: { width: 20, height: 20, borderRadius: 10, borderWidth: 2, borderColor: t.c.border },
  square: { borderRadius: 5 },
  dotOn: { borderColor: t.c.primary, backgroundColor: t.c.primary },
  grader: { gap: SPACING.md, paddingBottom: SPACING.md },
});
const use_s = (t: Theme) => React.useMemo(() => mk_s(t), [t]);

/** أنماط صفحة المعلم (نموذج 19). */
const mk_th = (t: Theme) => StyleSheet.create({
  wrap: { paddingHorizontal: 16, paddingBottom: 6, width: "100%", maxWidth: 600, alignSelf: "center" },
  head: { flexDirection: "row", alignItems: "center", gap: 12, padding: 12, borderRadius: 36, backgroundColor: t.s.surface, shadowColor: "#0F5145", shadowOpacity: 0.1, shadowRadius: 14, shadowOffset: { width: 0, height: 5 }, elevation: 4 },
  headBtn: { width: 52, height: 52, borderRadius: 18, backgroundColor: t.isDark ? t.s.mint : "#E8F3EE", alignItems: "center", justifyContent: "center" },
  content: { paddingHorizontal: 16, paddingTop: 18, paddingBottom: 24, gap: 16, width: "100%", maxWidth: 600, alignSelf: "center" },
  hero: { backgroundColor: t.isDark ? t.s.surface : "#E9F4EF", borderRadius: 28, padding: 22, borderWidth: 1, borderColor: t.isDark ? t.s.border : "#D5E8E0", gap: 18 },
  heroTop: { flexDirection: "row", alignItems: "center", gap: 12 },
  heroChip: { width: 68, height: 68, borderRadius: 22, backgroundColor: t.isDark ? t.s.well : "#FBEBD3", alignItems: "center", justifyContent: "center" },
  stats: { flexDirection: "row", alignItems: "center", backgroundColor: t.s.surface, borderRadius: 18, paddingVertical: 16, paddingHorizontal: 8 },
  stat: { flex: 1, alignItems: "center", gap: 2 },
  statNum: { fontSize: 20, lineHeight: 27 },
  statLbl: { fontSize: 12.5, lineHeight: 18 },
  statDiv: { width: 1, alignSelf: "stretch", backgroundColor: t.s.hairline, marginVertical: 4 },
  progRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  track: { height: 8, borderRadius: 999, backgroundColor: t.isDark ? t.s.well : "#D8E8E1", overflow: "hidden" },
  fill: { height: 8, borderRadius: 999, backgroundColor: t.s.primary },
  chips: { flexDirection: "row", gap: 12 },
  chip: { backgroundColor: t.s.surface, borderRadius: 999, paddingHorizontal: 20, paddingVertical: 10, borderWidth: 1.5, borderColor: "transparent" },
  chipOn: { borderColor: t.x.title },
  secRow: { flexDirection: "row", alignItems: "center", gap: 8, marginTop: 4 },
  secBar: { width: 4, height: 20, borderRadius: 2, backgroundColor: t.s.primary },
  list: { backgroundColor: t.s.surface, borderRadius: 24, paddingHorizontal: 14, paddingVertical: 4, shadowColor: "#0F5145", shadowOpacity: 0.07, shadowRadius: 12, shadowOffset: { width: 0, height: 4 }, elevation: 2 },
  row: { flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 12 },
  rowBorder: { borderBottomWidth: 1, borderBottomColor: t.s.hairline },
  rowOpen: { backgroundColor: t.isDark ? t.s.mint : "#E9F4EF", borderRadius: 20, paddingHorizontal: 10, marginVertical: 6, borderWidth: 1, borderColor: t.isDark ? t.s.border : "#D5E8E0" },
  chev: { width: 26, height: 26, borderRadius: 13, backgroundColor: t.isDark ? t.s.mintStrong : "#D9EDE4", alignItems: "center", justifyContent: "center" },
  av: { width: 50, height: 50, borderRadius: 25, alignItems: "center", justifyContent: "center" },
  nameRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  badge: { borderRadius: 999, paddingHorizontal: 9, paddingVertical: 3 },
  fileRow: { flexDirection: "row", alignItems: "center", gap: 5, marginTop: 3 },
  scoreChip: { borderWidth: 1.5, borderColor: t.isDark ? t.s.border : "#C9DAD3", borderRadius: 999, paddingHorizontal: 12, paddingVertical: 6 },
  gradeBtn: { backgroundColor: t.s.primary, borderRadius: 999, paddingHorizontal: 16, paddingVertical: 8, fontSize: 13, lineHeight: 19, overflow: "hidden" },
  remindBtn: { backgroundColor: t.isDark ? t.s.mint : "#E8F3EE", borderRadius: 999, paddingHorizontal: 16, paddingVertical: 8, fontSize: 13, lineHeight: 19, overflow: "hidden" },
  quick: { paddingHorizontal: 4, paddingBottom: 12, gap: 10 },
  fields: { flexDirection: "row", gap: 10 },
  field: { flex: 1, gap: 6 },
  fieldLbl: { fontSize: 12.5, lineHeight: 18 },
  scoreBox: { flexDirection: "row", alignItems: "center", justifyContent: "center", backgroundColor: t.s.surface, borderWidth: 1.5, borderColor: t.isDark ? t.s.border : "#C9DAD3", borderRadius: 16, paddingHorizontal: 10, minHeight: 48, width: "100%" },
  scoreIn: { fontSize: 14, color: t.x.title, fontWeight: "700", textAlign: "center", width: 34, padding: 0 },
  noteIn: { backgroundColor: t.s.surface, borderWidth: 1.5, borderColor: t.isDark ? t.s.border : "#E2EDE8", borderRadius: 16, paddingHorizontal: 14, minHeight: 48, fontSize: 13.5, color: t.x.title },
  saveBtn: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, backgroundColor: t.s.primary, borderRadius: 18, minHeight: 50 },
  moreBtn: { alignSelf: "center", paddingVertical: 4 },
  ctaWrap: { paddingHorizontal: 16, paddingTop: 8, backgroundColor: "transparent" },
  cta: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, backgroundColor: t.s.primary, borderRadius: 24, minHeight: 58, shadowColor: "#0F5145", shadowOpacity: 0.25, shadowRadius: 14, shadowOffset: { width: 0, height: 6 }, elevation: 4 },
});
const use_th = (t: Theme) => React.useMemo(() => mk_th(t), [t]);
