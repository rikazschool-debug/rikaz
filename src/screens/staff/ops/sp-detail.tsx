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
import { newKey, FactGrid, OpPanel } from "./shared";
import { DEFAULT_SLA, SP_ACT, SP_PRIO, SP_STATUS, SP_TONE, spIsOverdue, spRoleLabel, subLabel, topicName } from "./sp-shared";
import { SpManagePanel } from "./sp-manage";
import { SpInternalPanel } from "./sp-internal";
import { SpFollowersPanel } from "./sp-follow";
import { t as tr, useLang } from "../../../i18n";
import { useTheme, type Theme } from "../../../theme/ThemeProvider";
import { fmtDate, fmtNumber, isolate } from "../../../i18n/core";

const dt = (d?: string | null) => d ? fmtDate(d, { calendar: "gregory", dateStyle: "medium", timeStyle: "short" }) : "—";
const ltr = (v: unknown) => isolate(typeof v === "number" ? fmtNumber(v) : String(v ?? ""));

/** شارة ربط التذكرة بمكالمة مقسم (mq_ticket_call_state). */
export function SpCallLinkState({ id }: { id: string }) {
  useLang();
  const q = useLoad(() => mqTicketCallState(id), [id]);
  if (q.data === "pending") return <SBadge label={tr("wp2.mqLive.6")} tone="amber" />;
  if (q.data === "linked") return <SBadge label={tr("wp2.spDet.1")} tone="blue" />;
  return null;
}

