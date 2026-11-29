// Ops (ws/14): Maqsam call detail — native mirror of web CallDetail + SaveContact + CallTickets + CallFollowups + PendingForCall (support/calls.tsx).
// التسجيل: mq_rec_ticket ثم فتح رابط التسجيل الموقّت على منصة الويب (VPS_PLATFORM_URL) — الاستماع والتنزيل يُسجَّلان في الخادم.
import React, { useState } from "react";
import { Linking, StyleSheet, View } from "react-native";
import { SBadge, SSearch } from "../../../components/student/SKit";
import { AppText, Notice, TextField } from "../../../components/ui";
import { StaffBtn as Button, useRunner } from "../../../components/staff/StaffKit";
import { DateField } from "../../../components/DateField";
import { TimeField } from "../../../components/TimeField";
import { useChoose } from "../../../components/ChoiceSheet";
import { useLoad } from "../../../hooks/useLoad";
import {
  mqCallGet, mqCallLinkTicket, mqCallOpenTicket, mqCallSetContact, mqCallSetSchool, mqContactSave, mqFollowupAdd, mqFollowupDone,
  mqPendingTickets, mqRecTicket, mqTicketSearch, supportRouteCandidates, type MqCaps, type Row,
} from "../../../api/staff-ops";
import { VPS_PLATFORM_URL } from "../../../lib/connection";
import { T } from "../../../theme/teacher";
import { dt, FactGrid, ltr, newKey, OpPanel } from "./shared";
import { MQ_OUTCOMES, MQ_STATE, mqDur } from "./mq-shared";
import { MqDir } from "./mq-calls";
import { SP_PRIO } from "./sp-shared";

function MqPendingForCall({ callId, onLinked }: { callId: string; onLinked: () => void }) {
  const q = useLoad(() => mqPendingTickets(callId), [callId]);
  const { run, node } = useRunner();
  if (!q.data?.length) return null;
  return (
    <View style={st.pending}>
      {node}
      <AppText weight="semibold" color={T.ink} style={{ fontSize: 13 }}>تذاكر بانتظار ربط المكالمة</AppText>
      {q.data.map((t) => (
        <View key={String(t.ticket_id)} style={st.rowBetween}>
          <AppText color={T.ink} style={{ flex: 1, fontSize: 12.5 }}>{ltr(t.ref)} — {t.title} <AppText variant="micro" color={T.text2}>({t.school})</AppText></AppText>
          <Button title="ربط بهذه المكالمة" variant="secondary" onPress={() => void run(() => mqCallLinkTicket(callId, String(t.ticket_id)).then(() => { q.reload(); onLinked(); }), "رُبطت التذكرة بالمكالمة")} />
        </View>
      ))}
    </View>
  );
}

