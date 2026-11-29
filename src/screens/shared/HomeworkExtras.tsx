/** أجزاء المعلم المكملة لصفحة الواجب (HomeworkDetail): التعليمات والمرفقات، النسخ كقالب، المنضمون بعد النشر، مرفقات الملاحظات، تقرير الواجبات. المصدر: homework.$id.tsx و components/homework/{files,submissions,export}.tsx. */
import { useExport } from "../../components/staff/useExport";
import React, { useState } from "react";
import { Linking, Pressable, StyleSheet, View } from "react-native";
import { Check, Paperclip, X } from "../../lib/icons";
import { AppText, Button, Notice, TextField } from "../../components/ui";
import { Chips, DataState, Panel } from "../../components/StudentKit";
import { SelectField } from "../../components/SelectField";
import { fileUrl } from "../../api/family";
import {
  copyHomeworkTemplate, decideLateJoiner, fetchCopyCourses, fetchFeedbackFiles, fetchHomeworkReport, fetchLateJoiners, removeFeedbackFile, removeHomeworkFile,
  setJoinPolicy, uploadFeedbackFile, uploadHomeworkFile, type HwDetail, type HwFile,
  fetchHomeworkEvents,
} from "../../api/homework";
import { useLoad, errorText } from "../../hooks/useLoad";
import { schoolTime } from "../../lib/studentData";
import { hwEventText, riyadhIso } from "../../lib/homeworkRules";
import { REPORT_LABEL, reportColumns, toCsv } from "../../lib/homeworkReport";
import { formatAcademicYear } from "../staff/academic/academicData";
import { When } from "../teacher/NewHomework";
import { AttachBar } from "./ChatMedia";
import { COLORS } from "../../theme/tokens";

type Msg = { tone: "success" | "error" | "info"; text: string } | null;
const kb = (n?: number | null) => (n ? (n >= 1048576 ? `${(n / 1048576).toFixed(1)} م.ب` : `${Math.max(1, Math.ceil(n / 1024))} ك.ب`) : "");

/** قائمة ملفات بنمط بطاقات الواجب، مع حذف اختياري. */
export const FileList: React.FC<{ files: HwFile[]; onRemove?: (f: HwFile) => void }> = ({ files, onRemove }) => (
  <View style={{ gap: 8 }}>
    {files.map((f) => (
      <View key={f.id} style={st.fileCard}>
        <View style={st.fileIcon}><Paperclip size={20} color="#0F5145" /></View>
        <View style={{ flex: 1 }}>
          <AppText weight="extrabold" color="#0F2A25" numberOfLines={1} accessibilityRole="link" onPress={async () => { const u = await fileUrl(f); if (u) void Linking.openURL(u); }} style={{ fontSize: 14.5, lineHeight: 22 }}>{f.name}</AppText>
          {kb(f.size_bytes) ? <AppText color="#6B7F79" style={{ fontSize: 12.5, lineHeight: 18 }}>{kb(f.size_bytes)}</AppText> : null}
        </View>
        {onRemove ? <Pressable onPress={() => onRemove(f)} accessibilityRole="button" accessibilityLabel={`حذف ${f.name}`} hitSlop={8} style={st.fileX}><X size={16} color="#6B7F79" /></Pressable> : null}
      </View>
    ))}
  </View>
);

/** رفع: ينشئ السجل بالدالة ثم يرفع، وعند الفشل يُحذف السجل. */
const Uploader: React.FC<{ label: string; upload: (f: { uri: string; name: string; mime: string; size: number }) => Promise<unknown>; onDone: () => void; onMsg: (m: Msg) => void }> = ({ label, upload, onDone, onMsg }) => {
  const [busy, setBusy] = useState(false);
  return (
    <View style={{ gap: 6 }}>
      <AppText variant="label" weight="bold">{label}</AppText>
      <AttachBar box disabled={busy} onError={(t) => onMsg({ tone: "error", text: t })}
        onPick={(fs) => { void (async () => {
          setBusy(true); onMsg(null);
          try { for (const f of fs) await upload(f); onMsg({ tone: "success", text: "اكتمل رفع الملف" }); } catch (e) { onMsg({ tone: "error", text: errorText(e) }); }
          setBusy(false); onDone();
        })(); }} />
      {busy ? <AppText variant="micro" color={COLORS.mutedForeground}>جارٍ الرفع… (الرفع وحده لا يعني التسليم)</AppText> : null}
    </View>
  );
};

