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
import { FactGrid, newKey, OpPanel } from "./shared";
import { MQ_OUTCOMES, MQ_STATE, mqDur, mqOutcomeLabel } from "./mq-shared";
import { MqDir } from "./mq-calls";
import { SP_PRIO } from "./sp-shared";
import { t as tr, useLang } from "../../../i18n";
import { useTheme, type Theme } from "../../../theme/ThemeProvider";
import { fmtDate, fmtNumber, isolate } from "../../../i18n/core";

const dt = (d?: string | null) => d ? fmtDate(d, { calendar: "gregory", dateStyle: "medium", timeStyle: "short" }) : "—";
const ltr = (v: unknown) => isolate(typeof v === "number" ? fmtNumber(v) : String(v ?? ""));

function MqPendingForCall({ callId, onLinked }: { callId: string; onLinked: () => void }) {
  const th = useTheme();
  useLang();
  const st = React.useMemo(() => mk_st(th), [th]);

  const q = useLoad(() => mqPendingTickets(callId), [callId]);
  const { run, node } = useRunner();
  if (!q.data?.length) return null;
  return (
    <View style={st.pending}>
      {node}
      <AppText weight="semibold" color={th.s.ink} style={{ fontSize: 13 }}>{tr("wp2.mqCd.58")}</AppText>
      {q.data.map((t) => (
        <View key={String(t.ticket_id)} style={st.rowBetween}>
          <AppText color={th.s.ink} style={{ flex: 1, fontSize: 12.5 }}>{ltr(t.ref)} — {t.title} <AppText variant="micro" color={th.s.text2}>({t.school})</AppText></AppText>
          <Button title={tr("wp2.mqCd.1")} variant="secondary" onPress={() => void run(() => mqCallLinkTicket(callId, String(t.ticket_id)).then(() => { q.reload(); onLinked(); }), tr("wp2.mqCd.2"))} />
        </View>
      ))}
    </View>
  );
}

