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
import { hwEventText, riyadhIso } from "../../lib/homeworkRules";
import { REPORT_LABEL, reportColumns, reportNote, toTable } from "../../lib/homeworkReport";
import { formatAcademicYear } from "../staff/academic/academicData";
import { When } from "../teacher/NewHomework";
import { AttachBar } from "./ChatMedia";
import { useTheme, type Theme } from "../../theme/ThemeProvider";
import { localeOf, useT } from "../../i18n";
import { t as tg } from "../../i18n/pure";
import { lazyRecord } from "../../i18n/lazy";

type Msg = { tone: "success" | "error" | "info"; text: string } | null;
const kb = (n?: number | null) => (n ? (n >= 1048576 ? `${(n / 1048576).toFixed(1)} ${tg("wpx.unit.mb")}` : `${Math.max(1, Math.ceil(n / 1024))} ${tg("wpx.unit.kb")}`) : "");

/** قائمة ملفات بنمط بطاقات الواجب، مع حذف اختياري. */
const dtFull = (v: string) => { try { return new Intl.DateTimeFormat(localeOf(undefined, true), { timeZone: "Asia/Riyadh", dateStyle: "medium", timeStyle: "short" }).format(new Date(v)); } catch { return v; } };

export const FileList: React.FC<{ files: HwFile[]; onRemove?: (f: HwFile) => void }> = ({ files, onRemove }) => {
  const tr = useT();
  const t = useTheme(); const st = use_st(t);
  return (
  <View style={{ gap: 8 }}>
    {files.map((f) => (
      <View key={f.id} style={st.fileCard}>
        <View style={st.fileIcon}><Paperclip size={20} color={t.s.primary} /></View>
        <View style={{ flex: 1 }}>
          <AppText weight="extrabold" color={t.x.title} numberOfLines={1} accessibilityRole="link" onPress={async () => { const u = await fileUrl(f); if (u) void Linking.openURL(u); }} style={{ fontSize: 14.5, lineHeight: 22 }}>{f.name}</AppText>
          {kb(f.size_bytes) ? <AppText color={t.x.subtitle} style={{ fontSize: 12.5, lineHeight: 18 }}>{kb(f.size_bytes)}</AppText> : null}
        </View>
        {onRemove ? <Pressable onPress={() => onRemove(f)} accessibilityRole="button" accessibilityLabel={tr("wpx.hwx.removeFile", { name: f.name })} hitSlop={8} style={st.fileX}><X size={16} color={t.x.subtitle} /></Pressable> : null}
      </View>
    ))}
  </View>
  );
};

/** رفع: ينشئ السجل بالدالة ثم يرفع، وعند الفشل يُحذف السجل. */
const Uploader: React.FC<{ label: string; upload: (f: { uri: string; name: string; mime: string; size: number }) => Promise<unknown>; onDone: () => void; onMsg: (m: Msg) => void }> = ({ label, upload, onDone, onMsg }) => {
  const tr = useT();
  const t = useTheme();
  const [busy, setBusy] = useState(false);
  return (
    <View style={{ gap: 6 }}>
      <AppText variant="label" weight="bold">{label}</AppText>
      <AttachBar box disabled={busy} onError={(e) => onMsg({ tone: "error", text: e })}
        onPick={(fs) => { void (async () => {
          setBusy(true); onMsg(null);
          try { for (const f of fs) await upload(f); onMsg({ tone: "success", text: tr("wpx.hwx.uploadDone") }); } catch (e) { onMsg({ tone: "error", text: errorText(e) }); }
          setBusy(false); onDone();
        })(); }} />
      {busy ? <AppText variant="micro" color={t.c.mutedForeground}>{tr("wpx.hwx.uploading")}</AppText> : null}
    </View>
  );
};

