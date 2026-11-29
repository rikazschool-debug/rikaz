// Ops (ws/14): support ticket detail — native mirror of web TicketDetail (support/support.tsx) + CallLinkState.
import React, { useState } from "react";
import { Linking, StyleSheet, View } from "react-native";
import * as DocumentPicker from "expo-document-picker";
import { SBadge } from "../../../components/student/SKit";
import { AppText, Notice, TextField } from "../../../components/ui";
import { StaffBtn as Button, useRunner, useStaffAsk } from "../../../components/staff/StaffKit";
import { useChoose } from "../../../components/ChoiceSheet";
import { useLoad } from "../../../hooks/useLoad";
import {
  mqTicketCallState, opsFileUrl, supportCategories, supportEditMessage, supportFileCreate, supportFileRelease, supportFiles,
  supportGet, supportMessageHistory, supportReply, supportAction, uploadOpsFile, type Row,
} from "../../../api/staff-ops";
import { T } from "../../../theme/teacher";
import { dt, ltr, newKey, FactGrid, OpPanel } from "./shared";
import { DEFAULT_SLA, SP_ACT, SP_PRIO, SP_STATUS, SP_TONE, spIsOverdue, spRoleLabel, topicName } from "./sp-shared";
import { SpManagePanel } from "./sp-manage";
import { SpInternalPanel } from "./sp-internal";
import { SpFollowersPanel } from "./sp-follow";

/** شارة ربط التذكرة بمكالمة مقسم (mq_ticket_call_state). */
export function SpCallLinkState({ id }: { id: string }) {
  const q = useLoad(() => mqTicketCallState(id), [id]);
  if (q.data === "pending") return <SBadge label="بانتظار ربط المكالمة" tone="amber" />;
  if (q.data === "linked") return <SBadge label="مرتبطة بمكالمة" tone="blue" />;
  return null;
}