/* ---------- التعليمات والمرفقات (Details في الويب) ---------- */
export const HwDetails: React.FC<{ h: HwDetail; onDone: () => void }> = ({ h, onDone }) => {
  const [msg, setMsg] = useState<Msg>(null);
  const crit = h.criteria ?? [];
  const canRemove = h.status === "draft";
  const canAdd = ["draft", "scheduled", "published"].includes(h.status);
  return (
    <Panel style={{ gap: 10 }}>
      <AppText weight="extrabold" color="#0F2A25" accessibilityRole="header" style={{ fontSize: 16, lineHeight: 24 }}>التعليمات والمرفقات</AppText>
      {h.instructions ? <AppText color="#0F2A25" style={{ fontSize: 14, lineHeight: 22 }}>{h.instructions}</AppText> : <AppText color="#6B7F79" style={{ fontSize: 13.5, lineHeight: 20 }}>لا توجد تعليمات مكتوبة</AppText>}
      {crit.length ? (
        <View>
          <AppText color="#6B7F79" style={{ fontSize: 12.5, lineHeight: 19 }}>معايير التصحيح</AppText>
          {crit.map((c, i) => <AppText key={i} color="#0F2A25" style={{ fontSize: 13.5, lineHeight: 21 }}>{`• ${c.label}: ${c.max}`}</AppText>)}
        </View>
      ) : null}
      {h.grading_notes ? <View style={st.note}><AppText color="#0F2A25" style={{ fontSize: 13, lineHeight: 20 }}>{`ملاحظات التصحيح: ${h.grading_notes}`}</AppText></View> : null}
      {h.status === "cancelled" ? <AppText color={COLORS.destructive} style={{ fontSize: 13, lineHeight: 20 }}>{`أُلغي: ${h.cancel_reason ?? ""}`}</AppText> : null}
      <FileList files={h.files} onRemove={canRemove ? (f) => void (async () => { try { await removeHomeworkFile(f.id); setMsg({ tone: "success", text: "حُذف الملف" }); onDone(); } catch (e) { setMsg({ tone: "error", text: errorText(e) }); } })() : undefined} />
      {canAdd ? <Uploader label="إرفاق ورقة عمل" upload={(f) => uploadHomeworkFile(h.id, f)} onDone={onDone} onMsg={setMsg} /> : null}
      {msg ? <Notice tone={msg.tone}>{msg.text}</Notice> : null}
    </Panel>
  );
};