/* ---------- التعليمات والمرفقات (Details في الويب) ---------- */
export const HwDetails: React.FC<{ h: HwDetail; onDone: () => void }> = ({ h, onDone }) => {
  const tr = useT();
  const t = useTheme(); const st = use_st(t);
  const [msg, setMsg] = useState<Msg>(null);
  const crit = h.criteria ?? [];
  const canRemove = h.status === "draft";
  const canAdd = ["draft", "scheduled", "published"].includes(h.status);
  return (
    <Panel style={[panelBg(t), { gap: 10 }]}>
      <AppText weight="extrabold" color={t.x.title} accessibilityRole="header" style={{ fontSize: 16, lineHeight: 24 }}>{tr("wpx.hwx.instrTitle")}</AppText>
      {h.instructions ? <AppText color={t.x.title} style={{ fontSize: 14, lineHeight: 22 }}>{h.instructions}</AppText> : <AppText color={t.x.subtitle} style={{ fontSize: 13.5, lineHeight: 20 }}>{tr("wpx.hwx.noInstr")}</AppText>}
      {crit.length ? (
        <View>
          <AppText color={t.x.subtitle} style={{ fontSize: 12.5, lineHeight: 19 }}>{tr("wpx.hwx.criteria")}</AppText>
          {crit.map((c, i) => <AppText key={i} color={t.x.title} style={{ fontSize: 13.5, lineHeight: 21 }}>{`• ${c.label}: ${c.max}`}</AppText>)}
        </View>
      ) : null}
      {h.grading_notes ? <View style={st.note}><AppText color={t.x.title} style={{ fontSize: 13, lineHeight: 20 }}>{tr("wpx.hwx.gradingNotes", { notes: h.grading_notes })}</AppText></View> : null}
      {h.status === "cancelled" ? <AppText color={t.c.destructive} style={{ fontSize: 13, lineHeight: 20 }}>{tr("wpx.hwx.cancelled", { reason: h.cancel_reason ?? "" })}</AppText> : null}
      <FileList files={h.files} onRemove={canRemove ? (f) => void (async () => { try { await removeHomeworkFile(f.id); setMsg({ tone: "success", text: tr("wpx.hwx.fileDeleted") }); onDone(); } catch (e) { setMsg({ tone: "error", text: errorText(e) }); } })() : undefined} />
      {canAdd ? <Uploader label={tr("wpx.hwx.attachSheet")} upload={(f) => uploadHomeworkFile(h.id, f)} onDone={onDone} onMsg={setMsg} /> : null}
      {msg ? <Notice tone={msg.tone}>{msg.text}</Notice> : null}
    </Panel>
  );
};

