// Ops (ws/14): automation access & delegation — native mirror of web access.tsx (AccessTab + DelegationForm). مدير النظام فقط.
// Permission: تبويب access = owner في TAB_PERM؛ au_policy_save/au_deleg_save/au_deleg_revoke يعيد الخادم فحصها.
import React, { useState } from "react";
import { View } from "react-native";
import { AppText, Notice, TextField } from "../../../components/ui";
import { SBadge } from "../../../components/student/SKit";
import { StaffBtn as Button, useRunner, useStaffAsk } from "../../../components/staff/StaffKit";
import { DateField } from "../../../components/DateField";
import { useChoose } from "../../../components/ChoiceSheet";
import { useLoad } from "../../../hooks/useLoad";
import { auAccess, auDelegRevoke, auDelegSave, auPolicySave, auRegistry, type Row } from "../../../api/staff-ops";
import { supabase } from "../../../api/client";
import { KeyRound, OpCheck, OpPanel, ShieldOff } from "./shared";
import { ACTS, DST, ROLE, serverMsg } from "./au-shared";
import { t as tr, useLang } from "../../../i18n";
import { useTheme, type Theme } from "../../../theme/ThemeProvider";
import { fmtDate, fmtNumber, isolate } from "../../../i18n/core";

const dt = (d?: string | null) => d ? fmtDate(d, { calendar: "gregory", dateStyle: "medium", timeStyle: "short" }) : "—";
const ltr = (v: unknown) => isolate(typeof v === "number" ? fmtNumber(v) : String(v ?? ""));