export function MqCallDetail({ id, caps, onBack }: { id: string; caps: MqCaps; onBack: () => void }) {
  const th = useTheme();
  useLang();
  const st = React.useMemo(() => mk_st(th), [th]);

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

  if (q.loading && !c) return <AppText color={th.s.text2} align="center" style={{ paddingVertical: 24 }}>{tr("wp2.wa.88")}</AppText>;
  if (q.error || !c) return (
    <View style={{ gap: 10 }}>
      <Button title={tr("wp2.mqCd.3")} variant="secondary" onPress={onBack} />
      <Notice tone="error">{tr("wp2.mqCd.59")}</Notice>
    </View>
  );
  const canDo = c.can as Row;

  const rec = (mode2: "listen" | "download") =>
    void run(async () => {
      const token = await mqRecTicket(id, mode2);
      await Linking.openURL(`${VPS_PLATFORM_URL}/api/public/maqsam/recording?t=${encodeURIComponent(token)}`);
    }, mode2 === "listen" ? tr("wp2.mqCd.4") : tr("wp2.mqCd.5"));

  return (
    <View style={{ gap: 12 }}>
      <Button title={tr("wp2.mqCd.3")} variant="secondary" onPress={onBack} />
      {node}
      <OpPanel title={tr("wp2.mqCd.6", { p0: ltr(c.other_number ?? "—") })}>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
          <MqDir r={c} />
          <SBadge label={MQ_STATE[String(c.state)] ?? String(c.state)} tone="muted" />
        </View>
        <FactGrid facts={[
          [tr("wp2.mqCd.7"), ltr(c.other_number ?? "—")],
          [tr("wp2.mqCd.8"), `${dt(c.started_at as string)} — ${mqDur(Number(c.duration ?? 0))}`],
          [tr("wp2.auOv.12"), MQ_STATE[String(c.state)] ?? String(c.state)],
          [tr("wp2.wa.62"), (c.agent as string) ?? tr("wp2.mqCd.9")],
          [tr("wp2.mqCd.10"), ltr(c.service_number ?? "—")],
        ]} />
      </OpPanel>

      <OpPanel title={tr("wp2.wa.66")}>
        {canDo.set_school ? (
          <Button variant="secondary" title={c.school ? String(c.school) : tr("wp2.mqCd.11")} disabled={busy}
            onPress={() => choose(tr("wp2.mqCd.12"), (caps.link_schools ?? []).map((s) => s.name), (l) => {
              const s = (caps.link_schools ?? []).find((x) => x.name === l);
              if (s) void run(() => mqCallSetSchool(id, s.id).then(refresh), tr("wp2.mqCd.13"));
            })} />
        ) : (
          <AppText color={th.s.ink} style={{ fontSize: 13 }}>{(c.school as string) ?? tr("wp2.mqCd.14")}</AppText>
        )}
        <AppText variant="micro" color={th.s.text2}>{tr("wp2.mqCd.60")}</AppText>
      </OpPanel>

      <OpPanel title={tr("wp2.mqCd.15")}>
        {!(c.matches as Row[]).length ? <AppText variant="micro" color={th.s.text2}>{tr("wp2.mqCd.61")}</AppText> : null}
        {(c.matches as Row[]).length > 1 && !c.contact_kind ? <AppText color={th.s.amberText} style={{ fontSize: 12.5 }}>{tr("wp2.mqCd.62")}</AppText> : null}
        {(c.matches as Row[]).map((m) => (
          <View key={String(m.kind) + String(m.id)} style={st.match}>
            <View style={{ flex: 1, gap: 2 }}>
              <View style={{ flexDirection: "row", alignItems: "center", gap: 6, flexWrap: "wrap" }}>
                <AppText weight="semibold" color={th.s.ink} style={{ fontSize: 13 }}>{m.name}</AppText>
                <SBadge label={m.kind === "guardian" ? tr("wp2.mqCd.16") : m.kind === "employee" ? tr("wp2.mqCd.17") : tr("wp2.mqCd.18")} tone="muted" />
                {m.school ? <AppText variant="micro" color={th.s.text2}>— {m.school}</AppText> : null}
              </View>
              {(m.children as Row[] | undefined)?.length ? (
                <AppText variant="micro" color={th.s.text2}>{tr("wp2.extra.25", { p0: (m.children as Row[]).map((k) => `${k.name} (${k.school})`).join(tr("wp2.wa.67")) })}</AppText>
              ) : null}
            </View>
            {canDo.link ? (
              c.contact_kind === m.kind && c.contact_id === m.id ? (
                <SBadge label={tr("wp2.mqCd.19")} tone="mint" />
              ) : (
                <Button title={tr("wp2.mqCd.20")} variant="secondary" disabled={busy} onPress={() => void run(() => mqCallSetContact(id, String(m.kind), String(m.id)).then(refresh), tr("wp2.mqCd.21"))} />
              )
            ) : null}
          </View>
        ))}
        {canDo.link && c.phone_norm ? (
          !scOpen ? (
            <Button title={tr("wp2.mqCd.22")} variant="secondary" onPress={() => setScOpen(true)} />
          ) : (
            <View style={{ gap: 8 }}>
              <TextField label={tr("wp2.mqCd.23")} value={scName} onChangeText={setScName} />
              <TextField label={tr("wp2.mqCd.24")} value={scNote} onChangeText={setScNote} />
              <Button title={tr("wp2.wa.55")} disabled={!scName.trim()} onPress={() => void run(async () => {
                await mqContactSave(id, scName, scNote);
                setScOpen(false); setScName(""); setScNote(""); refresh();
              }, tr("wp2.mqCd.25"))} />
            </View>
          )
        ) : null}
      </OpPanel>

      {canDo.listen || canDo.download ? (
        <OpPanel title={tr("wp2.mqCd.26")}>
          <View style={st.row}>
            {canDo.listen ? <Button title={tr("wp2.mqCd.27")} variant="secondary" onPress={() => rec("listen")} /> : null}
            {canDo.download ? <Button title={tr("wp2.mqCd.28")} variant="secondary" onPress={() => rec("download")} /> : null}
          </View>
          <AppText variant="micro" color={th.s.text2}>{tr("wp2.mqCd.63")}</AppText>
        </OpPanel>
      ) : null}

      <OpPanel title={tr("wp2.mqCd.29")}>
        {(c.tickets as Row[]).length ? (c.tickets as Row[]).map((t) => (
          <AppText key={String(t.id)} color={th.s.ink} style={{ fontSize: 13 }}>{ltr(t.ref)} — {t.title}</AppText>
        )) : <AppText variant="micro" color={th.s.text2}>{tr("wp2.mqCd.64")}</AppText>}
        <AppText variant="micro" color={th.s.text2}>{tr("wp2.mqCd.65")}</AppText>
        {canDo.link ? <MqPendingForCall callId={id} onLinked={refresh} /> : null}
        {canDo.link ? (
          <>
            <View style={st.row}>
              <Button title={tr("wp2.mqCd.30")} variant={mode === "new" ? "primary" : "secondary"} onPress={() => setMode(mode === "new" ? "" : "new")} />
              <Button title={tr("wp2.mqCd.31")} variant={mode === "link" ? "primary" : "secondary"} onPress={() => setMode(mode === "link" ? "" : "link")} />
            </View>
            {mode === "new" ? (
              <View style={{ gap: 8 }}>
                {!c.school_id ? <AppText color={th.s.danger} style={{ fontSize: 12.5 }}>{tr("wp2.mqCd.66")}</AppText> : null}
                <TextField label={tr("wp2.mqCd.32")} value={title} onChangeText={setTitle} />
                <TextField label={tr("wp2.mqCd.33")} value={body} onChangeText={setBody} multiline />
                <Button variant="secondary" title={tr("wp2.mqCd.34", { p0: SP_PRIO[prio] })}
                  onPress={() => choose(tr("wp2.auRul.4"), Object.values(SP_PRIO), (l) => setPrio(Object.entries(SP_PRIO).find(([, v]) => v === l)?.[0] ?? "normal"))} />
                <Button title={tr("wp2.mqCd.35")} disabled={busy || !c.school_id || title.trim().length < 3}
                  onPress={() => void run(() => mqCallOpenTicket(id, title.trim(), body.trim() || title.trim(), prio, tKey).then(() => { setMode(""); refresh(); }), tr("wp2.mqCd.36"))} />
              </View>
            ) : null}
            {mode === "link" ? (
              <View style={{ gap: 8 }}>
                <SSearch value={tsearch} onChange={setTsearch} placeholder={tr("wp2.mqCd.37")} label={tr("wp2.mqCd.38")} />
                {(found.data ?? []).map((t) => (
                  <View key={String(t.id)} style={st.rowBetween}>
                    <AppText color={th.s.ink} style={{ flex: 1, fontSize: 12.5 }}>{ltr(t.ref)} — {t.title}{t.school ? <AppText variant="micro" color={th.s.text2}> ({t.school})</AppText> : null}</AppText>
                    <Button title={tr("wp2.mqCd.39")} variant="secondary" disabled={busy} onPress={() => void run(() => mqCallLinkTicket(id, String(t.id)).then(refresh), tr("wp2.mqCd.40"))} />
                  </View>
                ))}
              </View>
            ) : null}
          </>
        ) : null}
      </OpPanel>

      <OpPanel title={tr("wp2.mqCd.41")}>
        {(c.followups as Row[]).map((f) => (
          <View key={String(f.id)} style={st.rowBetween}>
            <View style={{ flex: 1 }}>
              <AppText color={th.s.ink} style={{ fontSize: 12.5 }}><AppText weight="semibold" color={th.s.ink} style={{ fontSize: 12.5 }}>{mqOutcomeLabel(String(f.outcome))}</AppText>{f.note ? ` — ${f.note}` : ""}</AppText>
              <AppText variant="micro" color={th.s.text2}>{tr("wp2.extra.26", { p0: f.by, p1: dt(f.created_at as string), p2: f.due_at ? tr("wp2.mqCd.42", { p0: dt(f.due_at as string) }) : "", p3: f.assignee ? tr("wp2.mqCd.43", { p0: f.assignee }) : "" })}</AppText>
            </View>
            {f.done_at ? <SBadge label={tr("wp2.mqCd.44")} tone="mint" /> : f.due_at || f.assignee ? (
              <Button title={tr("wp2.mqCd.45")} variant="secondary" onPress={() => void run(() => mqFollowupDone(String(f.id)).then(refresh), tr("wp2.mqCd.46"))} />
            ) : null}
          </View>
        ))}
        {canDo.link ? (
          <View style={{ gap: 8 }}>
            <Button variant="secondary" title={tr("wp2.mqCd.47", { outcome: mqOutcomeLabel(outcome) })} onPress={() => choose(tr("wp2.mqCd.48"), MQ_OUTCOMES.map((o) => mqOutcomeLabel(o)), (l) => setOutcome(MQ_OUTCOMES.find((o) => mqOutcomeLabel(o) === l) ?? l))} />
            <View style={st.row}>
              <View style={{ flex: 1 }}><DateField label={tr("wp2.mqCd.49")} value={dueD} onChange={setDueD} /></View>
              <View style={{ flex: 1 }}><TimeField showLabel label={tr("wp2.mqCd.50")} value={dueT} onChange={setDueT} /></View>
            </View>
            <Button variant="secondary" title={who ? tr("wp2.mqCd.51", { p0: (staff.data ?? []).find((p) => String(p.user_id ?? p.id) === who)?.full_name ?? (staff.data ?? []).find((p) => String(p.user_id ?? p.id) === who)?.name ?? "—" }) : tr("wp2.mqCd.52")}
              onPress={() => choose(tr("wp2.mqCd.53"), [tr("wp2.mqCd.54"), ...(staff.data ?? []).map((p) => String(p.full_name ?? p.name))], (l) => {
                const p = (staff.data ?? []).find((x) => String(x.full_name ?? x.name) === l);
                setWho(p ? String(p.user_id ?? p.id) : "");
              })} />
            <TextField label={tr("wp2.mqCd.55")} value={note} onChangeText={setNote} />
            <Button title={tr("wp2.mqCd.56")} onPress={() => void run(async () => {
              const due = dueD ? new Date(`${dueD}T${dueT || "09:00"}:00+03:00`).toISOString() : null;
              await mqFollowupAdd(id, outcome, note, due, who || null);
              setNote(""); setDueD(""); setDueT(""); refresh();
            }, tr("wp2.mqCd.57"))} />
          </View>
        ) : null}
      </OpPanel>
      {chooseNode}
    </View>
  );
}

const mk_st = (th: Theme) => StyleSheet.create({
  row: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  rowBetween: { flexDirection: "row", alignItems: "center", gap: 8, borderWidth: 1, borderColor: th.s.hairline, borderRadius: 10, padding: 8 },
  match: { flexDirection: "row", alignItems: "center", gap: 8, borderWidth: 1, borderColor: th.s.hairline, borderRadius: 12, padding: 10 },
  pending: { gap: 8, borderWidth: 1, borderStyle: "dashed", borderColor: th.s.border, borderRadius: 12, padding: 10 },
});