export function MqCallDetail({ id, caps, onBack }: { id: string; caps: MqCaps; onBack: () => void }) {
  const q = useLoad(() => mqCallGet(id), [id]);
  const { busy, run, node } = useRunner();
  const [choose, chooseNode] = useChoose();
  // نموذج تذكرة من المكالمة
  const [mode, setMode] = useState<"" | "new" | "link">("");
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [prio, setPrio] = useState("normal");
  const [tsearch, setTsearch] = useState("");
  const [tKey] = useState(newKey);
  // نتيجة الاتصال
  const [outcome, setOutcome] = useState(MQ_OUTCOMES[1]!);
  const [note, setNote] = useState("");
  const [dueD, setDueD] = useState("");
  const [dueT, setDueT] = useState("");
  const [who, setWho] = useState("");
  // حفظ جهة اتصال
  const [scOpen, setScOpen] = useState(false);
  const [scName, setScName] = useState("");
  const [scNote, setScNote] = useState("");

  const c = q.data;
  const staff = useLoad(
    () => (c?.can?.link && c.school_id ? supportRouteCandidates(String(c.school_id), null, null, null) : Promise.resolve([] as Row[])),
    [c?.can?.link, c?.school_id],
  );
  const found = useLoad(() => (mode === "link" ? mqTicketSearch(id, tsearch) : Promise.resolve([] as Row[])), [mode, tsearch, id]);
  const refresh = q.reload;

  if (q.loading && !c) return <AppText color={T.text2} align="center" style={{ paddingVertical: 24 }}>جارٍ التحميل…</AppText>;
  if (q.error || !c) return (
    <View style={{ gap: 10 }}>
      <Button title="رجوع إلى المكالمات" variant="secondary" onPress={onBack} />
      <Notice tone="error">تعذّر تحميل المكالمة</Notice>
    </View>
  );
  const canDo = c.can as Row;

  const rec = (mode2: "listen" | "download") =>
    void run(async () => {
      const token = await mqRecTicket(id, mode2);
      await Linking.openURL(`${VPS_PLATFORM_URL}/api/public/maqsam/recording?t=${encodeURIComponent(token)}`);
    }, mode2 === "listen" ? "فُتح التسجيل" : "فُتح رابط التنزيل");

  return (
    <View style={{ gap: 12 }}>
      <Button title="رجوع إلى المكالمات" variant="secondary" onPress={onBack} />
      {node}
      <OpPanel title={`مكالمة ${ltr(c.other_number ?? "—")}`}>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
          <MqDir r={c} />
          <SBadge label={MQ_STATE[String(c.state)] ?? String(c.state)} tone="muted" />
        </View>
        <FactGrid facts={[
          ["الرقم", ltr(c.other_number ?? "—")],
          ["الوقت والمدة", `${dt(c.started_at as string)} — ${mqDur(Number(c.duration ?? 0))}`],
          ["الحالة", MQ_STATE[String(c.state)] ?? String(c.state)],
          ["الموظف", (c.agent as string) ?? "غير مربوط بمستخدم في ركاز"],
          ["رقم الخدمة", ltr(c.service_number ?? "—")],
        ]} />
      </OpPanel>

      <OpPanel title="الفرع">
        {canDo.set_school ? (
          <Button variant="secondary" title={c.school ? String(c.school) : "— لم يُحدَّد (للمراجعة) —"} disabled={busy}
            onPress={() => choose("فرع المكالمة", (caps.link_schools ?? []).map((s) => s.name), (l) => {
              const s = (caps.link_schools ?? []).find((x) => x.name === l);
              if (s) void run(() => mqCallSetSchool(id, s.id).then(refresh), "تم تحديد الفرع");
            })} />
        ) : (
          <AppText color={T.ink} style={{ fontSize: 13 }}>{(c.school as string) ?? "لم يُحدَّد"}</AppText>
        )}
        <AppText variant="micro" color={T.text2}>يُحدَّد الفرع من رقم الخدمة، أو يختاره المخوَّل هنا — لا من المدرسة المفتوحة حاليًا.</AppText>
      </OpPanel>

      <OpPanel title="المتصل">
        {!(c.matches as Row[]).length ? <AppText variant="micro" color={T.text2}>لا يوجد تطابق لهذا الرقم داخل المجموعة.</AppText> : null}
        {(c.matches as Row[]).length > 1 && !c.contact_kind ? <AppText color={T.amberText} style={{ fontSize: 12.5 }}>تطابقات متعددة — اختر الصحيح، لا يُربط تلقائيًا.</AppText> : null}
        {(c.matches as Row[]).map((m) => (
          <View key={String(m.kind) + String(m.id)} style={st.match}>
            <View style={{ flex: 1, gap: 2 }}>
              <View style={{ flexDirection: "row", alignItems: "center", gap: 6, flexWrap: "wrap" }}>
                <AppText weight="semibold" color={T.ink} style={{ fontSize: 13 }}>{m.name}</AppText>
                <SBadge label={m.kind === "guardian" ? "ولي أمر" : m.kind === "employee" ? "موظف" : "جهة اتصال"} tone="muted" />
                {m.school ? <AppText variant="micro" color={T.text2}>— {m.school}</AppText> : null}
              </View>
              {(m.children as Row[] | undefined)?.length ? (
                <AppText variant="micro" color={T.text2}>الأبناء: {(m.children as Row[]).map((k) => `${k.name} (${k.school})`).join("، ")}</AppText>
              ) : null}
            </View>
            {canDo.link ? (
              c.contact_kind === m.kind && c.contact_id === m.id ? (
                <SBadge label="المتصل المعتمد" tone="mint" />
              ) : (
                <Button title="اعتماد" variant="secondary" disabled={busy} onPress={() => void run(() => mqCallSetContact(id, String(m.kind), String(m.id)).then(refresh), "تم اعتماد المتصل")} />
              )
            ) : null}
          </View>
        ))}
        {canDo.link && c.phone_norm ? (
          !scOpen ? (
            <Button title="تسجيل المتصل كجهة اتصال" variant="secondary" onPress={() => setScOpen(true)} />
          ) : (
            <View style={{ gap: 8 }}>
              <TextField label="اسم المتصل" value={scName} onChangeText={setScName} />
              <TextField label="ملاحظة (اختياري)" value={scNote} onChangeText={setScNote} />
              <Button title="حفظ" disabled={!scName.trim()} onPress={() => void run(async () => {
                await mqContactSave(id, scName, scNote);
                setScOpen(false); setScName(""); setScNote(""); refresh();
              }, "تم حفظ جهة الاتصال (دون إنشاء حساب دخول)")} />
            </View>
          )
        ) : null}
      </OpPanel>

      {canDo.listen || canDo.download ? (
        <OpPanel title="التسجيل">
          <View style={st.row}>
            {canDo.listen ? <Button title="استماع" variant="secondary" onPress={() => rec("listen")} /> : null}
            {canDo.download ? <Button title="تنزيل" variant="secondary" onPress={() => rec("download")} /> : null}
          </View>
          <AppText variant="micro" color={T.text2}>يُسجَّل كل استماع وتنزيل. الرابط مؤقت وخاص بك، ويُفتح في المتصفح.</AppText>
        </OpPanel>
      ) : null}

      <OpPanel title="التذاكر المرتبطة">
        {(c.tickets as Row[]).length ? (c.tickets as Row[]).map((t) => (
          <AppText key={String(t.id)} color={T.ink} style={{ fontSize: 13 }}>{ltr(t.ref)} — {t.title}</AppText>
        )) : <AppText variant="micro" color={T.text2}>لا توجد تذكرة مرتبطة.</AppText>}
        <AppText variant="micro" color={T.text2}>انتهاء المكالمة لا يغيّر حالة التذكرة.</AppText>
        {canDo.link ? <MqPendingForCall callId={id} onLinked={refresh} /> : null}
        {canDo.link ? (
          <>
            <View style={st.row}>
              <Button title="تذكرة جديدة من المكالمة" variant={mode === "new" ? "primary" : "secondary"} onPress={() => setMode(mode === "new" ? "" : "new")} />
              <Button title="ربط بتذكرة قائمة" variant={mode === "link" ? "primary" : "secondary"} onPress={() => setMode(mode === "link" ? "" : "link")} />
            </View>
            {mode === "new" ? (
              <View style={{ gap: 8 }}>
                {!c.school_id ? <AppText color={T.danger} style={{ fontSize: 12.5 }}>حدّد فرع المكالمة أولًا.</AppText> : null}
                <TextField label="عنوان التذكرة" value={title} onChangeText={setTitle} />
                <TextField label="التفاصيل" value={body} onChangeText={setBody} multiline />
                <Button variant="secondary" title={`الأولوية: ${SP_PRIO[prio]}`}
                  onPress={() => choose("الأولوية", Object.values(SP_PRIO), (l) => setPrio(Object.entries(SP_PRIO).find(([, v]) => v === l)?.[0] ?? "normal"))} />
                <Button title="إنشاء التذكرة" disabled={busy || !c.school_id || title.trim().length < 3}
                  onPress={() => void run(() => mqCallOpenTicket(id, title.trim(), body.trim() || title.trim(), prio, tKey).then(() => { setMode(""); refresh(); }), "أُنشئت التذكرة وربطت بالمكالمة")} />
              </View>
            ) : null}
            {mode === "link" ? (
              <View style={{ gap: 8 }}>
                <SSearch value={tsearch} onChange={setTsearch} placeholder="ابحث برقم التذكرة أو عنوانها" label="بحث في التذاكر" />
                {(found.data ?? []).map((t) => (
                  <View key={String(t.id)} style={st.rowBetween}>
                    <AppText color={T.ink} style={{ flex: 1, fontSize: 12.5 }}>{ltr(t.ref)} — {t.title}{t.school ? <AppText variant="micro" color={T.text2}> ({t.school})</AppText> : null}</AppText>
                    <Button title="ربط" variant="secondary" disabled={busy} onPress={() => void run(() => mqCallLinkTicket(id, String(t.id)).then(refresh), "تم الربط")} />
                  </View>
                ))}
              </View>
            ) : null}
          </>
        ) : null}
      </OpPanel>

      <OpPanel title="نتيجة الاتصال والمتابعة">
        {(c.followups as Row[]).map((f) => (
          <View key={String(f.id)} style={st.rowBetween}>
            <View style={{ flex: 1 }}>
              <AppText color={T.ink} style={{ fontSize: 12.5 }}><AppText weight="semibold" color={T.ink} style={{ fontSize: 12.5 }}>{f.outcome}</AppText>{f.note ? ` — ${f.note}` : ""}</AppText>
              <AppText variant="micro" color={T.text2}>{f.by}، {dt(f.created_at as string)}{f.due_at ? ` — موعد: ${dt(f.due_at as string)}` : ""}{f.assignee ? ` — المسؤول: ${f.assignee}` : ""}</AppText>
            </View>
            {f.done_at ? <SBadge label="منجزة" tone="mint" /> : f.due_at || f.assignee ? (
              <Button title="إنجاز" variant="secondary" onPress={() => void run(() => mqFollowupDone(String(f.id)).then(refresh), "تم إنجاز المتابعة")} />
            ) : null}
          </View>
        ))}
        {canDo.link ? (
          <View style={{ gap: 8 }}>
            <Button variant="secondary" title={`النتيجة: ${outcome}`} onPress={() => choose("النتيجة", [...MQ_OUTCOMES], (l) => setOutcome(l))} />
            <View style={st.row}>
              <View style={{ flex: 1 }}><DateField label="موعد المتابعة (اختياري)" value={dueD} onChange={setDueD} /></View>
              <View style={{ flex: 1 }}><TimeField showLabel label="الوقت" value={dueT} onChange={setDueT} /></View>
            </View>
            <Button variant="secondary" title={who ? `المسؤول: ${(staff.data ?? []).find((p) => String(p.user_id ?? p.id) === who)?.full_name ?? (staff.data ?? []).find((p) => String(p.user_id ?? p.id) === who)?.name ?? "—"}` : "المسؤول عن المتابعة: بلا مسؤول"}
              onPress={() => choose("المسؤول عن المتابعة", ["— بلا مسؤول —", ...(staff.data ?? []).map((p) => String(p.full_name ?? p.name))], (l) => {
                const p = (staff.data ?? []).find((x) => String(x.full_name ?? x.name) === l);
                setWho(p ? String(p.user_id ?? p.id) : "");
              })} />
            <TextField label="ملاحظات" value={note} onChangeText={setNote} />
            <Button title="حفظ النتيجة" onPress={() => void run(async () => {
              const due = dueD ? new Date(`${dueD}T${dueT || "09:00"}:00+03:00`).toISOString() : null;
              await mqFollowupAdd(id, outcome, note, due, who || null);
              setNote(""); setDueD(""); setDueT(""); refresh();
            }, "تم تسجيل النتيجة")} />
          </View>
        ) : null}
      </OpPanel>
      {chooseNode}
    </View>
  );
}

const st = StyleSheet.create({
  row: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  rowBetween: { flexDirection: "row", alignItems: "center", gap: 8, borderWidth: 1, borderColor: T.hairline, borderRadius: 10, padding: 8 },
  match: { flexDirection: "row", alignItems: "center", gap: 8, borderWidth: 1, borderColor: T.hairline, borderRadius: 12, padding: 10 },
  pending: { gap: 8, borderWidth: 1, borderStyle: "dashed", borderColor: T.border, borderRadius: 12, padding: 10 },
});
