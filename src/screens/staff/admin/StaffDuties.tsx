import React, { useState } from "react";
import { StyleSheet, View } from "react-native";
import { CalendarCheck, Repeat, ShieldCheck, SlidersHorizontal, UserCheck } from "../../../lib/icons";
import { SSection, SSubPage } from "../../../components/student/SKit";
import { AppText, Notice, TextField } from "../../../components/ui";
import { SelectField } from "../../../components/SelectField";
import { DateField } from "../../../components/DateField";
import { TimeField } from "../../../components/TimeField";
import { StaffBtn as Button, StaffActions, StaffList, StaffRow, useRunner, useStaffAsk } from "../../../components/staff/StaffKit";
import { useAuth } from "../../../hooks/useAuth";
import { useStaffCan } from "../../../hooks/useStaffCan";
import { useLoad } from "../../../hooks/useLoad";
import { newKey } from "../../../api/family";
import { riyadhToday } from "../../../lib/studentData";
import { canEditDutySetup, canManageDutyRosters, canViewDutyRosters, canViewDutySetup } from "../../../lib/staffCaps.admin";
import {
  DUTY_KIND, DUTY_STATUS, EXEC_STATUS, STAFF_ROLES, addDays, dutyAck, dutyAssign, dutyChangeList, dutyDecideChange, dutyExec,
  dutyLoad, dutyRemove, dutyRequestChange, dutySavePost, dutySaveSettings, dutySetExempt, dutySubstitute, fetchCoverage, fetchDuties, fetchDutyExempt,
  fetchDutyPosts, fetchDutySettings, fetchRoster, fetchStaffDirectory, hm, rosterOpen, rosterPreview, rosterPublish, rosterSuggest, weekStartOf,
  type DutyPost, type DutyRow,
} from "../../../api/staff-admin";
import { AdmTabs, Pager, PeoplePick, Timeline } from "./kit";
import { T } from "../../../theme/teacher";

import { t as tr } from "../../../i18n";
import { tp } from "../../../i18n/plural";
import { fmtTs, DAY_NAMES, dayName } from "./kit";
import { usePal, type Pal } from "../../../theme/wp12Pal";
const today = () => riyadhToday();
const toggleArr = <T,>(arr: T[], v: T) => (arr.includes(v) ? arr.filter((x) => x !== v) : [...arr, v]);

/** المناوبات والإشراف اليومي (مطابق admin.duties): مناوباتي، جدول الأسبوع، القائمة والتقارير، طلبات الاعتذار والتغيير، الإعداد والسياسة. */
export const StaffDuties: React.FC<{ onBack: () => void; initialTab?: string }> = ({ onBack, initialTab }) => {
  const { T } = usePal();

  const { active } = useAuth();
  const cap = useStaffCan();
  const school = active?.schoolId ?? "";
  const lead = canViewDutyRosters(cap.role, cap.perms);
  const manage = canManageDutyRosters(cap.role, cap.perms);
  const setupView = canViewDutySetup(cap.role, cap.perms);
  const setupEdit = canEditDutySetup(cap.role, cap.perms);
  const tabs = [["mine", tr("wp12.adm.122")], ...(lead ? [["week", tr("wp12.adm.123")], ["list", tr("wp12.adm.124")], ["changes", tr("wp12.adm.125")]] : []), ...(setupView ? [["setup", tr("wp12.adm.126")]] : [])];
  const [picked, setTab] = useState<string | null>(initialTab ?? null);
  const tab = picked && tabs.some(([k]) => k === picked) ? picked : lead ? "week" : "mine";
  return (
    <SSubPage title={tr("wp12.adm.127")} subtitle={active?.schoolName} onBack={onBack}>
      <AppText color={T.text2} style={{ fontSize: 12.5, lineHeight: 18 }}>{lead ? tr("wp12.adm.128") : tr("wp12.adm.129")}</AppText>
      <AdmTabs tabs={tabs} tab={tab} onPick={setTab} />
      {(tab === "week" || tab === "changes") && !manage ? <Notice tone="info">{tr("wp12.adm.130")}</Notice> : null}
      {tab === "setup" && !setupEdit ? <Notice tone="info">{tr("wp12.adm.130")}</Notice> : null}
      {tab === "mine" ? <MyDuties school={school} /> : null}
      {tab === "week" && lead ? <WeekRoster school={school} manage={manage} /> : null}
      {tab === "list" && lead ? <DutyList school={school} /> : null}
      {tab === "changes" && lead ? <Changes school={school} manage={manage} /> : null}
      {tab === "setup" && setupView ? <Setup school={school} canEdit={setupEdit} /> : null}
    </SSubPage>
  );
};