/* ---------- نسخ كقالب ---------- */
export const CopyTemplate: React.FC<{ h: HwDetail; onCopied: (id: string, msg: string) => void }> = ({ h, onCopied }) => {
  const courses = useLoad(() => fetchCopyCourses(h.school_id), [h.school_id]);
  const [target, setTarget] = useState("");
  const [title, setTitle] = useState(`${h.title} (نسخة)`);
  const [from, setFrom] = useState<{ d: string; t: string } | null>(null);
  const [due, setDue] = useState<{ d: string; t: string } | null>(null);
  const [pick, setPick] = useState<string[]>(h.files.map((f) => f.id));
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<Msg>(null);
  const fromIso = riyadhIso(from); const dueIso = riyadhIso(due);
  return (
    <View style={st.box}>
      <AppText color="#6B7F79" style={{ fontSize: 12.5, lineHeight: 19 }}>يُنسخ: التعليمات، نوع التسليم، المعايير والدرجة، والمرفقات المختارة كنسخ مستقلة. لا يُنسخ: الطلاب المستهدفون، التسليمات، الدرجات، الملاحظات، الإشعارات، أو السجل. المواعيد تُحدد من جديد.</AppText>
      <TextField label="عنوان النسخة" value={title} onChangeText={setTitle} maxLength={200} />
      <DataState loading={courses.loading && !courses.data} error={courses.error} onRetry={courses.reload}>
        <SelectField label="المقرر الوجهة (مقرراتك السارية)" value={target || null} onChange={setTarget} placeholder="اختر"
          options={(courses.data ?? []).map((c) => ({ value: c.id, label: `${c.subjects?.name ?? ""} — ${c.sections?.name ?? ""} (${formatAcademicYear(c.academic_years?.name)})` }))} />
      </DataState>
      <When label="وقت الإتاحة الجديد" value={from} onChange={setFrom} />
      <When label="موعد التسليم الجديد" value={due} onChange={setDue} />
      {h.files.length ? (
        <View style={{ gap: 6 }}>
          <AppText variant="label" weight="bold">المرفقات المنسوخة</AppText>
          {h.files.map((f) => {
            const on = pick.includes(f.id);
            return (
              <Pressable key={f.id} accessibilityRole="checkbox" accessibilityState={{ checked: on }} onPress={() => setPick(on ? pick.filter((x) => x !== f.id) : [...pick, f.id])} style={st.pickRow}>
                <View style={[st.check, on && st.checkOn]}>{on ? <Check size={14} color="#FFFFFF" /> : null}</View>
                <AppText color="#0F2A25" numberOfLines={1} style={{ flex: 1, fontSize: 13.5, lineHeight: 20 }}>{f.name}</AppText>
              </Pressable>
            );
          })}
        </View>
      ) : null}
      <Button title={busy ? "جارٍ النسخ…" : "إنشاء مسودة من القالب"} loading={busy} disabled={busy || !target || !fromIso || !dueIso || !title.trim()}
        onPress={() => void (async () => {
          setBusy(true); setMsg(null);
          try {
            const r = await copyHomeworkTemplate({ id: h.id, course: target, title: title.trim(), from: fromIso!, due: dueIso!, files: pick });
            onCopied(r.id, r.failed ? `أُنشئت المسودة لكن تعذر نسخ ${r.failed} مرفق؛ أرفقها يدويًا` : "أُنشئت مسودة من القالب");
          } catch (e) { setMsg({ tone: "error", text: errorText(e) }); } finally { setBusy(false); }
        })()} />
      {msg ? <Notice tone={msg.tone}>{msg.text}</Notice> : null}
    </View>
  );
};

/* ---------- الطلاب المنضمون بعد النشر ---------- */
const JS: Record<string, string> = { pending: "بانتظار قرارك", added: "أُلحق", declined: "لم يُلحق" };
export const LateJoiners: React.FC<{ h: HwDetail; onChanged: () => void }> = ({ h, onChanged }) => {
  const q = useLoad(() => fetchLateJoiners(h.id), [h.id]);
  const [policy, setPolicy] = useState<string>(h.join_policy ?? "review");
  const [days, setDays] = useState<string>(String(h.join_days ?? 3));
  const [due, setDue] = useState<Record<string, { d: string; t: string } | null>>({});
  const [msg, setMsg] = useState<Msg>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const run = async (key: string, fn: () => Promise<unknown>, ok: string | null) => {
    setBusy(key); setMsg(null);
    try { await fn(); if (ok) setMsg({ tone: "success", text: ok }); q.reload(); onChanged(); } catch (e) { setMsg({ tone: "error", text: errorText(e) }); } finally { setBusy(null); }
  };
  return (
    <View style={st.box}>
      <AppText weight="extrabold" color="#0F2A25" style={{ fontSize: 14.5, lineHeight: 22 }}>الطلاب المنضمون بعد النشر</AppText>
      <Chips label="سياسة المنضمين" value={policy} onChange={setPolicy} items={[{ key: "review", label: "مراجعة المعلم قبل الإلحاق" }, { key: "auto", label: "إلحاق تلقائي بمهلة" }, { key: "none", label: "عدم الإلحاق" }]} />
      {policy === "auto" ? <TextField label="مهلة بالأيام من الانضمام (1–30)" value={days} onChangeText={(v) => setDays(v.replace(/\D/g, ""))} keyboardType="number-pad" ltr maxLength={2} /> : null}
      <Button title="حفظ السياسة" variant="secondary" loading={busy === "policy"} disabled={!!busy || (policy === "auto" && !(Number(days) >= 1 && Number(days) <= 30))}
        onPress={() => void run("policy", () => setJoinPolicy(h.id, policy, Number(days) || 3), "حُفظت السياسة")} />
      <AppText color="#6B7F79" style={{ fontSize: 12, lineHeight: 18 }}>لا يُحسب على المنضم تأخر عن موعد سبق انضمامه؛ يُطبق له موعد خاص موثق.</AppText>
      <DataState loading={q.loading && !q.data} error={q.error} onRetry={q.reload}>
        {!q.data?.length ? <AppText color="#6B7F79" style={{ fontSize: 12.5, lineHeight: 19 }}>لا يوجد منضمون جدد.</AppText> : (
          <View style={{ gap: 10 }}>
            {q.data.map((r) => {
              const iso = riyadhIso(due[r.student_id] ?? null);
              return (
                <View key={r.student_id} style={st.joiner}>
                  <AppText weight="bold" color="#0F2A25" style={{ fontSize: 14, lineHeight: 21 }}>{r.full_name}</AppText>
                  <AppText color="#6B7F79" style={{ fontSize: 12, lineHeight: 18 }}>{`انضم ${schoolTime(r.joined_at)} · ${JS[r.join_status] ?? r.join_status}${r.join_status === "added" && r.due ? ` · موعده ${schoolTime(r.due)}` : ""}`}</AppText>
                  {r.join_status === "pending" ? (
                    <>
                      <When label={`موعد ${r.full_name}`} value={due[r.student_id] ?? null} onChange={(v) => setDue({ ...due, [r.student_id]: v })} />
                      <View style={{ flexDirection: "row", gap: 8, flexWrap: "wrap" }}>
                        <Button title="إلحاق" loading={busy === `a${r.student_id}`} disabled={!!busy || !iso} onPress={() => void run(`a${r.student_id}`, () => decideLateJoiner(h.id, r.student_id, true, iso), "أُلحق الطالب وأُبلغ")} />
                        <Button title="عدم الإلحاق" variant="secondary" loading={busy === `d${r.student_id}`} disabled={!!busy} onPress={() => void run(`d${r.student_id}`, () => decideLateJoiner(h.id, r.student_id, false, null), null)} />
                      </View>
                    </>
                  ) : null}
                </View>
              );
            })}
          </View>
        )}
      </DataState>
      {msg ? <Notice tone={msg.tone}>{msg.text}</Notice> : null}
    </View>
  );
};

