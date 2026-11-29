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
  REQ_STATUS, STAFF_ROLES, fetchRequest, fetchStaffDirectory, fmtTs, handleRequest, reassignRequest, saveRequest, submitRequest,
  type RequestDetail,
} from "../../../api/staff-admin";
import { AdminFilesPanel, Timeline } from "./kit";
import { T } from "../../../theme/teacher";

/** تفاصيل الطلب (مطابق admin.requests.$id): تعبئة المسودة وتقديمها لمقدم الطلب، والمعالجة للمسؤول، والتحويل للمدير، والمرفقات والسجل. */
export const StaffRequestDetail: React.FC<{ id: string; onBack: () => void }> = ({ id, onBack }) => {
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
    await run(async () => { out = await saveRequest(id, null, answers, r!.rev); }, "حُفظت المسودة", refresh);
    return out;
  };
  const submit = async () => {
    const saved = await saveDraft();
    if (saved) await run(() => submitRequest(id, saved.rev), "قُدّم الطلب وأُشعر المسؤول", refresh);
  };
  const handle = async (action: "start" | "complete" | "return" | "reject") => {
    let note: string | null = null;
    if (action !== "start") {
      note = await ask.askText({ title: action === "complete" ? "ملاحظة للمقدم (اختياري)" : "اكتب السبب", required: action !== "complete" });
      if (note === null) return;
    }
    await run(() => handleRequest(id, action, note, r!.rev), "حُدّث الطلب وأُشعر المقدم", refresh);
  };
  const reassign = async () => {
    if (!to) return;
    const reason = await ask.askText({ title: "سبب التحويل", required: true });
    if (reason) await run(() => reassignRequest(id, to, reason), "حُوّل الطلب", refresh);
  };
  const fields = (r?.fields ?? []) as RequestDetail["fields"];
  return (
    <SSubPage title={r?.form_name ?? "الطلب"}
      subtitle={r ? `إصدار ${r.form_version} · مقدم الطلب ${r.names[r.submitted_by] ?? "مستخدم غير متاح"} · المسؤول ${r.handler_user ? (r.names[r.handler_user] ?? "مستخدم غير متاح") : "غير محدد"}` : undefined}
      onBack={onBack} refreshing={q.loading} onRefresh={q.reload}>
      {node}
      {q.error ? <Notice tone="error">تعذّر تحميل الطلب</Notice> : null}
      {!q.loading && !r && !q.error ? <Notice tone="info">الطلب غير موجود أو لا تملك صلاحية رؤيته</Notice> : null}
      {r ? (
        <>
          <Notice tone={r.status === "rejected" ? "error" : "info"}>{`الحالة: ${REQ_STATUS[r.status] ?? r.status}`}</Notice>
          {r.handler_note ? <Notice tone="info">{`ملاحظة المسؤول: ${r.handler_note}`}</Notice> : null}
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
              if (f.type === "choice") return <SelectField key={k} label={label} value={v} onChange={set} placeholder="اختر" options={[{ value: "", label: "اختر" }, ...(f.options ?? []).map((o) => ({ value: o, label: o }))]} />;
              if (f.type === "date") return <DateField key={k} label={label} value={v} onChange={set} />;
              return <TextField key={k} label={label} value={v} onChangeText={set} keyboardType={f.type === "number" ? "number-pad" : "default"} ltr={f.type === "number"} />;
            })}
            {editable ? (
              <View style={st.btns}>
                <Button title="حفظ مسودة" variant="secondary" disabled={busy} onPress={() => void saveDraft()} />
                <Button title="تقديم الطلب" disabled={busy} onPress={() => void submit()} />
              </View>
            ) : null}
            <AppText color={T.text2} style={{ fontSize: 11.5 }}>{`آخر تحديث ${fmtTs(r.updated_at)}`}</AppText>
          </View>
          <View style={st.panel}>
            <AppText weight="extrabold" color={T.ink} style={{ fontSize: 14 }}>الإجراءات</AppText>
            {handler && r.status === "submitted" ? <Button title="بدء المعالجة" disabled={busy} onPress={() => void handle("start")} /> : null}
            {handler ? (
              <>
                <Button title="إكمال" disabled={busy} onPress={() => void handle("complete")} />
                <Button title="إعادة للاستكمال" variant="secondary" disabled={busy} onPress={() => void handle("return")} />
                <Button title="رفض" variant="secondary" disabled={busy} onPress={() => void handle("reject")} />
              </>
            ) : null}
            {canReassignRequest(cap.role) && ["submitted", "in_progress"].includes(r.status) ? (
              <View style={st.reassign}>
                <SelectField label="تحويل لموظف آخر" value={to} onChange={setTo} placeholder="اختر"
                  options={[{ value: "", label: "اختر" }, ...(staff.data ?? []).map((s) => ({ value: s.user_id, label: `${s.full_name} — ${STAFF_ROLES[s.role] ?? s.role}` }))]} />
                <Button title="تحويل" variant="secondary" disabled={busy || !to} onPress={() => void reassign()} />
              </View>
            ) : null}
            {!handler && !editable && !canReassignRequest(cap.role) ? <AppText color={T.text2} style={{ fontSize: 13 }}>لا توجد إجراءات متاحة لك الآن.</AppText> : null}
          </View>
          <AdminFilesPanel entity="request" id={id} userId={me} canAdd={(editable || handler) && r.allow_files !== false} />
          <SSection title="سجل الطلب" />
          <Timeline entity="request" id={id} reloadKey={r.rev} />
        </>
      ) : null}
      {ask.node}
    </SSubPage>
  );
};

const st = StyleSheet.create({
  panel: { backgroundColor: "#FFFFFF", borderRadius: 16, padding: 12, gap: 10, borderWidth: 1, borderColor: "#E3EFE9" },
  btns: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  reassign: { borderTopWidth: 1, borderTopColor: "#E3EFE9", paddingTop: 8, gap: 8 },
});
