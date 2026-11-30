// Ops (ws/14): support ticket list — native mirror of web TicketList (support/support.tsx). Export: CSV via Share (الويب يصدّر xlsx/pdf).
import React, { useMemo, useState } from "react";
import { StyleSheet, View } from "react-native";
import { SBadge, SChips, SSearch } from "../../../components/student/SKit";
import { AppText, Notice } from "../../../components/ui";
import { StaffBtn as Button, StaffList, StaffRow } from "../../../components/staff/StaffKit";
import { DateField } from "../../../components/DateField";
import { useChoose } from "../../../components/ChoiceSheet";
import { useLoad } from "../../../hooks/useLoad";
import { useExport } from "../../../components/staff/useExport";
import { supportAssignees, supportCategories, supportDeptOptions, supportListDetails, type Row, type SupportCaps } from "../../../api/staff-ops";
import { useTheme } from "../../../theme/ThemeProvider";
import { useT } from "../../../i18n";
import { dd, Headset, ltr, OpEmpty, OpMore, Ticket } from "./shared";
import { SP_PAGE, SP_PRIO, SP_STATUS, SP_TONE, spRoleLabel, topicName, type SupportTab } from "./sp-shared";

type Box = "mine" | "assigned" | "following" | "manage";
export const boxOfTab = (t: SupportTab): Box => (t === "manage" || t === "reports" ? "manage" : t === "assigned" ? "assigned" : t === "following" ? "following" : "mine");

export const SpStatusPill: React.FC<{ s: string }> = ({ s }) => <SBadge label={SP_STATUS[s] ?? s} tone={SP_TONE[s] ?? "muted"} />;