/* ---------- مرفقات الملاحظات (على الدرجة) ---------- */
export const FeedbackFiles: React.FC<{ grade: { id: string; published_at?: string | null }; editable: boolean }> = ({ grade, editable }) => {
  const q = useLoad(() => fetchFeedbackFiles(grade.id), [grade.id]);
  const [msg, setMsg] = useState<Msg>(null);
  if (!editable && !q.data?.length) return null;
  return (
    <View style={st.dashed}>
      <AppText weight="bold" color="#0F2A25" style={{ fontSize: 13, lineHeight: 19 }}>مرفقات الملاحظات</AppText>
      {editable ? <AppText color="#6B7F79" style={{ fontSize: 12, lineHeight: 18 }}>{grade.published_at ? "منشورة؛ أي تعديل يُسجل في سجل الواجب" : "لا تظهر للطالب أو الأسرة قبل نشر النتيجة"}</AppText> : null}
      <FileList files={q.data ?? []} onRemove={editable ? (f) => void (async () => { try { await removeFeedbackFile(f.id); setMsg({ tone: "success", text: "حُذف مرفق الملاحظات" }); q.reload(); } catch (e) { setMsg({ tone: "error", text: errorText(e) }); } })() : undefined} />
      {editable ? <Uploader label="إرفاق ملف ملاحظات" upload={(f) => uploadFeedbackFile(grade.id, f)} onDone={q.reload} onMsg={setMsg} /> : null}
      {msg ? <Notice tone={msg.tone}>{msg.text}</Notice> : null}
    </View>
  );
};