/* ---------- مناوباتي ---------- */
function MyDuties({ school }: { school: string }) {
  const { T } = usePal();

  const [range, setRange] = useState("week");
  const from = range === "past" ? addDays(today(), -30) : range === "week" ? weekStartOf(today()) : today();
  const to = range === "past" ? today() : range === "week" ? addDays(weekStartOf(today()), 6) : addDays(today(), 60);
  const q = useLoad(() => fetchDuties(school, { scope: "mine", from, to }), [school, from, to]);
  const ask = useStaffAsk();
  const { busy, run, node } = useRunner();
  const exec = async (d: DutyRow, done: boolean) => {
    const n = await ask.askText({ title: done ? tr("wp12.adm.131") : tr("wp12.adm.132"), required: !done });
    if (n !== null) await run(() => dutyExec(d, done, n), done ? tr("wp12.adm.133") : tr("wp12.adm.134"), q.reload);
  };
  const requestChange = async (d: DutyRow, kind: "excuse" | "change") => {
    const n = await ask.askText({ title: kind === "excuse" ? tr("wp12.adm.135") : tr("wp12.adm.136"), required: true });
    if (n) await run(() => dutyRequestChange(d.id, kind, n), kind === "excuse" ? tr("wp12.adm.137") : tr("wp12.adm.138"), q.reload);
  };
  return (
    <View style={{ gap: 12 }}>
      {node}
      <SelectField label={tr("wp12.adm.139")} value={range} onChange={setRange}
        options={[{ value: "week", label: tr("wp12.adm.140") }, { value: "upcoming", label: tr("wp12.adm.141") }, { value: "past", label: tr("wp12.adm.142") }]} />
      <AppText color={T.text2} style={{ fontSize: 11.5 }}>{tr("wp12.adm.143")}</AppText>
      <StaffList loading={q.loading} error={q.error} rows={q.data} emptyTitle={tr("wp12.adm.144")} onRetry={q.reload} render={(d) => {
        const live = d.status === "assigned";
        return (
          <StaffRow key={d.id} icon={CalendarCheck} tone={live ? "mint" : "muted"} title={d.post}
            lines={[`${dayName(d.date)} ⁦${d.date}⁩ · ⁦${hm(d.start_time)}–${hm(d.end_time)}⁩`, d.cancel_reason ? tr("wp12.adm.145", { p0: d.cancel_reason }) : null, d.exec_note ? tr("wp12.adm.146", { p0: d.exec_note }) : null]}
            chips={[
              { label: DUTY_STATUS[d.status] ?? d.status, tone: live ? "mint" : "muted" },
              ...(d.substitute ? [{ label: tr("wp12.adm.147"), tone: "amber" as const }] : []),
              ...(live ? [{ label: EXEC_STATUS[d.exec_status] ?? d.exec_status, tone: d.exec_status === "done" ? "mint" as const : d.exec_status === "not_done" ? "danger" as const : "muted" as const }] : []),
              ...(live ? [{ label: d.ack_at ? tr("wp12.adm.148") : tr("wp12.adm.149"), tone: d.ack_at ? "mint" as const : "amber" as const }] : []),
              ...(d.open_change ? [{ label: d.open_change === "excuse" ? tr("wp12.adm.150") : tr("wp12.adm.151"), tone: "amber" as const }] : []),
            ]}>
            {live ? (
              <StaffActions>
                {!d.ack_at ? <Button title={tr("wp12.adm.152")} disabled={busy} onPress={() => void run(() => dutyAck(d.id), tr("wp12.adm.153"), q.reload)} /> : null}
                {d.date <= today() && d.exec_status === "pending" ? <Button title={tr("wp12.adm.154")} variant="secondary" disabled={busy} onPress={() => void exec(d, true)} /> : null}
                {d.date <= today() && d.exec_status === "pending" ? <Button title={tr("wp12.adm.155")} variant="secondary" disabled={busy} onPress={() => void exec(d, false)} /> : null}
                {!d.open_change && d.date >= today() ? <Button title={tr("wp12.adm.156")} variant="secondary" disabled={busy} onPress={() => void requestChange(d, "excuse")} /> : null}
                {!d.open_change && d.date >= today() ? <Button title={tr("wp12.adm.157")} variant="secondary" disabled={busy} onPress={() => void requestChange(d, "change")} /> : null}
              </StaffActions>
            ) : null}
          </StaffRow>
        );
      }} />
      {!q.loading && !q.error && !q.data?.length ? <AppText color={T.text2} style={{ fontSize: 12.5 }}>{tr("wp12.adm.158")}</AppText> : null}
      {ask.node}
    </View>
  );
}

