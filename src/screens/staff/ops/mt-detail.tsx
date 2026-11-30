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
import { FactGrid, OpCheck, OpEmpty, OpPanel } from "./shared";
import { MtStatusPill } from "./mt-list";
import { MtNeedPanel } from "./mt-need";
import { BUS_STATUS, EVENT, KIND_LABEL, placeLabel, PRIORITY } from "./mt-shared";
import type { MtKind } from "../../../api/staff-ops";
import { t as tr, useLang } from "../../../i18n";
import { useTheme, type Theme } from "../../../theme/ThemeProvider";
import { fmtDate, fmtNumber, isolate } from "../../../i18n/core";

const dt = (d?: string | null) => d ? fmtDate(d, { calendar: "gregory", dateStyle: "medium", timeStyle: "short" }) : "—";
const dd = (d?: string | null) => d ? fmtDate(d.length === 10 ? d + "T12:00:00" : d, { calendar: "gregory", year: "numeric", month: "numeric", day: "numeric" }) : "—";
const ltr = (v: unknown) => isolate(typeof v === "number" ? fmtNumber(v) : String(v ?? ""));

export function MtRequestDetail({ id, onChanged }: { id: string; onChanged: () => void }) {
  const th = useTheme();
  useLang();
  const st = React.useMemo(() => mk_st(th), [th]);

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

  if (q.error) return <Notice tone="error">{tr("wp2.mtDet.82")}</Notice>;
  if (q.loading || !r) return <AppText variant="micro" color={th.s.text2} style={{ padding: 20 }}>{tr("wp2.wa.88")}</AppText>;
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
      if (res !== "ok") throw new Error(tr("wp2.mtDet.1"));
    }, tr("wp2.mtDet.2"), inv);
  };

  const place: string = r.kind === "bus"
    ? `${r.bus?.code ?? ""}${r.bus?.plate ? ` — ${r.bus.plate}` : ""} (${BUS_STATUS[r.bus?.op_status] ?? "—"})`
    : [r.building && tr("wp2.mtDet.3", { p0: r.building }), r.floor && tr("wp2.mtDet.4", { p0: r.floor }), r.place_type ? placeLabel(String(r.place_type)) : r.place_type, r.place].filter(Boolean).join(" · ");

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
          <AppText weight="bold" color={th.s.text2} style={{ fontSize: 12 }}>{ltr(r.ref)}</AppText>
          <MtStatusPill s={r.status} />
        </View>
        <AppText weight="extrabold" color={th.s.ink} style={{ fontSize: 17, lineHeight: 24 }}>{r.title}</AppText>
        <FactGrid facts={[
          [tr("wp2.mqRep.2"), KIND_LABEL[r.kind as MtKind]],
          [tr("wp2.wa.66"), r.school],
          [tr("wp2.auTpl.24"), `${r.category}${r.subcategory ? ` ← ${r.subcategory}` : ""}`],
          [tr("wp2.auRul.4"), PRIORITY[r.priority]],
          [r.kind === "bus" ? tr("wp2.mtDet.5") : tr("wp2.mtDet.6"), place],
          [tr("wp2.mtDet.7"), r.requester],
          [tr("wp2.mtDet.8"), r.assignee ?? tr("wp2.mtDet.9")],
          [tr("wp2.mtDet.10"), r.visit_at ? dt(r.visit_at) : "—"],
          [tr("wp2.mtDet.11"), dd(r.expected_done)],
          [tr("wp2.mtDet.12"), `${r.progress ?? 0}%`],
          [tr("wp2.mtDet.13"), r.est_cost != null ? tr("wp2.mtDet.14", { p0: r.est_cost }) : "—"],
          [tr("wp2.mtDet.15"), r.actual_cost != null ? tr("wp2.mtDet.14", { p0: r.actual_cost }) : "—"],
        ]} />
        {r.overdue ? <AppText weight="semibold" color={th.s.danger} style={{ fontSize: 13 }}>{tr("wp2.mtDet.83")}</AppText> : null}
        {r.priority === "urgent" && r.status !== "closed" ? (
          <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
            <AlertTriangle size={15} color={th.s.danger} />
            <AppText color={th.s.danger} style={{ fontSize: 12.5 }}>{tr("wp2.mtDet.84")}</AppText>
          </View>
        ) : null}
        {r.reopen_pending ? <View style={st.warn}><AppText color={th.s.amberText} style={{ fontSize: 12.5 }}>{tr("wp2.extra.29", { p0: r.reopen_pending.name, p1: r.reopen_pending.reason })}</AppText></View> : null}
        {r.reopen_cycle > 0 ? <AppText variant="micro" color={th.s.text2}>{tr("wp2.extra.30", { p0: r.reopen_cycle + 1 })}</AppText> : null}
        {r.status === "cancelled" && r.cancel_reason ? <AppText style={{ fontSize: 12.5 }}>{tr("wp2.extra.31", { p0: r.cancel_reason })}</AppText> : null}
        <StaffActions>
          {c.claim ? <Button title={tr("wp2.mtDet.16")} disabled={busy} onPress={() => void act("claim", {}, tr("wp2.mtDet.17"))} /> : null}
          {c.accept ? <Button title={tr("wp2.mtDet.18")} disabled={busy} onPress={() => void act("accept", {}, tr("wp2.mtDet.17"))} /> : null}
          {c.decline ? <Button title={tr("wp2.mtDet.19")} variant="secondary" disabled={busy} onPress={() => void withReason("decline", tr("wp2.mtDet.20"), tr("wp2.mtDet.21"))} /> : null}
          {c.clarify ? <Button title={tr("wp2.mtDet.22")} variant="secondary" disabled={busy} onPress={() => void withReason("clarify", tr("wp2.mtDet.23"), tr("wp2.mtDet.24"))} /> : null}
          {c.reopen ? <Button title={tr("wp2.mtDet.25")} variant="secondary" disabled={busy} onPress={() => void withReason("reopen", tr("wp2.mtDet.26"), tr("wp2.mtDet.27"))} /> : null}
          {c.reopen_decide ? <Button title={tr("wp2.mtDet.28")} disabled={busy} onPress={() => void withReason("reopen_decide", tr("wp2.mtDet.29"), tr("wp2.mtDet.30"), { approve: true })} /> : null}
          {c.reopen_decide ? <Button title={tr("wp2.mtDet.31")} variant="secondary" disabled={busy} onPress={() => void withReason("reopen_decide", tr("wp2.mtDet.32"), tr("wp2.mtDet.33"), { approve: false })} /> : null}
          {c.cancel ? <Button title={tr("wp2.mtDet.34")} variant="ghost" disabled={busy} onPress={() => void withReason("cancel", tr("wp2.mtDet.35"), tr("wp2.mtDet.36"))} /> : null}
        </StaffActions>
      </View>

      <OpPanel title={tr("wp2.mtDet.37")}>
        <AppText style={{ fontSize: 13.5, lineHeight: 21 }}>{r.description}</AppText>
        {r.other_text ? <AppText style={{ fontSize: 13 }}>{tr("wp2.extra.32", { p0: r.other_text })}</AppText> : null}
        {r.impact ? <AppText color={th.s.text2} style={{ fontSize: 13 }}>{tr("wp2.extra.33", { p0: r.impact })}</AppText> : null}
        {r.asset ? <AppText color={th.s.text2} style={{ fontSize: 13 }}>{tr("wp2.extra.34", { p0: r.asset })}</AppText> : null}
        {r.odometer != null ? <AppText color={th.s.text2} style={{ fontSize: 13 }}>{tr("wp2.extra.35", { p0: ltr(r.odometer) })}</AppText> : null}
        {r.bus_location ? <AppText color={th.s.text2} style={{ fontSize: 13 }}>{tr("wp2.extra.36", { p0: r.bus_location })}</AppText> : null}
        {r.visit_window ? <AppText color={th.s.text2} style={{ fontSize: 13 }}>{r.kind === "bus" ? tr("wp2.mtDet.38") : tr("wp2.mtDet.39")}: {r.visit_window}</AppText> : null}
        {r.contact ? <AppText color={th.s.text2} style={{ fontSize: 13 }}>{tr("wp2.extra.37", { p0: r.contact })}</AppText> : null}
        {r.completion_note ? (
          <View style={{ backgroundColor: th.s.well, borderRadius: 12, padding: 12, gap: 4 }}>
            <AppText weight="semibold" color={th.s.ink} style={{ fontSize: 13 }}>{tr("wp2.extra.38", { p0: r.completed_by })}</AppText>
            <AppText style={{ fontSize: 13, lineHeight: 20 }}>{r.completion_note}</AppText>
          </View>
        ) : null}
      </OpPanel>

      {c.decide ? (
        <OpPanel title={tr("wp2.mtDet.40")}>
          <AppText color={th.s.text2} style={{ fontSize: 12.5 }}>{tr("wp2.mtDet.85")}</AppText>
          <TextField label={tr("wp2.mtDet.41")} value={pr.est} onChangeText={(v) => setPr({ ...pr, est: v })} keyboardType="numeric" />
          <StaffActions>
            <Button title={tr("wp2.mtDet.42")} disabled={busy} onPress={() => void act("approve", { actual_cost: pr.est || null }, tr("wp2.mtDet.43"))} />
            <Button title={tr("wp2.mtDet.44")} variant="secondary" disabled={busy} onPress={() => void withReason("return", tr("wp2.mtDet.45"), tr("wp2.mtDet.46"))} />
          </StaffActions>
        </OpPanel>
      ) : null}

      {c.work ? (
        <OpPanel title={tr("wp2.mtDet.47")}>
          <DateField label={tr("wp2.mtDet.10")} value={visitD} onChange={setVisitD} />
          <TimeField showLabel label={tr("wp2.mtDet.48")} value={visitT} onChange={setVisitT} optional />
          <DateField label={tr("wp2.mtDet.11")} value={due} onChange={setDue} />
          <Button title={r.visit_at ? tr("wp2.mtDet.49") : tr("wp2.mtDet.50")} variant="secondary" disabled={!visitD || busy} onPress={async () => {
            const reason = r.visit_at ? await ask.askText({ title: tr("wp2.mtDet.51"), required: true }) : null;
            if (r.visit_at && !reason) return;
            await act("schedule", { visit_at: visitIso(), expected_done: due || null, reason }, r.visit_at ? tr("wp2.mtDet.52") : tr("wp2.mtDet.53"));
          }} />
          <View style={{ flexDirection: "row", gap: 8 }}>
            <View style={{ flex: 1 }}><TextField label={tr("wp2.mtDet.54")} value={pr.progress} onChangeText={(v) => setPr({ ...pr, progress: v })} keyboardType="numeric" /></View>
            <View style={{ flex: 1 }}><TextField label={tr("wp2.mtDet.13")} value={pr.est} onChangeText={(v) => setPr({ ...pr, est: v })} keyboardType="numeric" /></View>
          </View>
          <OpCheck label={tr("wp2.mtDet.55")} checked={pr.waiting} onChange={(v) => setPr({ ...pr, waiting: v })} />
          {r.kind === "bus" ? (
            r.bus_received_at ? <AppText color={th.x.link} style={{ fontSize: 13 }}>{tr("wp2.extra.39", { p0: dt(r.bus_received_at) })}</AppText>
            : c.receive_bus ? (
              <View style={{ gap: 4 }}>
                <Button title={tr("wp2.mtDet.56")} variant="secondary" disabled={busy} onPress={() => void act("receive_bus", { body: txt || null }, tr("wp2.mtDet.57"))} />
                <AppText variant="micro" color={th.s.text2}>{tr("wp2.mtDet.86")}</AppText>
              </View>
            ) : null
          ) : null}
          <TextField label={tr("wp2.mtDet.58")} value={txt} onChangeText={setTxt} multiline />
          <StaffActions>
            <Button title={tr("wp2.mtDet.59")} variant="secondary" disabled={!pr.progress || !txt.trim() || busy} onPress={() => void act("progress", { progress: Number(pr.progress), body: txt, waiting: pr.waiting, est_cost: pr.est || null }, tr("wp2.mtDet.60"))} />
            {c.submit ? <Button title={r.kind === "bus" ? tr("wp2.mtDet.61") : tr("wp2.mtDet.62")} disabled={txt.trim().length < 5 || busy} onPress={() => void act("submit_completion", { body: txt }, r.kind === "bus" ? tr("wp2.mtDet.63") : tr("wp2.mtDet.64"))} /> : null}
          </StaffActions>
          <AppText variant="micro" color={th.s.text2}>{tr("wp2.mtDet.87")}</AppText>
        </OpPanel>
      ) : null}

      {c.assign ? (
        <OpPanel title={r.assignee_id ? tr("wp2.mtDet.65") : tr("wp2.mtDet.66")}>
          {cands.data && !cands.data.length ? (
            <AppText color={th.s.text2} style={{ fontSize: 12.5 }}>{tr("wp2.mtDet.88")}</AppText>
          ) : (
            <View style={{ gap: 8 }}>
              <Button title={assignee ? (cands.data?.find((u) => u.id === assignee)?.name ?? tr("wp2.mqLive.9")) : tr("wp2.mtDet.67")} variant="secondary"
                onPress={() => choose(tr("wp2.mtDet.8"), (cands.data ?? []).filter((u) => u.id !== r.assignee_id).map((u) => tr("wp2.mtDet.68", { p0: u.name, p1: u.open })), (l) => setAssignee((cands.data ?? []).filter((u) => u.id !== r.assignee_id).find((u) => tr("wp2.mtDet.68", { p0: u.name, p1: u.open }) === l)?.id ?? ""))} />
              <Button title={tr("wp2.mtDet.69")} disabled={!assignee || busy} onPress={async () => {
                const reason = r.assignee_id ? await ask.askText({ title: tr("wp2.mtDet.70"), required: true }) : null;
                if (r.assignee_id && !reason) return;
                await act("assign", { user: assignee, reason }, tr("wp2.mtDet.71"), () => setAssignee(""));
              }} />
            </View>
          )}
        </OpPanel>
      ) : null}

      <OpPanel title={tr("wp2.mtDet.72")} count={(r.events as Row[] | undefined)?.length ?? 0}>
        {((r.events as Row[]) ?? []).map((e, i) => (
          <View key={i} style={[st.event, e.internal ? st.eventInternal : null]}>
            <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6, alignItems: "center" }}>
              <AppText weight="semibold" color={th.s.ink} style={{ fontSize: 12 }}>{EVENT[e.action] ?? e.action}</AppText>
              <AppText variant="micro" color={th.s.text2}>{e.actor}</AppText>
              <AppText variant="micro" color={th.s.text2}>{dt(e.at)}</AppText>
              {e.internal ? <View style={st.internalTag}><AppText variant="micro" color={th.s.text2}>{tr("wp2.mtDet.89")}</AppText></View> : null}
            </View>
            {e.body ? <AppText style={{ fontSize: 13, lineHeight: 20 }}>{e.body}</AppText> : null}
            {e.action === "reschedule" && e.before?.visit_at ? <AppText variant="micro" color={th.s.text2}>{tr("wp2.extra.40", { p0: dt(e.before.visit_at), p1: dt(e.after?.visit_at) })}</AppText> : null}
            {(e.action === "progress" || e.action === "waiting") && e.after ? <AppText variant="micro" color={th.s.text2}>{tr("wp2.extra.41", { p0: e.after?.progress })}</AppText> : null}
          </View>
        ))}
        {c.reply ? (
          <View style={{ gap: 8 }}>
            <TextField label={r.status === "clarify" ? tr("wp2.mtDet.73") : tr("wp2.mtDet.74")} value={txt} onChangeText={setTxt} multiline />
            <StaffActions>
              <Button title={r.status === "clarify" ? tr("wp2.mtDet.75") : tr("wp2.wa.50")} disabled={!txt.trim() || busy} onPress={() => void act(internal && c.note ? "note" : "reply", { body: txt }, tr("wp2.mtDet.76"))} />
            </StaffActions>
            {c.note ? <OpCheck label={tr("wp2.mtDet.77")} checked={internal} onChange={setInternal} /> : null}
          </View>
        ) : null}
      </OpPanel>

      <OpPanel title={tr("wp2.mtDet.78")} count={files.length}>
        {!files.length ? <AppText color={th.s.text2} style={{ fontSize: 12.5 }}>{tr("wp2.mtDet.90")}</AppText> : files.map((f: Row) => (
          <View key={f.id} style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
            <Paperclip size={16} color={th.s.text2} />
            <View style={{ flex: 1 }}>
              <AppText weight="semibold" color={th.x.link} style={{ fontSize: 13 }} onPress={() => void openFile(f)}>{f.name}</AppText>
              {f.size_bytes ? <AppText variant="micro" color={th.s.text2}>{tr("wp2.extra.42", { p0: Math.round(f.size_bytes / 1024) })}</AppText> : null}
            </View>
            {c.attach ? <Button title={tr("wp2.mtBus.34")} variant="ghost" disabled={busy} onPress={() => void run(() => mtFileRemove(f.id), tr("wp2.mtDet.79"), inv)} /> : null}
          </View>
        ))}
        {c.attach ? <Button title={tr("wp2.mtDet.80")} variant="secondary" disabled={busy} onPress={() => void attach()} /> : null}
      </OpPanel>

      <MtNeedPanel id={id} />

      <OpPanel title={tr("wp2.mtDet.81")}>
        <AppText style={{ fontSize: 12.5 }}>{tr("wp2.extra.43", { p0: dt(r.created_at) })}</AppText>
        <AppText style={{ fontSize: 12.5 }}>{tr("wp2.extra.44", { p0: r.visit_at ? dt(r.visit_at) : "—" })}</AppText>
        <AppText style={{ fontSize: 12.5 }}>{tr("wp2.extra.45", { p0: dd(r.expected_done) })}</AppText>
        {r.closed_at ? <AppText style={{ fontSize: 12.5 }}>{tr("wp2.extra.46", { p0: dt(r.closed_at) })}</AppText> : null}
        {r.reopen_until && r.status === "closed" ? <AppText style={{ fontSize: 12.5 }}>{tr("wp2.extra.47", { p0: dt(r.reopen_until) })}</AppText> : null}
      </OpPanel>
      {ask.node}
      {chooseNode}
    </View>
  );
}

const mk_st = (th: Theme) => StyleSheet.create({
  headCard: { backgroundColor: th.s.surface, borderRadius: 20, borderWidth: 1, borderColor: th.s.hairline, padding: 14, gap: 10 },
  warn: { backgroundColor: th.s.amberWash, borderRadius: 10, padding: 10 },
  event: { borderWidth: 1, borderColor: th.s.border, borderRadius: 14, padding: 10, gap: 4 },
  eventInternal: { borderStyle: "dashed", backgroundColor: th.s.well },
  internalTag: { backgroundColor: th.s.mint, borderRadius: 6, paddingHorizontal: 6, paddingVertical: 1 },
});
