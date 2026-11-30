// Ops (ws/14): support reports — native mirror of web SupportReports (support/support.tsx). Export: xlsx/pdf/csv via useExport.
import React, { useState } from "react";
import { StyleSheet, View } from "react-native";
import { AppText, Notice } from "../../../components/ui";
import { StaffBtn as Button } from "../../../components/staff/StaffKit";
import { DateField } from "../../../components/DateField";
import { useChoose } from "../../../components/ChoiceSheet";
import { useLoad } from "../../../hooks/useLoad";
import { useExport } from "../../../components/staff/useExport";
import { orgSchools, supportStats, type Row } from "../../../api/staff-ops";
import { useTheme } from "../../../theme/ThemeProvider";
import { useT } from "../../../i18n";
import { OpPanel } from "./shared";

const pct = (v: unknown) => (v == null ? "—" : `${v}%`);

function StatTable({ title, head, rows }: { title: string; head: string[]; rows: (string | number)[][] }) {
  const tr = useT();
  const th = useTheme();
  return (
    <OpPanel title={title}>
      {!rows.length ? <AppText variant="micro" color={th.s.text2}>{tr("sp.rp.noData")}</AppText> : (
        <View style={{ gap: 0 }}>
          <View style={st(th).tr}>
            {head.map((h) => <AppText key={h} variant="micro" color={th.s.text2} style={{ flex: 1 }}>{h}</AppText>)}
          </View>
          {rows.map((r, i) => (
            <View key={i} style={[st(th).tr, st(th).trBody]}>
              {r.map((c, j) => <AppText key={j} color={th.s.ink} style={{ flex: 1, fontSize: 12.5 }}>{c}</AppText>)}
            </View>
          ))}
        </View>
      )}
    </OpPanel>
  );
}

export function SpSupportReports({ role, orgId, schoolId }: { role: string; orgId: string | null; schoolId: string | null }) {
  const tr = useT();
  const th = useTheme();
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [school, setSchool] = useState("");
  const owner = role === "org_owner";
  const scopeSchool = role === "principal" ? schoolId : school || null;
  const [choose, chooseNode] = useChoose();
  const ex = useExport();
  const branches = useLoad(() => (owner && orgId ? orgSchools(orgId) : Promise.resolve([])), [owner, orgId]);
  const st2 = useLoad(() => supportStats(scopeSchool, from || null, to || null), [scopeSchool, from, to]);
  const d = st2.data;
  const hrs = (v: unknown) => (v == null ? "—" : tr("sp.rp.hrs", { v: String(v) }));

  const doExport = async () => {
    if (!d) return;
    const head = [tr("sp.rp.hItem"), tr("sp.sum.open"), tr("sp.sum.overdue"), tr("sp.rp.hResolvedTotal"), tr("sp.rp.avgResolve"), tr("sp.rp.hRating")];
    const rows = [
      ...(d.by_branch as Row[]).map((b) => [tr("sp.rp.branchPfx", { name: String(b.name) }), b.open, b.overdue, b.total, "", b.avg_rating ?? ""]),
      ...(d.by_assignee as Row[]).map((a) => [tr("sp.rp.assigneePfx", { name: String(a.name) }), a.open, a.overdue, a.resolved, a.avg_resolution_h ?? "", ""]),
    ];
    await ex.exportTable(tr("sp.rp.title"), head, rows);
  };

  const cards: [string, string | number][] = d ? [
    ["sp.sum.open", d.open as number], ["sp.sum.overdue", d.overdue as number], ["sp.sum.unassigned", d.unassigned as number], ["sp.rp.created", d.created as number], ["sp.rp.resolved", d.resolved as number],
    ["sp.rp.avgFirst", hrs(d.avg_first_response_h)], ["sp.rp.avgResolve", hrs(d.avg_resolution_h)], ["sp.rp.respOnTime", pct(d.response_on_time_pct)],
    ["sp.rp.resolveOnTime", pct(d.resolve_on_time_pct)], ["sp.rp.rating", d.avg_rating ? tr("sp.rp.ratingFmt", { r: d.avg_rating, n: d.ratings }) : "—"],
  ] : [];

  return (
    <View style={{ gap: 10 }}>
      {owner ? (
        <Button variant="secondary" title={school ? String((branches.data ?? []).find((s) => s.id === school)?.name ?? "—") : tr("sp.rp.allBranches")}
          onPress={() => choose(tr("sp.rp.branch"), [tr("sp.rp.allBranches"), ...(branches.data ?? []).map((s) => String(s.name))], (l) => {
            const s = (branches.data ?? []).find((x) => x.name === l);
            setSchool(s ? String(s.id) : "");
          })} />
      ) : null}
      <View style={st(th).dates}>
        <View style={{ flex: 1 }}><DateField label={tr("sp.rp.from")} value={from} onChange={setFrom} /></View>
        <View style={{ flex: 1 }}><DateField label={tr("sp.rp.to")} value={to} onChange={setTo} /></View>
      </View>
      <View style={st(th).dates}><Button variant="secondary" title={tr("sp.rp.export")} onPress={() => void doExport().catch(() => undefined)} disabled={!d} /></View>
      <AppText variant="micro" color={th.s.text2}>{tr("sp.rp.note")}</AppText>
      {st2.error ? <Notice tone="error">{tr("sp.rp.err")}</Notice> : null}
      {st2.loading && !d ? <AppText color={th.s.text2} align="center">{tr("common.loading")}</AppText> : null}
      {d ? (
        <>
          <View style={st(th).cards}>
            {cards.map(([k, v]) => (
              <View key={k} style={st(th).card}>
                <AppText variant="micro" color={th.s.text2}>{tr(k)}</AppText>
                <AppText weight="bold" color={k === "sp.sum.overdue" && Number(v) > 0 ? th.s.danger : th.s.ink} style={{ fontSize: 17 }}>{v}</AppText>
              </View>
            ))}
          </View>
          <StatTable title={tr("sp.rp.byBranch")} head={[tr("sp.rp.branch"), tr("sp.sum.open"), tr("sp.sum.overdue"), tr("sp.rp.hInPeriod"), tr("sp.rp.hRating")]}
            rows={(d.by_branch as Row[]).map((b) => [String(b.name), b.open as number, b.overdue as number, b.total as number, (b.avg_rating as number) ?? "—"])} />
          <StatTable title={tr("sp.rp.byAssignee")} head={[tr("sp.rp.hAssignee"), tr("sp.sum.open"), tr("sp.sum.overdue"), tr("sp.rp.hResolved"), tr("sp.rp.avgResolve")]}
            rows={(d.by_assignee as Row[]).map((a) => [String(a.name), a.open as number, a.overdue as number, a.resolved as number, hrs(a.avg_resolution_h)])} />
        </>
      ) : null}
      {chooseNode}
      {ex.node}
    </View>
  );
}

const st = (th: ReturnType<typeof useTheme>) => StyleSheet.create({
  dates: { flexDirection: "row", gap: 8 },
  cards: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  card: { minWidth: "30%", flexGrow: 1, gap: 2, borderWidth: 1, borderColor: th.s.hairline, borderRadius: 14, padding: 10, backgroundColor: th.s.surface },
  tr: { flexDirection: "row", gap: 6, paddingVertical: 6 },
  trBody: { borderTopWidth: 1, borderTopColor: th.s.hairline },
});
