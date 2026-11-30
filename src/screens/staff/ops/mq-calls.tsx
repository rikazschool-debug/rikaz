// Ops (ws/14): Maqsam calls list — native mirror of web CallsPanel + Filters + SyncBar (support/calls.tsx).
// SyncBar في الويب يشغّل مزامنة عبر server function؛ في التطبيق يعرض حالة آخر مزامنة فقط.
import React, { useState } from "react";
import { StyleSheet, View } from "react-native";
import { SBadge, SChips, SSearch } from "../../../components/student/SKit";
import { AppText, Notice } from "../../../components/ui";
import { StaffBtn as Button, StaffList, StaffRow } from "../../../components/staff/StaffKit";
import { DateField } from "../../../components/DateField";
import { useChoose } from "../../../components/ChoiceSheet";
import { useLoad } from "../../../hooks/useLoad";
import { mqCallsList, type MqCaps } from "../../../api/staff-ops";
import { useTheme } from "../../../theme/ThemeProvider";
import { useT } from "../../../i18n";
import { dt, ltr, OpCheck, OpEmpty, OpMore, PhoneIncoming, PhoneMissed, PhoneOutgoing } from "./shared";
import { MQ_F0, MQ_STATE, mqDur, type MqFilters } from "./mq-shared";

/** اتجاه المكالمة (Dir في الويب). */
export const MqDir: React.FC<{ r: Record<string, unknown> }> = ({ r }) => {
  const tr = useT();
  const th = useTheme();
  if (r.missed) return <View style={st.dir}><PhoneMissed size={14} color={th.s.danger} /><AppText color={th.s.danger} style={{ fontSize: 12 }}>{tr("mq.ca.missed")}</AppText></View>;
  return r.direction === "inbound"
    ? <View style={st.dir}><PhoneIncoming size={14} color={th.s.ink} /><AppText color={th.s.ink} style={{ fontSize: 12 }}>{tr("mq.ca.inbound")}</AppText></View>
    : <View style={st.dir}><PhoneOutgoing size={14} color={th.s.ink} /><AppText color={th.s.ink} style={{ fontSize: 12 }}>{tr("mq.ca.outbound")}</AppText></View>;
};

/** شريط حالة المزامنة — قراءة فقط في التطبيق (المزامنة اليدوية server function في الويب). */
export function MqSyncBar({ caps }: { caps: MqCaps }) {
  const tr = useT();
  const th = useTheme();
  return (
    <AppText variant="micro" color={th.s.text2}>
      {tr("mq.ca.sync", { at: caps.sync?.at ? dt(caps.sync.at) : tr("mq.ca.syncNever") })}{caps.sync?.ok === false ? tr("mq.ca.syncFail") : ""}
    </AppText>
  );
}