export function SpTicketList({ box, orgId, orgName, role, schoolId, caps, platform, open, initialStatus }: {
  box: Box; orgId: string | null; orgName: string; role: string; schoolId: string | null;
  caps: SupportCaps; platform: boolean; open: (id: string) => void; initialStatus?: string;
}) {
  const tr = useT();
  const th = useTheme();
  const [q, setQ] = useState("");
  const [status, setStatus] = useState(initialStatus ?? "");
  const [prio, setPrio] = useState("");
  const [cat, setCat] = useState("");
  const [school, setSchool] = useState("");
  const [assignee, setAssignee] = useState("");
  const [dept, setDept] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [limit, setLimit] = useState(SP_PAGE);
  const [choose, chooseNode] = useChoose();
  const ex = useExport();

  const viewBranches = caps.view;
  const owner = box === "manage" && !platform && viewBranches.length > 1;
  const scopeSchool = box === "manage" && !platform && !owner ? (viewBranches[0]?.id ?? schoolId) : null;
  const exportNames = useMemo(() => new Set(caps.export.map((b) => b.name)), [caps]);
  const canExport = box === "manage" && (platform || exportNames.size > 0);
  const cats = useLoad(() => (orgId ? supportCategories(platform ? "platform" : "school", orgId) : Promise.resolve([] as Row[])), [orgId, platform]);
  const assignees = useLoad(() => (box === "manage" ? supportAssignees(scopeSchool) : Promise.resolve([] as Row[])), [box, scopeSchool]);
  const depts = useLoad(() => (box === "manage" ? supportDeptOptions(school || scopeSchool || null) : Promise.resolve([] as Row[])), [box, school, scopeSchool]);

  const reset = () => setLimit(SP_PAGE);
  const args = (offset: number, lim = SP_PAGE): Record<string, unknown> => ({
    _box: box, _school: school || scopeSchool || null, _q: q.trim() || null, _status: status || null, _priority: prio || null,
    _category: cat || null, _from: from || null, _to: to || null, _limit: lim, _offset: offset, _assignee: assignee || null, _dept: dept || null,
  });
  const list = useLoad(() => supportListDetails(args(0, limit)), [box, q, status, prio, cat, school, from, to, assignee, dept, limit, scopeSchool]);
  const rows = list.data ?? [];
  const total = Number(rows[0]?.total ?? 0);

  const pick = (title: string, opts: [string, string][], cur: string, set: (v: string) => void) =>
    choose(title, opts.map((o) => o[0]), (l) => { set(opts.find((o) => o[0] === l)?.[1] ?? ""); reset(); }, undefined, opts.find((o) => o[1] === cur)?.[0]);
  const selBtn = (label: string, onPress: () => void) => <Button key={label} title={label} variant="secondary" onPress={onPress} />;

  const doExport = async () => {
    const all = (await supportListDetails(args(0, 500))).filter((r) => platform || caps.owner || exportNames.has(String(r.school_name)));
    const head = [tr("sp.li.hNum"), tr("mt.li.hTitle"), tr("mq.fu.status"), tr("mt.li.priority"), tr("sp.li.cat"), tr("sp.rp.branch"), tr("sp.li.dept"), tr("mt.li.hRequester"), tr("sp.li.hRole"), tr("sp.rp.hAssignee"), tr("sp.li.hCreated"), tr("sp.li.hUpdated"), tr("sp.li.hDue"), tr("sp.li.late"), tr("sp.li.hTopic"), tr("sp.li.hSubtopic"), tr("sp.li.hContact"), tr("sp.li.hPhone")];
    await ex.exportTable(tr("sp.li.exportTitle", { org: orgName }), head,
      all.map((r) => [r.ref, r.title, SP_STATUS[String(r.status)] ?? "", SP_PRIO[String(r.priority)] ?? "", r.category, r.school_name, r.department_name ?? "", r.requester_name, spRoleLabel(r.requester_role as string), r.assignee_name, dd(r.created_at as string), dd(r.updated_at as string), r.resolve_due ? dd(r.resolve_due as string) : "", r.overdue ? tr("au.g.yes") : "", topicName(String(r.topic ?? "")), r.subtopic ?? "", r.contact_name ?? "", r.contact_phone ?? ""]));
  };

  return (
    <View style={{ gap: 10 }}>
      <SSearch value={q} onChange={(v) => { setQ(v); reset(); }} placeholder={tr("sp.li.searchPh")} label={tr("sp.li.searchLabel")} />
      <View style={st.filters}>
        {selBtn(`${tr("mq.fu.status")}: ${status ? (SP_STATUS[status] ?? ({ open: tr("sp.li.stOpen"), overdue: tr("sp.li.stOverdue"), unassigned: tr("sp.sum.unassigned"), waiting: tr("sp.sum.waiting"), done: tr("sp.li.stDone") } as Record<string, string>)[status] ?? status) : tr("mq.fu.all")}`, () =>
          pick(tr("mq.fu.status"), [[tr("au.ch.allSt"), ""], [tr("sp.li.stOpen"), "open"], ...(box !== "mine" ? ([[tr("sp.li.stOverdue"), "overdue"], [tr("sp.sum.unassigned"), "unassigned"], [tr("sp.sum.waiting"), "waiting"], [tr("sp.li.stDone"), "done"]] as [string, string][]) : []), ...Object.entries(SP_STATUS).map(([k, v]): [string, string] => [v, k])], status, setStatus))}
        {selBtn(`${tr("mt.li.priority")}: ${prio ? SP_PRIO[prio] : tr("mq.fu.all")}`, () => pick(tr("mt.li.priority"), [[tr("sp.li.allPrio"), ""], ...Object.entries(SP_PRIO).map(([k, v]): [string, string] => [v, k])], prio, setPrio))}
        {selBtn(`${tr("sp.li.cat")}: ${cat ? cats.data?.find((c) => c.id === cat)?.name ?? "—" : tr("mq.fu.all")}`, () =>
          pick(tr("sp.li.cat"), [[tr("sp.li.allCats"), ""], ...((cats.data ?? []).map((c): [string, string] => [String(c.name), String(c.id)]))], cat, setCat))}
        {owner ? selBtn(`${tr("sp.rp.branch")}: ${viewBranches.find((s) => s.id === school)?.name ?? tr("sp.rp.allBranches")}`, () =>
          pick(tr("sp.rp.branch"), [[tr("sp.rp.allBranches"), ""], ...viewBranches.map((s): [string, string] => [s.name, s.id])], school, (v) => { setSchool(v); setDept(""); reset(); })) : null}
        {box === "manage" ? selBtn(`${tr("sp.rp.hAssignee")}: ${assignee ? assignees.data?.find((a) => a.id === assignee)?.name ?? "—" : tr("mq.fu.all")}`, () =>
          pick(tr("sp.rp.hAssignee"), [[tr("sp.li.allAssignees"), ""], ...((assignees.data ?? []).map((a): [string, string] => [String(a.name ?? "—"), String(a.id)]))], assignee, setAssignee)) : null}
        {box === "manage" ? selBtn(`${tr("sp.li.dept")}: ${dept ? depts.data?.find((d) => d.id === dept)?.name ?? "—" : tr("mq.fu.all")}`, () =>
          pick(tr("sp.li.dept"), [[tr("sp.li.allDepts"), ""], ...((depts.data ?? []).map((d): [string, string] => [`${d.name}${owner && !school ? ` — ${d.school_name}` : ""}`, String(d.id)]))], dept, setDept)) : null}
        {canExport ? selBtn(tr("sp.rp.export"), () => void doExport().catch(() => undefined)) : null}
      </View>
      <View style={st.dates}>
        <View style={{ flex: 1 }}><DateField label={tr("sp.rp.from")} value={from} onChange={(v) => { setFrom(v); reset(); }} /></View>
        <View style={{ flex: 1 }}><DateField label={tr("sp.rp.to")} value={to} onChange={(v) => { setTo(v); reset(); }} /></View>
      </View>
      {list.error ? <Notice tone="error">{tr("sp.li.err")}</Notice> : null}
      {!list.loading && !list.error && !rows.length ? (
        <OpEmpty title={tr("sp.li.empty")} hint={box === "mine" ? tr("sp.li.emptyMine") : tr("sp.li.emptyHint")} />
      ) : (
        <StaffList loading={list.loading} error={list.error} rows={rows} emptyTitle="" onRetry={list.reload} render={(r: Row) => (
          <StaffRow key={String(r.id)} icon={Ticket}
            tone={r.overdue ? "danger" : r.priority === "urgent" || r.priority === "high" ? "amber" : "mint"}
            title={String(r.title)}
            lines={[
              box !== "mine" ? `${r.requester_name ?? "—"} (${spRoleLabel(r.requester_role as string)}) · ${r.school_name}` : null,
              `${r.department_name ? tr("sp.li.deptPfx", { v: r.department_name }) : ""}${r.topic ? `${topicName(String(r.topic))} — ${r.subtopic}` : (r.category ?? tr("sp.li.noCat"))}`,
              tr("sp.li.assigneeLine", { v: r.assignee_name ?? tr("sp.li.notClaimed"), at: dd(r.updated_at as string) }),
            ]}
            chips={[
              { label: String(r.ref), tone: "muted" as const },
              { label: SP_STATUS[String(r.status)] ?? String(r.status), tone: SP_TONE[String(r.status)] ?? ("muted" as const) },
              ...((r.priority === "high" || r.priority === "urgent") ? [{ label: SP_PRIO[String(r.priority)]!, tone: "danger" as const }] : []),
              ...(r.scope === "platform" ? [{ label: tr("sp.li.platform"), tone: "blue" as const }] : []),
              ...(r.overdue ? [{ label: tr("sp.li.late"), tone: "danger" as const }] : []),
            ]}
            onPress={() => open(String(r.id))} />
        )} />
      )}
      {rows.length < total ? <OpMore title={tr("mt.li.more", { shown: rows.length, total })} onPress={() => setLimit((n) => n + SP_PAGE)} /> : null}
      {rows.length > 0 && rows.length >= total ? <AppText variant="micro" color={th.s.text2} align="center">{tr("sp.li.count", { total })}</AppText> : null}
      {chooseNode}
      {ex.node}
    </View>
  );
}

const st = StyleSheet.create({
  filters: { flexDirection: "row", flexWrap: "wrap", gap: 6 },
  dates: { flexDirection: "row", gap: 8 },
});
