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
import { newKey, OpEmpty, OpPanel } from "./shared";
import { INFO_STATUS } from "./sp-shared";
import { t as tr, useLang } from "../../../i18n";
import { useTheme, type Theme } from "../../../theme/ThemeProvider";
import { fmtDate, fmtNumber, isolate } from "../../../i18n/core";

const dt = (d?: string | null) => d ? fmtDate(d, { calendar: "gregory", dateStyle: "medium", timeStyle: "short" }) : "—";

const infoTone = (s: string) => (s === "answered" ? "mint" : s === "open" ? "amber" : "muted") as "mint" | "amber" | "muted";

/** داخلي — لا يراه مقدم الطلب: طلبات الإفادة + الملاحظات. */
export function SpInternalPanel({ d, userId, onChange }: { d: Row; userId: string; onChange: () => void }) {
  const th = useTheme();
  const lang = useLang();
  const st = React.useMemo(() => mk_st(th), [th]);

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
    if (t.assignee && t.assignee !== userId && t.assignee !== t.requester) m.set(String(t.assignee), tr("wp2.spInt.1", { p0: t.assignee_name ?? "—" }));
    for (const x of (d.managers ?? []) as Row[]) if (!m.has(String(x.id))) m.set(String(x.id), String(x.name ?? "—"));
    return [...m.entries()];
  }, [d, t, userId, lang]);
  const infoCands = useLoad(
    () => (open && t.scope === "school" && askedQ.trim().length >= 2 ? peoplePick({ purpose: "support_info", school: String(t.school_id), org: String(t.org_id), post: String(t.id), q: askedQ.trim() }) : Promise.resolve([] as Row[])),
    [askedQ, open, t.scope, t.school_id, t.org_id, t.id],
  );

  const addNote = () =>
    run(async () => {
      await supportAddNote(String(t.id), kind, kind === "private" ? to || null : null, body, noteKey);
      setBody(""); setNoteKey(newKey());
      onChange();
    }, tr("wp2.spInt.2"));
  const requestInfo = () =>
    run(async () => {
      await supportRequestInfo(String(t.id), asked!.id, question, qKey);
      setAsked(null); setAskedQ(""); setQuestion(""); setQKey(newKey());
      onChange();
    }, tr("wp2.spInt.3"));
  const cancelInfo = (id: string) =>
    void (async () => {
      if (!(await ask.confirm(tr("wp2.spInt.4")))) return;
      await run(() => supportInfoCancel(id).then(() => onChange()), tr("wp2.mtDet.36"));
    })();

  return (
    <OpPanel title={tr("wp2.spInt.5")}>
      {node}
      <AppText variant="micro" color={th.s.text2}>{tr("wp2.spInt.26")}</AppText>

      <AppText weight="semibold" color={th.s.ink} style={{ fontSize: 13 }}>{tr("wp2.spInt.27")}</AppText>
      {!(d.info as Row[]).length ? <AppText variant="micro" color={th.s.text2}>{tr("wp2.spInt.28")}</AppText> : null}
      {(d.info as Row[]).map((r) => (
        <View key={String(r.id)} style={st.infoRow}>
          <View style={{ flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: 6 }}>
            <AppText variant="micro" color={th.s.text2} style={{ flex: 1 }}>{tr("wp2.extra.59", { p0: r.by_name ?? "—", p1: r.to_name ?? "—", p2: dt(r.created_at as string) })}</AppText>
            <SBadge label={INFO_STATUS[String(r.status)] ?? String(r.status)} tone={infoTone(String(r.status))} />
          </View>
          <AppText color={th.s.ink} style={{ fontSize: 13, lineHeight: 19 }}>{tr("wp2.extra.60", { p0: r.question })}</AppText>
          {r.answer ? <AppText color={th.s.ink} style={st.answer}>{tr("wp2.extra.61", { p0: r.answer })}</AppText> : null}
          {r.status === "open" ? <Button title={tr("wp2.mtDet.34")} variant="secondary" onPress={() => cancelInfo(String(r.id))} /> : null}
        </View>
      ))}
      {open && t.scope === "school" ? (
        <View style={st.box}>
          <AppText variant="label" color={th.s.ink}>{tr("wp2.spInt.29")} <AppText variant="micro" color={th.s.text2}>{tr("wp2.spInt.30")}</AppText></AppText>
          {asked ? (
            <View style={st.who}>
              <AppText color={th.s.ink} style={{ flex: 1, fontSize: 13 }}>{asked.name}</AppText>
              <Button title={tr("wp2.mtBus.34")} variant="secondary" onPress={() => setAsked(null)} />
            </View>
          ) : (
            <>
              <SSearch value={askedQ} onChange={setAskedQ} placeholder={tr("wp2.spInt.6")} label={tr("wp2.spInt.7")} />
              {(infoCands.data ?? []).map((c) => (
                <Button key={String(c.user_id ?? c.id)} variant="secondary" title={`${c.name}${c.school_name ? ` · ${c.school_name}` : ""}`}
                  onPress={() => { setAsked({ id: String(c.user_id ?? c.id), name: String(c.name) }); setAskedQ(""); }} />
              ))}
              {askedQ.trim().length >= 2 && !infoCands.loading && !(infoCands.data ?? []).length ? <AppText variant="micro" color={th.s.text2}>{tr("wp2.spInt.31")}</AppText> : null}
            </>
          )}
          <TextField label={tr("wp2.spInt.8")} placeholder={tr("wp2.spInt.9")} value={question} onChangeText={setQuestion} multiline />
          <Button title={tr("wp2.spInt.10")} variant="secondary" disabled={!asked || question.trim().length < 3} onPress={() => void requestInfo()} />
        </View>
      ) : null}

      <View style={st.section}>
        <AppText weight="semibold" color={th.s.ink} style={{ fontSize: 13 }}>{tr("wp2.spInt.32")}</AppText>
        {!(d.notes as Row[]).length ? <AppText variant="micro" color={th.s.text2}>{tr("wp2.spInt.33")}</AppText> : null}
        {(d.notes as Row[]).map((n) => (
          <View key={String(n.id)} style={[st.noteRow, n.kind === "private" ? st.notePrivate : null]}>
            <View style={{ flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: 6 }}>
              <SBadge label={n.kind === "private" ? tr("wp2.spInt.11") : tr("wp2.spInt.12")} tone={n.kind === "private" ? "amber" : "muted"} />
              <AppText variant="micro" color={th.s.text2} style={{ flex: 1 }}>{n.author_name ?? "—"}{n.kind === "private" ? ` ← ${n.recipient_name ?? "—"}` : ""} · {dt(n.created_at as string)}</AppText>
            </View>
            <AppText color={th.s.ink} style={{ fontSize: 13, lineHeight: 19 }}>{n.body}</AppText>
          </View>
        ))}
        {open ? (
          <View style={st.box}>
            <Button title={kind === "team" ? tr("wp2.spInt.13") : tr("wp2.spInt.14")} variant="secondary"
              onPress={() => choose(tr("wp2.spInt.15"), [tr("wp2.spInt.13"), tr("wp2.spInt.14")], (l) => setKind(l.startsWith(tr("wp2.spInt.11")) ? "private" : "team"))} />
            {kind === "private" ? (
              <Button title={to ? recipients.find(([id]) => id === to)?.[1] ?? "—" : tr("wp2.spInt.16")} variant="secondary"
                onPress={() => choose(tr("wp2.spInt.17"), recipients.map(([, name]) => name), (l) => setTo(recipients.find(([, name]) => name === l)?.[0] ?? ""))} />
            ) : null}
            <TextField label={tr("wp2.spInt.18")} value={body} onChangeText={setBody} multiline />
            <AppText variant="micro" color={th.s.text2}>{kind === "private" ? tr("wp2.spInt.19") : tr("wp2.spInt.20")}</AppText>
            <Button title={tr("wp2.wa.45")} variant="secondary" disabled={!body.trim() || (kind === "private" && !to)} onPress={() => void addNote()} />
          </View>
        ) : null}
      </View>
      {ask.node}
      {chooseNode}
    </OpPanel>
  );
}