export function SpTicketDetail({ id, orgId, userId, onBack, can }: { id: string; orgId: string | null; userId: string; onBack: () => void; can?: { exportNames?: Set<string> } }) {
  const th = useTheme();
  useLang();
  const st = React.useMemo(() => mk_st(th), [th]);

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

  if (q.loading && !q.data) return <AppText color={th.s.text2} align="center" style={{ paddingVertical: 24 }}>{tr("wp2.wa.88")}</AppText>;
  if (q.error || !q.data) return (
    <View style={{ gap: 10 }}>
      <Button title={tr("wp2.wa.20")} variant="secondary" onPress={onBack} />
      <Notice tone="error">{tr("wp2.spDet.67")}</Notice>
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
      await run(() => supportAction(id, action, Number(t.rev), reason, opts.value || null).then(refresh), tr("wp2.spDet.2"));
    })();
  const send = () =>
    void run(async () => {
      await supportReply(id, reply, key);
      setReply(""); setKey(newKey()); refresh();
    }, tr("wp2.spDet.3"));
  const edit = (m: Row) =>
    void (async () => {
      const body2 = await ask.askText({ title: tr("wp2.spDet.4"), required: true });
      if (!body2) return;
      const reason2 = await ask.askText({ title: tr("wp2.spDet.5"), required: true });
      if (!reason2) return;
      await run(() => supportEditMessage(String(m.id), body2, reason2).then(refresh), tr("wp2.spDet.6"));
    })();
  const history = (m: Row) =>
    void (async () => {
      const rows = await supportMessageHistory(String(m.id)).catch(() => [] as Row[]);
      const lines = rows.map((r) => tr("wp2.spDet.7", { p0: dt(r.created_at as string), p1: r.reason, p2: r.old_body })).join("\n\n");
      await ask.confirm(lines || tr("wp2.spDet.8"), undefined, tr("wp2.spDet.9"));
    })();
  const confirmSolution = () =>
    void (async () => {
      const r = await ask.askText({ title: tr("wp2.spDet.10"), required: false, numeric: true });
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
      if (res !== "ok") throw new Error(tr("wp2.spDet.11"));
      files.reload();
    }, tr("wp2.spDet.12"));
  };
  const openFile = async (f: Row) => {
    const url = await opsFileUrl(String(f.storage_path), String(f.name));
    if (url) await Linking.openURL(url).catch(() => undefined);
  };

  const facts: [string, string | null | undefined][] = [
    [tr("wp2.mtDet.7"), `${t.requester_name ?? "—"} (${spRoleLabel(t.requester_role as string)})`],
    [tr("wp2.wa.66"), t.school_name as string],
    [tr("wp2.auTpl.24"), (t.category as string) ?? tr("wp2.spDet.13")],
    ...(t.topic ? [[tr("wp2.spDet.14"), `${topicName(String(t.topic))} — ${subLabel(String(t.subtopic ?? ""))}`] as [string, string]] : []),
    [tr("wp2.spDet.15"), (t.contact_name as string) || "—"],
    [tr("wp2.spDet.16"), ltr((t.contact_phone as string) || "—")],
    [tr("wp2.spDet.17"), (t.assignee_name as string) ?? tr("wp2.spDet.18")],
    ...(t.linked ? [[tr("wp2.spDet.19"), ltr((t.linked as Row).ref)] as [string, string]] : []),
    ...(t.student_name ? [[tr("wp2.spDet.20"), t.student_name as string] as [string, string]] : []),
    [tr("wp2.spDet.21"), dt(t.created_at as string)],
    [tr("wp2.spDet.22"), dt(t.updated_at as string)],
    ...(t.resolved_at ? [[tr("wp2.spDet.23"), dt(t.resolved_at as string)] as [string, string]] : []),
    ...(t.closed_at ? [[tr("wp2.spDet.24"), dt(t.closed_at as string)] as [string, string]] : []),
    ...(canDo.handle && t.response_due && !t.first_response_at ? [[tr("wp2.spDet.25"), dt(t.response_due as string)] as [string, string]] : []),
    ...(canDo.handle && t.resolve_due && !["resolved", "closed", "cancelled"].includes(t.status) ? [[tr("wp2.spDet.26"), dt(t.resolve_due as string)] as [string, string]] : []),
    ...(t.rating ? [[tr("wp2.spDet.27"), `${t.rating} / 5`] as [string, string]] : []),
  ];

  return (
    <View style={{ gap: 12 }}>
      <Button title={tr("wp2.spDet.28")} variant="secondary" onPress={onBack} />
      {node}
      <OpPanel title={String(t.title)}>
        <View style={st.chips}>
          <AppText variant="micro" color={th.s.text2}>{ltr(t.ref)}</AppText>
          <SpCallLinkState id={String(t.id)} />
          <SBadge label={SP_STATUS[String(t.status)] ?? String(t.status)} tone={SP_TONE[String(t.status)] ?? "muted"} />
          <SBadge label={SP_PRIO[String(t.priority)] ?? String(t.priority)} tone={t.priority === "urgent" || t.priority === "high" ? "danger" : "muted"} />
          {t.scope === "platform" ? <SBadge label={tr("wp2.spDet.29")} tone="blue" /> : null}
          {canDo.handle && spIsOverdue(t) ? <SBadge label={tr("wp2.spDet.30")} tone="danger" /> : null}
        </View>
        <FactGrid facts={facts} />
        {t.status === "waiting_requester" ? (
          <View style={st.pause} accessibilityLabel="pause-reason">
            <AppText weight="semibold" color={th.s.amberText} style={{ fontSize: 12.5 }}>{tr("wp2.extra.48", { p0: t.paused_at ? tr("wp2.spDet.31", { p0: dt(t.paused_at as string) }) : "" })}</AppText>
            <AppText color={th.s.ink} style={{ fontSize: 12.5 }}>{(t.pause_reason as string) ?? "—"}</AppText>
          </View>
        ) : null}
        <AppText color={th.s.ink} style={st.body}>{t.body}</AppText>
        {t.resolution ? <AppText color={th.s.ink} style={st.resolution}>{tr("wp2.extra.49", { p0: t.resolution })}</AppText> : null}
      </OpPanel>

      <View style={st.actions}>
        {canDo.assign && ["new", "waiting_internal", "in_progress"].includes(t.status) && t.assignee !== userId ? <Button title={tr("wp2.spDet.32")} onPress={() => act("claim")} /> : null}
        {canDo.handle && open && t.status !== "resolved" ? (
          <>
            <Button title={tr("wp2.spDet.33")} variant="secondary" onPress={() => act("waiting_requester", { reasonPrompt: tr("wp2.spDet.34") })} />
            <Button title={tr("wp2.spDet.35")} variant="secondary" onPress={() => act("waiting_internal")} />
            <Button title={tr("wp2.spDet.36")} onPress={() => act("resolve", { reasonPrompt: tr("wp2.spDet.37") })} />
          </>
        ) : null}
        {canDo.requester && t.status === "resolved" ? <Button title={tr("wp2.spDet.38")} onPress={confirmSolution} /> : null}
        {canDo.manage && t.status === "resolved" ? <Button title={tr("wp2.wa.52")} variant="secondary" onPress={() => act("close", { confirm: tr("wp2.spDet.39") })} /> : null}
        {(canDo.requester || canDo.manage) && ["resolved", "closed"].includes(t.status) ? (
          <Button title={tr("wp2.spDet.40")} variant="secondary" onPress={() => act("reopen", { reasonPrompt: tr("wp2.spDet.41", { p0: d.reopen_days }) })} />
        ) : null}
        {open && t.status !== "resolved" && (canDo.requester || canDo.manage) ? (
          <Button title={tr("wp2.spDet.42")} variant="secondary" onPress={() => (canDo.manage && !canDo.requester ? act("cancel", { reasonPrompt: tr("wp2.spDet.43") }) : act("cancel", { confirm: tr("wp2.spDet.44") }))} />
        ) : null}
        {canDo.manage && open ? (
          <>
            <Button title={tr("wp2.mqCd.34", { p0: SP_PRIO[String(t.priority)] ?? "" })} variant="secondary"
              onPress={() => choose(tr("wp2.spDet.45"), Object.values(SP_PRIO), (l) => { const k = Object.entries(SP_PRIO).find(([, v]) => v === l)?.[0]; if (k) act("priority", { value: k }); })} />
            <Button title={tr("wp2.auTpl.23", { p0: (t.category as string) ?? tr("wp2.spDet.13") })} variant="secondary"
              onPress={() => choose(tr("wp2.spDet.46"), [tr("wp2.spDet.13"), ...((cats.data ?? []).filter((c) => c.is_active || c.id === t.category_id).map((c) => String(c.name)))], (l) => {
                const c = (cats.data ?? []).find((x) => x.name === l);
                act("category", { value: c ? String(c.id) : "" });
              })} />
          </>
        ) : null}
      </View>

      {canDo.assign || canDo.transfer || canDo.escalate ? <SpManagePanel d={d} onChange={refresh} /> : null}
      <SpFollowersPanel d={d} userId={userId} onChange={refresh} />

      <OpPanel title={tr("wp2.spDet.47")}>
        {!(d.messages as Row[]).length ? <AppText variant="micro" color={th.s.text2}>{tr("wp2.spDet.68")}</AppText> : null}
        {(d.messages as Row[]).map((m) => (
          <View key={String(m.id)} style={[st.msg, !m.is_requester && st.msgSupport]}>
            <View style={{ flexDirection: "row", flexWrap: "wrap", justifyContent: "space-between", gap: 6 }}>
              <AppText weight="semibold" color={th.s.ink} style={{ fontSize: 12 }}>{m.author_name ?? "—"}{m.is_requester ? tr("wp2.spDet.48") : tr("wp2.spDet.49")}</AppText>
              <AppText variant="micro" color={th.s.text2}>{dt(m.created_at as string)}{m.edited_at ? tr("wp2.spDet.50") : ""}</AppText>
            </View>
            <AppText color={th.s.ink} style={{ fontSize: 13, lineHeight: 19 }}>{m.body}</AppText>
            <View style={st.actions}>
              {m.author === userId && open ? <Button title={tr("wp2.spDet.51")} variant="secondary" onPress={() => edit(m)} /> : null}
              {Number(m.revisions) > 0 ? <Button title={tr("wp2.spDet.52", { p0: m.revisions })} variant="secondary" onPress={() => history(m)} /> : null}
            </View>
          </View>
        ))}
        {open && !canDo.reply ? (
          <AppText color={th.s.text2} style={st.readonly}>{tr("wp2.extra.50", { p0: canDo.following ? tr("wp2.spDet.53") : tr("wp2.spDet.54") })}</AppText>
        ) : open ? (
          <View style={{ gap: 8 }}>
            <AppText variant="label" color={th.s.ink}>{tr("wp2.spDet.69")} <AppText variant="micro" color={th.s.text2}>{tr("wp2.spDet.70")}</AppText></AppText>
            <TextField label="" value={reply} onChangeText={setReply} multiline />
            <Button title={tr("wp2.spDet.55")} disabled={!reply.trim()} onPress={send} />
          </View>
        ) : (
          <AppText variant="micro" color={th.s.text2}>{tr("wp2.extra.51", { p0: SP_STATUS[String(t.status)] })}</AppText>
        )}
      </OpPanel>

      {canDo.handle ? <SpInternalPanel d={d} userId={userId} onChange={refresh} /> : null}

      <OpPanel title={tr("wp2.mtDet.78")}>
        {!(files.data ?? []).length ? <AppText variant="micro" color={th.s.text2}>{tr("wp2.spDet.71")}</AppText> : null}
        {(files.data ?? []).map((f) => (
          <Button key={String(f.id)} variant="secondary" title={`${f.name}${f.size ? tr("wp2.spDet.56", { p0: Math.round(Number(f.size) / 1024) }) : ""}`} onPress={() => void openFile(f)} />
        ))}
        {open && canDo.attach ? <Button title={tr("wp2.spDet.57")} onPress={() => void attach()} /> : null}
      </OpPanel>

      <OpPanel title={tr("wp2.spDet.58")}>
        {(d.events as Row[]).map((e, i) => (
          <View key={i} style={st.event}>
            <View style={{ flexDirection: "row", flexWrap: "wrap", justifyContent: "space-between", gap: 6 }}>
              <AppText color={th.s.ink} style={{ fontSize: 12.5, flex: 1 }}>
                <AppText weight="semibold" color={th.s.ink} style={{ fontSize: 12.5 }}>{SP_ACT[String(e.action)] ?? String(e.action)}</AppText>
                {" — "}{e.actor_name ?? tr("wp2.spDet.59")}{e.to ? (e.from ? ` · ${SP_STATUS[String(e.from)]} ← ${SP_STATUS[String(e.to)]}` : ` · ${SP_STATUS[String(e.to)]}`) : ""}
              </AppText>
              <AppText variant="micro" color={th.s.text2}>{dt(e.created_at as string)}</AppText>
            </View>
            {e.details?.reason ? <AppText variant="micro" color={th.s.text2}>{String(e.details.reason)}</AppText> : null}
            {e.action === "priority" ? <AppText variant="micro" color={th.s.text2}>{SP_PRIO[String(e.details.from)]} ← {SP_PRIO[String(e.details.to)]}</AppText> : null}
            {e.details?.name ? <AppText variant="micro" color={th.s.text2}>{String(e.details.name)}</AppText> : null}
            {e.action === "transfer" ? <AppText variant="micro" color={th.s.text2}>{e.details.from_school} ← {e.details.to_school}</AppText> : null}
            {e.action === "department" ? <AppText variant="micro" color={th.s.text2}>{e.details.from ?? tr("wp2.spDet.60")} ← {e.details.to ?? tr("wp2.spDet.60")}</AppText> : null}
            {e.action === "assign" ? <AppText variant="micro" color={th.s.text2}>{e.details.from ?? tr("wp2.spDet.61")} ← {e.details.to ?? tr("wp2.spDet.61")}{e.details.cross_branch ? tr("wp2.spDet.62", { p0: e.details.to_school ?? "—" }) : ""}</AppText> : null}
            {e.action === "info_requested" && e.details?.to ? <AppText variant="micro" color={th.s.text2}>{tr("wp2.extra.52", { p0: String(e.details.to) })}</AppText> : null}
            {e.action === "sla_breach" ? <AppText variant="micro" color={th.s.text2}>{e.details.kind === "response" ? tr("wp2.spDet.63") : tr("wp2.spDet.64")}{e.details.to ? tr("wp2.spDet.65", { p0: e.details.to }) : tr("wp2.spDet.66")}</AppText> : null}
            {e.action === "escalated" ? <AppText variant="micro" color={th.s.text2}>{ltr(e.details.ref)}</AppText> : null}
          </View>
        ))}
      </OpPanel>
      {ask.node}
      {chooseNode}
    </View>
  );
}

const mk_st = (th: Theme) => StyleSheet.create({
  chips: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: 6 },
  pause: { gap: 2, borderWidth: 1, borderColor: th.s.amberText, backgroundColor: th.s.amberWash, borderRadius: 12, padding: 10 },
  body: { fontSize: 13.5, lineHeight: 20, backgroundColor: th.s.well, borderRadius: 12, padding: 10 },
  resolution: { fontSize: 13, lineHeight: 19, borderWidth: 1, borderColor: th.s.primary, borderRadius: 12, padding: 10 },
  actions: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  msg: { gap: 6, borderWidth: 1, borderColor: th.s.hairline, borderRadius: 12, padding: 10, backgroundColor: th.s.surface },
  msgSupport: { backgroundColor: th.s.mint },
  readonly: { fontSize: 12.5, lineHeight: 18, borderWidth: 1, borderStyle: "dashed", borderColor: th.s.border, borderRadius: 12, padding: 10 },
  event: { gap: 3, borderWidth: 1, borderColor: th.s.hairline, borderRadius: 10, padding: 8, backgroundColor: th.s.surface },
});
