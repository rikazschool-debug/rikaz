import { ScaledTextInput } from "../../components/Scaled";
import React, { useMemo, useState } from "react";
import { Linking, Pressable, ScrollView, StyleSheet, TextInput, View } from "react-native";
import { CalendarDays, Check, ChevronDown, ChevronRight, ClipboardList, Clock3, Download, FileText, MessageCircle, MoreVertical, Paperclip, Send, UserRound, X } from "../../lib/icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { StatusBar } from "expo-status-bar";
import { T } from "../../theme/teacher";
import { SSection, SSubBar } from "../../components/student/SKit";
import { subjectStyle } from "../../lib/subjectStyle";
import { AppText, Button, Notice, TextField } from "../../components/ui";
import { Chips, DataState, Panel, Pill, SubScreen } from "../../components/StudentKit";
import { fileUrl, newKey } from "../../api/family";
import {
  examResultAction, fetchHomeworkDetail, fetchMySubmission, fetchSubmissions, gradeSubmission, publishResults, removeSubmissionFile, type MySubmission,
  returnSubmission, saveDraft, fetchExam, submitExam, submitHomework, uploadSubmissionFile, type GradedRow, type HwDetail, type HwFile,
} from "../../api/homework";
import { useLoad, errorText } from "../../hooks/useLoad";
import { useStudentQuery } from "../student/useStudentData";
import { riyadhToday, schoolClock, schoolTime, SUB_STATUS } from "../../lib/studentData";
import { CHOICE_TYPES, examAnswers, toggleChoice, unanswered, criteriaTotal, filterRows, GRADE_STATUS, readyToPublish, safeLink, scoreError, submitLabel, submitted, type Att, type GradeFilter, type TargetRow } from "../../lib/homeworkRules";
import { AttachBar } from "./ChatMedia";
import { ActivityLog, CopyTemplate, FeedbackFiles, HwDetails, LateJoiners } from "./HomeworkExtras";
import { extendHw, publishHw, reviseHw, setHwStatus } from "../../api/teacher";
import { NewHomework, When } from "../teacher/NewHomework";
import { NewTest } from "../teacher/NewTest";
import { riyadhIso } from "../../lib/homeworkRules";
import { toRiyadhPick } from "../../lib/examRules";
import { COLORS, SPACING } from "../../theme/tokens";

const TYPE_LABEL: Record<string, string> = { text: "نص", file: "ملفات", link: "رابط", paper: "ورقي" };
const subTone = (s: string) => (s === "returned" ? "danger" : ["submitted", "resubmitted", "paper"].includes(s) ? "success" : "accent") as "danger" | "success" | "accent";

const FileRows: React.FC<{ files: HwFile[]; onRemove?: (f: HwFile) => void; cards?: boolean }> = ({ files, onRemove, cards }) => cards ? (
  <View style={styles.gapSm}>
    {files.map((f) => (
      <View key={f.id} style={styles.fileCard}>
        <View style={styles.fileCardIcon}><Paperclip size={20} color="#0F5145" /></View>
        <View style={styles.flex}>
          <AppText weight="extrabold" color="#0F2A25" numberOfLines={1} accessibilityRole="link" onPress={async () => { const u = await fileUrl(f); if (u) void Linking.openURL(u); }} style={{ fontSize: 14.5, lineHeight: 22 }}>{f.name}</AppText>
          {kbOf((f as { size_bytes?: number | null }).size_bytes) ? <AppText color="#6B7F79" style={{ fontSize: 12.5, lineHeight: 18 }}>{kbOf((f as { size_bytes?: number | null }).size_bytes)}</AppText> : null}
        </View>
        {onRemove ? <Pressable onPress={() => onRemove(f)} accessibilityRole="button" accessibilityLabel={`حذف ${f.name}`} hitSlop={8} style={({ pressed }) => [styles.fileCardX, pressed && { opacity: 0.6 }]}><X size={16} color="#6B7F79" /></Pressable> : null}
      </View>
    ))}
  </View>
) : (
  <View style={styles.gapSm}>
    {files.map((f) => (
      <View key={f.id} style={styles.fileRow}>
        <Paperclip size={16} color={COLORS.primary} />
        <AppText variant="caption" color={COLORS.primary} style={styles.flex} numberOfLines={1} accessibilityRole="link"
          onPress={async () => { const u = await fileUrl(f); if (u) void Linking.openURL(u); }}>{f.name}</AppText>
        {onRemove ? <AppText variant="micro" weight="bold" color={COLORS.destructive} accessibilityRole="button" onPress={() => onRemove(f)}>حذف</AppText> : null}
      </View>
    ))}
  </View>
);

const AttemptCard: React.FC<{ a: Att; files: HwFile[]; current?: boolean }> = ({ a, files, current }) => {
  const link = safeLink(a.link_url);
  return (
    <View style={styles.attempt}>
      <AppText variant="micro" color={COLORS.mutedForeground}>
        {`المحاولة ${a.attempt_no}${current ? " (المعتمدة للتصحيح)" : ""} · ${a.kind === "paper" ? "ورقي سجّله المعلم" : "إلكتروني"} · ${schoolTime(a.submitted_at)}`}
      </AppText>
      {a.is_late ? <AppText variant="micro" color={COLORS.destructive}>متأخر</AppText> : null}
      {a.body ? <AppText variant="body">{a.body}</AppText> : null}
      {link ? <AppText variant="caption" color={COLORS.primary} onPress={() => void Linking.openURL(link)}>{a.link_url}</AppText> : null}
      {a.note ? <AppText variant="micro">{`ملاحظة: ${a.note}`}</AppText> : null}
      <FileRows files={files} />
    </View>
  );
};

const Hero: React.FC<{ h: HwDetail }> = ({ h }) => (
  <Panel style={styles.card}>
    <AppText variant="micro" color={COLORS.mutedForeground}>{[h.courses?.subjects?.name, h.sections?.name && `شعبة ${h.sections.name}`].filter(Boolean).join(" · ")}</AppText>
    <AppText variant="caption">{`موعد التسليم: ${schoolTime(h.due_at)}`}</AppText>
    <AppText variant="caption">{`التسليم: ${h.submission_types.map((t) => TYPE_LABEL[t] ?? t).join("، ")} · ${h.max_attempts} محاولة`}</AppText>
    <AppText variant="caption">{`التقييم: ${h.max_score == null ? "دون درجة" : `من ${h.max_score}`}`}</AppText>
    {h.instructions ? <AppText variant="body" style={styles.instr}>{h.instructions}</AppText> : null}
    <FileRows files={h.files} />
  </Panel>
);

