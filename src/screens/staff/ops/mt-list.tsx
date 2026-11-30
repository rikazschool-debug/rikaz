// Ops (ws/14): maintenance request list — native mirror of web RequestList (maintenance/requests.tsx).
import React, { useMemo, useState } from "react";
import { StyleSheet, View } from "react-native";
import { AlertTriangle } from "../../../lib/icons";
import { SChips, SSearch, SBadge } from "../../../components/student/SKit";
import { AppText, Notice } from "../../../components/ui";
import { StaffBtn as Button, StaffList, StaffRow } from "../../../components/staff/StaffKit";
import { DateField } from "../../../components/DateField";
import { useChoose } from "../../../components/ChoiceSheet";
import { useLoad } from "../../../hooks/useLoad";
import { useExport } from "../../../components/staff/useExport";
import { mtList, type MtKind, type MtMe, type Row } from "../../../api/staff-ops";
import { useTheme } from "../../../theme/ThemeProvider";
import { localeOf, useT } from "../../../i18n";
import { Bus, Wrench, dd, dt, ltr, OpCheck, OpEmpty, OpMore } from "./shared";
import { followLogs, KIND_LABEL, mgrLogs, MT_PAGE, PRIORITY, STATUS, STATUS_TONE } from "./mt-shared";

/** شارة حالة الطلب. */
export const MtStatusPill: React.FC<{ s: string }> = ({ s }) => <SBadge label={STATUS[s] ?? s} tone={STATUS_TONE[s] === "primary" ? "primary" : STATUS_TONE[s] === "amber" ? "amber" : STATUS_TONE[s] === "muted" ? "muted" : "mint"} />;
export const PriorityText: React.FC<{ p: string }> = ({ p }) => {
  const th = useTheme();
  return p === "urgent" || p === "high" ? (
    <View style={{ flexDirection: "row", alignItems: "center", gap: 3 }}>
      <AlertTriangle size={13} color={p === "urgent" ? th.s.danger : th.s.amberText} />
      <AppText weight="semibold" color={p === "urgent" ? th.s.danger : th.s.amberText} style={{ fontSize: 11.5 }}>{PRIORITY[p]}</AppText>
    </View>
  ) : (
    <AppText color={th.s.text2} style={{ fontSize: 11.5 }}>{PRIORITY[p]}</AppText>
  );
};