/* ---------- جدول الأسبوع ---------- */
function WeekRoster({ school, manage }: { school: string; manage: boolean }) {
  const { T, P } = usePal(); const st = use_st();

  const [week, setWeek] = useState(() => weekStartOf(today()));
  const [day, setDay] = useState("");
  const roster = useLoad(() => fetchRoster(school, week), [school, week]);
  const R = roster.data;
  const cov = useLoad(() => (R ? fetchCoverage(R.id) : Promise.resolve([])), [R?.id, R?.rev]);
  const asg = useLoad(() => (R ? fetchDuties(school, { scope: "all", from: week, to: addDays(week, 6) }) : Promise.resolve([])), [school, week, R?.id, R?.rev]);
  const ask = useStaffAsk();
  const { busy, run, node } = useRunner();
  const [preview, setPreview] = useState<Awaited<ReturnType<typeof rosterPreview>> | null>(null);
  const [adding, setAdding] = useState<{ post_id: string; date: string } | null>(null);
  const [picks, setPicks] = useState<string[]>([]);
  const [subFor, setSubFor] = useState<DutyRow | null>(null);
  const [pick, setPick] = useState("");
  const refresh = () => { roster.reload(); cov.reload(); asg.reload(); setPreview(null); };
  const open = async () => { if (await run(() => rosterOpen(school, week), tr("wp12.adm.159"))) refresh(); };
  const suggest = async () => {
    if (!R) return;
    if (asg.data?.some((a) => a.status === "assigned")) {
      const okGo = await ask.confirm(tr("wp12.adm.160"), tr("wp12.adm.161"), tr("wp12.adm.162"));
      if (!okGo) return;
    }
    if (await run(() => rosterSuggest(R.id, R.rev), tr("wp12.adm.163"))) refresh();
  };
  const showPreview = async () => {
    if (!R) return;
    let p: Awaited<ReturnType<typeof rosterPreview>> | null = null;
    await run(async () => { p = await rosterPreview(R.id); }, tr("wp12.adm.164"));
    if (p) setPreview(p);
  };
  const publish = async () => { if (R && (await run(() => rosterPublish(R.id, R.rev), tr("wp12.adm.165")))) refresh(); };
  const add = async () => {
    if (!adding || !picks.length || !R) return;
    let ok = 0;
    for (const u of picks) { if (await run(() => dutyAssign(R.id, adding.post_id, adding.date, u, newKey()), picks.length > 1 ? tr("wp12.adm.166", { p0: ok + 1, p1: picks.length }) : tr("wp12.adm.167"))) ok++; }
    if (ok === picks.length) { setAdding(null); setPicks([]); }
    refresh();
  };
  const remove = async (a: DutyRow) => {
    if (!R) return;
    if (R.status === "draft") {
      if (await ask.confirm(tr("wp12.adm.168"), tr("wp12.adm.169", { p0: a.user_name ?? tr("wp12.adm.170") }), tr("wp12.adm.118"))) await run(() => dutyRemove(a.id, null), tr("wp12.adm.171"), refresh);
      return;
    }
    const r = await ask.askText({ title: tr("wp12.adm.172"), required: true });
    if (r) await run(() => dutyRemove(a.id, r), tr("wp12.adm.173"), refresh);
  };
  const substitute = async () => {
    if (!subFor || !pick) return;
    const r = await ask.askText({ title: tr("wp12.adm.174"), required: true });
    if (!r) return;
    if (await run(() => dutySubstitute(subFor.id, pick, r, newKey()), tr("wp12.adm.175"))) { setSubFor(null); setPick(""); refresh(); }
  };
  const rows = (cov.data ?? []).filter((c) => !day || c.date === day);
  const byKey = (c: { date: string; post: string }) => (asg.data ?? []).filter((a) => a.date === c.date && a.post === c.post && a.status === "assigned");
  const conflicts = (asg.data ?? []).filter((a) => a.conflict);
  const gapsTotal = (cov.data ?? []).reduce((s, c) => s + Math.max(c.required - c.assigned, 0), 0);
  const report = R?.report;
  return (
    <View style={{ gap: 12 }}>
      {node}
      <View style={st.weekNav}>
        <Button title={tr("wp12.adm.176")} variant="secondary" onPress={() => setWeek(addDays(week, -7))} />
        <Button title={tr("wp12.adm.177")} variant="secondary" onPress={() => setWeek(addDays(week, 7))} />
      </View>
      <DateField label={tr("wp12.adm.178")} value={week} onChange={(v) => v && setWeek(weekStartOf(v))} />
      <SelectField label={tr("wp12.adm.179")} value={day} onChange={setDay}
        options={[{ value: "", label: tr("wp12.adm.180") }, ...Array.from({ length: 7 }, (_, i) => addDays(week, i)).map((d) => ({ value: d, label: `${dayName(d)} ${d}` }))]} />
      {roster.loading ? null : roster.error ? <Notice tone="error">{tr("wp12.adm.181")}</Notice> : !R ? (
        <View style={st.panel}>
          <AppText weight="bold" color={T.ink} style={{ fontSize: 13.5 }}>{tr("wp12.adm.182")}</AppText>
          {manage ? (
            <>
              <AppText color={T.text2} style={{ fontSize: 12.5 }}>{tr("wp12.adm.183")}</AppText>
              <Button title={tr("wp12.adm.184")} disabled={busy} onPress={() => void open()} />
            </>
          ) : null}
        </View>
      ) : (
        <>
          <View style={st.panel}>
            <View style={st.rowWrap}>
              <AppText weight="extrabold" color={R.status === "published" ? P.green : P.amberText} style={{ fontSize: 13.5 }}>
                {R.status === "published" ? tr("wp12.adm.185", { p0: R.version ?? 1 }) : tr("wp12.adm.186")}
              </AppText>
              <AppText color={T.ink} style={{ fontSize: 13 }}>{tr("wp12.adm.187", { gapsTotal })}</AppText>
              {conflicts.length ? <AppText weight="bold" color={P.danger} style={{ fontSize: 12.5 }}>{tp("wp12.adm.188", conflicts.length, { p0: conflicts.length })}</AppText> : null}
            </View>
            {R.effective_from ? <AppText color={T.text2} style={{ fontSize: 11.5 }}>{tr("wp12.adm.189", { p0: R.effective_from, p1: fmtTs(R.published_at) })}</AppText> : null}
            {manage && R.status === "draft" ? (
              <StaffActions>
                <Button title={tr("wp12.adm.190")} variant="secondary" disabled={busy} onPress={() => void suggest()} />
                <Button title={tr("wp12.adm.191")} disabled={busy} onPress={() => void showPreview()} />
              </StaffActions>
            ) : null}
          </View>
          {preview ? (
            <View style={[st.panel, st.preview]}>
              <AppText weight="extrabold" color={T.ink} style={{ fontSize: 14 }}>{tr("wp12.adm.192")}</AppText>
              <AppText color={T.ink} style={{ fontSize: 12.5 }}>{tr("wp12.adm.193", { p0: preview.recipients.length })}</AppText>
              <View style={st.rowWrap}>
                {preview.recipients.map((r) => (
                  <View key={r.user_id} style={st.miniChip}><AppText color={T.ink} style={{ fontSize: 11.5 }}>{`${r.name} — ${r.count}`}</AppText></View>
                ))}
              </View>
              <AppText color={T.ink} style={{ fontSize: 12.5 }}>{tr("wp12.adm.194", { p0: preview.gaps })}</AppText>
              {preview.conflicts.length ? (
                <Notice tone="error">
                  {tr("wp12.adm.195", { p0: preview.conflicts.map((c) => `${c.name} — ${c.post} ${c.date}: ${c.reason}`).join("\n") })}
                </Notice>
              ) : <AppText color={P.green} style={{ fontSize: 12.5 }}>{tr("wp12.adm.196")}</AppText>}
              {manage ? (
                <StaffActions>
                  <Button title={tr("wp12.adm.197")} disabled={busy || preview.conflicts.length > 0} onPress={() => void publish()} />
                  <Button title={tr("wp12.adm.60")} variant="secondary" onPress={() => setPreview(null)} />
                </StaffActions>
              ) : null}
            </View>
          ) : null}
          {report?.method ? (
            <View style={st.panel}>
              <AppText weight="extrabold" color={T.ink} style={{ fontSize: 13.5 }}>{tr("wp12.adm.198", { p0: report.gaps?.length ?? 0 })}</AppText>
              <AppText color={T.text2} style={{ fontSize: 12.5, lineHeight: 18 }}>{report.method}</AppText>
              {(report.gaps ?? []).map((g, k) => (
                <View key={k} style={st.gapRow}>
                  <AppText color={T.ink} style={{ fontSize: 12, lineHeight: 18 }}>
                    {tr("wp12.adm.199", { p0: dayName(g.date), p1: g.date, p2: g.post, p3: hm(g.start), p4: g.missing, p5: g.eligible, p6: Object.entries(g.reasons ?? {}).map(([r, n]) => `${r} (${n})`).join(tr("wp12.adm.94")) || "—" })}
                  </AppText>
                </View>
              ))}
            </View>
          ) : null}
          {conflicts.length ? (
            <Notice tone="error">{tr("wp12.adm.200", { p0: conflicts.map((a) => `${a.user_name} — ${a.post} ${a.date}: ${a.conflict}`).join("\n") })}</Notice>
          ) : null}
          <StaffList loading={cov.loading || asg.loading} error={cov.error || asg.error} rows={rows} emptyTitle={tr("wp12.adm.201")} onRetry={refresh} render={(c) => {
            const people = byKey(c);
            const short = c.required - c.assigned;
            return (
              <View key={c.date + c.post_id} style={st.panel}>
                <View style={st.rowWrap}>
                  <AppText weight="extrabold" color={T.ink} style={{ fontSize: 13.5 }}>{`${dayName(c.date)} ⁦${c.date}⁩`}</AppText>
                  <AppText color={T.ink} style={{ fontSize: 13 }}>{c.post}</AppText>
                  <AppText color={T.text2} style={{ fontSize: 11.5 }}>{`${DUTY_KIND[c.kind] ?? c.kind} · ⁦${hm(c.start_time)}–${hm(c.end_time)}⁩`}</AppText>
                  <AppText weight="bold" color={short > 0 ? P.danger : P.green} style={{ fontSize: 12.5 }}>{`${c.assigned}/${c.required}`}</AppText>
                </View>
                {people.length ? (
                  <View style={st.rowWrap}>
                    {people.map((a) => (
                      <View key={a.id} style={[st.miniChip, a.conflict ? { borderColor: P.danger } : null]}>
                        <AppText color={T.ink} style={{ fontSize: 11.5 }}>
                          {a.user_name}
                          {a.substitute ? tr("wp12.adm.202") : ""}
                          {R.status === "published" ? ` · ${a.ack_at ? tr("wp12.adm.203") : tr("wp12.adm.204")} · ${EXEC_STATUS[a.exec_status] ?? a.exec_status}` : ""}
                          {a.open_change ? (a.open_change === "excuse" ? tr("wp12.adm.205") : tr("wp12.adm.206")) : ""}
                        </AppText>
                        {manage && R.status === "published" && c.date >= today() ? (
                          <Button title={tr("wp12.adm.147")} variant="ghost" onPress={() => { setSubFor(a); setPick(""); }} />
                        ) : null}
                        {manage ? <Button title={R.status === "draft" ? tr("wp12.adm.118") : tr("wp12.adm.121")} variant="ghost" onPress={() => void remove(a)} /> : null}
                      </View>
                    ))}
                  </View>
                ) : null}
                {manage ? <Button title={tr("wp12.adm.207")} variant="secondary" onPress={() => { setAdding({ post_id: c.post_id, date: c.date }); setPicks([]); }} /> : null}
                {manage && adding && adding.post_id === c.post_id && adding.date === c.date ? (
                  <View style={{ gap: 8 }}>
                    <PeoplePick purpose="duty" school={school} post={c.post_id} label={tr("wp12.adm.208")} exclude={people.map((p) => p.user_id ?? "")} value={picks} onChange={setPicks} />
                    <StaffActions>
                      <Button title={picks.length > 1 ? tr("wp12.adm.209", { p0: picks.length }) : tr("wp12.adm.207")} disabled={busy || !picks.length} onPress={() => void add()} />
                      <Button title={tr("wp12.adm.121")} variant="secondary" onPress={() => setAdding(null)} />
                    </StaffActions>
                    <AppText color={T.text2} style={{ fontSize: 11.5 }}>{tr("wp12.adm.210")}</AppText>
                  </View>
                ) : null}
                {manage && subFor && people.some((p) => p.id === subFor.id) ? (
                  <View style={[st.panel, { backgroundColor: P.softBg }]}>
                    <AppText color={T.ink} style={{ fontSize: 12.5 }}>{tr("wp12.adm.211", { p0: subFor.user_name ?? "", p1: c.date })}</AppText>
                    <PeoplePick purpose="duty" school={school} post={c.post_id} label={tr("wp12.adm.212")} single exclude={[subFor.user_id ?? ""]} value={pick ? [pick] : []} onChange={(v) => setPick(v[0] ?? "")} />
                    <StaffActions>
                      <Button title={tr("wp12.adm.213")} disabled={busy || !pick} onPress={() => void substitute()} />
                      <Button title={tr("wp12.adm.121")} variant="secondary" onPress={() => setSubFor(null)} />
                    </StaffActions>
                  </View>
                ) : null}
              </View>
            );
          }} />
          <SSection title={tr("wp12.adm.214")} />
          <Timeline entity="duty" id={R.id} reloadKey={R.rev} />
        </>
      )}
      {ask.node}
    </View>
  );
}

