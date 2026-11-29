// Ops (ws/14): support internal panel (notes + info requests) — native mirror of web InternalPanel + InfoInbox (support/handling.tsx).
import React, { useMemo, useState } from "react";
import { StyleSheet, View } from "react-native";
import { AppText, Notice, TextField } from "../../../components/ui";
import { StaffBtn as Button, useRunner, useStaffAsk } from "../../../components/staff/StaffKit";
import { SBadge, SSearch } from "../../../components/student/SKit";
import { useChoose } from "../../../components/ChoiceSheet";
import { useLoad } from "../../../hooks/useLoad";
import {
  peoplePick, supportAddNote, supportInfoAnswer, supportInfoCancel, supportInfoInbox, supportRequestInfo, type Row,
} from "../../../api/staff-ops";
import { T } from "../../../theme/teacher";
import { dt, newKey, OpEmpty, OpPanel } from "./shared";
import { INFO_STATUS } from "./sp-shared";

const infoTone = (s: string) => (s === "answered" ? "mint" : s === "open" ? "amber" : "muted") as "mint" | "amber" | "muted";

/** داخلي — لا يراه مقدم الطلب: طلبات الإفادة + الملاحظات. */
export function SpInternalPanel({ d, userId, onChange }: { d: Row; userId: string; onChange: () => void }) {
  const t = d.ticket as Row;
  const open = !["closed", "cancelled"].includes(t.status);
  const [kind, setKind] = useState<"private" | "team">("team");
  const [to, setTo] = useState("");
  const [body, setBody] = useState("");
  const [noteKey, setNoteKey] = useState(newKey);
  const [asked, setAsked] = useState<{ id: string; name: string } | null>(null);
  const [askedQ, setAskedQ] = useState("");
  const [question, setQuestion] = useState("");
  const [qKey, setQKey] = useState(newKey);
  const { run, node } = useRunner();
  const ask = useStaffAsk();
  const [choose, chooseNode] = useChoose();

  const recipients = useMemo(() => {
    const m = new Map<string, string>();
    if (t.assignee && t.assignee !== userId && t.assignee !== t.requester) m.set(String(t.assignee), `${t.assignee_name ?? "—"} (المسؤول الحالي)`);
    for (const x of (d.managers ?? []) as Row[]) if (!m.has(String(x.id))) m.set(String(x.id), String(x.name ?? "—"));
    return [...m.entries()];
  }, [d, t, userId]);
  const infoCands = useLoad(
    () => (open && t.scope === "school" && askedQ.trim().length >= 2 ? peoplePick({ purpose: "support_info", school: String(t.school_id), org: String(t.org_id), post: String(t.id), q: askedQ.trim() }) : Promise.resolve([] as Row[])),
    [askedQ, open, t.scope, t.school_id, t.org_id, t.id],
  );

  const addNote = () =>
    run(async () => {
      await supportAddNote(String(t.id), kind, kind === "private" ? to || null : null, body, noteKey);
      setBody(""); setNoteKey(newKey());
      onChange();
    }, "حُفظت الملاحظة");
  const requestInfo = () =>
    run(async () => {
      await supportRequestInfo(String(t.id), asked!.id, question, qKey);
      setAsked(null); setAskedQ(""); setQuestion(""); setQKey(newKey());
      onChange();
    }, "أُرسل طلب الإفادة");
  const cancelInfo = (id: string) =>
    void (async () => {
      if (!(await ask.confirm("إلغاء طلب الإفادة؟"))) return;
      await run(() => supportInfoCancel(id).then(() => onChange()), "أُلغي الطلب");
    })();

  return (
    <OpPanel title="داخلي — لا يراه مقدم الطلب">
      {node}
      <AppText variant="micro" color={T.text2}>لا تظهر هذه الأقسام في التصدير ولا في نص الإشعارات.</AppText>

      <AppText weight="semibold" color={T.ink} style={{ fontSize: 13 }}>طلبات الإفادة</AppText>
      {!(d.info as Row[]).length ? <AppText variant="micro" color={T.text2}>لا توجد طلبات إفادة.</AppText> : null}
      {(d.info as Row[]).map((r) => (
        <View key={String(r.id)} style={st.infoRow}>
          <View style={{ flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: 6 }}>
            <AppText variant="micro" color={T.text2} style={{ flex: 1 }}>من {r.by_name ?? "—"} إلى {r.to_name ?? "—"} · {dt(r.created_at as string)}</AppText>
            <SBadge label={INFO_STATUS[String(r.status)] ?? String(r.status)} tone={infoTone(String(r.status))} />
          </View>
          <AppText color={T.ink} style={{ fontSize: 13, lineHeight: 19 }}>السؤال: {r.question}</AppText>
          {r.answer ? <AppText color={T.ink} style={st.answer}>الإفادة: {r.answer}</AppText> : null}
          {r.status === "open" ? <Button title="إلغاء الطلب" variant="secondary" onPress={() => cancelInfo(String(r.id))} /> : null}
        </View>
      ))}
      {open && t.scope === "school" ? (
        <View style={st.box}>
          <AppText variant="label" color={T.ink}>طلب إفادة من شخص <AppText variant="micro" color={T.text2}>— يرى سؤالك فقط ويرد عليه، دون التذكرة أو بيانات أطرافها</AppText></AppText>
          {asked ? (
            <View style={st.who}>
              <AppText color={T.ink} style={{ flex: 1, fontSize: 13 }}>{asked.name}</AppText>
              <Button title="إزالة" variant="secondary" onPress={() => setAsked(null)} />
            </View>
          ) : (
            <>
              <SSearch value={askedQ} onChange={setAskedQ} placeholder="ابحث بالاسم (حرفان على الأقل)" label="من تُطلب إفادته" />
              {(infoCands.data ?? []).map((c) => (
                <Button key={String(c.user_id ?? c.id)} variant="secondary" title={`${c.name}${c.school_name ? ` · ${c.school_name}` : ""}`}
                  onPress={() => { setAsked({ id: String(c.user_id ?? c.id), name: String(c.name) }); setAskedQ(""); }} />
              ))}
              {askedQ.trim().length >= 2 && !infoCands.loading && !(infoCands.data ?? []).length ? <AppText variant="micro" color={T.text2}>لا يوجد مؤهلون بهذا الاسم.</AppText> : null}
            </>
          )}
          <TextField label="السؤال أو الجزء المطلوب الإفادة عنه" placeholder="اكتب السؤال أو الجزء الذي تريد مشاركته فقط" value={question} onChangeText={setQuestion} multiline />
          <Button title="إرسال طلب الإفادة" variant="secondary" disabled={!asked || question.trim().length < 3} onPress={() => void requestInfo()} />
        </View>
      ) : null}

      <View style={st.section}>
        <AppText weight="semibold" color={T.ink} style={{ fontSize: 13 }}>الملاحظات</AppText>
        {!(d.notes as Row[]).length ? <AppText variant="micro" color={T.text2}>لا توجد ملاحظات.</AppText> : null}
        {(d.notes as Row[]).map((n) => (
          <View key={String(n.id)} style={[st.noteRow, n.kind === "private" ? st.notePrivate : null]}>
            <View style={{ flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: 6 }}>
              <SBadge label={n.kind === "private" ? "ملاحظة خاصة" : "ملاحظة الفريق"} tone={n.kind === "private" ? "amber" : "muted"} />
              <AppText variant="micro" color={T.text2} style={{ flex: 1 }}>{n.author_name ?? "—"}{n.kind === "private" ? ` ← ${n.recipient_name ?? "—"}` : ""} · {dt(n.created_at as string)}</AppText>
            </View>
            <AppText color={T.ink} style={{ fontSize: 13, lineHeight: 19 }}>{n.body}</AppText>
          </View>
        ))}
        {open ? (
          <View style={st.box}>
            <Button title={kind === "team" ? "ملاحظة الفريق — يراها مديرو التذكرة والمسؤول الحالي" : "ملاحظة خاصة — يراها كاتبها ومستلمها فقط"} variant="secondary"
              onPress={() => choose("نوع الملاحظة", ["ملاحظة الفريق — يراها مديرو التذكرة والمسؤول الحالي", "ملاحظة خاصة — يراها كاتبها ومستلمها فقط"], (l) => setKind(l.startsWith("ملاحظة خاصة") ? "private" : "team"))} />
            {kind === "private" ? (
              <Button title={to ? recipients.find(([id]) => id === to)?.[1] ?? "—" : "اختر المستلم"} variant="secondary"
                onPress={() => choose("مستلم الملاحظة", recipients.map(([, name]) => name), (l) => setTo(recipients.find(([, name]) => name === l)?.[0] ?? ""))} />
            ) : null}
            <TextField label="نص الملاحظة" value={body} onChangeText={setBody} multiline />
            <AppText variant="micro" color={T.text2}>{kind === "private" ? "تبقى مرتبطة بهذا المستلم؛ تغيير المسؤول لاحقًا لا يكشفها للمسؤول الجديد." : "يراها المسؤول الحالي ومن يُسند إليه لاحقًا."}</AppText>
            <Button title="حفظ الملاحظة" variant="secondary" disabled={!body.trim() || (kind === "private" && !to)} onPress={() => void addNote()} />
          </View>
        ) : null}
      </View>
      {ask.node}
      {chooseNode}
    </OpPanel>
  );
}