/* ---------- نسخ كقالب ---------- */
export const CopyTemplate: React.FC<{ h: HwDetail; onCopied: (id: string, msg: string) => void }> = ({ h, onCopied }) => {
  const tr = useT();
  const t = useTheme(); const st = use_st(t);
  const courses = useLoad(() => fetchCopyCourses(h.school_id), [h.school_id]);
  const [target, setTarget] = useState("");
  const [title, setTitle] = useState(tr("wpx.hwx.copyOf", { title: h.title }));
  const [from, setFrom] = useState<{ d: string; t: string } | null>(null);
  const [due, setDue] = useState<{ d: string; t: string } | null>(null);
  const [pick, setPick] = useState<string[]>(h.files.map((f) => f.id));
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<Msg>(null);
  const fromIso = riyadhIso(from); const dueIso = riyadhIso(due);
  return (
    <View style={st.box}>
      <AppText color={t.x.subtitle} style={{ fontSize: 12.5, lineHeight: 19 }}>{tr("wpx.hwx.copyNote")}</AppText>
      <TextField label={tr("wpx.hwx.copyTitle")} value={title} onChangeText={setTitle} maxLength={200} />
      <DataState loading={courses.loading && !courses.data} error={courses.error} onRetry={courses.reload}>
        <SelectField label={tr("wpx.hwx.copyCourse")} value={target || null} onChange={setTarget} placeholder={tr("common.choose")}
          options={(courses.data ?? []).map((c) => ({ value: c.id, label: `${c.subjects?.name ?? ""} — ${c.sections?.name ?? ""} (${formatAcademicYear(c.academic_years?.name)})` }))} />
      </DataState>
      <When label={tr("wpx.hwx.copyFrom")} value={from} onChange={setFrom} />
      <When label={tr("wpx.hwx.copyDue")} value={due} onChange={setDue} />
      {h.files.length ? (
        <View style={{ gap: 6 }}>
          <AppText variant="label" weight="bold">{tr("wpx.hwx.copyFiles")}</AppText>
          {h.files.map((f) => {
            const on = pick.includes(f.id);
            return (
              <Pressable key={f.id} accessibilityRole="checkbox" accessibilityState={{ checked: on }} onPress={() => setPick(on ? pick.filter((x) => x !== f.id) : [...pick, f.id])} style={st.pickRow}>
                <View style={[st.check, on && st.checkOn]}>{on ? <Check size={14} color="#FFFFFF" /> : null}</View>
                <AppText color={t.x.title} numberOfLines={1} style={{ flex: 1, fontSize: 13.5, lineHeight: 20 }}>{f.name}</AppText>
              </Pressable>
            );
          })}
        </View>
      ) : null}
      <Button title={busy ? tr("wpx.hwx.copying") : tr("wpx.hwx.copyBtn")} loading={busy} disabled={busy || !target || !fromIso || !dueIso || !title.trim()}
        onPress={() => void (async () => {
          setBusy(true); setMsg(null);
          try {
            const r = await copyHomeworkTemplate({ id: h.id, course: target, title: title.trim(), from: fromIso!, due: dueIso!, files: pick });
            onCopied(r.id, r.failed ? tr("wpx.hwx.copyPartial", { n: r.failed }) : tr("wpx.hwx.copyDone"));
          } catch (e) { setMsg({ tone: "error", text: errorText(e) }); } finally { setBusy(false); }
        })()} />
      {msg ? <Notice tone={msg.tone}>{msg.text}</Notice> : null}
    </View>
  );
};

