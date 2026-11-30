import React, { useEffect, useState } from "react";
import { StyleSheet, View } from "react-native";
import { SSection, SSubPage } from "../../../components/student/SKit";
import { AppText, Notice, TextField } from "../../../components/ui";
import { SelectField } from "../../../components/SelectField";
import { DateField } from "../../../components/DateField";
import { StaffBtn as Button, useRunner, useStaffAsk } from "../../../components/staff/StaffKit";
import { useAuth } from "../../../hooks/useAuth";
import { useStaffCan } from "../../../hooks/useStaffCan";
import { useLoad } from "../../../hooks/useLoad";
import { canManageRequest, canReassignRequest, canSubmitRequest } from "../../../lib/staffCaps.admin";
import {
  REQ_STATUS, STAFF_ROLES, fetchRequest, fetchStaffDirectory, handleRequest, reassignRequest, saveRequest, submitRequest,
  type RequestDetail,
} from "../../../api/staff-admin";
import { AdminFilesPanel, Timeline } from "./kit";
import { T } from "../../../theme/teacher";

import { t as tr } from "../../../i18n";
import { fmtTs } from "./kit";
import { usePal, type Pal } from "../../../theme/wp12Pal";
/** تفاصيل الطلب (مطابق admin.requests.$id): تعبئة المسودة وتقديمها لمقدم الطلب، والمعالجة للمسؤول، والتحويل للمدير، والمرفقات والسجل. */
export const StaffRequestDetail: React.FC<{ id: string; onBack: () => void }> = ({ id, onBack }) => {
  const { T } = usePal(); const st = use_st();

  const { session, active } = useAuth();
  const cap = useStaffCan();
  const me = session?.user?.id ?? "";
  const school = active?.schoolId ?? "";
  const q = useLoad(() => fetchRequest(id), [id]);
  const staff = useLoad(() => (canReassignRequest(cap.role) ? fetchStaffDirectory(school) : Promise.resolve([])), [school, cap.role]);
  const ask = useStaffAsk();
  const { busy, run, node } = useRunner();
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [to, setTo] = useState("");
  const r = q.data;
  useEffect(() => { if (r) setAnswers(r.answers ?? {}); }, [r?.id, r?.rev]); // eslint-disable-line react-hooks/exhaustive-deps
  const mine = !!r && r.submitted_by === me;
  const editable = !!r && canSubmitRequest(cap.role, cap.perms) && mine && ["draft", "returned"].includes(r.status);
  const handler = !!r && canManageRequest(cap.role, cap.perms) && r.handler_user === me && ["submitted", "in_progress"].includes(r.status);
  const refresh = () => q.reload();
  const saveDraft = async (): Promise<{ id: string; rev: number } | null> => {
    let out: { id: string; rev: number } | null = null;
    await run(async () => { out = await saveRequest(id, null, answers, r!.rev); }, tr("wp12.adm.1"), refresh);
    return out;
  };
  const submit = async () => {
    const saved = await saveDraft();
    if (saved) await run(() => submitRequest(id, saved.rev), tr("wp12.adm.2"), refresh);
  };
  const handle = async (action: "start" | "complete" | "return" | "reject") => {
    let note: string | null = null;
    if (action !== "start") {
      note = await ask.askText({ title: action === "complete" ? tr("wp12.adm.3") : tr("wp12.adm.4"), required: action !== "complete" });
      if (note === null) return;
    }
    await run(() => handleRequest(id, action, note, r!.rev), tr("wp12.adm.5"), refresh);
  };
  const reassign = async () => {
    if (!to) return;
    const reason = await ask.askText({ title: tr("wp12.adm.6"), required: true });
    if (reason) await run(() => reassignRequest(id, to, reason), tr("wp12.adm.7"), refresh);
  };
  const fields = (r?.fields ?? []) as RequestDetail["fields"];
  return (
    <SSubPage title={r?.form_name ?? tr("wp12.adm.8")}
      subtitle={r ? tr("wp12.adm.9", { p0: r.form_version, p1: r.names[r.submitted_by] ?? tr("wp12.adm.10"), p2: r.handler_user ? (r.names[r.handler_user] ?? tr("wp12.adm.10")) : tr("wp12.adm.11") }) : undefined}
      onBack={onBack} refreshing={q.loading} onRefresh={q.reload}>
      {node}
      {q.error ? <Notice tone="error">{tr("wp12.adm.12")}</Notice> : null}
      {!q.loading && !r && !q.error ? <Notice tone="info">{tr("wp12.adm.13")}</Notice> : null}
      {r ? (
        <>
          <Notice tone={r.status === "rejected" ? "error" : "info"}>{tr("wp12.adm.14", { p0: REQ_STATUS[r.status] ?? r.status })}</Notice>
          {r.handler_note ? <Notice tone="info">{tr("wp12.adm.15", { p0: r.handler_note })}</Notice> : null}
          <View style={st.panel}>
            {fields.filter((f) => f.type !== "file").map((f) => {
              const k = f.key;
              if (!k) return null;
              const v = answers[k] ?? "";
              const set = (x: string) => setAnswers({ ...answers, [k]: x });
              const label = `${f.label}${f.required ? " *" : ""}`;
              if (!editable) {
                return (
                  <View key={k} style={{ gap: 2 }}>
                    <AppText color={T.text2} style={{ fontSize: 11.5 }}>{f.label}</AppText>
                    <AppText color={T.ink} style={{ fontSize: 13.5, lineHeight: 20 }}>{v || "—"}</AppText>
                  </View>
                );
              }
              if (f.type === "longtext") return <TextField key={k} label={label} value={v} onChangeText={set} multiline />;
              if (f.type === "choice") return <SelectField key={k} label={label} value={v} onChange={set} placeholder={tr("wp12.adm.16")} options={[{ value: "", label: tr("wp12.adm.16") }, ...(f.options ?? []).map((o) => ({ value: o, label: o }))]} />;
              if (f.type === "date") return <DateField key={k} label={label} value={v} onChange={set} />;
              return <TextField key={k} label={label} value={v} onChangeText={set} keyboardType={f.type === "number" ? "number-pad" : "default"} ltr={f.type === "number"} />;
            })}
            {editable ? (
              <View style={st.btns}>
                <Button title={tr("wp12.adm.17")} variant="secondary" disabled={busy} onPress={() => void saveDraft()} />
                <Button title={tr("wp12.adm.18")} disabled={busy} onPress={() => void submit()} />
              </View>
            ) : null}
            <AppText color={T.text2} style={{ fontSize: 11.5 }}>{tr("wp12.adm.19", { p0: fmtTs(r.updated_at) })}</AppText>
          </View>
          <View style={st.panel}>
            <AppText weight="extrabold" color={T.ink} style={{ fontSize: 14 }}>{tr("wp12.adm.20")}</AppText>
            {handler && r.status === "submitted" ? <Button title={tr("wp12.adm.21")} disabled={busy} onPress={() => void handle("start")} /> : null}
            {handler ? (
              <>
                <Button title={tr("wp12.adm.22")} disabled={busy} onPress={() => void handle("complete")} />
                <Button title={tr("wp12.adm.23")} variant="secondary" disabled={busy} onPress={() => void handle("return")} />
                <Button title={tr("wp12.adm.24")} variant="secondary" disabled={busy} onPress={() => void handle("reject")} />
              </>
            ) : null}
            {canReassignRequest(cap.role) && ["submitted", "in_progress"].includes(r.status) ? (
              <View style={st.reassign}>
                <SelectField label={tr("wp12.adm.25")} value={to} onChange={setTo} placeholder={tr("wp12.adm.16")}
                  options={[{ value: "", label: tr("wp12.adm.16") }, ...(staff.data ?? []).map((s) => ({ value: s.user_id, label: `${s.full_name} — ${STAFF_ROLES[s.role] ?? s.role}` }))]} />
                <Button title={tr("wp12.adm.26")} variant="secondary" disabled={busy || !to} onPress={() => void reassign()} />
              </View>
            ) : null}
            {!handler && !editable && !canReassignRequest(cap.role) ? <AppText color={T.text2} style={{ fontSize: 13 }}>{tr("wp12.adm.27")}</AppText> : null}
          </View>
          <AdminFilesPanel entity="request" id={id} userId={me} canAdd={(editable || handler) && r.allow_files !== false} />
          <SSection title={tr("wp12.adm.28")} />
          <Timeline entity="request" id={id} reloadKey={r.rev} />
        </>
      ) : null}
      {ask.node}
    </SSubPage>
  );
};

const mk_st = ({ T, P }: Pal) => StyleSheet.create({
  panel: { backgroundColor: P.surface, borderRadius: 16, padding: 12, gap: 10, borderWidth: 1, borderColor: P.border },
  btns: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  reassign: { borderTopWidth: 1, borderTopColor: P.border, paddingTop: 8, gap: 8 },
});
const use_st = () => { const pal = usePal(); return React.useMemo(() => mk_st(pal), [pal]); };