/* ---------- القائمة والتقارير ---------- */
function DutyList({ school }: { school: string }) {
  const t = today();
  const [from, setFrom] = useState(weekStartOf(t));
  const [to, setTo] = useState(addDays(weekStartOf(t), 6));
  const [status, setStatus] = useState("");
  const [post, setPost] = useState("");
  const [q, setQ] = useState("");
  const [page, setPage] = useState(0);
  const posts = useLoad(() => fetchDutyPosts(school), [school]);
  const list = useLoad(() => fetchDuties(school, { scope: "all", from, to, status, post, q, page, size: 25 }), [school, from, to, status, post, q, page]);
  const load = useLoad(() => dutyLoad(school, from, to), [school, from, to]);
  const total = Number(list.data?.[0]?.total ?? 0);
  const reset = () => setPage(0);
  return (
    <View style={{ gap: 12 }}>
      <DateField label={tr("wp12.adm.215")} value={from} onChange={(v) => { setFrom(v); reset(); }} />
      <DateField label={tr("wp12.adm.216")} value={to} onChange={(v) => { setTo(v); reset(); }} />
      <SelectField label={tr("wp12.adm.52")} value={status} onChange={(v) => { setStatus(v); reset(); }}
        options={[{ value: "", label: tr("wp12.adm.53") }, ...Object.entries(DUTY_STATUS).map(([k, v]) => ({ value: k, label: v }))]} />
      <SelectField label={tr("wp12.adm.217")} value={post} onChange={(v) => { setPost(v); reset(); }}
        options={[{ value: "", label: tr("wp12.adm.218") }, ...(posts.data ?? []).map((p) => ({ value: p.id, label: p.name }))]} />
      <TextField label={tr("wp12.adm.219")} placeholder={tr("wp12.adm.220")} value={q} onChangeText={(v) => { setQ(v); reset(); }} />
      <StaffList loading={list.loading} error={list.error} rows={list.data} emptyTitle={tr("wp12.adm.144")} onRetry={list.reload} render={(d) => (
        <StaffRow key={d.id} icon={UserCheck} tone={d.status === "assigned" ? "mint" : "muted"} title={`${d.user_name ?? "—"}${d.substitute ? tr("wp12.adm.202") : ""}`}
          lines={[`${dayName(d.date)} ⁦${d.date}⁩ · ${d.post} · ⁦${hm(d.start_time)}–${hm(d.end_time)}⁩`, d.exec_note ?? d.cancel_reason ?? null]}
          chips={[
            { label: DUTY_STATUS[d.status] ?? d.status, tone: d.status === "assigned" ? "mint" : "muted" },
            { label: tr("wp12.adm.221", { p0: d.ack_at ? tr("wp12.adm.222") : tr("wp12.adm.223") }), tone: d.ack_at ? "mint" : "muted" },
            { label: EXEC_STATUS[d.exec_status] ?? d.exec_status, tone: d.exec_status === "done" ? "mint" : d.exec_status === "not_done" ? "danger" : "muted" },
            { label: d.roster_status === "published" ? tr("wp12.adm.224") : tr("wp12.adm.225"), tone: d.roster_status === "published" ? "blue" : "amber" },
          ]} />
      )} />
      <Pager page={page} total={total} onPage={setPage} />
      <SSection title={tr("wp12.adm.226")} />
      <StaffList loading={load.loading} error={load.error} rows={load.data} emptyTitle={tr("wp12.adm.227")} onRetry={load.reload} render={(r, i) => (
        <StaffRow key={`${r.user_id}-${i}`} icon={ShieldCheck} tone="blue" title={r.name ?? r.full_name ?? "—"} lines={[tr("wp12.adm.228", { p0: r.count ?? r.duties ?? 0 })]} />
      )} />
    </View>
  );
}

