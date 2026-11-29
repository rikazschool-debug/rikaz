// Ops (ws/14): maintenance request detail — native mirror of web RequestDetail (maintenance/requests.tsx).
import React, { useState } from "react";
import { Linking, StyleSheet, View } from "react-native";
import * as DocumentPicker from "expo-document-picker";
import { AlertTriangle, Paperclip } from "../../../lib/icons";
import { AppText, Notice, TextField } from "../../../components/ui";
import { StaffBtn as Button, StaffActions, useRunner, useStaffAsk } from "../../../components/staff/StaffKit";
import { DateField } from "../../../components/DateField";
import { TimeField } from "../../../components/TimeField";
import { useChoose } from "../../../components/ChoiceSheet";
import { useLoad } from "../../../hooks/useLoad";
import { mtAction, mtCandidates, mtFileCreate, mtFileRemove, mtGet, opsFileUrl, uploadOpsFile, type Row } from "../../../api/staff-ops";
import { T } from "../../../theme/teacher";
import { FactGrid, OpCheck, OpEmpty, OpPanel, dd, dt, ltr } from "./shared";
import { MtStatusPill } from "./mt-list";
import { MtNeedPanel } from "./mt-need";
import { BUS_STATUS, EVENT, KIND_LABEL, PRIORITY } from "./mt-shared";
import type { MtKind } from "../../../api/staff-ops";