const dueFmt = (() => { try { return new Intl.DateTimeFormat("ar-SA-u-ca-gregory-nu-latn", { timeZone: "Asia/Riyadh", weekday: "long", day: "numeric", month: "long" }); } catch { return null; } })();
const dueDay = (v: string) => { const d = new Date(v); return dueFmt && !Number.isNaN(d.getTime()) ? dueFmt.format(d).replace("،", "") : schoolTime(v); };
const kbOf = (n?: number | null) => (n ? n >= 1048576 ? `${(n / 1048576).toFixed(1)} م.ب` : `${Math.max(1, Math.ceil(n / 1024))} ك.ب` : "");
/** رأس الواجب للطالب وولي الأمر: بطاقة بيضاء بأيقونة المادة وشارات الموعد والدرجة وحالة التسليم. */
export const HeroS: React.FC<{ h: HwDetail; tiles?: boolean; subStatus?: string }> = ({ h, tiles, subStatus }) => {
  const subj = h.courses?.subjects?.name ?? "";
  const sty = subjectStyle(subj, "homework");
  const Icon = sty.icon;
  const stPill = subStatus == null ? null : subStatus === "none" ? { label: "جديد", bg: "#E6ECFB", fg: "#2F5BD3" } : subStatus === "draft" ? { label: "قيد العمل", bg: "#E6ECFB", fg: "#2F5BD3" } : ["submitted", "resubmitted", "paper"].includes(subStatus) ? { label: SUB_STATUS[subStatus] ?? subStatus, bg: "#D8EBE3", fg: "#0F5145" } : { label: SUB_STATUS[subStatus] ?? subStatus, bg: "#FDEBD3", fg: "#C46A0A" };
  return (
    <>
      <View style={[styles.sHero, tiles && styles.sHeroWhite]}>
        <View style={styles.sBlob} pointerEvents="none" />
        <View style={styles.sHeroTop}>
          <View style={[styles.sChip, { backgroundColor: sty.bg }]}><Icon size={28} color={sty.fg} /></View>
          <View style={styles.flex}>
            <AppText weight="extrabold" color="#0F2A25" style={{ fontSize: 19, lineHeight: 28 }}>{h.title}</AppText>
            <AppText color="#6B7F79" style={{ fontSize: 13, lineHeight: 20 }}>{[subj, h.sections?.name && `شعبة ${h.sections.name}`].filter(Boolean).join(" · ")}</AppText>
          </View>
        </View>
        {tiles ? (
          <View style={styles.sTiles}>
            <View style={styles.sTile}><AppText weight="semibold" color="#6B7F79" style={{ fontSize: 12.5, lineHeight: 18 }}>تاريخ التسليم</AppText><AppText weight="extrabold" color="#0F2A25" style={{ fontSize: 14.5, lineHeight: 22 }}>{dueDay(h.due_at)}</AppText></View>
            <View style={styles.sTile}><AppText weight="semibold" color="#6B7F79" style={{ fontSize: 12.5, lineHeight: 18 }}>التقييم</AppText><AppText weight="extrabold" color="#0F2A25" style={{ fontSize: 14.5, lineHeight: 22 }}>{h.max_score == null ? "دون درجة" : `${h.max_score} درجات`}</AppText></View>
          </View>
        ) : null}
        {tiles ? null : <View style={styles.sPills}>
          <View style={[styles.sPill, { backgroundColor: "#FDEBD3" }]}><CalendarDays size={16} color="#C46A0A" /><AppText weight="bold" color="#C46A0A" style={{ fontSize: 13, lineHeight: 20 }}>{`التسليم: ${dueDay(h.due_at)}`}</AppText></View>
          <View style={[styles.sPill, { backgroundColor: "#D8EBE3" }]}><AppText weight="bold" color="#0F2A25" style={{ fontSize: 13, lineHeight: 20 }}>{h.max_score == null ? "دون درجة" : `${h.max_score} درجات`}</AppText></View>
          {stPill ? <View style={[styles.sPill, { backgroundColor: stPill.bg }]}><AppText weight="bold" color={stPill.fg} style={{ fontSize: 13, lineHeight: 20 }}>{stPill.label}</AppText></View> : <View style={[styles.sPill, { backgroundColor: "#E6ECFB" }]}><AppText weight="bold" color="#2F5BD3" style={{ fontSize: 13, lineHeight: 20 }}>{`${h.submission_types.map((t) => TYPE_LABEL[t] ?? t).join("، ")} · ${h.max_attempts} محاولة`}</AppText></View>}
        </View>}
      </View>
      {h.instructions ? (
        <>
          <SSection title={h.kind === "test" ? "وصف الاختبار" : "وصف الواجب"} />
          <View style={styles.sCard}><AppText color="#1E3A33" style={{ fontSize: 15, lineHeight: 28 }}>{h.instructions}</AppText></View>
        </>
      ) : null}
      {tiles && h.files.length ? <SSection title="المرفقات" /> : null}
      {h.files.map((f) => (
        <Pressable key={f.id} accessibilityRole="link" accessibilityLabel={`فتح ${f.name}`} onPress={async () => { const u = await fileUrl(f); if (u) void Linking.openURL(u); }} style={[styles.sCard, styles.sFile]}>
          <View style={styles.sFileIcon}><FileText size={24} color="#D6453D" /></View>
          <View style={styles.flex}>
            <AppText weight="extrabold" color="#0F2A25" numberOfLines={1} style={{ fontSize: 15, lineHeight: 22 }}>{f.name}</AppText>
            {kbOf((f as { size_bytes?: number | null }).size_bytes) ? <AppText color="#6B7F79" style={{ fontSize: 12.5, lineHeight: 18 }}>{kbOf((f as { size_bytes?: number | null }).size_bytes)}</AppText> : null}
          </View>
          <View style={styles.sDl}><Download size={20} color="#0F5145" /></View>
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
  const q = useLoad(() => fetchHomeworkDetail(id), [id]);
  const h = q.data;
  if (role === "teacher") return <TeacherHost id={id} onBack={onBack} previewExpanded={previewExpanded} />;
  if (role === "guardian") return <GuardianHw id={id} onBack={onBack} childName={childName} onMessageTeacher={onMessageTeacher} />;
  {
    return (
      <View style={styles.flex}>
        <SSubBar title={h?.kind === "test" ? "تفاصيل الاختبار" : "تفاصيل الواجب"} subtitle={h?.courses?.subjects?.name ?? undefined} onBack={onBack} />
        <ScrollView style={styles.flex} contentContainerStyle={styles.sContent} keyboardShouldPersistTaps="handled">
          <DataState loading={q.loading && !h} error={q.error} onRetry={q.reload}>
            {h ? (<><HeroSStatus h={h} /><MinePanel h={h} readOnly={false} flat /></>) : null}
          </DataState>
        </ScrollView>
      </View>
    );
  }
};

/* ---------- ولي الأمر: حالة تسليم الابن وملاحظة المعلمة كما في الموك أب ---------- */
const G_HW_STATUS: Record<string, string> = { none: "قيد التنفيذ", draft: "قيد التنفيذ", submitted: "تم التسليم", resubmitted: "تم التسليم", paper: "تم التسليم", returned: "أعيد للاستكمال" };
const gPill = (st: string) => st === "returned"
  ? { label: G_HW_STATUS[st] ?? st, bg: "#FBE3E1", fg: "#C93B33" }
  : ["submitted", "resubmitted", "paper"].includes(st)
    ? { label: G_HW_STATUS[st] ?? st, bg: "#D8EBE3", fg: "#0F5145" }
    : { label: G_HW_STATUS[st] ?? st, bg: "#FDEBD3", fg: "#C46A0A" };
const noteWhen = (v: string) => (riyadhToday(new Date(v)) === riyadhToday() ? `اليوم ${schoolClock(v)}` : `${dueDay(v)} ${schoolClock(v)}`);

const GuardianHw: React.FC<{ id: string; onBack: () => void; childName?: string; onMessageTeacher?: () => void }> = ({ id, onBack, childName, onMessageTeacher }) => {
  const q = useLoad(() => fetchHomeworkDetail(id), [id]);
  const h = q.data;
  const d = useStudentQuery((_, sid) => fetchMySubmission(id, sid), [id]);
  const subj = h?.courses?.subjects?.name ?? "";
  const sty = subjectStyle(subj, "homework");
  const Icon = sty.icon;
  const pill = gPill(d.data?.sub?.status ?? "none");
  const feedback = d.data?.grade?.feedback ?? null;
  const gradedAt = d.data?.grade?.published_at ?? null;
  return (
    <View style={styles.flex}>
      <SSubBar card title={h?.kind === "test" ? "تفاصيل الاختبار" : "تفاصيل الواجب"} subtitle={[subj, childName].filter(Boolean).join(" · ") || undefined} onBack={onBack} />
      <ScrollView style={styles.flex} contentContainerStyle={[styles.sContent, { gap: 24 }]} keyboardShouldPersistTaps="handled">
        <DataState loading={q.loading && !h} error={q.error} onRetry={q.reload}>
          {h ? (
            <>
              <View style={[styles.sHero, styles.sHeroWhite]}>
                <View style={styles.sHeroTop}>
                  <View style={[styles.sChip, { backgroundColor: sty.bg }]}><Icon size={28} color={sty.fg} /></View>
                  <View style={styles.flex}>
                    <AppText weight="extrabold" color="#0F2A25" style={{ fontSize: 19, lineHeight: 28 }}>{h.title}</AppText>
                    <View style={{ flexDirection: "row", alignItems: "center", gap: 6, marginTop: 4 }}>
                      <View style={{ flexDirection: "row", alignItems: "center", gap: 5, backgroundColor: pill.bg, borderRadius: 999, paddingHorizontal: 10, paddingVertical: 4 }}>
                        <Clock3 size={13} color={pill.fg} />
                        <AppText weight="bold" color={pill.fg} style={{ fontSize: 12.5, lineHeight: 18 }}>{pill.label}</AppText>
                      </View>
                    </View>
                  </View>
                </View>
                <View style={styles.sTiles}>
                  <View style={styles.sTile}><AppText weight="semibold" color="#6B7F79" style={{ fontSize: 12.5, lineHeight: 18 }}>التقييم</AppText><AppText weight="extrabold" color="#0F2A25" style={{ fontSize: 14.5, lineHeight: 22 }}>{h.max_score == null ? "دون درجة" : `${h.max_score} درجات`}</AppText></View>
                  <View style={styles.sTile}><AppText weight="semibold" color="#6B7F79" style={{ fontSize: 12.5, lineHeight: 18 }}>تاريخ التسليم</AppText><AppText weight="extrabold" color="#0F2A25" style={{ fontSize: 14.5, lineHeight: 22 }}>{dueDay(h.due_at)}</AppText></View>
                </View>
              </View>
              {h.instructions ? (
                <>
                  <SSection title={h.kind === "test" ? "وصف الاختبار" : "وصف الواجب"} />
                  <View style={styles.sCard}><AppText color="#1E3A33" style={{ fontSize: 15, lineHeight: 28 }}>{h.instructions}</AppText></View>
                </>
              ) : null}
              {h.files.length ? <SSection title="المرفقات" /> : null}
              {h.files.map((f) => (
                <Pressable key={f.id} accessibilityRole="link" accessibilityLabel={`فتح ${f.name}`} onPress={async () => { const u = await fileUrl(f); if (u) void Linking.openURL(u); }} style={[styles.sCard, styles.sFile]}>
                  <View style={styles.sFileIcon}><FileText size={24} color="#D6453D" /></View>
                  <View style={styles.flex}>
                    <AppText weight="extrabold" color="#0F2A25" numberOfLines={1} style={{ fontSize: 15, lineHeight: 22 }}>{f.name}</AppText>
                    {kbOf(f.size_bytes) ? <AppText color="#6B7F79" style={{ fontSize: 12.5, lineHeight: 18 }}>{kbOf(f.size_bytes)}</AppText> : null}
                  </View>
                  <View style={styles.sDl}><Download size={20} color="#0F5145" /></View>
                </Pressable>
              ))}
              {feedback ? (
                <>
                  <SSection title="ملاحظة المعلمة" />
                  <View style={[styles.sCard, { flexDirection: "row", gap: 12, alignItems: "flex-start" }]}>
                    <View style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: "#D8EBE3", alignItems: "center", justifyContent: "center" }}><UserRound size={22} color="#0F5145" /></View>
                    <View style={styles.flex}>
                      <AppText color="#1E3A33" style={{ fontSize: 14.5, lineHeight: 24 }}>{feedback}</AppText>
                      {gradedAt ? <AppText color="#6B7F79" style={{ fontSize: 12.5, lineHeight: 18, marginTop: 4 }}>{noteWhen(gradedAt)}</AppText> : null}
                    </View>
                  </View>
                </>
              ) : null}
              {onMessageTeacher ? <Button title="مراسلة المعلمة" icon={MessageCircle} onPress={onMessageTeacher} style={{ borderRadius: 999 }} /> : null}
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
  const [mode, setMode] = useState<Mode>(null);
  const [instr, setInstr] = useState(h.instructions ?? "");
  const [due, setDue] = useState(toRiyadhPick(h.due_at));
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ tone: "success" | "error"; text: string } | null>(null);
  const s = h.status;
  const run = async (fn: () => Promise<unknown>, ok: string) => {
    setBusy(true); setMsg(null);
    try { const r = await fn(); setMsg({ tone: "success", text: r === "scheduled" ? "جُدول النشر في وقت الإتاحة" : ok }); setMode(null); setReason(""); onDone(); }
    catch (e) { setMsg({ tone: "error", text: errorText(e) }); } finally { setBusy(false); }
  };
  const open = (m: Mode) => { setMsg(null); setReason(""); setInstr(h.instructions ?? ""); setDue(toRiyadhPick(h.due_at)); setMode(mode === m ? null : m); };
  const dueIso = riyadhIso(due);
  if (!["draft", "scheduled", "published", "closed", "archived", "cancelled"].includes(s)) return null;
  return (
    <Panel style={styles.actions}>
      <AppText variant="bodyStrong" weight="extrabold">إدارة {h.kind === "test" ? "الاختبار" : "الواجب"}</AppText>
      <View style={styles.actRow}>
        {s === "draft" && onEdit ? <Button title="تعديل المسودة" variant="secondary" disabled={busy} onPress={() => onEdit(h.kind === "test")} /> : null}
        {s === "draft" ? <Button title="نشر" loading={busy && !mode} disabled={busy} onPress={() => void run(() => publishHw(h.id), "نُشر وأُبلغ الطلاب وأولياء أمورهم")} /> : null}
        {["scheduled", "published", "closed"].includes(s) ? <Button title="تعديل بعد النشر" variant="secondary" disabled={busy} onPress={() => open("revise")} /> : null}
        {["published", "closed"].includes(s) ? <Button title="تمديد للجميع" variant="secondary" disabled={busy} onPress={() => open("extend")} /> : null}
        {s === "published" ? <Button title="إغلاق التسليم" variant="secondary" disabled={busy} onPress={() => void run(() => setHwStatus(h.id, "closed", null), "أُغلق التسليم")} /> : null}
        {["published", "closed"].includes(s) ? <Button title="أرشفة" variant="secondary" disabled={busy} onPress={() => void run(() => setHwStatus(h.id, "archived", null), "أُرشف")} /> : null}
        {["draft", "scheduled", "published"].includes(s) ? <Button title="إلغاء" variant="destructive" disabled={busy} onPress={() => open("cancel")} /> : null}
        <Button title="نسخ كقالب" variant="secondary" disabled={busy} onPress={() => open("copy")} />
      </View>
      {mode === "revise" ? (
        <View style={styles.form}>
          <TextField label="التعليمات" value={instr} onChangeText={setInstr} multiline maxLength={8000} />
          <When label="موعد التسليم" value={due} onChange={setDue} />
          <TextField label="سبب التعديل (يظهر للطلاب)" value={reason} onChangeText={setReason} maxLength={500} />
          <AppText variant="micro" color={COLORS.mutedForeground}>لا يمكن تغيير الدرجة القصوى أو نوع التسليم بعد وجود تسليمات، ولا تقديم الموعد إلى وقت مضى.</AppText>
          <Button title="حفظ التعديل" loading={busy} disabled={busy || !dueIso} onPress={() => void run(() => reviseHw(h.id, instr, dueIso!, reason.trim()), "حُفظ التعديل كإصدار جديد وأُبلغ الطلاب")} />
        </View>
      ) : null}
      {mode === "extend" ? (
        <View style={styles.form}>
          <When label="الموعد الجديد للجميع" value={due} onChange={setDue} />
          <TextField label="السبب" value={reason} onChangeText={setReason} maxLength={500} />
          <Button title="تمديد" loading={busy} disabled={busy || !dueIso} onPress={() => void run(() => extendHw(h.id, dueIso!, reason.trim()), "مُدد الموعد وأُبلغ الطلاب")} />
        </View>
      ) : null}
      {mode === "cancel" ? (
        <View style={styles.form}>
          <TextField label="سبب الإلغاء (إجراء موثق)" value={reason} onChangeText={setReason} maxLength={500} />
          <Button title="تأكيد الإلغاء" variant="destructive" loading={busy} disabled={busy || !reason.trim()} onPress={() => void run(() => setHwStatus(h.id, "cancelled", reason.trim()), "أُلغي")} />
        </View>
      ) : null}
      {mode === "copy" ? <CopyTemplate h={h} onCopied={onCopied} /> : null}
      {["published", "scheduled"].includes(s) ? <LateJoiners h={h} onChanged={onDone} /> : null}
      {msg ? <Notice tone={msg.tone}>{msg.text}</Notice> : null}
    </Panel>
  );
};

/* ---------- الطالب / ولي الأمر ---------- */
export const MinePanel: React.FC<{ h: HwDetail; readOnly: boolean; flat?: boolean; preview?: MySubmission }> = ({ h, readOnly, flat, preview }) => {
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
  const Wrap: React.FC<{ children: React.ReactNode }> = ({ children }) => (flat ? <View style={styles.gap}>{children}</View> : <Panel style={styles.card}>{children}</Panel>);
  return (
    <Wrap>
      {flat ? <SSection title={readOnly ? "تسليم الابن" : "تسليم الواجب"} end={readOnly ? <Pill label={SUB_STATUS[st] ?? st} tone={subTone(st)} /> : undefined} /> : (
      <View style={styles.head}>
        <AppText variant="bodyStrong" weight="extrabold" style={styles.flex}>{readOnly ? "تسليم الابن" : "تسليمي"}</AppText>
        <Pill label={SUB_STATUS[st] ?? st} tone={subTone(st)} />
      </View>)}
      {flat && !readOnly ? null : <AppText variant="caption">{`الموعد: ${schoolTime(x.state.effective_due)}${x.state.effective_due !== h.due_at ? " (ممدد)" : ""} · المحاولات ${x.state.attempts} من ${x.state.max_attempts}`}</AppText>}
      {st === "returned" ? <Notice tone="error" title="أعاده المعلم للاستكمال">{x.sub?.returned_reason ?? ""}</Notice> : null}
      {x.grade ? (
        <View style={styles.grade}>
          <AppText variant="bodyStrong">{x.grade.score != null ? `الدرجة: ${x.grade.score} من ${h.max_score}` : "ملاحظات المعلم"}</AppText>
          {x.grade.feedback ? <AppText variant="body">{x.grade.feedback}</AppText> : null}
        </View>
      ) : h.max_score != null && x.attempts.length ? <AppText variant="micro" color={COLORS.mutedForeground}>لم يُصحَّح بعد.</AppText> : null}

      {readOnly ? null : h.kind === "test" ? (
        <ExamSolve h={h} done={x.attempts.length > 0} onDone={refresh} />
      ) : !canEdit ? (
        <Notice tone="warning" title="التسليم غير متاح">{x.state.reason ?? ""}</Notice>
      ) : (
        <View style={styles.gap}>
          {x.state.is_late_now ? <AppText variant="caption" color={COLORS.destructive}>تجاوزت الموعد؛ سيُوسم تسليمك متأخرًا.</AppText> : null}
          {types.includes("text") ? <TextField label="إجابتك" value={b} onChangeText={setBody} multiline placeholder="اكتب إجابتك أو ملاحظاتك للمعلم هنا…" inputStyle={{ minHeight: 110, paddingTop: 14, textAlignVertical: "top" }} /> : null}
          {types.includes("link") ? <TextField label="الرابط" value={l} onChangeText={setLink} ltr autoCapitalize="none" placeholder="https://" /> : null}
          {types.includes("file") ? (
            <View style={styles.gapSm}>
              <AppText variant="label" weight="bold">المرفقات</AppText>
              <AttachBar box disabled={!!busy} onError={(t) => setMsg({ tone: "error", text: t })}
                onPick={(fs) => void run("up", async () => { for (const f of fs) await uploadSubmissionFile(h.id, f); }, "اكتمل رفع الملف — لم يُسلَّم بعد")} />
              <FileRows cards files={draftFiles} onRemove={(f) => void run("rm", () => removeSubmissionFile(f.id), "حُذف الملف")} />
              {busy === "up" ? <AppText variant="micro" color={COLORS.mutedForeground}>جارٍ الرفع… (الرفع وحده لا يعني التسليم)</AppText> : null}
            </View>
          ) : null}
          {flat ? null : <AppText variant="micro" color={COLORS.mutedForeground}>الوقت المعتمد هو وقت ضغطك «تسليم»، وليس بدء الرفع.</AppText>}
          <Button title={submitLabel(x.state.attempts)} icon={Send} loading={busy === "submit"} disabled={!!busy}
            onPress={() => void run("submit", async () => { await saveDraft(h.id, b, l.trim() || null); await submitHomework(h.id, clientId); setBody(null); setLink(null); }, "تم استلام التسليم")} />
          <Button title="حفظ كمسودة" variant="secondary" loading={busy === "draft"} disabled={!!busy}
            onPress={() => void run("draft", () => saveDraft(h.id, b, l.trim() || null), "حُفظت المسودة — لم تُسلَّم بعد")} />
        </View>
      )}
      {msg ? <Notice tone={msg.tone}>{msg.text}</Notice> : null}
      {x.attempts.length ? <AppText variant="label" weight="bold">سجل المحاولات</AppText> : null}
      {x.attempts.map((a) => <AttemptCard key={a.id} a={a} files={x.files.filter((f) => f.attempt_no === a.attempt_no).map((f) => f.files)} />)}
    </Wrap>
  );
};

/* ---------- حل الاختبار الإلكتروني ---------- */
const ExamSolve: React.FC<{ h: HwDetail; done: boolean; onDone: () => void }> = ({ h, done, onDone }) => {
  const q = useLoad(() => fetchExam(h.id), [h.id]);
  const [form, setForm] = useState<string>("");
  const [ans, setAns] = useState<Record<number, number[] | string>>({});
  const [busy, setBusy] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const client = useMemo(() => newKey(), []);
  if (done) return <Notice tone="success">سلّمت هذا الاختبار ولا يمكن تسليمه مرة أخرى. تظهر الدرجة بعد مراجعتها واعتمادها ونشرها.</Notice>;
  if (!q.data) return <DataState loading={q.loading} error={q.error} onRetry={q.reload} />;
  const p = q.data;
  if (p.delivery !== "online" || p.hidden) return <Notice tone="info" title={p.delivery === "bubble" ? "اختبار تظليل" : "اختبار ورقي"}>يُحل الاختبار داخل الصف على ورقة يوزّعها المعلم في موعد الاختبار، ثم يصححها ويرصد النتيجة.</Notice>;
  const forms = p.forms?.length ? p.forms : [{ id: "A", questions: p.questions }];
  const cur = forms.find((f) => f.id === form) ?? forms[0]!;
  const left = unanswered(cur.questions, ans);
  const send = async () => {
    setBusy(true); setErr(null);
    try { await submitExam(h.id, cur.id, examAnswers(cur.questions, ans), client); onDone(); } catch (e) { setErr(errorText(e)); setConfirm(false); } finally { setBusy(false); }
  };
  return (
    <View style={styles.gap}>
      <AppText variant="bodyStrong" weight="extrabold">حل الاختبار الإلكتروني</AppText>
      {p.duration_minutes ? <AppText variant="caption">{`المدة: ${p.duration_minutes} دقيقة`}</AppText> : null}
      {forms.length > 1 ? <Chips label="النموذج" value={cur.id} onChange={(v) => { setForm(v); setAns({}); }} items={forms.map((f) => ({ key: f.id, label: `النموذج ${f.id}` }))} /> : null}
      {cur.questions.map((qq, i) => (
        <View key={`${cur.id}-${i}`} style={styles.attempt}>
          <AppText variant="bodyStrong">{`${i + 1}. ${qq.prompt} (${qq.points})`}</AppText>
          {CHOICE_TYPES.includes(qq.type) ? qq.options.map((o, j) => {
            const on = Array.isArray(ans[i]) && (ans[i] as number[]).includes(j);
            return (
              <Pressable key={j} disabled={busy} onPress={() => setAns((a) => ({ ...a, [i]: toggleChoice(qq.type, a[i], j) }))}
                accessibilityRole={qq.type === "multiple" ? "checkbox" : "radio"} accessibilityState={{ checked: on }} style={[styles.opt, on && styles.optOn]}>
                <View style={[styles.dot, qq.type === "multiple" && styles.square, on && styles.dotOn]} />
                <AppText variant="body" style={styles.flex}>{o}</AppText>
              </Pressable>
            );
          }) : <TextField label={`إجابة السؤال ${i + 1}`} value={typeof ans[i] === "string" ? (ans[i] as string) : ""} onChangeText={(v) => setAns((a) => ({ ...a, [i]: v }))} multiline editable={!busy} />}
        </View>
      ))}
      {err ? <Notice tone="error">{err}</Notice> : null}
      {confirm ? (
        <Notice tone="warning" title="تأكيد التسليم">{left ? `بقي ${left} سؤال دون إجابة. ` : ""}لا يمكن تعديل الإجابات بعد التسليم.</Notice>
      ) : null}
      <Button title={confirm ? "تأكيد تسليم الاختبار" : "تسليم الاختبار"} loading={busy} disabled={busy || h.status !== "published"} onPress={() => (confirm ? void send() : setConfirm(true))} />
      {confirm ? <Button title="متابعة الحل" variant="ghost" disabled={busy} onPress={() => setConfirm(false)} /> : null}
    </View>
  );
};

/* ---------- المعلم: تصميم «تفاصيل الواجب» (نموذج 19) ---------- */
const AV_TONES = [["#EAE4FB", "#6D3FD1"], ["#E0E8FB", "#2F55C8"], ["#FBEBD3", "#C2570C"], ["#FBDCE6", "#C2285C"], ["#DDF1EF", "#0F8B7A"], ["#E0F1EB", "#0F5145"]] as const;
const avTone = (name: string) => AV_TONES[[...name].reduce((a, c) => a + c.charCodeAt(0), 0) % AV_TONES.length]!;

type SubFilter = "all" | "submitted" | "missing" | "graded";
const isGraded = (r: TargetRow) => r.grade != null && r.grade.score != null && ["graded", "published"].includes(r.grade.status);
const rowState = (r: TargetRow): "graded" | "to_grade" | "missing" => (isGraded(r) ? "graded" : submitted(r) ? "to_grade" : "missing");
const ST_BADGE: Record<string, { label: string; bg: string; fg: string }> = {
  graded: { label: "مصحح", bg: "#DDF0E2", fg: "#1E7A3C" },
  to_grade: { label: "للتصحيح", bg: "#FDEBD3", fg: "#B45309" },
  missing: { label: "لم يسلّم", bg: "#FDE8E8", fg: "#D6453D" },
};
const dueShort = (() => { try { return new Intl.DateTimeFormat("ar-SA-u-ca-gregory-nu-latn", { timeZone: "Asia/Riyadh", day: "numeric", month: "long" }); } catch { return null; } })();
const fmtDue = (v: string) => { const d = new Date(v); return dueShort && !Number.isNaN(d.getTime()) ? dueShort.format(d) : schoolTime(v); };

const TeacherHw: React.FC<{ id: string; onBack: () => void; previewExpanded?: string; initialNote?: string | null; onOpen?: (id: string, msg: string, test?: boolean) => void; onEdit?: (test?: boolean) => void }> = ({ id, onBack, previewExpanded, initialNote, onOpen, onEdit }) => {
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
    try { const n = await publishResults(h.id, null); setMsg({ tone: "success", text: `اعتُمدت ونُشرت ${n} درجة` }); subs.reload(); }
    catch (e) { setMsg({ tone: "error", text: errorText(e) }); } finally { setBusy(false); }
  };
  return (
    <View style={styles.flex}>
      <StatusBar style="dark" />
      <View style={[th.wrap, { paddingTop: insets.top + 8 }]}>
        <View style={th.head}>
          <Pressable onPress={onBack} accessibilityRole="button" accessibilityLabel="رجوع" hitSlop={10} style={th.headBtn}><ChevronRight size={22} color="#0F2A25" /></Pressable>
          <View style={styles.flex}>
            <AppText weight="extrabold" color="#0F2A25" numberOfLines={1} accessibilityRole="header" style={{ fontSize: 19, lineHeight: 26 }}>{h?.kind === "test" ? "تفاصيل الاختبار" : "تفاصيل الواجب"}</AppText>
            <AppText color="#6B7F79" numberOfLines={1} style={{ fontSize: 13, lineHeight: 19 }}>{h?.title ?? " "}</AppText>
          </View>
          <Pressable onPress={() => setManage((m) => !m)} accessibilityRole="button" accessibilityLabel="إدارة الواجب" accessibilityState={{ expanded: manage }} hitSlop={10} style={th.headBtn}><MoreVertical size={20} color="#0F2A25" /></Pressable>
        </View>
      </View>
      <ScrollView style={styles.flex} keyboardShouldPersistTaps="handled" contentContainerStyle={th.content}>
        <DataState loading={q.loading && !h} error={q.error} onRetry={q.reload}>
          {h ? (
            <>
              {manage ? <TeacherActions h={h} onDone={() => { q.reload(); subs.reload(); }} onCopied={(nid, m) => onOpen?.(nid, m, h.kind === "test")} onEdit={onEdit} /> : null}
              {h.status === "draft" ? <Notice tone="info" title="المسودة غير منشورة">تظهر التسليمات بعد النشر.</Notice> : null}
              <View style={th.hero}>
                <View style={th.heroTop}>
                  <View style={th.heroChip}><ClipboardList size={28} color="#C2570C" /></View>
                  <View style={styles.flex}>
                    <AppText weight="extrabold" color="#0F2A25" style={{ fontSize: 19, lineHeight: 26 }}>{h.title}</AppText>
                    <AppText color="#6B7F79" style={{ fontSize: 13, lineHeight: 19 }}>{[h.courses?.subjects?.name, h.sections?.name && `الصف ${h.sections.name}`, h.due_at && `التسليم ${fmtDue(h.due_at)}`].filter(Boolean).join(" · ")}</AppText>
                  </View>
                </View>
                <View style={th.stats}>
                  <View style={th.stat}><AppText weight="extrabold" color="#0F2A25" style={th.statNum}>{submittedN}</AppText><AppText color="#6B7F79" style={th.statLbl}>تم التسليم</AppText></View>
                  <View style={th.statDiv} />
                  <View style={th.stat}><AppText weight="extrabold" color="#0F2A25" style={th.statNum}>{gradedRows.length}</AppText><AppText color="#6B7F79" style={th.statLbl}>تم التصحيح</AppText></View>
                  <View style={th.statDiv} />
                  <View style={th.stat}><AppText weight="extrabold" color="#0F2A25" style={th.statNum}>{avg}</AppText><AppText color="#6B7F79" style={th.statLbl}>متوسط الدرجات</AppText></View>
                </View>
                <View style={th.progRow}>
                  <AppText weight="bold" color="#0F2A25" style={{ fontSize: 13, lineHeight: 19 }}>التسليم</AppText>
                  <AppText color="#6B7F79" style={{ fontSize: 12.5, lineHeight: 19 }}>{`${submittedN} من ${rows.length}`}</AppText>
                </View>
                <View style={th.track}><View style={[th.fill, { width: `${rows.length ? Math.round((submittedN / rows.length) * 100) : 0}%` }]} /></View>
              </View>
              <HwDetails h={h} onDone={q.reload} />
              <View style={th.chips}>
                {([["all", "الكل"], ["submitted", "مسلّم"], ["missing", "لم يسلّم"], ["graded", "مصحح"]] as [SubFilter, string][]).map(([k, l]) => (
                  <Pressable key={k} onPress={() => setFilter(k)} accessibilityRole="button" accessibilityState={{ selected: filter === k }} style={[th.chip, filter === k && th.chipOn]}>
                    <AppText weight={filter === k ? "bold" : "medium"} color={filter === k ? "#0F2A25" : "#5B6E68"} style={{ fontSize: 13, lineHeight: 19 }}>{l}</AppText>
                  </Pressable>
                ))}
              </View>
              <View style={th.secRow}><View style={th.secBar} /><AppText weight="extrabold" color="#0F2A25" accessibilityRole="header" style={{ fontSize: 20, lineHeight: 27 }}>تسليمات الطلاب</AppText></View>
              {msg ? <Notice tone={msg.tone}>{msg.text}</Notice> : null}
              <DataState loading={subs.loading && !subs.data} error={subs.error} empty={!shown.length} emptyTitle="لا يوجد طلاب هنا" onRetry={subs.reload}>
                <View style={th.list}>
                  {shown.map((r, i) => (
                    <TeacherSubRow key={r.student_id} h={h} r={r} last={i === shown.length - 1} open={sel === r.student_id}
                      onToggle={() => setSel(sel === r.student_id ? null : r.student_id)}
                      onDone={(t) => { setMsg({ tone: "success", text: t }); subs.reload(); }} />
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
          <Pressable onPress={() => void publishAll()} disabled={busy} accessibilityRole="button" style={({ pressed }) => [th.cta, (pressed || busy) && { backgroundColor: "#0B4036" }]}>
            <Check size={20} color="#FFFFFF" />
            <AppText weight="extrabold" color="#FFFFFF" style={{ fontSize: 16, lineHeight: 23 }}>{busy ? "جارٍ الاعتماد…" : "اعتماد الدرجات ونشرها"}</AppText>
          </Pressable>
        </View>
      ) : null}
    </View>
  );
};

const TeacherSubRow: React.FC<{ h: HwDetail; r: TargetRow & { files: { submission_id: string; attempt_no: number; files: HwFile }[] }; last: boolean; open: boolean; onToggle: () => void; onDone: (m: string) => void }> = ({ h, r, last, open, onToggle, onDone }) => {
  const st = rowState(r);
  const badge = ST_BADGE[st]!;
  const tone = avTone(r.name);
  const files = [...r.files].sort((a, b) => b.attempt_no - a.attempt_no);
  const fname = files[0]?.files?.name ?? null;
  const isPdf = !!fname && /\.pdf$/i.test(fname);
  return (
    <View style={[!open && !last && th.rowBorder, open && th.rowOpen]}>
      <Pressable onPress={onToggle} accessibilityRole="button" accessibilityState={{ expanded: open }} style={th.row}>
        {open ? <View style={th.chev}><ChevronDown size={16} color="#0F5145" /></View> : null}
        <View style={[th.av, { backgroundColor: tone[0] }]}><AppText weight="extrabold" color={tone[1]} style={{ fontSize: 18, lineHeight: 26 }}>{(r.name.trim() || "؟").charAt(0)}</AppText></View>
        <View style={styles.flex}>
          <View style={th.nameRow}>
            <AppText weight="extrabold" color="#0F2A25" numberOfLines={1} style={{ fontSize: 15.5, lineHeight: 22 }}>{r.name}</AppText>
            <View style={[th.badge, { backgroundColor: badge.bg }]}><AppText weight="bold" color={badge.fg} style={{ fontSize: 11, lineHeight: 16 }}>{badge.label}</AppText></View>
          </View>
          <View style={th.fileRow}>
            {fname ? <FileText size={14} color={isPdf ? "#D6453D" : "#64748B"} /> : null}
            <AppText color="#6B7F79" numberOfLines={1} style={{ fontSize: 12, lineHeight: 18 }}>{fname ?? (submitted(r) ? "تسليم نصي" : "لم يسلّم بعد")}</AppText>
          </View>
        </View>
        {!open && st === "graded" ? <View style={th.scoreChip}><AppText weight="extrabold" color="#0F2A25" style={{ fontSize: 13.5, lineHeight: 20 }}>{`\u200E${r.grade!.score} / ${h.max_score ?? "—"}`}</AppText></View> : null}
        {!open && st === "to_grade" ? <AppText weight="bold" color="#FFFFFF" style={th.gradeBtn}>تصحيح</AppText> : null}
        {!open && st === "missing" ? <AppText weight="bold" color="#0F5145" style={th.remindBtn}>تذكير</AppText> : null}
      </Pressable>
      {open ? <QuickGrader h={h} r={r} onDone={onDone} /> : null}
    </View>
  );
};

const QuickGrader: React.FC<{ h: HwDetail; r: TargetRow & { files: { submission_id: string; attempt_no: number; files: HwFile }[] }; onDone: (m: string) => void }> = ({ h, r, onDone }) => {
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
      onDone("حُفظت الدرجة");
    } catch (e) { setErr(errorText(e)); } finally { setBusy(false); }
  };
  return (
    <View style={th.quick}>
      <View style={th.fields}>
        <View style={th.field}>
          <AppText weight="bold" color="#0F2A25" style={th.fieldLbl}>الدرجة</AppText>
          <View style={th.scoreBox}>
            <AppText weight="extrabold" color="#0F2A25" numberOfLines={1} style={{ fontSize: 13.5, lineHeight: 20, flexShrink: 0 }}>{`\u200E/ ${h.max_score ?? "—"}`}</AppText>
            <ScaledTextInput value={score} onChangeText={setScore} keyboardType="decimal-pad" accessibilityLabel="الدرجة" style={th.scoreIn} />
          </View>
        </View>
        <View style={[th.field, { flex: 1.6 }]}>
          <AppText weight="bold" color="#0F2A25" style={th.fieldLbl}>ملاحظة للطالب</AppText>
          <ScaledTextInput value={fb} onChangeText={setFb} accessibilityLabel="ملاحظة للطالب" style={th.noteIn} />
        </View>
      </View>
      <Pressable onPress={() => void save()} disabled={busy || !sub} accessibilityRole="button" style={({ pressed }) => [th.saveBtn, (pressed || busy || !sub) && { backgroundColor: "#0B4036" }]}>
        <Check size={18} color="#FFFFFF" />
        <AppText weight="extrabold" color="#FFFFFF" style={{ fontSize: 15, lineHeight: 22 }}>{busy ? "جارٍ الحفظ…" : "حفظ الدرجة"}</AppText>
      </Pressable>
      {err ? <Notice tone="error">{err}</Notice> : null}
      <Pressable onPress={() => setMore((m) => !m)} accessibilityRole="button" accessibilityState={{ expanded: more }} style={th.moreBtn}>
        <AppText weight="bold" color="#0F5145" style={{ fontSize: 12.5, lineHeight: 18 }}>{more ? "إخفاء المحاولات والخيارات" : "المحاولات وخيارات التصحيح"}</AppText>
      </Pressable>
      {more ? <Grader h={h} r={r as never} onDone={onDone} /> : null}
    </View>
  );
};

const Grader: React.FC<{ h: HwDetail; r: GradedRow; onDone: (msg: string) => void }> = ({ h, r, onDone }) => {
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
      setErr(/rev|stale|تعارض|حديث/i.test(m) ? "عُدّل هذا التصحيح من مكان آخر. حدّث الصفحة وقارن قبل الحفظ." : m);
    } finally { setBusy(null); }
  };
  const save = () => {
    if (graded && !crit.length) { const e = scoreError(score, h.max_score!); if (e) return setErr(e); }
    if (crit.some((c, i) => scoreError(cs[i] ?? "", c.max))) return setErr("تحقق من درجات المعايير");
    void call("grade", () => gradeSubmission({ sub: sub!.id, score: graded && !crit.length ? Number(score) : null, criteria: crit.length ? cs.map(Number) : [], feedback: fb, rev: g?.rev ?? null, final: !isTest }),
      isTest ? "حُفظت النتيجة الأولية للمراجعة دون نشر" : published ? "حُفظ التعديل وسُجل في السجل" : "حُفظ التصحيح وظهرت الدرجة للطالب وولي أمره");
  };
  const canGrade = !!sub && (sub.attempt_count ?? 0) > 0 && sub.status !== "returned";
  return (
    <View style={styles.grader}>
      {!r.atts.length ? <AppText variant="caption" color={COLORS.mutedForeground}>لم يسلّم بعد. عدم التسليم لا يتحول إلى صفر تلقائيًا.</AppText> : null}
      {[...r.atts].reverse().map((a) => <AttemptCard key={a.id} a={a} current={a.attempt_no === sub?.attempt_count} files={r.files.filter((f) => f.attempt_no === a.attempt_no).map((f) => f.files)} />)}
      {g ? <FeedbackFiles grade={{ id: g.id, published_at: g.published_at }} editable /> : null}
      {canGrade ? (
        <View style={styles.gap}>
          {graded ? (crit.length ? (
            <>
              {crit.map((c, i) => <TextField key={i} label={`${c.label} (0–${c.max})`} value={cs[i] ?? ""} keyboardType="decimal-pad" ltr onChangeText={(v) => setCs(cs.map((x, j) => (j === i ? v : x)))} />)}
              <AppText variant="caption">{`المجموع: ${criteriaTotal(cs)} / ${h.max_score}`}</AppText>
            </>
          ) : <TextField label={`الدرجة (0–${h.max_score})`} value={score} onChangeText={setScore} keyboardType="decimal-pad" ltr />) : null}
          <TextField label="ملاحظات للطالب" value={fb} onChangeText={setFb} multiline />
          <Button title={isTest ? "حفظ نتيجة أولية" : published ? "حفظ التعديل" : "حفظ التصحيح وإظهار الدرجة"} loading={busy === "grade"} disabled={!!busy} onPress={save} />
          {isTest && g && !published && !g.needs_review && !g.exam_reviewed_at ? <Button title="تأكيد المراجعة" variant="secondary" disabled={!!busy} onPress={() => void call("rev", () => examResultAction(sub!.id, "review", g.rev ?? null), "تمت مراجعة النتيجة")} /> : null}
          {isTest && g && !published && g.exam_reviewed_at && !g.exam_approved_at ? <Button title="اعتماد النتيجة" variant="secondary" disabled={!!busy} onPress={() => void call("app", () => examResultAction(sub!.id, "approve", g.rev ?? null), "اعتمدت النتيجة دون نشر")} /> : null}
          {g && readyToPublish(r, isTest) ? <Button title={isTest ? "نشر النتيجة" : "إظهار التصحيح"} variant="secondary" disabled={!!busy} onPress={() => void call("pub", () => publishResults(h.id, [sub!.id]), "نُشرت النتيجة")} /> : null}
          <TextField label="سبب الإعادة للاستكمال" value={ret} onChangeText={setRet} />
          <Button title="إعادة للاستكمال" variant="destructive" disabled={!ret.trim() || !!busy} onPress={() => void call("ret", () => returnSubmission(sub!.id, ret.trim()), "أُعيد للطالب للاستكمال")} />
        </View>
      ) : null}
      {err ? <Notice tone="error">{err}</Notice> : null}
    </View>
  );
};

const styles = StyleSheet.create({
  sContent: { paddingHorizontal: 16, paddingTop: 12, paddingBottom: 40, gap: 16, width: "100%", maxWidth: 600, alignSelf: "center" },
  fileCard: { flexDirection: "row", alignItems: "center", gap: 12, backgroundColor: "#FFFFFF", borderRadius: 20, padding: 12, shadowColor: "#0F5145", shadowOpacity: 0.06, shadowRadius: 10, shadowOffset: { width: 0, height: 3 }, elevation: 1 },
  fileCardIcon: { width: 44, height: 44, borderRadius: 15, backgroundColor: "#E9F4EF", alignItems: "center", justifyContent: "center" },
  fileCardX: { padding: 6 },
  sHero: { backgroundColor: "#FFFFFF", borderRadius: 30, padding: 16, borderWidth: 1, borderColor: "#FFFFFF", gap: 14, shadowColor: "#0F5145", shadowOpacity: 0.07, shadowRadius: 12, shadowOffset: { width: 0, height: 4 }, elevation: 2 },
  sBlob: { position: "absolute", top: -70, left: -60, width: 210, height: 210, borderRadius: 105, backgroundColor: "rgba(213,236,226,0.95)" },
  sHeroTop: { flexDirection: "row", alignItems: "center", gap: 14 },
  sChip: { width: 60, height: 60, borderRadius: 20, alignItems: "center", justifyContent: "center" },
  sHeroWhite: { backgroundColor: "#FFFFFF", borderColor: "#FFFFFF", borderRadius: 28, shadowColor: "#0F5145", shadowOpacity: 0.07, shadowRadius: 12, shadowOffset: { width: 0, height: 4 }, elevation: 2 },
  sTiles: { flexDirection: "row", gap: 10 },
  sTile: { flex: 1, backgroundColor: "#F1F8F5", borderRadius: 20, paddingVertical: 14, paddingHorizontal: 14, gap: 3 },
  sPills: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  sPill: { flexDirection: "row", alignItems: "center", gap: 5, borderRadius: 999, paddingHorizontal: 9, paddingVertical: 5 },
  sCard: { backgroundColor: "#FFFFFF", borderRadius: 26, padding: 18, shadowColor: "#0F5145", shadowOpacity: 0.07, shadowRadius: 12, shadowOffset: { width: 0, height: 4 }, elevation: 2 },
  sFile: { flexDirection: "row", alignItems: "center", gap: 14, padding: 12 },
  sFileIcon: { width: 54, height: 54, borderRadius: 18, backgroundColor: "#FBE4E2", alignItems: "center", justifyContent: "center" },
  sDl: { width: 46, height: 46, borderRadius: 16, backgroundColor: "#E8F3EE", alignItems: "center", justifyContent: "center" },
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
  attempt: { backgroundColor: COLORS.muted, borderRadius: 12, padding: SPACING.md, gap: 4 },
  grade: { backgroundColor: COLORS.primaryTint, borderRadius: 12, padding: SPACING.md, gap: 4 },
  stuRow: { flexDirection: "row", alignItems: "center", gap: SPACING.sm, paddingVertical: SPACING.md, minHeight: 56 },
  border: { borderTopWidth: 1, borderTopColor: COLORS.border },
  opt: { flexDirection: "row", alignItems: "center", gap: SPACING.sm, minHeight: 44, borderWidth: 1, borderColor: COLORS.border, borderRadius: 12, paddingHorizontal: SPACING.md, backgroundColor: COLORS.card },
  optOn: { borderColor: COLORS.primary, backgroundColor: COLORS.primaryTint },
  dot: { width: 20, height: 20, borderRadius: 10, borderWidth: 2, borderColor: COLORS.border },
  square: { borderRadius: 5 },
  dotOn: { borderColor: COLORS.primary, backgroundColor: COLORS.primary },
  grader: { gap: SPACING.md, paddingBottom: SPACING.md },
});

/** أنماط صفحة المعلم (نموذج 19). */
const th = StyleSheet.create({
  wrap: { paddingHorizontal: 16, paddingBottom: 6, width: "100%", maxWidth: 600, alignSelf: "center" },
  head: { flexDirection: "row", alignItems: "center", gap: 12, padding: 12, borderRadius: 36, backgroundColor: "#FFFFFF", shadowColor: "#0F5145", shadowOpacity: 0.1, shadowRadius: 14, shadowOffset: { width: 0, height: 5 }, elevation: 4 },
  headBtn: { width: 52, height: 52, borderRadius: 18, backgroundColor: "#E8F3EE", alignItems: "center", justifyContent: "center" },
  content: { paddingHorizontal: 16, paddingTop: 18, paddingBottom: 24, gap: 16, width: "100%", maxWidth: 600, alignSelf: "center" },
  hero: { backgroundColor: "#E9F4EF", borderRadius: 28, padding: 22, borderWidth: 1, borderColor: "#D5E8E0", gap: 18 },
  heroTop: { flexDirection: "row", alignItems: "center", gap: 12 },
  heroChip: { width: 68, height: 68, borderRadius: 22, backgroundColor: "#FBEBD3", alignItems: "center", justifyContent: "center" },
  stats: { flexDirection: "row", alignItems: "center", backgroundColor: "#FFFFFF", borderRadius: 18, paddingVertical: 16, paddingHorizontal: 8 },
  stat: { flex: 1, alignItems: "center", gap: 2 },
  statNum: { fontSize: 20, lineHeight: 27 },
  statLbl: { fontSize: 12.5, lineHeight: 18 },
  statDiv: { width: 1, alignSelf: "stretch", backgroundColor: "#EDF3F0", marginVertical: 4 },
  progRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  track: { height: 8, borderRadius: 999, backgroundColor: "#D8E8E1", overflow: "hidden" },
  fill: { height: 8, borderRadius: 999, backgroundColor: "#0F5145" },
  chips: { flexDirection: "row", gap: 12 },
  chip: { backgroundColor: "#FFFFFF", borderRadius: 999, paddingHorizontal: 20, paddingVertical: 10, borderWidth: 1.5, borderColor: "transparent" },
  chipOn: { borderColor: "#0F2A25" },
  secRow: { flexDirection: "row", alignItems: "center", gap: 8, marginTop: 4 },
  secBar: { width: 4, height: 20, borderRadius: 2, backgroundColor: T.primary },
  list: { backgroundColor: "#FFFFFF", borderRadius: 24, paddingHorizontal: 14, paddingVertical: 4, shadowColor: "#0F5145", shadowOpacity: 0.07, shadowRadius: 12, shadowOffset: { width: 0, height: 4 }, elevation: 2 },
  row: { flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 12 },
  rowBorder: { borderBottomWidth: 1, borderBottomColor: "#F1F5F3" },
  rowOpen: { backgroundColor: "#E9F4EF", borderRadius: 20, paddingHorizontal: 10, marginVertical: 6, borderWidth: 1, borderColor: "#D5E8E0" },
  chev: { width: 26, height: 26, borderRadius: 13, backgroundColor: "#D9EDE4", alignItems: "center", justifyContent: "center" },
  av: { width: 50, height: 50, borderRadius: 25, alignItems: "center", justifyContent: "center" },
  nameRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  badge: { borderRadius: 999, paddingHorizontal: 9, paddingVertical: 3 },
  fileRow: { flexDirection: "row", alignItems: "center", gap: 5, marginTop: 3 },
  scoreChip: { borderWidth: 1.5, borderColor: "#C9DAD3", borderRadius: 999, paddingHorizontal: 12, paddingVertical: 6 },
  gradeBtn: { backgroundColor: "#0F5145", borderRadius: 999, paddingHorizontal: 16, paddingVertical: 8, fontSize: 13, lineHeight: 19, overflow: "hidden" },
  remindBtn: { backgroundColor: "#E8F3EE", borderRadius: 999, paddingHorizontal: 16, paddingVertical: 8, fontSize: 13, lineHeight: 19, overflow: "hidden" },
  quick: { paddingHorizontal: 4, paddingBottom: 12, gap: 10 },
  fields: { flexDirection: "row", gap: 10 },
  field: { flex: 1, gap: 6 },
  fieldLbl: { fontSize: 12.5, lineHeight: 18, textAlign: "right" },
  scoreBox: { flexDirection: "row", alignItems: "center", justifyContent: "center", backgroundColor: "#FFFFFF", borderWidth: 1.5, borderColor: "#C9DAD3", borderRadius: 16, paddingHorizontal: 10, minHeight: 48, width: "100%" },
  scoreIn: { fontSize: 14, color: "#0F2A25", fontWeight: "700", textAlign: "center", width: 34, padding: 0 },
  noteIn: { backgroundColor: "#FFFFFF", borderWidth: 1.5, borderColor: "#E2EDE8", borderRadius: 16, paddingHorizontal: 14, minHeight: 48, fontSize: 13.5, color: "#0F2A25", textAlign: "right" },
  saveBtn: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, backgroundColor: "#0F5145", borderRadius: 18, minHeight: 50 },
  moreBtn: { alignSelf: "center", paddingVertical: 4 },
  ctaWrap: { paddingHorizontal: 16, paddingTop: 8, backgroundColor: "transparent" },
  cta: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, backgroundColor: "#0F5145", borderRadius: 24, minHeight: 58, shadowColor: "#0F5145", shadowOpacity: 0.25, shadowRadius: 14, shadowOffset: { width: 0, height: 6 }, elevation: 4 },
});