/** طلبات الإفادة الموجهة إليّ — أرى السؤال فقط (InfoInbox في الويب). */
export function SpInfoInbox() {
  const q = useLoad(() => supportInfoInbox(), []);
  const [ans, setAns] = useState<Record<string, string>>({});
  const { run, node } = useRunner();
  const answer = (id: string) =>
    run(async () => {
      await supportInfoAnswer(id, ans[id] ?? "");
      q.reload();
    }, "أُرسلت الإفادة");

  if (q.error) return <Notice tone="error">تعذّر تحميل طلبات الإفادة</Notice>;
  if (!q.loading && !q.data?.length) return <OpEmpty title="لا توجد طلبات إفادة" hint="عندما يطلب منك فريق الدعم معلومة تظهر هنا." />;
  return (
    <View style={{ gap: 10 }}>
      {node}
      {q.loading ? <AppText color={T.text2} align="center">جارٍ التحميل…</AppText> : null}
      {(q.data ?? []).map((r) => (
        <View key={String(r.id)} style={st.inboxRow}>
          <View style={{ flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: 6 }}>
            <AppText variant="micro" color={T.text2} style={{ flex: 1 }}>طلب إفادة من {r.asked_by_name ?? "—"} · {r.school_name} · ⁦{r.ref}⁩ · {dt(r.created_at as string)}</AppText>
            <SBadge label={INFO_STATUS[String(r.status)] ?? String(r.status)} tone={infoTone(String(r.status))} />
          </View>
          <AppText weight="semibold" color={T.ink} style={{ fontSize: 13, lineHeight: 19 }}>{r.question}</AppText>
          {r.answer ? <AppText color={T.ink} style={st.answer}>إفادتك: {r.answer}</AppText> : null}
          {r.status === "open" ? (
            <View style={{ gap: 8 }}>
              <TextField label="إفادتك" value={ans[String(r.id)] ?? ""} onChangeText={(v) => setAns({ ...ans, [String(r.id)]: v })} multiline />
              <Button title="إرسال الإفادة" disabled={!(ans[String(r.id)] ?? "").trim()} onPress={() => void answer(String(r.id))} />
            </View>
          ) : null}
        </View>
      ))}
    </View>
  );
}

const st = StyleSheet.create({
  section: { gap: 8, borderTopWidth: 1, borderTopColor: T.hairline, paddingTop: 10 },
  box: { gap: 8, backgroundColor: T.well, borderRadius: 12, padding: 10 },
  infoRow: { gap: 6, borderWidth: 1, borderColor: T.hairline, borderRadius: 12, padding: 10, backgroundColor: "#FFFFFF" },
  noteRow: { gap: 6, borderWidth: 1, borderColor: T.hairline, borderRadius: 12, padding: 10, backgroundColor: T.well },
  notePrivate: { borderColor: T.amberText, backgroundColor: T.amberWash },
  answer: { fontSize: 13, lineHeight: 19, backgroundColor: T.well, borderRadius: 8, padding: 8 },
  who: { flexDirection: "row", alignItems: "center", gap: 8, backgroundColor: "#FFFFFF", borderRadius: 999, paddingHorizontal: 12, paddingVertical: 6 },
  inboxRow: { gap: 8, borderWidth: 1, borderColor: T.hairline, borderRadius: 14, padding: 12, backgroundColor: "#FFFFFF" },
});