/* ---------- تقرير الواجبات (ExportBar): معاينة النطاق ومشاركة CSV ---------- */
export const ReportBar: React.FC<{ course: string | null; kinds: string[]; note?: string }> = ({ course, kinds, note }) => {
  const [kind, setKind] = useState(kinds[0]!);
  const [rows, setRows] = useState<Record<string, unknown>[] | null>(null);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<Msg>(null);
  const ex = useExport();
  const load = async () => {
    setBusy(true); setMsg(null);
    try { const r = await fetchHomeworkReport(course, kind); setRows(r); return r; } catch (e) { setMsg({ tone: "error", text: errorText(e) }); return null; } finally { setBusy(false); }
  };
  return (
    <Panel style={{ gap: 10 }}>
      <AppText weight="extrabold" color="#0F2A25" style={{ fontSize: 15, lineHeight: 22 }}>تصدير تقرير</AppText>
      {kinds.length > 1 ? <Chips label="نوع التقرير" value={kind} onChange={(k) => { setKind(k); setRows(null); }} items={kinds.map((k) => ({ key: k, label: REPORT_LABEL[k] ?? k }))} /> : <AppText color="#6B7F79" style={{ fontSize: 13, lineHeight: 19 }}>{REPORT_LABEL[kind]}</AppText>}
      <View style={{ flexDirection: "row", gap: 8, flexWrap: "wrap" }}>
        <Button title="معاينة النطاق" variant="secondary" loading={busy} disabled={busy} onPress={() => void load()} />
        <Button title="تصدير (Excel / PDF / CSV)" disabled={busy} onPress={() => void (async () => {
          const r = rows ?? (await load());
          if (r) { try { const cols = reportColumns(r); await ex.exportTable(`${REPORT_LABEL[kind] ?? kind} ${new Date().toISOString().slice(0, 10)}`, cols, r.map((x) => cols.map((c) => { const v = x[c]; return v == null ? "" : typeof v === "number" ? v : String(v); }))); } catch { setMsg({ tone: "error", text: "تعذر التصدير" }); } }
        })()} />
      </View>
      <AppText color="#6B7F79" style={{ fontSize: 12, lineHeight: 18 }}>{note ?? "النسبة = الدرجة ÷ الدرجة القصوى × 100؛ الواجبات دون درجة لا تدخل في النسب. لا يتضمن التقرير نصوص التسليمات أو روابط المرفقات."}</AppText>
      {rows ? <AppText color="#0F2A25" style={{ fontSize: 12.5, lineHeight: 19 }}>{`${rows.length} صف ضمن صلاحيتك${rows.length ? ` · الأعمدة: ${reportColumns(rows).join("، ")}` : ""}`}</AppText> : null}
      {ex.node}
      {msg ? <Notice tone={msg.tone}>{msg.text}</Notice> : null}
    </Panel>
  );
};

const st = StyleSheet.create({
  fileCard: { flexDirection: "row", alignItems: "center", gap: 10, backgroundColor: "#F4F8F6", borderRadius: 16, padding: 10 },
  fileIcon: { width: 40, height: 40, borderRadius: 12, backgroundColor: "#E3F2EC", alignItems: "center", justifyContent: "center" },
  fileX: { width: 30, height: 30, borderRadius: 15, alignItems: "center", justifyContent: "center", backgroundColor: "#FFFFFF" },
  note: { backgroundColor: "#F4F8F6", borderRadius: 12, padding: 10 },
  box: { gap: 10, borderRadius: 16, borderWidth: 1, borderColor: "#E2EBE7", padding: 12 },
  dashed: { gap: 8, borderRadius: 14, borderWidth: 1, borderStyle: "dashed", borderColor: "#C9D8D2", padding: 10 },
  joiner: { gap: 6, borderTopWidth: 1, borderTopColor: "#EDF3F0", paddingTop: 10 },
  pickRow: { flexDirection: "row", alignItems: "center", gap: 10, minHeight: 40 },
  check: { width: 22, height: 22, borderRadius: 7, borderWidth: 1.5, borderColor: "#B7C9C2", alignItems: "center", justifyContent: "center", backgroundColor: "#FFFFFF" },
  checkOn: { backgroundColor: "#0F5145", borderColor: "#0F5145" },
});

/** سجل الواجب (homework_events): آخر 30 حدثًا؛ يُخفى إن لم توجد أحداث، كما في المنصة. */
export const ActivityLog: React.FC<{ id: string; test?: boolean }> = ({ id, test = false }) => {
  const ev = useLoad(() => fetchHomeworkEvents(id), [id]);
  if (!ev.data?.length) return null;
  return (
    <Panel style={{ gap: 8 }}>
      <AppText weight="extrabold" color="#0F2A25" accessibilityRole="header" style={{ fontSize: 16, lineHeight: 24 }}>{test ? "سجل الاختبار" : "سجل الواجب"}</AppText>
      {ev.data.map((e) => <AppText key={e.id} color="#0F2A25" style={{ fontSize: 12.5, lineHeight: 20 }}>{`${schoolTime(e.created_at)} — ${hwEventText(e, test)}`}</AppText>)}
    </Panel>
  );
};