export function MtRequestList({ orgId, orgName, kind, me, open, onNew, preset }: {
  orgId: string; orgName: string; kind: MtKind; me: MtMe; open: (id: string) => void; onNew?: () => void; preset?: Record<string, string>;
}) {
  const tr = useT();
  const th = useTheme();
  const followOnly = !me.owner && !(me.caps?.[kind].execute.length);
  const LOGS = useMemo(() => (followOnly ? followLogs() : mgrLogs()), [followOnly]);
  const presetLog = LOGS.find((l) => l[2] && l[2] === preset?.["status"])?.[0];
  const [q, setQ] = useState("");
  const [status, setStatus] = useState(presetLog ? "" : (preset?.["status"] ?? ""));
  const [priority, setPriority] = useState("");
  const [school, setSchool] = useState("");
  const [mine, setMine] = useState(preset?.["mine"] ?? "");
  const [overdue, setOverdue] = useState(preset?.["overdue"] === "1");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [log, setLog] = useState(presetLog ?? (followOnly ? "current" : ""));
  const [limit, setLimit] = useState(MT_PAGE);
  const [choose, chooseNode] = useChoose();
  const ex = useExport();
  const f = useMemo(() => ({ kind, q, status: status || (LOGS.find((l) => l[0] === log)?.[2] ?? ""), priority, school, mine, overdue, from, to }), [kind, q, status, log, LOGS, priority, school, mine, overdue, from, to]);
  const list = useLoad(() => mtList(orgId, { ...f, limit, offset: 0 }), [orgId, f, limit]);
  const schools = useMemo(() => [...new Map(Object.values(me.caps?.[kind] ?? {}).flat().map((s) => [s.id, s])).values()], [me, kind]);
  const filters = [log && tr("mt.li.fLog", { v: LOGS.find((l) => l[0] === log)?.[1] ?? "" }), status && tr("mt.li.fStatus", { v: STATUS[status] }), priority && tr("mt.li.fPriority", { v: PRIORITY[priority] }), school && tr("mt.li.fBranch", { v: schools.find((s) => s.id === school)?.name ?? "" }), mine && (mine === "assigned" ? tr("mt.li.assigned") : tr("mt.li.mine")), overdue && tr("sp.sum.overdue"), from && tr("mt.li.fFrom", { v: from }), to && tr("mt.li.fTo", { v: to }), q && tr("mt.li.fSearch", { v: q })].filter(Boolean) as string[];
  const rows = useMemo(() => [...(list.data?.rows ?? [])].sort((a, b) => String(a.school).localeCompare(String(b.school), localeOf())), [list.data]);
  const total = list.data?.total ?? 0;

  const pick = (title: string, opts: [string, string][], cur: string, set: (v: string) => void) =>
    choose(title, opts.map((o) => o[0]), (l) => set(opts.find((o) => o[0] === l)?.[1] ?? ""), undefined, opts.find((o) => o[1] === cur)?.[0]);

  const doExport = async () => {
    const d = await mtList(orgId, { ...f, limit: 500, offset: 0 });
    const head = [tr("mt.li.hRef"), tr("mt.li.hTitle"), tr("sp.rp.branch"), tr("mt.li.hCategory"), tr("mt.li.hPlace"), tr("mt.li.priority"), tr("mq.fu.status"), tr("sp.rp.hAssignee"), tr("mt.li.hRequester"), tr("mt.li.hDate"), tr("mt.li.hProgress")];
    await ex.exportTable(tr("mt.li.exportTitle", { kind: KIND_LABEL[kind], org: orgName }), head,
      d.rows.map((r) => [r.ref, r.title, r.school, r.category, r.place, PRIORITY[r.priority] ?? "", STATUS[r.status] ?? "", r.assignee ?? "—", r.requester, dd(r.created_at), r.progress]));
  };

  const selBtn = (label: string, onPress: () => void) => (
    <Button key={label} title={label} variant="secondary" onPress={onPress} />
  );

  return (
    <View style={{ gap: 10 }}>
      <View style={st(th).intro}>
        {kind === "school" ? <Wrench size={20} color={th.s.primary} /> : <Bus size={20} color={th.s.primary} />}
        <View style={{ flex: 1, gap: 2 }}>
          <AppText weight="bold" color={th.s.ink} style={{ fontSize: 15 }}>{KIND_LABEL[kind]}</AppText>
          <AppText color={th.s.text2} style={{ fontSize: 12, lineHeight: 17 }}>
            {tr(kind === "school" ? "mt.li.introSchool" : "mt.li.introBus")}
          </AppText>
        </View>
        {onNew ? <Button title={tr("mt.li.new")} onPress={onNew} /> : null}
      </View>
      <SChips items={LOGS.map(([k, label]) => ({ key: k, label }))} value={log} onChange={(k) => { setLog(k); setStatus(""); setLimit(MT_PAGE); }} label={tr("mt.li.logLabel")} />
      <SSearch value={q} onChange={(v) => { setQ(v); setLimit(MT_PAGE); }} placeholder={tr("mt.li.searchPh")} label={tr("mt.li.searchLabel")} />
      <View style={st(th).filters}>
        {selBtn(`${tr("mq.fu.status")}: ${status ? STATUS[status] : tr("mq.fu.all")}`, () => pick(tr("mq.fu.status"), [[tr("mq.fu.all"), ""], ...Object.entries(STATUS).filter(([k]) => k !== "new").map(([k, v]): [string, string] => [v, k])], status, (v) => { setStatus(v); setLimit(MT_PAGE); }))}
        {!followOnly && selBtn(`${tr("mt.li.priority")}: ${priority ? PRIORITY[priority] : tr("mq.fu.all")}`, () => pick(tr("mt.li.priority"), [[tr("mq.fu.all"), ""], ...Object.entries(PRIORITY).map(([k, v]): [string, string] => [v, k])], priority, (v) => { setPriority(v); setLimit(MT_PAGE); }))}
        {!followOnly && schools.length > 1 && selBtn(`${tr("sp.rp.branch")}: ${schools.find((s) => s.id === school)?.name ?? tr("sp.rp.allBranches")}`, () => pick(tr("sp.rp.branch"), [[tr("sp.rp.allBranches"), ""], ...schools.map((s): [string, string] => [s.name, s.id])], school, (v) => { setSchool(v); setLimit(MT_PAGE); }))}
        {!followOnly && selBtn(`${tr("mt.li.view")}: ${mine === "assigned" ? tr("mt.li.assigned") : mine === "requested" ? tr("mt.li.mine") : tr("mq.fu.all")}`, () => pick(tr("mt.li.view"), [[tr("mq.fu.all"), ""], [tr("mt.li.assigned"), "assigned"], [tr("mt.li.mine"), "requested"]], mine, (v) => { setMine(v); setLimit(MT_PAGE); }))}
        {selBtn(tr("sp.rp.export"), () => void doExport().catch(() => undefined))}
      </View>
      {!followOnly ? <OpCheck label={tr("mt.li.overdueOnly")} checked={overdue} onChange={(v) => { setOverdue(v); setLimit(MT_PAGE); }} /> : null}
      <View style={st(th).dates}>
        <View style={{ flex: 1 }}><DateField label={tr("mt.li.from")} value={from} onChange={(v) => { setFrom(v); setLimit(MT_PAGE); }} /></View>
        <View style={{ flex: 1 }}><DateField label={tr("mt.li.to")} value={to} onChange={(v) => { setTo(v); setLimit(MT_PAGE); }} /></View>
      </View>
      {list.error ? <Notice tone="error">{tr("mt.li.err")}</Notice> : null}
      {!list.loading && !list.error && !rows.length ? (
        <OpEmpty title={tr("mt.li.empty")} hint={filters.length ? tr("mt.li.emptyHintF") : tr("mt.li.emptyHint")} />
      ) : (
        <StaffList loading={list.loading} error={list.error} rows={rows} emptyTitle="" onRetry={list.reload} render={(r: Row, i: number) => {
          const newBranch = i === 0 || rows[i - 1]!.school !== r.school;
          return (
            <View key={r.id}>
              {newBranch ? (
                <View style={st(th).branch}><AppText weight="bold" color={th.s.primary} style={{ fontSize: 12 }}>{tr("mt.li.branchLine", { name: r.school, n: rows.filter((x) => x.school === r.school).length })}</AppText></View>
              ) : null}
              <StaffRow icon={kind === "school" ? Wrench : Bus} tone={r.overdue ? "danger" : r.priority === "urgent" ? "amber" : "mint"}
                title={r.title}
                lines={[
                  `${ltr(r.ref)} · ${r.category}${r.subcategory ? ` ← ${r.subcategory}` : ""}`,
                  r.place ?? null,
                  tr("mt.li.rowLine", { assignee: r.assignee ?? tr("mt.li.unassigned"), when: r.visit_at ? dt(r.visit_at) : tr("mt.li.noVisit"), p: r.progress ?? 0 }),
                ]}
                chips={[
                  { label: STATUS[r.status] ?? r.status, tone: STATUS_TONE[r.status] === "amber" ? "amber" : STATUS_TONE[r.status] === "muted" ? "muted" : "mint" },
                  ...(r.overdue ? [{ label: tr("mt.li.late"), tone: "danger" as const }] : []),
                  ...(r.priority === "urgent" ? [{ label: PRIORITY[r.priority]!, tone: "danger" as const }] : r.priority === "high" ? [{ label: PRIORITY[r.priority]!, tone: "amber" as const }] : []),
                ]}
                onPress={() => open(r.id)} />
            </View>
          );
        }} />
      )}
      {rows.length < total ? <OpMore title={tr("mt.li.more", { shown: rows.length, total })} onPress={() => setLimit((n) => n + MT_PAGE)} /> : null}
      {rows.length > 0 && rows.length >= total ? <AppText variant="micro" color={th.s.text2} align="center">{tr("mt.li.count", { total })}</AppText> : null}
      {chooseNode}
      {ex.node}
    </View>
  );
}

const st = (th: ReturnType<typeof useTheme>) => StyleSheet.create({
  intro: { flexDirection: "row", alignItems: "flex-start", gap: 10, backgroundColor: th.s.surface, borderRadius: 20, borderWidth: 1, borderColor: th.s.hairline, padding: 14 },
  filters: { flexDirection: "row", flexWrap: "wrap", gap: 6 },
  dates: { flexDirection: "row", gap: 8 },
  branch: { backgroundColor: th.s.mint, borderRadius: 10, paddingHorizontal: 10, paddingVertical: 5, marginBottom: 6, marginTop: 2 },
});