export function MqCallsPanel({ orgId, caps, initial, onOpen }: {
  orgId: string; caps: MqCaps; initial?: Partial<MqFilters>; onOpen: (id: string) => void;
}) {
  const tr = useT();
  const th = useTheme();
  const [f, setF] = useState<MqFilters>({ ...MQ_F0, ...initial });
  const [limit, setLimit] = useState(25);
  const [choose, chooseNode] = useChoose();
  const set = (x: Partial<MqFilters>) => { setF({ ...f, ...x }); setLimit(25); };
  const q = useLoad(() => mqCallsList(orgId, { ...f }, limit, 0), [orgId, f, limit]);
  const rows = q.data?.rows ?? [];
  const total = q.data?.total ?? 0;

  const pick = (title: string, opts: [string, string][], cur: string, key: keyof MqFilters) =>
    choose(title, opts.map((o) => o[0]), (l) => set({ [key]: opts.find((o) => o[0] === l)?.[1] ?? "" }), undefined, opts.find((o) => o[1] === cur)?.[0]);
  const selBtn = (label: string, onPress: () => void) => <Button key={label} title={label} variant="secondary" onPress={onPress} />;

  return (
    <View style={{ gap: 10 }}>
      <MqSyncBar caps={caps} />
      <SSearch value={f.q} onChange={(v) => set({ q: v })} placeholder={tr("mq.ca.searchPh")} label={tr("mq.ca.searchLabel")} />
      <View style={st.filters}>
        {selBtn(`${tr("sp.rp.branch")}: ${caps.schools?.find((s) => s.id === f.school)?.name ?? tr("mq.fu.all")}`, () =>
          pick(tr("sp.rp.branch"), [[tr("sp.rp.allBranches"), ""], ...((caps.schools ?? []).map((s): [string, string] => [s.name, s.id]))], f.school, "school"))}
        {selBtn(`${tr("mq.ca.agent")}: ${caps.agents?.find((a) => a.id === f.agent)?.name ?? tr("mq.fu.all")}`, () =>
          pick(tr("mq.ca.agent"), [[tr("mq.ca.allAgents"), ""], ...((caps.agents ?? []).map((a): [string, string] => [a.name, a.id]))], f.agent, "agent"))}
        {selBtn(`${tr("mq.ca.dir")}: ${f.dir === "inbound" ? tr("mq.ca.inbound") : f.dir === "outbound" ? tr("mq.ca.outbound") : tr("mq.fu.all")}`, () =>
          pick(tr("mq.ca.dir"), [[tr("mq.ca.allDirs"), ""], [tr("mq.ca.inbound"), "inbound"], [tr("mq.ca.outbound"), "outbound"]], f.dir, "dir"))}
        {selBtn(`${tr("mq.fu.status")}: ${f.kind === "answered" ? tr("mq.ca.answered") : f.kind === "missed" ? tr("mq.ca.missed") : tr("mq.fu.all")}`, () =>
          pick(tr("mq.fu.status"), [[tr("au.ch.allSt"), ""], [tr("mq.ca.answered"), "answered"], [tr("mq.ca.missed"), "missed"]], f.kind, "kind"))}
      </View>
      <View style={st.dates}>
        <View style={{ flex: 1 }}><DateField label={tr("sp.rp.from")} value={f.from} onChange={(v) => set({ from: v })} /></View>
        <View style={{ flex: 1 }}><DateField label={tr("sp.rp.to")} value={f.to} onChange={(v) => set({ to: v })} /></View>
      </View>
      <OpCheck label={tr("mq.ca.reviewOnly")} checked={f.review} onChange={(v) => set({ review: v })} />
      {q.error ? <Notice tone="error">{tr("mq.ca.err")}</Notice> : null}
      {!q.loading && !q.error && !rows.length ? (
        <OpEmpty title={tr("mq.ca.empty")} hint={tr("mq.ca.emptyHint")} />
      ) : (
        <StaffList loading={q.loading} error={q.error} rows={rows} emptyTitle="" onRetry={q.reload} render={(r) => (
          <StaffRow key={String(r.id)} icon={r.missed ? PhoneMissed : r.direction === "inbound" ? PhoneIncoming : PhoneOutgoing}
            tone={r.missed ? "danger" : "mint"}
            title={`${ltr(r.other_number ?? "—")} · ${r.contact ?? (Number(r.match_count) > 1 ? tr("mq.ca.multi") : Number(r.match_count) === 1 ? tr("mq.ca.matched") : tr("mq.ca.unknown"))}`}
            lines={[
              `${dt(r.started_at as string)} · ${MQ_STATE[String(r.state)] ?? r.state} · ${mqDur(Number(r.duration ?? 0))}`,
              `${r.school ?? tr("mq.ca.forReview")} · ${r.agent ?? "—"}`,
            ]}
            chips={[
              ...(r.missed ? [{ label: tr("mq.ca.missed"), tone: "danger" as const }] : []),
              ...(r.school ? [] : [{ label: tr("mq.ca.forReview"), tone: "amber" as const }]),
              ...(r.tickets ? [{ label: tr("mq.ca.tickets", { n: r.tickets }), tone: "muted" as const }] : []),
              ...(r.open_followups ? [{ label: tr("mq.ca.followup"), tone: "amber" as const }] : []),
            ]}
            onPress={() => onOpen(String(r.id))} />
        )} />
      )}
      {rows.length < total ? <OpMore title={tr("mt.li.more", { shown: rows.length, total })} onPress={() => setLimit((n) => n + 25)} /> : null}
      {rows.length > 0 && rows.length >= total ? <AppText variant="micro" color={th.s.text2} align="center">{tr("mq.ca.count", { total })}</AppText> : null}
      {chooseNode}
    </View>
  );
}

const st = StyleSheet.create({
  dir: { flexDirection: "row", alignItems: "center", gap: 4 },
  filters: { flexDirection: "row", flexWrap: "wrap", gap: 6 },
  dates: { flexDirection: "row", gap: 8 },
});