/** طلبات الإفادة الموجهة إليّ — أرى السؤال فقط (InfoInbox في الويب). */
export function SpInfoInbox() {  const th = useTheme(); useLang();
  const st = React.useMemo(() => mk_st(th), [th]);

  const q = useLoad(() => supportInfoInbox(), []);
  const [ans, setAns] = useState<Record<string, string>>({});
  const { run, node } = useRunner();
  const answer = (id: string) =>
    run(async () => {
      await supportInfoAnswer(id, ans[id] ?? "");
      q.reload();
    }, tr("wp2.spInt.21"));

  if (q.error) return <Notice tone="error">{tr("wp2.spInt.34")}</Notice>;
  if (!q.loading && !q.data?.length) return <OpEmpty title={tr("wp2.spInt.22")} hint={tr("wp2.spInt.23")} />;
  return (
    <View style={{ gap: 10 }}>
      {node}
      {q.loading ? <AppText color={th.s.text2} align="center">{tr("wp2.wa.88")}</AppText> : null}
      {(q.data ?? []).map((r) => (
        <View key={String(r.id)} style={st.inboxRow}>
          <View style={{ flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: 6 }}>
            <AppText variant="micro" color={th.s.text2} style={{ flex: 1 }}>{tr("wp2.extra.62", { p0: r.asked_by_name ?? "—", p1: r.school_name, p2: r.ref, p3: dt(r.created_at as string) })}</AppText>
            <SBadge label={INFO_STATUS[String(r.status)] ?? String(r.status)} tone={infoTone(String(r.status))} />
          </View>
          <AppText weight="semibold" color={th.s.ink} style={{ fontSize: 13, lineHeight: 19 }}>{r.question}</AppText>
          {r.answer ? <AppText color={th.s.ink} style={st.answer}>{tr("wp2.extra.63", { p0: r.answer })}</AppText> : null}
          {r.status === "open" ? (
            <View style={{ gap: 8 }}>
              <TextField label={tr("wp2.spInt.24")} value={ans[String(r.id)] ?? ""} onChangeText={(v) => setAns({ ...ans, [String(r.id)]: v })} multiline />
              <Button title={tr("wp2.spInt.25")} disabled={!(ans[String(r.id)] ?? "").trim()} onPress={() => void answer(String(r.id))} />
            </View>
          ) : null}
        </View>
      ))}
    </View>
  );
}

const mk_st = (th: Theme) => StyleSheet.create({
  section: { gap: 8, borderTopWidth: 1, borderTopColor: th.s.hairline, paddingTop: 10 },
  box: { gap: 8, backgroundColor: th.s.well, borderRadius: 12, padding: 10 },
  infoRow: { gap: 6, borderWidth: 1, borderColor: th.s.hairline, borderRadius: 12, padding: 10, backgroundColor: th.s.surface },
  noteRow: { gap: 6, borderWidth: 1, borderColor: th.s.hairline, borderRadius: 12, padding: 10, backgroundColor: th.s.well },
  notePrivate: { borderColor: th.s.amberText, backgroundColor: th.s.amberWash },
  answer: { fontSize: 13, lineHeight: 19, backgroundColor: th.s.well, borderRadius: 8, padding: 8 },
  who: { flexDirection: "row", alignItems: "center", gap: 8, backgroundColor: th.s.surface, borderRadius: 999, paddingHorizontal: 12, paddingVertical: 6 },
  inboxRow: { gap: 8, borderWidth: 1, borderColor: th.s.hairline, borderRadius: 14, padding: 12, backgroundColor: th.s.surface },
});