/* ---------- طلبات الاعتذار والتغيير ---------- */
function Changes({ school, manage }: { school: string; manage: boolean }) {
  const { T } = usePal();

  const [status, setStatus] = useState("open");
  const q = useLoad(() => dutyChangeList(school, status), [school, status]);
  const ask = useStaffAsk();
  const { busy, run, node } = useRunner();
  const decide = async (id: string, accept: boolean) => {
    const n = await ask.askText({ title: accept ? tr("wp12.adm.229") : tr("wp12.adm.230"), required: !accept });
    if (n === null || (!accept && !n)) return;
    await run(() => dutyDecideChange(id, accept, n), accept ? tr("wp12.adm.231") : tr("wp12.adm.232"), q.reload);
  };
  return (
    <View style={{ gap: 12 }}>
      {node}
      <SelectField label={tr("wp12.adm.52")} value={status} onChange={setStatus}
        options={[{ value: "open", label: tr("wp12.adm.233") }, { value: "accepted", label: tr("wp12.adm.234") }, { value: "declined", label: tr("wp12.adm.235") }, { value: "", label: tr("wp12.adm.83") }]} />
      <AppText color={T.text2} style={{ fontSize: 11.5 }}>{tr("wp12.adm.236")}</AppText>
      <StaffList loading={q.loading} error={q.error} rows={q.data} emptyTitle={tr("wp12.adm.84")} onRetry={q.reload} render={(c) => (
        <StaffRow key={c.id} icon={Repeat} tone="amber" title={`${c.user_name} — ${c.post}`}
          lines={[`${dayName(c.date)} ⁦${c.date}⁩`, c.reason, c.decision_note ? tr("wp12.adm.237", { p0: c.decision_note }) : null]}
          chips={[
            { label: c.kind === "excuse" ? tr("wp12.adm.156") : tr("wp12.adm.157"), tone: "amber" },
            { label: c.status === "open" ? tr("wp12.adm.233") : c.status === "accepted" ? tr("wp12.adm.238") : tr("wp12.adm.239"), tone: c.status === "accepted" ? "mint" : c.status === "declined" ? "danger" : "muted" },
          ]}>
          {c.status === "open" && manage ? (
            <StaffActions>
              <Button title={tr("wp12.adm.240")} disabled={busy} onPress={() => void decide(c.id, true)} />
              <Button title={tr("wp12.adm.24")} variant="secondary" disabled={busy} onPress={() => void decide(c.id, false)} />
            </StaffActions>
          ) : null}
        </StaffRow>
      )} />
      {ask.node}
    </View>
  );
}

