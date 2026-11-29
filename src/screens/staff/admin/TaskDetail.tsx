import React, { useState } from "react";
import { StyleSheet, View } from "react-native";
import { SSection, SSubPage } from "../../../components/student/SKit";
import { AppText, Notice, TextField } from "../../../components/ui";
import { StaffBtn as Button, StaffActions, useRunner, useStaffAsk } from "../../../components/staff/StaffKit";
import { useAuth } from "../../../hooks/useAuth";
import { useStaffCan } from "../../../hooks/useStaffCan";
import { useLoad } from "../../../hooks/useLoad";
import { newKey } from "../../../api/family";
import { canManageTask } from "../../../lib/staffCaps.admin";
import {
  PRIORITY, TASK_STATUS, fetchTask, fmtTs, isLead, taskAck, taskBlocked, taskComment, taskComplete, taskProgress, taskReview,
} from "../../../api/staff-admin";
import { AdminFilesPanel, Timeline } from "./kit";
import { T } from "../../../theme/teacher";

/** تفاصيل التكليف (مطابق admin.tasks.$id): الاطلاع والتقدم والإنجاز والعائق للمسؤول، والمراجعة للمكلِّف، والتعليق والمرفقات والسجل. */
export const StaffTaskDetail: React.FC<{ id: string; onBack: () => void }> = ({ id, onBack }) => {
  const { session } = useAuth();
  const cap = useStaffCan();
  const me = session?.user?.id ?? "";
  const q = useLoad(() => fetchTask(id), [id]);
  const ask = useStaffAsk();
  const { busy, run, node } = useRunner();
  const [progress, setProgress] = useState("");
  const [note, setNote] = useState("");
  const [body, setBody] = useState("");
  const t = q.data;
  const refresh = () => { q.reload(); setNote(""); };
  const nm = (u: string) => t?.names[u] ?? "مستخدم غير متاح";
  const assignee = !!t && t.assignee === me;
  const reviewer = !!t && canManageTask(cap.role, cap.perms) && (t.assigner === me || isLead(cap.role));
  const open = !!t && ["new", "in_progress", "returned"].includes(t.status);
  const withReason = async (prompt: string, fn: (reason: string) => Promise<unknown>, ok: string) => {
    const r = await ask.askText({ title: prompt, required: true });
    if (r) await run(() => fn(r), ok, refresh);
  };
  const sendComment = async (clarify: boolean) => {
    if (!body.trim()) return;
    const okSend = await run(() => taskComment(id, body.trim(), clarify, newKey()), clarify ? "أُرسل طلب التوضيح" : "أُرسل التعليق", refresh);
    if (okSend) setBody("");
  };
  return (
    <SSubPage title={t?.title ?? "التكليف"} subtitle={t ? `تاريخ بداية التكليف ${t.start_date ?? "—"} · أولوية ${PRIORITY[t.priority] ?? t.priority}` : undefined} onBack={onBack} refreshing={q.loading} onRefresh={q.reload}>
      {node}
      {q.error ? <Notice tone="error">تعذّر تحميل التكليف</Notice> : null}
      {!q.loading && !t && !q.error ? <Notice tone="info">التكليف غير موجود أو لا تملك صلاحية رؤيته</Notice> : null}
      {t ? (
        <>
          <View style={st.panel}>
            {t.description ? <AppText color={T.ink} style={{ fontSize: 13.5, lineHeight: 21 }}>{t.description}</AppText> : null}
            <Row k="المسؤول عن التنفيذ" v={nm(t.assignee)} />
            <Row k="أصدر التكليف" v={nm(t.assigner)} />
            <Row k="المشاركون" v={(t.participants ?? []).length ? (t.participants ?? []).map(nm).join("، ") : "لا يوجد مشاركون"} />
            <Row k="التقدم" v={`${t.progress}%`} />
            <Row k="الاطلاع" v={t.acknowledged_at ? fmtTs(t.acknowledged_at) : "لم يطّلع بعد"} />
            {t.proof_required ? <Row k="الإثبات المطلوب" v={t.proof_required} /> : null}
            <Row k="تأكيد الإنجاز" v={t.needs_confirmation ? "مطلوب من المكلِّف" : "غير مطلوب"} />
            {t.blocked_reason ? <Notice tone="error">{`عائق: ${t.blocked_reason}`}</Notice> : null}
          </View>
          <View style={st.panel}>
            <AppText weight="extrabold" color={T.ink} style={{ fontSize: 14 }}>الإجراءات</AppText>
            {assignee && !t.acknowledged_at && open ? (
              <Button title="اطلعت على التكليف" disabled={busy} onPress={() => void run(() => taskAck(id), "سُجّل اطلاعك", refresh)} />
            ) : null}
            {assignee && open ? (
              <>
                <TextField label="نسبة التقدم" value={progress} onChangeText={setProgress} keyboardType="number-pad" ltr maxLength={2} placeholder={String(t.progress)} />
                <TextField label="ملاحظة" value={note} onChangeText={setNote} multiline />
                <Button title="حفظ التقدم" variant="secondary" disabled={busy}
                  onPress={() => void run(() => taskProgress(id, progress === "" ? t.progress : Math.min(99, Math.max(0, Number(progress) || 0)), note, t.rev), "حُدّث التقدم", refresh)} />
                <Button title="تم الإنجاز" disabled={busy} onPress={() => void run(() => taskComplete(id, note, t.rev), t.needs_confirmation ? "أُرسل للتأكيد" : "سُجّل الإنجاز", refresh)} />
                <Button title="الإبلاغ عن عائق" variant="secondary" disabled={busy} onPress={() => void withReason("ما العائق؟", (r) => taskBlocked(id, r), "أُبلغ المكلِّف بالعائق")} />
              </>
            ) : null}
            {reviewer && t.status === "awaiting_confirmation" ? (
              <Button title="تأكيد الإنجاز" disabled={busy} onPress={() => void run(() => taskReview(id, "confirm", null, t.rev), "أُكّد الإنجاز", refresh)} />
            ) : null}
            {reviewer && ["awaiting_confirmation", "done"].includes(t.status) ? (
              <Button title="إعادة للاستكمال" variant="secondary" disabled={busy} onPress={() => void withReason("سبب الإعادة للاستكمال", (r) => taskReview(id, "return", r, t.rev), "أُعيد التكليف")} />
            ) : null}
            {reviewer && !["done", "cancelled"].includes(t.status) ? (
              <Button title="إلغاء التكليف" variant="secondary" disabled={busy} onPress={() => void withReason("سبب الإلغاء", (r) => taskReview(id, "cancel", r, t.rev), "أُلغي التكليف")} />
            ) : null}
            <View style={st.comment}>
              <TextField label="تعليق" value={body} onChangeText={setBody} multiline />
              <StaffActions>
                <Button title="إرسال" disabled={busy || !body.trim()} onPress={() => void sendComment(false)} />
                <Button title="طلب توضيح" variant="secondary" disabled={busy || !body.trim()} onPress={() => void sendComment(true)} />
              </StaffActions>
            </View>
          </View>
          <AdminFilesPanel entity="task" id={id} userId={me} doneAt={["done", "awaiting_confirmation"].includes(t.status) ? t.done_at : null} canAdd={t.status !== "cancelled" && (assignee || reviewer)} />
          <SSection title="سجل التكليف" />
          <Timeline entity="task" id={id} reloadKey={t.rev} />
        </>
      ) : null}
      {ask.node}
    </SSubPage>
  );
};

const Row: React.FC<{ k: string; v: string }> = ({ k, v }) => (
  <View style={st.row}>
    <AppText color={T.text2} style={st.k}>{k}</AppText>
    <AppText color={T.ink} style={st.v}>{v}</AppText>
  </View>
);
export { Row as InfoRow };

const st = StyleSheet.create({
  panel: { backgroundColor: "#FFFFFF", borderRadius: 16, padding: 12, gap: 8, borderWidth: 1, borderColor: "#E3EFE9" },
  row: { flexDirection: "row", gap: 8 },
  k: { width: 120, fontSize: 12.5, lineHeight: 19 },
  v: { flex: 1, fontSize: 12.5, lineHeight: 19 },
  comment: { borderTopWidth: 1, borderTopColor: "#E3EFE9", paddingTop: 8, gap: 8 },
});