export function AuAccessPanel({ orgId }: { orgId: string }) {
  const th = useTheme();
  useLang();

  const ask = useStaffAsk();
  const runner = useRunner();
  const [form, setForm] = useState(false);
  const q = useLoad(() => auAccess(orgId), [orgId]);

  if (q.loading && !q.data) return <AppText color={th.s.text2} align="center" style={{ paddingVertical: 20 }}>{tr("wp2.wa.88")}</AppText>;
  if (q.error) return <Notice tone="error">{serverMsg("forbidden") === tr("wp2.auAcc.1") ? tr("wp2.auAcc.2") : tr("wp2.auAcc.3")}</Notice>;

  const perms = (q.data?.perms ?? []) as Row[], people = (q.data?.people ?? []) as Row[], dels = (q.data?.delegations ?? []) as Row[];
  const secs = [...new Map(perms.map((p) => [p.section, p.section_label])).entries()];
  const refresh = () => q.reload();

  const policy = (on: boolean) => void runner.run(async () => { try { await auPolicySave(orgId, on); } catch (e) { throw new Error(serverMsg(e instanceof Error ? e.message : String(e))); } }, tr("wp2.auAcc.4"), refresh);
  const revoke = async (d: Row) => {
    const r = await ask.askText({ title: tr("wp2.auAcc.5", { p0: d.name }), required: true, confirm: tr("wp2.auAcc.6") });
    if (r === null) return;
    let okMsg = tr("wp2.auAcc.7");
    const done = await runner.run(async () => {
      try {
        const x = await auDelegRevoke(d.id, r);
        okMsg = tr("wp2.auAcc.8", { p0: x.returned, p1: x.blocked_active ? tr("wp2.auAcc.38", { p0: x.blocked_active }) : "" });
      } catch (e) {
        throw new Error(serverMsg(e instanceof Error ? e.message : String(e)));
      }
    }, tr("wp2.auAcc.7"), refresh);
    if (done) runner.setMsg({ tone: "success", t: okMsg });
  };

  return (
    <View style={{ gap: 12 }}>
      <OpPanel title={tr("wp2.auAcc.9")}>
        <View style={{ gap: 4 }}>
          <AppText color={th.s.text2} style={{ fontSize: 12.5, lineHeight: 19 }}>{tr("wp2.auAcc.39")}</AppText>
          <AppText color={th.s.text2} style={{ fontSize: 12.5, lineHeight: 19 }}>{tr("wp2.auAcc.40")}</AppText>
          <AppText color={th.s.text2} style={{ fontSize: 12.5, lineHeight: 19 }}>{tr("wp2.auAcc.41")}</AppText>
        </View>
        <View style={{ marginTop: 8 }}>
          <OpCheck label={tr("wp2.auAcc.10")} checked={!!q.data?.separate_approver} onChange={policy} disabled={runner.busy} />
        </View>
      </OpPanel>
      {runner.node}
      <OpPanel title={tr("wp2.auAcc.11")} count={people.length}>
        {people.length === 0 ? <AppText variant="micro" color={th.s.text2}>{tr("wp2.auAcc.42")}</AppText> : (
          <View style={{ gap: 10 }}>
            {people.map((p) => (
              <View key={p.user_id} style={{ gap: 3, paddingBottom: 8, borderBottomWidth: 1, borderBottomColor: th.s.hairline }}>
                <View style={{ flexDirection: "row", alignItems: "center", gap: 6, flexWrap: "wrap" }}>
                  <KeyRound size={14} color={th.x.link} />
                  <AppText weight="bold" color={th.s.ink} style={{ fontSize: 13 }}>{p.name ?? "—"}</AppText>
                  {p.live ? <SBadge label={DST["live"]!} tone="mint" /> : <SBadge label={tr("wp2.auAcc.12")} tone="danger" />}
                </View>
                <AppText variant="micro" color={th.s.text2}>{(p.roles as string[]).map((r) => ROLE[r] ?? r).join(tr("wp2.wa.67"))}</AppText>
                {secs.map(([k, l]) => {
                  const mine = perms.filter((x) => x.section === k && (p.perms as string[]).includes(x.key));
                  if (!mine.length) return null;
                  return (
                    <AppText key={String(k)} variant="micro" color={th.s.text2}>
                      <AppText weight="bold" color={th.s.ink} variant="micro">{String(l).replace(tr("wp2.auAcc.13"), "")}: </AppText>
                      {mine.map((x) => String(x.label).replace(/ \(.*\)$/, "") + (["au_control.approve", "au_control.activate"].includes(x.key) && !p.senior ? tr("wp2.auAcc.14") : "")).join(tr("wp2.wa.67"))}
                    </AppText>
                  );
                })}
                {(p.denied as string[]).length > 0 ? <AppText variant="micro" color={th.s.text2}>{tr("wp2.extra.7", { p0: (p.denied as string[]).length })}</AppText> : null}
              </View>
            ))}
          </View>
        )}
      </OpPanel>
      <OpPanel title={tr("wp2.auAcc.15")} count={dels.length} end={<Button title={tr("wp2.auAcc.16")} onPress={() => setForm((v) => !v)} />}>
        {form ? <DelegationForm orgId={orgId} people={people} onDone={() => { setForm(false); refresh(); }} /> : null}
        {dels.length === 0 ? <AppText variant="micro" color={th.s.text2}>{tr("wp2.auAcc.43")}</AppText> : (
          <View style={{ gap: 10 }}>
            {dels.map((d) => (
              <View key={d.id} style={{ gap: 3, paddingBottom: 8, borderBottomWidth: 1, borderBottomColor: th.s.hairline }}>
                <View style={{ flexDirection: "row", alignItems: "center", gap: 6, flexWrap: "wrap" }}>
                  <AppText weight="bold" color={th.s.ink} style={{ fontSize: 13 }}>{d.name}</AppText>
                  <SBadge label={DST[d.status] ?? d.status} tone={d.status === "live" ? "mint" : d.status === "revoked" ? "danger" : "muted"} />
                </View>
                <AppText variant="micro" color={th.s.text2}>{tr("wp2.extra.8", { p0: d.all_schools ? tr("wp2.auAcc.17") : (d.schools as string[]).join(tr("wp2.wa.67")), p1: d.central ? tr("wp2.auAcc.18") : "", p2: d.sections?.length ? d.sections.length : tr("wp2.auAcc.19"), p3: d.events?.length ?? tr("wp2.auAcc.20"), p4: d.actions ? (d.actions as string[]).map((a) => ACTS.find((x) => x[0] === a)?.[1] ?? a).join(tr("wp2.wa.67")) : tr("wp2.auAcc.21"), p5: d.recipients?.length ?? tr("wp2.auAcc.22") })}</AppText>
                <AppText variant="micro" color={th.s.text2}>{tr("wp2.extra.9", { p0: dt(d.starts_at), p1: d.ends_at ? dt(d.ends_at) : tr("wp2.auAcc.23"), p2: d.reason, p3: d.created_by, p4: d.revoked_at ? tr("wp2.auAcc.24", { p0: dt(d.revoked_at), p1: d.revoke_reason }) : "" })}</AppText>
                {(d.status === "live" || d.status === "scheduled") ? (
                  <View style={{ flexDirection: "row", marginTop: 4 }}>
                    <Button title={tr("wp2.auAcc.25")} variant="ghost" disabled={runner.busy} onPress={() => void revoke(d)} />
                  </View>
                ) : null}
              </View>
            ))}
          </View>
        )}
      </OpPanel>
      {ask.node}
    </View>
  );
}