export function SpTicketDetail({ id, orgId, userId, onBack, can }: { id: string; orgId: string | null; userId: string; onBack: () => void; can?: { exportNames?: Set<string> } }) {
  const q = useLoad(() => supportGet(id), [id]);
  const files = useLoad(() => supportFiles(id), [id]);
  const [reply, setReply] = useState("");
  const [key, setKey] = useState(newKey);
  const { run, node } = useRunner();
  const ask = useStaffAsk();
  const [choose, chooseNode] = useChoose();
  const scope = (q.data?.ticket?.scope as string | undefined) ?? "school";
  const tOrg = (q.data?.ticket?.org_id as string | undefined) ?? orgId;
  const cats = useLoad(() => (tOrg ? supportCategories(scope === "platform" ? "platform" : "school", tOrg) : Promise.resolve([] as Row[])), [scope, tOrg]);

  if (q.loading && !q.data) return <AppText color={T.text2} align="center" style={{ paddingVertical: 24 }}>جارٍ التحميل…</AppText>;
  if (q.error || !q.data) return (
    <View style={{ gap: 10 }}>
      <Button title="رجوع" variant="secondary" onPress={onBack} />
      <Notice tone="error">تعذّر تحميل التذكرة</Notice>
    </View>
  );
  const d = q.data;
  const t = d.ticket as Row;
  const canDo = d.can as Row;
  const open = !["closed", "cancelled"].includes(t.status);
  const refresh = () => { q.reload(); files.reload(); };

  const act = (action: string, opts: { reason?: string; reasonPrompt?: string; value?: string; confirm?: string } = {}) =>
    void (async () => {
      let reason = opts.reason ?? null;
      if (opts.reasonPrompt) {
        reason = await ask.askText({ title: opts.reasonPrompt, required: true });
        if (!reason) return;
      }
      if (opts.confirm && !(await ask.confirm(opts.confirm))) return;
      await run(() => supportAction(id, action, Number(t.rev), reason, opts.value || null).then(refresh), "تم");
    })();
  const send = () =>
    void run(async () => {
      await supportReply(id, reply, key);
      setReply(""); setKey(newKey()); refresh();
    }, "أُرسل الرد");
  const edit = (m: Row) =>
    void (async () => {
      const body2 = await ask.askText({ title: "النص المصحح للرد", required: true });
      if (!body2) return;
      const reason2 = await ask.askText({ title: "سبب التصحيح (يبقى موثقًا)", required: true });
      if (!reason2) return;
      await run(() => supportEditMessage(String(m.id), body2, reason2).then(refresh), "حُفظ التصحيح");
    })();
  const history = (m: Row) =>
    void (async () => {
      const rows = await supportMessageHistory(String(m.id)).catch(() => [] as Row[]);
      const lines = rows.map((r) => `${dt(r.created_at as string)} — السبب: ${r.reason}\nالنص السابق: ${r.old_body}`).join("\n\n");
      await ask.confirm(lines || "لا توجد تصحيحات", undefined, "حسنًا");
    })();
  const confirmSolution = () =>
    void (async () => {
      const r = await ask.askText({ title: "قيّم المعالجة من 1 إلى 5 (اختياري)", required: false, numeric: true });
      act("confirm", { ...(r && /^[1-5]$/.test(r.trim()) ? { value: r.trim() } : {}) });
    })();
  const attach = async () => {
    const picked = await DocumentPicker.getDocumentAsync({ multiple: false, copyToCacheDirectory: true });
    if (picked.canceled || !picked.assets[0]) return;
    const a = picked.assets[0];
    await run(async () => {
      const res = await uploadOpsFile(
        { uri: a.uri, name: a.name, mime: a.mimeType ?? "application/octet-stream", size: a.size ?? 0 },
        () => supportFileCreate(id, { name: a.name, mime: a.mimeType ?? "application/octet-stream", size: a.size ?? 0 }),
        supportFileRelease,
      );
      if (res !== "ok") throw new Error("فشل رفع الملف");
      files.reload();
    }, "أُرفق الملف");
  };
  const openFile = async (f: Row) => {
    const url = await opsFileUrl(String(f.storage_path), String(f.name));
    if (url) await Linking.openURL(url).catch(() => undefined);
  };

  const facts: [string, string | null | undefined][] = [
    ["مقدم الطلب", `${t.requester_name ?? "—"} (${spRoleLabel(t.requester_role as string)})`],
    ["الفرع", t.school_name as string],
    ["التصنيف", (t.category as string) ?? "بلا تصنيف"],
    ...(t.topic ? [["التصنيف الرئيسي والفرعي", `${topicName(String(t.topic))} — ${t.subtopic}`] as [string, string]] : []),
    ["اسم صاحب التواصل", (t.contact_name as string) || "—"],
    ["رقم الهاتف", ltr((t.contact_phone as string) || "—")],
    ["المسؤول الحالي", (t.assignee_name as string) ?? "لم يُستلم بعد"],
    ...(t.linked ? [["تصعيد من", ltr((t.linked as Row).ref)] as [string, string]] : []),
    ...(t.student_name ? [["الابن المعني", t.student_name as string] as [string, string]] : []),
    ["الإنشاء", dt(t.created_at as string)],
    ["آخر تحديث", dt(t.updated_at as string)],
    ...(t.resolved_at ? [["الحل", dt(t.resolved_at as string)] as [string, string]] : []),
    ...(t.closed_at ? [["الإغلاق", dt(t.closed_at as string)] as [string, string]] : []),
    ...(canDo.handle && t.response_due && !t.first_response_at ? [["موعد الرد الأول", dt(t.response_due as string)] as [string, string]] : []),
    ...(canDo.handle && t.resolve_due && !["resolved", "closed", "cancelled"].includes(t.status) ? [["موعد الحل المستهدف", dt(t.resolve_due as string)] as [string, string]] : []),
    ...(t.rating ? [["التقييم", `${t.rating} / 5`] as [string, string]] : []),
  ];

  return (
    <View style={{ gap: 12 }}>
      <Button title="كل التذاكر" variant="secondary" onPress={onBack} />
      {node}
      <OpPanel title={String(t.title)}>
        <View style={st.chips}>
          <AppText variant="micro" color={T.text2}>{ltr(t.ref)}</AppText>
          <SpCallLinkState id={String(t.id)} />
          <SBadge label={SP_STATUS[String(t.status)] ?? String(t.status)} tone={SP_TONE[String(t.status)] ?? "muted"} />
          <SBadge label={SP_PRIO[String(t.priority)] ?? String(t.priority)} tone={t.priority === "urgent" || t.priority === "high" ? "danger" : "muted"} />
          {t.scope === "platform" ? <SBadge label="دعم المنصة" tone="blue" /> : null}
          {canDo.handle && spIsOverdue(t) ? <SBadge label="متأخرة" tone="danger" /> : null}
        </View>
        <FactGrid facts={facts} />
        {t.status === "waiting_requester" ? (
          <View style={st.pause} accessibilityLabel="pause-reason">
            <AppText weight="semibold" color={T.amberText} style={{ fontSize: 12.5 }}>المهلة متوقفة بانتظار مقدم الطلب{t.paused_at ? ` منذ ${dt(t.paused_at as string)}` : ""}: </AppText>
            <AppText color={T.ink} style={{ fontSize: 12.5 }}>{(t.pause_reason as string) ?? "—"}</AppText>
          </View>
        ) : null}
        <AppText color={T.ink} style={st.body}>{t.body}</AppText>
        {t.resolution ? <AppText color={T.ink} style={st.resolution}>طريقة الحل: {t.resolution}</AppText> : null}
      </OpPanel>

      <View style={st.actions}>
        {canDo.assign && ["new", "waiting_internal", "in_progress"].includes(t.status) && t.assignee !== userId ? <Button title="استلام التذكرة" onPress={() => act("claim")} /> : null}
        {canDo.handle && open && t.status !== "resolved" ? (
          <>
            <Button title="طلب معلومات" variant="secondary" onPress={() => act("waiting_requester", { reasonPrompt: "سبب إيقاف المهلة: ما المطلوب من مقدم الطلب؟ (يظهر في التذكرة، واكتب سؤالك التفصيلي في الرد)" })} />
            <Button title="بانتظار جهة داخلية" variant="secondary" onPress={() => act("waiting_internal")} />
            <Button title="حل التذكرة" onPress={() => act("resolve", { reasonPrompt: "اكتب طريقة الحل" })} />
          </>
        ) : null}
        {canDo.requester && t.status === "resolved" ? <Button title="تأكيد الحل" onPress={confirmSolution} /> : null}
        {canDo.manage && t.status === "resolved" ? <Button title="إغلاق" variant="secondary" onPress={() => act("close", { confirm: "إغلاق التذكرة؟" })} /> : null}
        {(canDo.requester || canDo.manage) && ["resolved", "closed"].includes(t.status) ? (
          <Button title="إعادة فتح" variant="secondary" onPress={() => act("reopen", { reasonPrompt: `سبب إعادة الفتح (مهلة مقدم الطلب ${d.reopen_days} أيام بعد الحل)` })} />
        ) : null}
        {open && t.status !== "resolved" && (canDo.requester || canDo.manage) ? (
          <Button title="إلغاء التذكرة" variant="secondary" onPress={() => (canDo.manage && !canDo.requester ? act("cancel", { reasonPrompt: "سبب الإلغاء" }) : act("cancel", { confirm: "إلغاء التذكرة؟ يبقى سجلها محفوظًا." }))} />
        ) : null}
        {canDo.manage && open ? (
          <>
            <Button title={`الأولوية: ${SP_PRIO[String(t.priority)] ?? ""}`} variant="secondary"
              onPress={() => choose("تغيير الأولوية", Object.values(SP_PRIO), (l) => { const k = Object.entries(SP_PRIO).find(([, v]) => v === l)?.[0]; if (k) act("priority", { value: k }); })} />
            <Button title={`التصنيف: ${(t.category as string) ?? "بلا تصنيف"}`} variant="secondary"
              onPress={() => choose("تغيير التصنيف", ["بلا تصنيف", ...((cats.data ?? []).filter((c) => c.is_active || c.id === t.category_id).map((c) => String(c.name)))], (l) => {
                const c = (cats.data ?? []).find((x) => x.name === l);
                act("category", { value: c ? String(c.id) : "" });
              })} />
          </>
        ) : null}
      </View>

      {canDo.assign || canDo.transfer || canDo.escalate ? <SpManagePanel d={d} onChange={refresh} /> : null}
      <SpFollowersPanel d={d} userId={userId} onChange={refresh} />

      <OpPanel title="المحادثة">
        {!(d.messages as Row[]).length ? <AppText variant="micro" color={T.text2}>لا توجد ردود بعد.</AppText> : null}
        {(d.messages as Row[]).map((m) => (
          <View key={String(m.id)} style={[st.msg, !m.is_requester && st.msgSupport]}>
            <View style={{ flexDirection: "row", flexWrap: "wrap", justifyContent: "space-between", gap: 6 }}>
              <AppText weight="semibold" color={T.ink} style={{ fontSize: 12 }}>{m.author_name ?? "—"}{m.is_requester ? " (مقدم الطلب)" : " (الدعم)"}</AppText>
              <AppText variant="micro" color={T.text2}>{dt(m.created_at as string)}{m.edited_at ? " · مُصحَّح" : ""}</AppText>
            </View>
            <AppText color={T.ink} style={{ fontSize: 13, lineHeight: 19 }}>{m.body}</AppText>
            <View style={st.actions}>
              {m.author === userId && open ? <Button title="تصحيح" variant="secondary" onPress={() => edit(m)} /> : null}
              {Number(m.revisions) > 0 ? <Button title={`سجل التصحيح (${m.revisions})`} variant="secondary" onPress={() => history(m)} /> : null}
            </View>
          </View>
        ))}
        {open && !canDo.reply ? (
          <AppText color={T.text2} style={st.readonly}>أنت {canDo.following ? "متابع لهذه التذكرة" : "مطّلع على هذه التذكرة"}: يمكنك قراءة الردود العلنية والمرفقات فقط، دون رد أو تغيير.</AppText>
        ) : open ? (
          <View style={{ gap: 8 }}>
            <AppText variant="label" color={T.ink}>رد علني <AppText variant="micro" color={T.text2}>— يراه مقدم الطلب ومن يتابع التذكرة</AppText></AppText>
            <TextField label="" value={reply} onChangeText={setReply} multiline />
            <Button title="إرسال الرد" disabled={!reply.trim()} onPress={send} />
          </View>
        ) : (
          <AppText variant="micro" color={T.text2}>التذكرة {SP_STATUS[String(t.status)]}؛ أعد فتحها للرد.</AppText>
        )}
      </OpPanel>

      {canDo.handle ? <SpInternalPanel d={d} userId={userId} onChange={refresh} /> : null}

      <OpPanel title="المرفقات">
        {!(files.data ?? []).length ? <AppText variant="micro" color={T.text2}>لا توجد مرفقات.</AppText> : null}
        {(files.data ?? []).map((f) => (
          <Button key={String(f.id)} variant="secondary" title={`${f.name}${f.size ? ` (${Math.round(Number(f.size) / 1024)} ك.ب)` : ""}`} onPress={() => void openFile(f)} />
        ))}
        {open && canDo.attach ? <Button title="إرفاق ملف" onPress={() => void attach()} /> : null}
      </OpPanel>

      <OpPanel title="السجل الزمني">
        {(d.events as Row[]).map((e, i) => (
          <View key={i} style={st.event}>
            <View style={{ flexDirection: "row", flexWrap: "wrap", justifyContent: "space-between", gap: 6 }}>
              <AppText color={T.ink} style={{ fontSize: 12.5, flex: 1 }}>
                <AppText weight="semibold" color={T.ink} style={{ fontSize: 12.5 }}>{SP_ACT[String(e.action)] ?? String(e.action)}</AppText>
                {" — "}{e.actor_name ?? "النظام"}{e.to ? (e.from ? ` · ${SP_STATUS[String(e.from)]} ← ${SP_STATUS[String(e.to)]}` : ` · ${SP_STATUS[String(e.to)]}`) : ""}
              </AppText>
              <AppText variant="micro" color={T.text2}>{dt(e.created_at as string)}</AppText>
            </View>
            {e.details?.reason ? <AppText variant="micro" color={T.text2}>{String(e.details.reason)}</AppText> : null}
            {e.action === "priority" ? <AppText variant="micro" color={T.text2}>{SP_PRIO[String(e.details.from)]} ← {SP_PRIO[String(e.details.to)]}</AppText> : null}
            {e.details?.name ? <AppText variant="micro" color={T.text2}>{String(e.details.name)}</AppText> : null}
            {e.action === "transfer" ? <AppText variant="micro" color={T.text2}>{e.details.from_school} ← {e.details.to_school}</AppText> : null}
            {e.action === "department" ? <AppText variant="micro" color={T.text2}>{e.details.from ?? "بدون قسم"} ← {e.details.to ?? "بدون قسم"}</AppText> : null}
            {e.action === "assign" ? <AppText variant="micro" color={T.text2}>{e.details.from ?? "بلا مسؤول"} ← {e.details.to ?? "بلا مسؤول"}{e.details.cross_branch ? ` — إسناد لمختص من فرع آخر (${e.details.to_school ?? "—"})` : ""}</AppText> : null}
            {e.action === "info_requested" && e.details?.to ? <AppText variant="micro" color={T.text2}>إلى {String(e.details.to)}</AppText> : null}
            {e.action === "sla_breach" ? <AppText variant="micro" color={T.text2}>{e.details.kind === "response" ? "تجاوز موعد الرد الأول" : "تجاوز موعد الحل"}{e.details.to ? ` — نُبّه ${e.details.to}` : " — نُبّه مديرو التذكرة"}</AppText> : null}
            {e.action === "escalated" ? <AppText variant="micro" color={T.text2}>{ltr(e.details.ref)}</AppText> : null}
          </View>
        ))}
      </OpPanel>
      {ask.node}
      {chooseNode}
    </View>
  );
}

const st = StyleSheet.create({
  chips: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: 6 },
  pause: { gap: 2, borderWidth: 1, borderColor: T.amberText, backgroundColor: T.amberWash, borderRadius: 12, padding: 10 },
  body: { fontSize: 13.5, lineHeight: 20, backgroundColor: T.well, borderRadius: 12, padding: 10 },
  resolution: { fontSize: 13, lineHeight: 19, borderWidth: 1, borderColor: T.primary, borderRadius: 12, padding: 10 },
  actions: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  msg: { gap: 6, borderWidth: 1, borderColor: T.hairline, borderRadius: 12, padding: 10, backgroundColor: "#FFFFFF" },
  msgSupport: { backgroundColor: T.mint },
  readonly: { fontSize: 12.5, lineHeight: 18, borderWidth: 1, borderStyle: "dashed", borderColor: T.border, borderRadius: 12, padding: 10 },
  event: { gap: 3, borderWidth: 1, borderColor: T.hairline, borderRadius: 10, padding: 8, backgroundColor: "#FFFFFF" },
});