export function MtRequestDetail({ id, onChanged }: { id: string; onChanged: () => void }) {
  const q = useLoad(() => mtGet(id), [id]);
  const r = q.data;
  const cands = useLoad(() => (r?.can?.assign ? mtCandidates(id) : Promise.resolve([] as Row[])), [id, r?.can?.assign]);
  const [txt, setTxt] = useState("");
  const [internal, setInternal] = useState(false);
  const [pr, setPr] = useState<{ progress: string; waiting: boolean; est: string }>({ progress: "", waiting: false, est: "" });
  const [visitD, setVisitD] = useState("");
  const [visitT, setVisitT] = useState("");
  const [due, setDue] = useState("");
  const [assignee, setAssignee] = useState("");
  const [choose, chooseNode] = useChoose();
  const ask = useStaffAsk();
  const { busy, run, node } = useRunner();

  if (q.error) return <Notice tone="error">تعذّر تحميل الطلب</Notice>;
  if (q.loading || !r) return <AppText variant="micro" color={T.text2} style={{ padding: 20 }}>جارٍ التحميل…</AppText>;
  const c = r.can ?? {};
  const inv = () => { q.reload(); onChanged(); };
  const act = (action: string, data: Record<string, unknown>, ok: string, after?: () => void) =>
    run(async () => { await mtAction(id, r.rev, action, data); }, ok, () => { setTxt(""); after?.(); inv(); });
  const withReason = async (action: string, msg: string, ok: string, extra: Record<string, unknown> = {}) => {
    const reason = await ask.askText({ title: msg, required: true });
    if (reason) await act(action, { ...extra, reason }, ok);
  };
  const files = ((r.files as Row[]) ?? []).map((f) => ({ ...f, storage_path: f.path, size_bytes: f.size }));

  const openFile = async (f: Row) => {
    const url = await opsFileUrl(f.storage_path, f.name);
    if (url) await Linking.openURL(url);
  };
  const attach = async () => {
    const picked = await DocumentPicker.getDocumentAsync({ multiple: false, copyToCacheDirectory: true });
    if (picked.canceled) return;
    const a = picked.assets[0]!;
    await run(async () => {
      const res = await uploadOpsFile(
        { uri: a.uri, name: a.name, mime: a.mimeType || "application/octet-stream", size: a.size ?? 0 },
        () => mtFileCreate(id, { name: a.name, mime: a.mimeType || "application/octet-stream", size: a.size ?? 0 }),
        (fid) => mtFileRemove(fid),
      );
      if (res !== "ok") throw new Error("فشل رفع الملف؛ أعد المحاولة");
    }, "اكتمل رفع الملف", inv);
  };

  const place: string = r.kind === "bus"
    ? `${r.bus?.code ?? ""}${r.bus?.plate ? ` — ${r.bus.plate}` : ""} (${BUS_STATUS[r.bus?.op_status] ?? "—"})`
    : [r.building && `مبنى ${r.building}`, r.floor && `طابق ${r.floor}`, r.place_type, r.place].filter(Boolean).join(" · ");

  const visitIso = () => {
    if (!visitD) return null;
    const t = visitT || "08:00";
    return new Date(`${visitD}T${t}:00+03:00`).toISOString();
  };

  return (
    <View style={{ gap: 12 }}>
      {node}
      <View style={st.headCard}>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
          <AppText weight="bold" color={T.text2} style={{ fontSize: 12 }}>{ltr(r.ref)}</AppText>
          <MtStatusPill s={r.status} />
        </View>
        <AppText weight="extrabold" color={T.ink} style={{ fontSize: 17, lineHeight: 24 }}>{r.title}</AppText>
        <FactGrid facts={[
          ["النوع", KIND_LABEL[r.kind as MtKind]],
          ["الفرع", r.school],
          ["التصنيف", `${r.category}${r.subcategory ? ` ← ${r.subcategory}` : ""}`],
          ["الأولوية", PRIORITY[r.priority]],
          [r.kind === "bus" ? "الباص" : "المكان", place],
          ["مقدم الطلب", r.requester],
          ["المسؤول", r.assignee ?? "غير مسند"],
          ["موعد الزيارة", r.visit_at ? dt(r.visit_at) : "—"],
          ["الإنجاز المتوقع", dd(r.expected_done)],
          ["التقدم", `${r.progress ?? 0}%`],
          ["التكلفة التقديرية", r.est_cost != null ? `${r.est_cost} ر.س` : "—"],
          ["التكلفة المعتمدة", r.actual_cost != null ? `${r.actual_cost} ر.س` : "—"],
        ]} />
        {r.overdue ? <AppText weight="semibold" color={T.danger} style={{ fontSize: 13 }}>تجاوز تاريخ الإنجاز المتوقع.</AppText> : null}
        {r.priority === "urgent" && r.status !== "closed" ? (
          <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
            <AlertTriangle size={15} color={T.danger} />
            <AppText color={T.danger} style={{ fontSize: 12.5 }}>طلب عاجل — لا يغني عن إجراءات الطوارئ المباشرة.</AppText>
          </View>
        ) : null}
        {r.reopen_pending ? <View style={st.warn}><AppText color={T.amberText} style={{ fontSize: 12.5 }}>طلب إعادة فتح من {r.reopen_pending.name} بانتظار قرار المتابعة: {r.reopen_pending.reason}</AppText></View> : null}
        {r.reopen_cycle > 0 ? <AppText variant="micro" color={T.text2}>دورة المعالجة رقم {r.reopen_cycle + 1} — الإنجاز والإغلاق السابقان محفوظان في السجل.</AppText> : null}
        {r.status === "cancelled" && r.cancel_reason ? <AppText style={{ fontSize: 12.5 }}>سبب الإلغاء: {r.cancel_reason}</AppText> : null}
        <StaffActions>
          {c.claim ? <Button title="استلام الطلب" disabled={busy} onPress={() => void act("claim", {}, "استلمت الطلب")} /> : null}
          {c.accept ? <Button title="استلام" disabled={busy} onPress={() => void act("accept", {}, "استلمت الطلب")} /> : null}
          {c.decline ? <Button title="اعتذار" variant="secondary" disabled={busy} onPress={() => void withReason("decline", "سبب الاعتذار عن الإسناد", "أُعيد الطلب للمتابعة")} /> : null}
          {c.clarify ? <Button title="طلب توضيح" variant="secondary" disabled={busy} onPress={() => void withReason("clarify", "ما المطلوب توضيحه من مقدم الطلب؟", "أُرسل طلب التوضيح")} /> : null}
          {c.reopen ? <Button title="طلب إعادة فتح" variant="secondary" disabled={busy} onPress={() => void withReason("reopen", "سبب طلب إعادة الفتح", "أُرسل طلب إعادة الفتح للمتابعة")} /> : null}
          {c.reopen_decide ? <Button title="قبول إعادة الفتح" disabled={busy} onPress={() => void withReason("reopen_decide", "سبب قبول إعادة الفتح", "أُعيد فتح الطلب", { approve: true })} /> : null}
          {c.reopen_decide ? <Button title="رفض إعادة الفتح" variant="secondary" disabled={busy} onPress={() => void withReason("reopen_decide", "سبب رفض إعادة الفتح", "رُفض طلب إعادة الفتح", { approve: false })} /> : null}
          {c.cancel ? <Button title="إلغاء الطلب" variant="ghost" disabled={busy} onPress={() => void withReason("cancel", "سبب الإلغاء (يظهر لمقدم الطلب)", "أُلغي الطلب")} /> : null}
        </StaffActions>
      </View>

      <OpPanel title="وصف العطل">
        <AppText style={{ fontSize: 13.5, lineHeight: 21 }}>{r.description}</AppText>
        {r.other_text ? <AppText style={{ fontSize: 13 }}>نوع العطل: {r.other_text}</AppText> : null}
        {r.impact ? <AppText color={T.text2} style={{ fontSize: 13 }}>التأثير: {r.impact}</AppText> : null}
        {r.asset ? <AppText color={T.text2} style={{ fontSize: 13 }}>الجهاز: {r.asset}</AppText> : null}
        {r.odometer != null ? <AppText color={T.text2} style={{ fontSize: 13 }}>قراءة العداد: {ltr(r.odometer)}</AppText> : null}
        {r.bus_location ? <AppText color={T.text2} style={{ fontSize: 13 }}>مكان الباص: {r.bus_location}</AppText> : null}
        {r.visit_window ? <AppText color={T.text2} style={{ fontSize: 13 }}>{r.kind === "bus" ? "إتاحة الباص" : "أوقات الزيارة"}: {r.visit_window}</AppText> : null}
        {r.contact ? <AppText color={T.text2} style={{ fontSize: 13 }}>التواصل: {r.contact}</AppText> : null}
        {r.completion_note ? (
          <View style={{ backgroundColor: T.well, borderRadius: 12, padding: 12, gap: 4 }}>
            <AppText weight="semibold" color={T.ink} style={{ fontSize: 13 }}>الأعمال المنفذة ({r.completed_by})</AppText>
            <AppText style={{ fontSize: 13, lineHeight: 20 }}>{r.completion_note}</AppText>
          </View>
        ) : null}
      </OpPanel>

      {c.decide ? (
        <OpPanel title="اعتماد الإنجاز">
          <AppText color={T.text2} style={{ fontSize: 12.5 }}>راجع الأعمال والإثباتات. الإعادة للاستكمال تحتاج ملاحظات.</AppText>
          <TextField label="التكلفة الفعلية المعتمدة (اختياري)" value={pr.est} onChangeText={(v) => setPr({ ...pr, est: v })} keyboardType="numeric" />
          <StaffActions>
            <Button title="تأكيد: تمت الصيانة" disabled={busy} onPress={() => void act("approve", { actual_cost: pr.est || null }, "اعتُمد الإنجاز وأُغلق الطلب")} />
            <Button title="إعادة بملاحظات" variant="secondary" disabled={busy} onPress={() => void withReason("return", "ملاحظات الإعادة للاستكمال", "أُعيد للاستكمال")} />
          </StaffActions>
        </OpPanel>
      ) : null}

      {c.work ? (
        <OpPanel title="التنفيذ">
          <DateField label="موعد الزيارة" value={visitD} onChange={setVisitD} />
          <TimeField showLabel label="وقت الزيارة" value={visitT} onChange={setVisitT} optional />
          <DateField label="الإنجاز المتوقع" value={due} onChange={setDue} />
          <Button title={r.visit_at ? "إعادة الجدولة" : "تحديد الموعد"} variant="secondary" disabled={!visitD || busy} onPress={async () => {
            const reason = r.visit_at ? await ask.askText({ title: "سبب إعادة الجدولة (يُحفظ الموعد السابق)", required: true }) : null;
            if (r.visit_at && !reason) return;
            await act("schedule", { visit_at: visitIso(), expected_done: due || null, reason }, r.visit_at ? "أُعيدت الجدولة" : "حُدد الموعد");
          }} />
          <View style={{ flexDirection: "row", gap: 8 }}>
            <View style={{ flex: 1 }}><TextField label="نسبة التقدم %" value={pr.progress} onChangeText={(v) => setPr({ ...pr, progress: v })} keyboardType="numeric" /></View>
            <View style={{ flex: 1 }}><TextField label="التكلفة التقديرية" value={pr.est} onChangeText={(v) => setPr({ ...pr, est: v })} keyboardType="numeric" /></View>
          </View>
          <OpCheck label="بانتظار قطع أو جهة خارجية" checked={pr.waiting} onChange={(v) => setPr({ ...pr, waiting: v })} />
          {r.kind === "bus" ? (
            r.bus_received_at ? <AppText color={T.primary} style={{ fontSize: 13 }}>استُلم الباص: {dt(r.bus_received_at)}</AppText>
            : c.receive_bus ? (
              <View style={{ gap: 4 }}>
                <Button title="استلام الباص" variant="secondary" disabled={busy} onPress={() => void act("receive_bus", { body: txt || null }, "سُجل استلام الباص")} />
                <AppText variant="micro" color={T.text2}>الخطوة الأولى: استلام الباص، ثم الصيانة مع الملاحظات، ثم تسليمه للمدرسة.</AppText>
              </View>
            ) : null
          ) : null}
          <TextField label="الأعمال المنفذة أو العوائق" value={txt} onChangeText={setTxt} multiline />
          <StaffActions>
            <Button title="تسجيل التحديث" variant="secondary" disabled={!pr.progress || !txt.trim() || busy} onPress={() => void act("progress", { progress: Number(pr.progress), body: txt, waiting: pr.waiting, est_cost: pr.est || null }, "سُجل التحديث")} />
            {c.submit ? <Button title={r.kind === "bus" ? "تسليم الباص للمدرسة" : "إنهاء وإرسال للمتابعة"} disabled={txt.trim().length < 5 || busy} onPress={() => void act("submit_completion", { body: txt }, r.kind === "bus" ? "سُلّم الباص للمدرسة وأُرسل للمتابعة" : "أُرسل طلب اعتماد الإنجاز")} /> : null}
          </StaffActions>
          <AppText variant="micro" color={T.text2}>نسبة 100% لا تغلق الطلب؛ الإغلاق باعتماد مسؤول المتابعة فقط.</AppText>
        </OpPanel>
      ) : null}

      {c.assign ? (
        <OpPanel title={r.assignee_id ? "إعادة الإسناد" : "إسناد الطلب"}>
          {cands.data && !cands.data.length ? (
            <AppText color={T.text2} style={{ fontSize: 12.5 }}>لا يوجد مسؤول صيانة مخول لهذا الفرع. أسند الدور من صفحة الصلاحيات.</AppText>
          ) : (
            <View style={{ gap: 8 }}>
              <Button title={assignee ? (cands.data?.find((u) => u.id === assignee)?.name ?? "اختر") : "اختر المسؤول"} variant="secondary"
                onPress={() => choose("المسؤول", (cands.data ?? []).filter((u) => u.id !== r.assignee_id).map((u) => `${u.name} — ${u.open} مفتوح`), (l) => setAssignee((cands.data ?? []).filter((u) => u.id !== r.assignee_id).find((u) => `${u.name} — ${u.open} مفتوح` === l)?.id ?? ""))} />
              <Button title="إسناد" disabled={!assignee || busy} onPress={async () => {
                const reason = r.assignee_id ? await ask.askText({ title: "سبب إعادة الإسناد", required: true }) : null;
                if (r.assignee_id && !reason) return;
                await act("assign", { user: assignee, reason }, "أُسند الطلب", () => setAssignee(""));
              }} />
            </View>
          )}
        </OpPanel>
      ) : null}

      <OpPanel title="السجل والمحادثة" count={(r.events as Row[] | undefined)?.length ?? 0}>
        {((r.events as Row[]) ?? []).map((e, i) => (
          <View key={i} style={[st.event, e.internal ? st.eventInternal : null]}>
            <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6, alignItems: "center" }}>
              <AppText weight="semibold" color={T.ink} style={{ fontSize: 12 }}>{EVENT[e.action] ?? e.action}</AppText>
              <AppText variant="micro" color={T.text2}>{e.actor}</AppText>
              <AppText variant="micro" color={T.text2}>{dt(e.at)}</AppText>
              {e.internal ? <View style={st.internalTag}><AppText variant="micro" color={T.text2}>داخلية للفريق</AppText></View> : null}
            </View>
            {e.body ? <AppText style={{ fontSize: 13, lineHeight: 20 }}>{e.body}</AppText> : null}
            {e.action === "reschedule" && e.before?.visit_at ? <AppText variant="micro" color={T.text2}>الموعد السابق: {dt(e.before.visit_at)} ← الجديد: {dt(e.after?.visit_at)}</AppText> : null}
            {(e.action === "progress" || e.action === "waiting") && e.after ? <AppText variant="micro" color={T.text2}>التقدم: {e.after?.progress}%</AppText> : null}
          </View>
        ))}
        {c.reply ? (
          <View style={{ gap: 8 }}>
            <TextField label={r.status === "clarify" ? "اكتب التوضيح المطلوب" : "اكتب ردًا أو ملاحظة"} value={txt} onChangeText={setTxt} multiline />
            <StaffActions>
              <Button title={r.status === "clarify" ? "إرسال التوضيح" : "إرسال"} disabled={!txt.trim() || busy} onPress={() => void act(internal && c.note ? "note" : "reply", { body: txt }, "أُضيف")} />
            </StaffActions>
            {c.note ? <OpCheck label="ملاحظة داخلية (لا تظهر لمقدم الطلب)" checked={internal} onChange={setInternal} /> : null}
          </View>
        ) : null}
      </OpPanel>

      <OpPanel title="المرفقات" count={files.length}>
        {!files.length ? <AppText color={T.text2} style={{ fontSize: 12.5 }}>لا مرفقات.</AppText> : files.map((f: Row) => (
          <View key={f.id} style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
            <Paperclip size={16} color={T.text2} />
            <View style={{ flex: 1 }}>
              <AppText weight="semibold" color={T.primary} style={{ fontSize: 13 }} onPress={() => void openFile(f)}>{f.name}</AppText>
              {f.size_bytes ? <AppText variant="micro" color={T.text2}>{Math.round(f.size_bytes / 1024)} ك.ب</AppText> : null}
            </View>
            {c.attach ? <Button title="إزالة" variant="ghost" disabled={busy} onPress={() => void run(() => mtFileRemove(f.id), "أُزيل الملف", inv)} /> : null}
          </View>
        ))}
        {c.attach ? <Button title="إرفاق صورة أو مستند" variant="secondary" disabled={busy} onPress={() => void attach()} /> : null}
      </OpPanel>

      <MtNeedPanel id={id} />

      <OpPanel title="المواعيد">
        <AppText style={{ fontSize: 12.5 }}>الإنشاء: {dt(r.created_at)}</AppText>
        <AppText style={{ fontSize: 12.5 }}>موعد الزيارة: {r.visit_at ? dt(r.visit_at) : "—"}</AppText>
        <AppText style={{ fontSize: 12.5 }}>الإنجاز المتوقع: {dd(r.expected_done)}</AppText>
        {r.closed_at ? <AppText style={{ fontSize: 12.5 }}>الإغلاق: {dt(r.closed_at)}</AppText> : null}
        {r.reopen_until && r.status === "closed" ? <AppText style={{ fontSize: 12.5 }}>إعادة الفتح متاحة حتى: {dt(r.reopen_until)}</AppText> : null}
      </OpPanel>
      {ask.node}
      {chooseNode}
    </View>
  );
}

const st = StyleSheet.create({
  headCard: { backgroundColor: "#FFFFFF", borderRadius: 20, borderWidth: 1, borderColor: T.hairline, padding: 14, gap: 10 },
  warn: { backgroundColor: T.amberWash, borderRadius: 10, padding: 10 },
  event: { borderWidth: 1, borderColor: T.border, borderRadius: 14, padding: 10, gap: 4 },
  eventInternal: { borderStyle: "dashed", backgroundColor: T.well },
  internalTag: { backgroundColor: T.mint, borderRadius: 6, paddingHorizontal: 6, paddingVertical: 1 },
});
