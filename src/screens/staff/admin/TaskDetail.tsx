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
  PRIORITY, TASK_STATUS, fetchTask, isLead, taskAck, taskBlocked, taskComment, taskComplete, taskProgress, taskReview,
} from "../../../api/staff-admin";
import { AdminFilesPanel, Timeline } from "./kit";
import { T } from "../../../theme/teacher";

import { t as tr } from "../../../i18n";
import { fmtTs } from "./kit";
import { usePal, type Pal } from "../../../theme/wp12Pal";
/** تفاصيل التكليف (مطابق admin.tasks.$id): الاطلاع والتقدم والإنجاز والعائق للمسؤول، والمراجعة للمكلِّف، والتعليق والمرفقات والسجل. */
export const StaffTaskDetail: React.FC<{ id: string; onBack: () => void }> = ({ id, onBack }) => {
  const { T } = usePal(); const st = use_st();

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
  const nm = (u: string) => t?.names[u] ?? tr("wp12.adm.10");
  const assignee = !!t && t.assignee === me;
  const reviewer = !!t && canManageTask(cap.role, cap.perms) && (t.assigner === me || isLead(cap.role));
  const open = !!t && ["new", "in_progress", "returned"].includes(t.status);
  const withReason = async (prompt: string, fn: (reason: string) => Promise<unknown>, ok: string) => {
    const r = await ask.askText({ title: prompt, required: true });
    if (r) await run(() => fn(r), ok, refresh);
  };
  const sendComment = async (clarify: boolean) => {
    if (!body.trim()) return;
    const okSend = await run(() => taskComment(id, body.trim(), clarify, newKey()), clarify ? tr("wp12.adm.412") : tr("wp12.adm.413"), refresh);
    if (okSend) setBody("");
  };
  return (
    <SSubPage title={t?.title ?? tr("wp12.adm.414")} subtitle={t ? tr("wp12.adm.415", { p0: t.start_date ?? "—", p1: PRIORITY[t.priority] ?? t.priority }) : undefined} onBack={onBack} refreshing={q.loading} onRefresh={q.reload}>
      {node}
      {q.error ? <Notice tone="error">{tr("wp12.adm.416")}</Notice> : null}
      {!q.loading && !t && !q.error ? <Notice tone="info">{tr("wp12.adm.417")}</Notice> : null}
      {t ? (
        <>
          <View style={st.panel}>
            {t.description ? <AppText color={T.ink} style={{ fontSize: 13.5, lineHeight: 21 }}>{t.description}</AppText> : null}
            <Row k={tr("wp12.adm.418")} v={nm(t.assignee)} />
            <Row k={tr("wp12.adm.419")} v={nm(t.assigner)} />
            <Row k={tr("wp12.adm.420")} v={(t.participants ?? []).length ? (t.participants ?? []).map(nm).join(tr("wp12.adm.94")) : tr("wp12.adm.421")} />
            <Row k={tr("wp12.adm.422")} v={`${t.progress}%`} />
            <Row k={tr("wp12.adm.423")} v={t.acknowledged_at ? fmtTs(t.acknowledged_at) : tr("wp12.adm.424")} />
            {t.proof_required ? <Row k={tr("wp12.adm.425")} v={t.proof_required} /> : null}
            <Row k={tr("wp12.adm.426")} v={t.needs_confirmation ? tr("wp12.adm.427") : tr("wp12.adm.428")} />
            {t.blocked_reason ? <Notice tone="error">{tr("wp12.adm.429", { p0: t.blocked_reason })}</Notice> : null}
          </View>
          <View style={st.panel}>
            <AppText weight="extrabold" color={T.ink} style={{ fontSize: 14 }}>{tr("wp12.adm.20")}</AppText>
            {assignee && !t.acknowledged_at && open ? (
              <Button title={tr("wp12.adm.430")} disabled={busy} onPress={() => void run(() => taskAck(id), tr("wp12.adm.153"), refresh)} />
            ) : null}
            {assignee && open ? (
              <>
                <TextField label={tr("wp12.adm.431")} value={progress} onChangeText={setProgress} keyboardType="number-pad" ltr maxLength={2} placeholder={String(t.progress)} />
                <TextField label={tr("wp12.adm.432")} value={note} onChangeText={setNote} multiline />
                <Button title={tr("wp12.adm.433")} variant="secondary" disabled={busy}
                  onPress={() => void run(() => taskProgress(id, progress === "" ? t.progress : Math.min(99, Math.max(0, Number(progress) || 0)), note, t.rev), tr("wp12.adm.434"), refresh)} />
                <Button title={tr("wp12.adm.435")} disabled={busy} onPress={() => void run(() => taskComplete(id, note, t.rev), t.needs_confirmation ? tr("wp12.adm.436") : tr("wp12.adm.437"), refresh)} />
                <Button title={tr("wp12.adm.438")} variant="secondary" disabled={busy} onPress={() => void withReason(tr("wp12.adm.439"), (r) => taskBlocked(id, r), tr("wp12.adm.440"))} />
              </>
            ) : null}
            {reviewer && t.status === "awaiting_confirmation" ? (
              <Button title={tr("wp12.adm.426")} disabled={busy} onPress={() => void run(() => taskReview(id, "confirm", null, t.rev), tr("wp12.adm.441"), refresh)} />
            ) : null}
            {reviewer && ["awaiting_confirmation", "done"].includes(t.status) ? (
              <Button title={tr("wp12.adm.23")} variant="secondary" disabled={busy} onPress={() => void withReason(tr("wp12.adm.442"), (r) => taskReview(id, "return", r, t.rev), tr("wp12.adm.443"))} />
            ) : null}
            {reviewer && !["done", "cancelled"].includes(t.status) ? (
              <Button title={tr("wp12.adm.444")} variant="secondary" disabled={busy} onPress={() => void withReason(tr("wp12.adm.445"), (r) => taskReview(id, "cancel", r, t.rev), tr("wp12.adm.446"))} />
            ) : null}
            <View style={st.comment}>
              <TextField label={tr("wp12.adm.447")} value={body} onChangeText={setBody} multiline />
              <StaffActions>
                <Button title={tr("wp12.adm.372")} disabled={busy || !body.trim()} onPress={() => void sendComment(false)} />
                <Button title={tr("wp12.adm.448")} variant="secondary" disabled={busy || !body.trim()} onPress={() => void sendComment(true)} />
              </StaffActions>
            </View>
          </View>
          <AdminFilesPanel entity="task" id={id} userId={me} doneAt={["done", "awaiting_confirmation"].includes(t.status) ? t.done_at : null} canAdd={t.status !== "cancelled" && (assignee || reviewer)} />
          <SSection title={tr("wp12.adm.449")} />
          <Timeline entity="task" id={id} reloadKey={t.rev} />
        </>
      ) : null}
      {ask.node}
    </SSubPage>
  );
};

const Row: React.FC<{ k: string; v: string }> = ({ k, v }) => { const { T } = usePal(); const st = use_st(); return (
  <View style={st.row}>
    <AppText color={T.text2} style={st.k}>{k}</AppText>
    <AppText color={T.ink} style={st.v}>{v}</AppText>
  </View>
); };
export { Row as InfoRow };

const mk_st = ({ T, P }: Pal) => StyleSheet.create({
  panel: { backgroundColor: P.surface, borderRadius: 16, padding: 12, gap: 8, borderWidth: 1, borderColor: P.border },
  row: { flexDirection: "row", gap: 8 },
  k: { width: 120, fontSize: 12.5, lineHeight: 19 },
  v: { flex: 1, fontSize: 12.5, lineHeight: 19 },
  comment: { borderTopWidth: 1, borderTopColor: P.border, paddingTop: 8, gap: 8 },
});
const use_st = () => { const pal = usePal(); return React.useMemo(() => mk_st(pal), [pal]); };