function DelegationForm({ orgId, people, onDone }: { orgId: string; people: Row[]; onDone: () => void }) {
  const th = useTheme();
  useLang();

  const ask = useStaffAsk();
  const runner = useRunner();
  const [choose, chooseNode] = useChoose();
  const regQ = useLoad(() => auRegistry(orgId), [orgId]);
  const schoolsQ = useLoad(async () => {
    const r = await supabase.from("schools").select("id,name,is_active").eq("org_id", orgId).order("name");
    if (r.error) throw r.error;
    return (r.data ?? []) as { id: string; name: string; is_active: boolean }[];
  }, [orgId]);
  const [user, setUser] = useState(""); const [all, setAll] = useState(false); const [sch, setSch] = useState<string[]>([]); const [central, setCentral] = useState(false);
  const [secsSel, setSecsSel] = useState<string[]>([]); const [acts, setActs] = useState<string[]>(["notify"]); const [rcs, setRcs] = useState<string[]>([]);
  const [from, setFrom] = useState(""); const [to, setTo] = useState(""); const [reason, setReason] = useState("");
  const tog = (arr: string[], set: (v: string[]) => void, k: string) => set(arr.includes(k) ? arr.filter((x) => x !== k) : [...arr, k]);
  const sections = ((regQ.data?.sections ?? []) as Row[]).filter((s) => !String(s.key).startsWith("_") && ((regQ.data?.events ?? []) as Row[]).some((e) => e.section === s.key && ["wired", "tested"].includes(e.status)));
  const recips = (regQ.data?.recipients ?? []) as Row[];
  const userName = people.find((p) => p.user_id === user)?.name ?? tr("wp2.auAcc.26");

  const save = async () => {
    if (!user) { runner.setMsg({ tone: "error", t: tr("wp2.auAcc.27") }); return; }
    if (!all && sch.length === 0) { runner.setMsg({ tone: "error", t: tr("wp2.auAcc.28") }); return; }
    if (!(await ask.confirm(tr("wp2.auAcc.29"), undefined, tr("wp2.auAcc.30")))) return;
    await runner.run(async () => {
      try {
        await auDelegSave(orgId, {
          user, schools: all ? null : sch, central, sections: secsSel.length ? secsSel : null,
          actions: acts.length ? acts : null, recipients: rcs.length ? rcs : null,
          starts: from ? new Date(from + "T00:00:00").toISOString() : null, ends: to ? new Date(to + "T00:00:00").toISOString() : null, reason,
        });
      } catch (e) { throw new Error(serverMsg(e instanceof Error ? e.message : String(e))); }
    }, tr("wp2.auAcc.31"), onDone);
  };

  return (
    <View style={{ gap: 10, paddingVertical: 8 }}>
      <View>
        <AppText weight="bold" color={th.s.ink} style={{ fontSize: 12.5, marginBottom: 4 }}>{tr("wp2.auAcc.44")}</AppText>
        <Button title={tr("wp2.auAcc.32", { userName })} variant="secondary" onPress={() =>
          choose(tr("wp2.wa.62"), people.map((p) => p.name), (l) => setUser(people.find((p) => p.name === l)?.user_id ?? ""), undefined, user ? userName : undefined)} />
        {people.length === 0 ? <AppText variant="micro" color={th.s.danger}>{tr("wp2.auAcc.45")}</AppText> : null}
      </View>
      <View style={{ gap: 4 }}>
        <AppText weight="bold" color={th.s.ink} style={{ fontSize: 12.5 }}>{tr("wp2.auAcc.46")}</AppText>
        <OpCheck label={tr("wp2.auAcc.17")} checked={all} onChange={setAll} />
        {!all ? (schoolsQ.data ?? []).filter((s) => s.is_active).map((s) => (
          <OpCheck key={s.id} label={s.name} checked={sch.includes(s.id)} onChange={() => tog(sch, setSch, s.id)} />
        )) : null}
        <OpCheck label={tr("wp2.auAcc.33")} checked={central} onChange={setCentral} />
      </View>
      <View style={{ gap: 4 }}>
        <AppText weight="bold" color={th.s.ink} style={{ fontSize: 12.5 }}>{tr("wp2.auAcc.47")}</AppText>
        {sections.map((s) => <OpCheck key={s.key} label={s.label} checked={secsSel.includes(s.key)} onChange={() => tog(secsSel, setSecsSel, s.key)} />)}
      </View>
      <View style={{ gap: 4 }}>
        <AppText weight="bold" color={th.s.ink} style={{ fontSize: 12.5 }}>{tr("wp2.auAcc.48")}</AppText>
        {ACTS.map(([k, l]) => <OpCheck key={k} label={l} checked={acts.includes(k)} onChange={() => tog(acts, setActs, k)} />)}
      </View>
      <View style={{ gap: 4 }}>
        <AppText weight="bold" color={th.s.ink} style={{ fontSize: 12.5 }}>{tr("wp2.auAcc.49")}</AppText>
        {recips.map((r) => <OpCheck key={r.code} label={r.label} checked={rcs.includes(r.code)} onChange={() => tog(rcs, setRcs, r.code)} />)}
      </View>
      <View style={{ flexDirection: "row", gap: 8 }}>
        <View style={{ flex: 1 }}><DateField label={tr("wp2.auAcc.34")} value={from} onChange={setFrom} /></View>
        <View style={{ flex: 1 }}><DateField label={tr("wp2.auAcc.35")} value={to} onChange={setTo} /></View>
      </View>
      <TextField label={tr("wp2.auAcc.36")} value={reason} onChangeText={setReason} placeholder={tr("wp2.auAcc.37")} />
      {runner.node}
      <Button title={tr("wp2.auAcc.30")} disabled={runner.busy} onPress={() => void save()} />
      {chooseNode}{ask.node}
    </View>
  );
}

export const auAccessLtr = (v: unknown) => ltr(v);