/* ---------- الإعداد والسياسة ---------- */
function Setup({ school, canEdit }: { school: string; canEdit: boolean }) {
  const { T } = usePal(); const st = use_st();

  const settings = useLoad(() => fetchDutySettings(school), [school]);
  const posts = useLoad(() => fetchDutyPosts(school), [school]);
  const ex = useLoad(() => fetchDutyExempt(school), [school]);
  const dir = useLoad(() => fetchStaffDirectory(school), [school]);
  const dirName = (id: string) => (dir.data ?? []).find((p) => p.user_id === id)?.full_name ?? id;
  const { busy, run, node } = useRunner();
  const [cap, setCap] = useState("");
  const [lw, setLw] = useState("");
  const blank: Omit<DutyPost, "id"> & { id?: string } = { name: "", kind: "break", days: [0, 1, 2, 3, 4], start_time: "", end_time: "", required: 1, eligible_roles: ["teacher"], active: true };
  const [edit, setEdit] = useState<(Omit<DutyPost, "id"> & { id?: string }) | null>(null);
  const [exU, setExU] = useState("");
  const [exR, setExR] = useState("");
  const [exD, setExD] = useState("");
  const s = settings.data ?? { max_per_week: 3, load_weeks: 4 };
  const saveSettings = async () => {
    if (await run(() => dutySaveSettings(school, cap === "" ? s.max_per_week : Number(cap) || s.max_per_week, lw === "" ? s.load_weeks : Number(lw) || s.load_weeks), tr("wp12.adm.241"))) settings.reload();
  };
  const savePost = async () => {
    if (!edit) return;
    if (await run(() => dutySavePost(edit.id ?? null, school, edit), tr("wp12.adm.242"))) { setEdit(null); posts.reload(); }
  };
  const addExempt = async () => {
    if (!exU) return;
    if (await run(() => dutySetExempt(school, exU, exR, exD || null, false), tr("wp12.adm.243"))) { setExU(""); setExR(""); setExD(""); ex.reload(); }
  };
  return (
    <View style={{ gap: 12 }}>
      {node}
      <View style={st.panel}>
        <AppText weight="extrabold" color={T.ink} style={{ fontSize: 14 }}>{tr("wp12.adm.244")}</AppText>
        <TextField label={tr("wp12.adm.245")} value={cap === "" ? String(s.max_per_week) : cap} onChangeText={setCap} keyboardType="number-pad" ltr maxLength={2} editable={canEdit} />
        <TextField label={tr("wp12.adm.246")} value={lw === "" ? String(s.load_weeks) : lw} onChangeText={setLw} keyboardType="number-pad" ltr maxLength={2} editable={canEdit} />
        {canEdit ? <Button title={tr("wp12.adm.120")} disabled={busy} onPress={() => void saveSettings()} /> : null}
        <AppText color={T.text2} style={{ fontSize: 11.5 }}>{tr("wp12.adm.247")}</AppText>
      </View>
      <SSection title={tr("wp12.adm.248")} end={canEdit ? <Button title={tr("wp12.adm.249")} variant="secondary" onPress={() => setEdit({ ...blank })} /> : undefined} />
      {edit ? (
        <View style={st.panel}>
          <TextField label={tr("wp12.adm.250")} value={edit.name} onChangeText={(v) => setEdit({ ...edit, name: v })} />
          <SelectField label={tr("wp12.adm.251")} value={edit.kind} onChange={(v) => setEdit({ ...edit, kind: v })} options={Object.entries(DUTY_KIND).map(([k, v]) => ({ value: k, label: v }))} />
          <TextField label={tr("wp12.adm.252")} value={String(edit.required)} onChangeText={(v) => setEdit({ ...edit, required: Math.max(1, Number(v) || 1) })} keyboardType="number-pad" ltr maxLength={2} />
          <View style={{ gap: 6 }}><AppText variant="label" color={T.ink}>{tr("wp12.adm.215")}</AppText>
            <TimeField label={tr("wp12.adm.215")} value={hm(edit.start_time)} onChange={(v) => setEdit({ ...edit, start_time: v })} /></View>
          <View style={{ gap: 6 }}><AppText variant="label" color={T.ink}>{tr("wp12.adm.216")}</AppText>
            <TimeField label={tr("wp12.adm.216")} value={hm(edit.end_time)} onChange={(v) => setEdit({ ...edit, end_time: v })} /></View>
          <AppText variant="label" color={T.ink}>{tr("wp12.adm.253")}</AppText>
          <View style={st.rowWrap}>
            {DAY_NAMES.map((d, k) => (
              <CheckChip key={k} label={d} on={edit.days.includes(k)} onToggle={() => setEdit({ ...edit, days: toggleArr(edit.days, k) })} />
            ))}
          </View>
          <AppText variant="label" color={T.ink}>{tr("wp12.adm.254")}</AppText>
          <View style={st.rowWrap}>
            {Object.entries(STAFF_ROLES).map(([k, v]) => (
              <CheckChip key={k} label={v} on={edit.eligible_roles.includes(k)} onToggle={() => setEdit({ ...edit, eligible_roles: toggleArr(edit.eligible_roles, k) })} />
            ))}
          </View>
          <CheckChip label={tr("wp12.adm.255")} on={edit.active} onToggle={() => setEdit({ ...edit, active: !edit.active })} />
          <StaffActions>
            <Button title={tr("wp12.adm.256")} disabled={busy} onPress={() => void savePost()} />
            <Button title={tr("wp12.adm.121")} variant="secondary" onPress={() => setEdit(null)} />
          </StaffActions>
        </View>
      ) : null}
      <StaffList loading={posts.loading} error={posts.error} rows={posts.data} emptyTitle={tr("wp12.adm.257")} onRetry={posts.reload} render={(p) => (
        <StaffRow key={p.id} icon={SlidersHorizontal} tone={p.active ? "blue" : "muted"} title={p.name}
          lines={[tr("wp12.adm.258", { p0: DUTY_KIND[p.kind] ?? p.kind, p1: hm(p.start_time), p2: hm(p.end_time), p3: p.required }), `${(p.days ?? []).map((d) => DAY_NAMES[d]).join(tr("wp12.adm.94"))} · ${(p.eligible_roles ?? []).map((r) => STAFF_ROLES[r] ?? r).join(tr("wp12.adm.94"))}`]}
          chips={!p.active ? [{ label: tr("wp12.adm.259"), tone: "muted" }] : undefined}>
          {canEdit ? <StaffActions><Button title={tr("wp12.adm.95")} variant="secondary" onPress={() => setEdit({ ...p })} /></StaffActions> : null}
        </StaffRow>
      )} />
      {canEdit ? (
        <View style={st.panel}>
          <AppText weight="extrabold" color={T.ink} style={{ fontSize: 14 }}>{tr("wp12.adm.260")}</AppText>
          <PeoplePick purpose="duty" school={school} label={tr("wp12.adm.261")} single value={exU ? [exU] : []} onChange={(v) => setExU(v[0] ?? "")} />
          <TextField label={tr("wp12.adm.262")} value={exR} onChangeText={setExR} />
          <DateField label={tr("wp12.adm.263")} value={exD} onChange={setExD} />
          <Button title={tr("wp12.adm.264")} disabled={busy || !exU} onPress={() => void addExempt()} />
          <StaffList loading={ex.loading} error={ex.error} rows={ex.data} emptyTitle={tr("wp12.adm.265")} onRetry={ex.reload} render={(x) => (
            <StaffRow key={x.user_id} icon={ShieldCheck} tone="amber" title={dirName(x.user_id)}
              lines={[`${x.reason ?? ""}${x.until ? tr("wp12.adm.266", { p0: x.until }) : ""}`]}>
              <StaffActions>
                <Button title={tr("wp12.adm.267")} variant="secondary" disabled={busy} onPress={() => void run(() => dutySetExempt(school, x.user_id, null, null, true), tr("wp12.adm.268"), ex.reload)} />
              </StaffActions>
            </StaffRow>
          )} />
        </View>
      ) : null}
    </View>
  );
}