/* ---------- الطلاب المنضمون بعد النشر ---------- */
const JS = lazyRecord("wpx.joinStatus", ["pending", "added", "declined"] as const);
export const LateJoiners: React.FC<{ h: HwDetail; onChanged: () => void }> = ({ h, onChanged }) => {
  const tr = useT();
  const t = useTheme(); const st = use_st(t);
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
      <AppText weight="extrabold" color={t.x.title} style={{ fontSize: 14.5, lineHeight: 22 }}>{tr("wpx.hwx.joinersTitle")}</AppText>
      <Chips label={tr("wpx.hwx.joinPolicy")} value={policy} onChange={setPolicy} items={[{ key: "review", label: tr("wpx.hwx.policyReview") }, { key: "auto", label: tr("wpx.hwx.policyAuto") }, { key: "none", label: tr("wpx.hwx.policyNone") }]} />
      {policy === "auto" ? <TextField label={tr("wpx.hwx.joinDays")} value={days} onChangeText={(v) => setDays(v.replace(/\D/g, ""))} keyboardType="number-pad" ltr maxLength={2} /> : null}
      <Button title={tr("wpx.hwx.savePolicy")} variant="secondary" loading={busy === "policy"} disabled={!!busy || (policy === "auto" && !(Number(days) >= 1 && Number(days) <= 30))}
        onPress={() => void run("policy", () => setJoinPolicy(h.id, policy, Number(days) || 3), tr("wpx.hwx.policySaved"))} />
      <AppText color={t.x.subtitle} style={{ fontSize: 12, lineHeight: 18 }}>{tr("wpx.hwx.joinNote")}</AppText>
      <DataState loading={q.loading && !q.data} error={q.error} onRetry={q.reload}>
        {!q.data?.length ? <AppText color={t.x.subtitle} style={{ fontSize: 12.5, lineHeight: 19 }}>{tr("wpx.hwx.noJoiners")}</AppText> : (
          <View style={{ gap: 10 }}>
            {q.data.map((r) => {
              const iso = riyadhIso(due[r.student_id] ?? null);
              return (
                <View key={r.student_id} style={st.joiner}>
                  <AppText weight="bold" color={t.x.title} style={{ fontSize: 14, lineHeight: 21 }}>{r.full_name}</AppText>
                  <AppText color={t.x.subtitle} style={{ fontSize: 12, lineHeight: 18 }}>{`${tr("wpx.hwx.joinedAt", { time: dtFull(r.joined_at), status: JS[r.join_status] ?? r.join_status })}${r.join_status === "added" && r.due ? ` · ${tr("wpx.hwx.joinDue", { time: dtFull(r.due) })}` : ""}`}</AppText>
                  {r.join_status === "pending" ? (
                    <>
                      <When label={tr("wpx.hwx.dueFor", { name: r.full_name })} value={due[r.student_id] ?? null} onChange={(v) => setDue({ ...due, [r.student_id]: v })} />
                      <View style={{ flexDirection: "row", gap: 8, flexWrap: "wrap" }}>
                        <Button title={tr("wpx.hwx.addBtn")} loading={busy === `a${r.student_id}`} disabled={!!busy || !iso} onPress={() => void run(`a${r.student_id}`, () => decideLateJoiner(h.id, r.student_id, true, iso), tr("wpx.hwx.addedOk"))} />
                        <Button title={tr("wpx.hwx.declineBtn")} variant="secondary" loading={busy === `d${r.student_id}`} disabled={!!busy} onPress={() => void run(`d${r.student_id}`, () => decideLateJoiner(h.id, r.student_id, false, null), null)} />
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
  const tr = useT();
  const t = useTheme(); const st = use_st(t);
  const q = useLoad(() => fetchFeedbackFiles(grade.id), [grade.id]);
  const [msg, setMsg] = useState<Msg>(null);
  if (!editable && !q.data?.length) return null;
  return (
    <View style={st.dashed}>
      <AppText weight="bold" color={t.x.title} style={{ fontSize: 13, lineHeight: 19 }}>{tr("wpx.hwx.fbTitle")}</AppText>
      {editable ? <AppText color={t.x.subtitle} style={{ fontSize: 12, lineHeight: 18 }}>{grade.published_at ? tr("wpx.hwx.fbPublished") : tr("wpx.hwx.fbHidden")}</AppText> : null}
      <FileList files={q.data ?? []} onRemove={editable ? (f) => void (async () => { try { await removeFeedbackFile(f.id); setMsg({ tone: "success", text: tr("wpx.hwx.fbDeleted") }); q.reload(); } catch (e) { setMsg({ tone: "error", text: errorText(e) }); } })() : undefined} />
      {editable ? <Uploader label={tr("wpx.hwx.fbAttach")} upload={(f) => uploadFeedbackFile(grade.id, f)} onDone={q.reload} onMsg={setMsg} /> : null}
      {msg ? <Notice tone={msg.tone}>{msg.text}</Notice> : null}
    </View>
  );
};

/* ---------- تقرير الواجبات (ExportBar): معاينة النطاق ومشاركة CSV ---------- */
export const ReportBar: React.FC<{ course: string | null; kinds: string[]; note?: string }> = ({ course, kinds, note }) => {
  const tr = useT();
  const t = useTheme();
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
    <Panel style={[panelBg(t), { gap: 10 }]}>
      <AppText weight="extrabold" color={t.x.title} style={{ fontSize: 15, lineHeight: 22 }}>{tr("wpx.hwx.reportTitle")}</AppText>
      {kinds.length > 1 ? <Chips label={tr("wpx.hwx.reportKind")} value={kind} onChange={(k) => { setKind(k); setRows(null); }} items={kinds.map((k) => ({ key: k, label: REPORT_LABEL[k] ?? k }))} /> : <AppText color={t.x.subtitle} style={{ fontSize: 13, lineHeight: 19 }}>{REPORT_LABEL[kind]}</AppText>}
      <View style={{ flexDirection: "row", gap: 8, flexWrap: "wrap" }}>
        <Button title={tr("wpx.hwx.reportPreview")} variant="secondary" loading={busy} disabled={busy} onPress={() => void load()} />
        <Button title={tr("wpx.hwx.reportExport")} disabled={busy} onPress={() => void (async () => {
          const r = rows ?? (await load());
          if (r) { try { const tb = toTable(r); await ex.exportTable(`${REPORT_LABEL[kind] ?? kind} ${new Date().toISOString().slice(0, 10)}`, tb.headers, tb.body, [REPORT_LABEL[kind] ?? kind, reportNote(kind)]); } catch { setMsg({ tone: "error", text: tr("wpx.hwx.reportFailed") }); } }
        })()} />
      </View>
      <AppText color={t.x.subtitle} style={{ fontSize: 12, lineHeight: 18 }}>{note ?? tr("wpx.hwx.reportNote")}</AppText>
      {rows ? <AppText color={t.x.title} style={{ fontSize: 12.5, lineHeight: 19 }}>{rows.length ? tr("wpx.hwx.reportRowsCols", { n: rows.length, cols: reportColumns(rows).join(tg("wpx.listSep")) }) : tr("wpx.hwx.reportRows", { n: rows.length })}</AppText> : null}
      {ex.node}
      {msg ? <Notice tone={msg.tone}>{msg.text}</Notice> : null}
    </Panel>
  );
};

/** Panel من StudentKit يبقى أبيض في الداكن؛ نغطيه بلون السطح هنا (الفاتح يبقى مطابقًا). */
const panelBg = (t: { isDark: boolean; s: { surface: string; border: string } }) => (t.isDark ? { backgroundColor: t.s.surface, borderColor: t.s.border } : null);

const mk_st = (t: Theme) => StyleSheet.create({
  fileCard: { flexDirection: "row", alignItems: "center", gap: 10, backgroundColor: t.isDark ? t.s.well : "#F4F8F6", borderRadius: 16, padding: 10 },
  fileIcon: { width: 40, height: 40, borderRadius: 12, backgroundColor: t.isDark ? t.s.mint : "#E3F2EC", alignItems: "center", justifyContent: "center" },
  fileX: { width: 30, height: 30, borderRadius: 15, alignItems: "center", justifyContent: "center", backgroundColor: t.s.surface },
  note: { backgroundColor: t.isDark ? t.s.well : "#F4F8F6", borderRadius: 12, padding: 10 },
  box: { gap: 10, borderRadius: 16, borderWidth: 1, borderColor: t.isDark ? t.s.border : "#E2EBE7", padding: 12 },
  dashed: { gap: 8, borderRadius: 14, borderWidth: 1, borderStyle: "dashed", borderColor: t.isDark ? t.s.border : "#C9D8D2", padding: 10 },
  joiner: { gap: 6, borderTopWidth: 1, borderTopColor: t.s.hairline, paddingTop: 10 },
  pickRow: { flexDirection: "row", alignItems: "center", gap: 10, minHeight: 40 },
  check: { width: 22, height: 22, borderRadius: 7, borderWidth: 1.5, borderColor: t.isDark ? t.s.border : "#B7C9C2", alignItems: "center", justifyContent: "center", backgroundColor: t.s.surface },
  checkOn: { backgroundColor: t.s.primary, borderColor: t.s.primary },
});
const use_st = (t: Theme) => React.useMemo(() => mk_st(t), [t]);

/** سجل الواجب (homework_events): آخر 30 حدثًا؛ يُخفى إن لم توجد أحداث، كما في المنصة. */
export const ActivityLog: React.FC<{ id: string; test?: boolean }> = ({ id, test = false }) => {
  const tr = useT();
  const t = useTheme();
  const ev = useLoad(() => fetchHomeworkEvents(id), [id]);
  if (!ev.data?.length) return null;
  return (
    <Panel style={[panelBg(t), { gap: 8 }]}>
      <AppText weight="extrabold" color={t.x.title} accessibilityRole="header" style={{ fontSize: 16, lineHeight: 24 }}>{test ? tr("wpx.hwx.logTest") : tr("wpx.hwx.logHw")}</AppText>
      {ev.data.map((e) => <AppText key={e.id} color={t.x.title} style={{ fontSize: 12.5, lineHeight: 20 }}>{`${dtFull(e.created_at)} — ${hwEventText(e, test)}`}</AppText>)}
    </Panel>
  );
};