const CheckChip: React.FC<{ label: string; on: boolean; onToggle: () => void }> = ({ label, on, onToggle }) => { const { P } = usePal(); return (
  <AppText onPress={onToggle} weight="semibold" color={on ? P.onFill : P.chipText}
    style={{ fontSize: 12, backgroundColor: on ? P.greenFill : P.chipBg, borderRadius: 10, paddingHorizontal: 10, paddingVertical: 6, overflow: "hidden" }}
    accessibilityRole="button" accessibilityState={{ checked: on }}>{label}</AppText>
); };

const mk_st = ({ T, P }: Pal) => StyleSheet.create({
  panel: { backgroundColor: P.surface, borderRadius: 16, padding: 12, gap: 8, borderWidth: 1, borderColor: P.border },
  preview: { borderColor: P.greenFill, borderWidth: 1.5 },
  rowWrap: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: 8 },
  weekNav: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  miniChip: { flexDirection: "row", alignItems: "center", gap: 4, borderWidth: 1, borderColor: P.borderTile, borderRadius: 10, paddingHorizontal: 8, paddingVertical: 4 },
  gapRow: { backgroundColor: P.softBg, borderRadius: 10, padding: 8 },
});
const use_st = () => { const pal = usePal(); return React.useMemo(() => mk_st(pal), [pal]); };
