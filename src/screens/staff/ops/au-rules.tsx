// Ops (ws/14): automation rules — native mirror of web rules.tsx (RulesTab + Versions dialog).
// Permission keys: au_manage.create/designer/edit/clone/simulate/submit/archive, au_control.activate/pause/rerun — caps لكل قاعدة من الخادم (row.caps) والواجهة تعكسها فقط.
import React, { useState } from "react";
import { Modal, Pressable, ScrollView, StyleSheet, View } from "react-native";
import { AppText, Notice } from "../../../components/ui";
import { SBadge, SSearch } from "../../../components/student/SKit";
import { StaffBtn as Button, StaffList, StaffRow, useRunner, useStaffAsk } from "../../../components/staff/StaffKit";
import { useChoose } from "../../../components/ChoiceSheet";
import { useLoad } from "../../../hooks/useLoad";
import {
  auRegistry, auRuleArchive, auRuleClone, auRuleGet, auRuleRestoreVersion, auRuleRunNow, auRuleSetActive,
  auRuleSimulate, auRuleSubmit, auRuleValidate, auRulesList, type AuMe, type Row,
} from "../../../api/staff-ops";
import { supabase } from "../../../api/client";
import { ListTree, OpEmpty, OpMore } from "./shared";
import { AUDIT_ACT, can, RISK, RULE_ST, SCHED, serverMsg } from "./au-shared";
import { t as tr, useLang } from "../../../i18n";
import { useTheme, type Theme } from "../../../theme/ThemeProvider";
import { dk } from "../../../theme/dk";
import { fmtDate, fmtNumber, isolate } from "../../../i18n/core";

const dt = (d?: string | null) => d ? fmtDate(d, { calendar: "gregory", dateStyle: "medium", timeStyle: "short" }) : "—";
const dd = (d?: string | null) => d ? fmtDate(d.length === 10 ? d + "T12:00:00" : d, { calendar: "gregory", year: "numeric", month: "numeric", day: "numeric" }) : "—";
const ltr = (v: unknown) => isolate(typeof v === "number" ? fmtNumber(v) : String(v ?? ""));

const PAGE = 15;

export function AuRulesPanel({ orgId, me, openDesigner }: { orgId: string; me: AuMe; openDesigner: () => void }) {
  const th = useTheme();
  useLang();
  const st = React.useMemo(() => mk_st(th), [th]);

  const [f, setF] = useState({ q: "", status: "", section: "", school: "", sort: "updated" });
  const [limit, setLimit] = useState(PAGE);
  const [hist, setHist] = useState<string | null>(null);
  const [choose, chooseNode] = useChoose();
  const ask = useStaffAsk();
  const runner = useRunner();
  const regQ = useLoad(() => auRegistry(orgId), [orgId]);
  const schoolsQ = useLoad(async () => {
    const r = await supabase.from("schools").select("id,name,is_active").eq("org_id", orgId).order("name");
    if (r.error) throw r.error;
    return (r.data ?? []) as { id: string; name: string }[];
  }, [orgId]);
  const q = useLoad(() => auRulesList(orgId, { q: f.q.trim() || null, status: f.status || null, section: f.section || null, school: f.school || null, sort: f.sort }, limit, 0), [orgId, f, limit]);
  const rows = q.data?.rows ?? []; const total = q.data?.total ?? 0;
  const secs = ((regQ.data?.sections ?? []) as Row[]).filter((s) => ((regQ.data?.events ?? []) as Row[]).some((e) => e.section === s.key && ["wired", "tested"].includes(e.status)));
  const parentLabel = (k: unknown) => (k ? String(((regQ.data?.sections ?? []) as Row[]).find((s) => s.key === k)?.label ?? "") : "");
  const refresh = () => q.reload();

  const act = (fn: () => Promise<unknown>, ok: string) => runner.run(async () => { try { await fn(); } catch (e) { throw new Error(serverMsg(e instanceof Error ? e.message : String(e))); } }, ok, refresh);

  const pick = (title: string, opts: [string, string][], cur: string, key: keyof typeof f) =>
    choose(title, opts.map((o) => o[0]), (l) => { setF({ ...f, [key]: opts.find((o) => o[0] === l)?.[1] ?? "" }); setLimit(PAGE); }, undefined, opts.find((o) => o[1] === cur)?.[0]);
  const stName = f.status ? RULE_ST[f.status]?.[0] : tr("wp2.auRul.1");
  const secName = secs.find((s) => s.key === f.section)?.label ?? tr("wp2.auAcc.19");
  const schName = (schoolsQ.data ?? []).find((s) => s.id === f.school)?.name ?? tr("wp2.auOv.1");
  const sortName = { updated: tr("wp2.auRul.2"), name: tr("wp2.auRul.3"), priority: tr("wp2.auRul.4"), last_run: tr("wp2.auRul.5") }[f.sort];

  const rowActions = (x: Row) => {
    const c = (x.caps ?? {}) as Record<string, boolean>;
    const out: React.ReactNode[] = [];
    const b = (l: string, onPress: () => void, variant: "secondary" | "primary" | "ghost" = "secondary") => out.push(<Button key={l} title={l} variant={variant} disabled={runner.busy} onPress={onPress} />);
    if (c.designer) b(tr("wp2.auRul.6"), openDesigner);
    if (c.clone) b(tr("wp2.auRul.7"), () => void act(() => auRuleClone(x.id), tr("wp2.auRul.8")));
    if (c.versions || c.owner) b(tr("wp2.auRul.9"), () => setHist(x.id));
    if (["draft", "needs_changes", "rejected"].includes(x.status) && (c.edit || c.create)) b(tr("wp2.auRul.10"), () => void act(() => auRuleValidate(x.id), tr("wp2.auRul.11")));
    if (["validated", "simulated"].includes(x.status) && c.simulate) b(tr("wp2.auRul.12"), () => void act(async () => { const r = await auRuleSimulate(x.id); if (!r.ok) throw new Error(String(r.error)); }, tr("wp2.auRul.13")));
    if (x.status === "simulated" && c.submit) b(tr("wp2.auRul.14"), () => { void (async () => {
      if (await ask.confirm(tr("wp2.auRul.15"), x.risk === "low" ? tr("wp2.auRul.16") : tr("wp2.auRul.17"), tr("wp2.wa.50"))) void act(() => auRuleSubmit(x.id), tr("wp2.auRul.18"));
    })(); });
    if ((x.status === "approved" || x.status === "paused") && c.activate) b(tr("wp2.auRul.19"), () => { void (async () => {
      if (await ask.confirm(tr("wp2.auRul.20"), undefined, tr("wp2.auRul.19"))) void act(() => auRuleSetActive(x.id, true), tr("wp2.auRul.21"));
    })(); });
    if (x.active && c.pause) b(tr("wp2.auRul.22"), () => void act(() => auRuleSetActive(x.id, false), tr("wp2.auRul.23")));
    if (x.active && c.rerun) b(tr("wp2.auRul.24"), () => { void (async () => {
      if (await ask.confirm(tr("wp2.auRul.25"), undefined, tr("wp2.auRul.26"))) void act(() => auRuleRunNow(x.id), tr("wp2.auRul.27"));
    })(); });
    if (c.archive) {
      if (x.status === "archived") b(tr("wp2.auRul.28"), () => void act(() => auRuleArchive(x.id, false), tr("wp2.auRul.29")));
      else b(tr("wp2.auRul.30"), () => { void (async () => {
        if (await ask.confirm(tr("wp2.auRul.31"), undefined, tr("wp2.auRul.30"))) void act(() => auRuleArchive(x.id, true), tr("wp2.auRul.32"));
      })(); });
    }
    return out;
  };

  return (
    <View style={{ gap: 10 }}>
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8, alignItems: "center" }}>
        {can(me, "au_manage.create") && can(me, "au_manage.designer") ? <Button title={tr("wp2.auRul.33")} onPress={openDesigner} /> : null}
        <Button title={tr("wp2.auOv.11", { stName: stName ?? "" })} variant="secondary" onPress={() => pick(tr("wp2.auOv.12"), [[tr("wp2.auRul.1"), ""], ...Object.entries(RULE_ST).map(([k, v]): [string, string] => [v[0], k])], f.status, "status")} />
        <Button title={tr("wp2.auOv.9", { secName })} variant="secondary" onPress={() => pick(tr("wp2.auOv.10"), [[tr("wp2.auAcc.19"), ""], ...(secs.map((s): [string, string] => [s.label, s.key]))], f.section, "section")} />
        <Button title={tr("wp2.auOv.7", { schName })} variant="secondary" onPress={() => pick(tr("wp2.auOv.8"), [[tr("wp2.auOv.1"), ""], ...((schoolsQ.data ?? []).map((s): [string, string] => [s.name, s.id]))], f.school, "school")} />
        <Button title={tr("wp2.auRul.34", { sortName: sortName ?? "" })} variant="secondary" onPress={() => pick(tr("wp2.auRul.35"), [[tr("wp2.auRul.2"), "updated"], [tr("wp2.auRul.3"), "name"], [tr("wp2.auRul.4"), "priority"], [tr("wp2.auRul.5"), "last_run"]], f.sort, "sort")} />
      </View>
      <SSearch value={f.q} onChange={(v) => { setF({ ...f, q: v }); setLimit(PAGE); }} placeholder={tr("wp2.auRul.36")} label={tr("wp2.auRul.37")} />
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 4 }}>
        {Object.values(RULE_ST).map((v) => <AppText key={v[0]} variant="micro" color={th.s.text2}>{v[0]}: {v[2]}</AppText>)}
      </View>
      {runner.node}
      {!q.loading && !q.error && rows.length === 0 ? (
        <OpEmpty title={tr("wp2.auRul.38")} hint={tr("wp2.auRul.39")} />
      ) : (
        <StaffList loading={q.loading} error={q.error} rows={rows} emptyTitle="" onRetry={refresh} render={(x) => {
          const s = RULE_ST[x.status];
          return (
            <StaffRow key={String(x.id)} icon={ListTree} tone={x.status === "active" ? "mint" : ["needs_changes", "rejected"].includes(x.status) ? "danger" : "muted"}
              title={String(x.name)}
              lines={[
                x.description ? String(x.description) : null,
                `${parentLabel(x.parent) ? `${parentLabel(x.parent)} › ` : ""}${x.section_label} · ${x.event_label}`,
                tr("wp2.auRul.40", { p0: x.schools?.length ? (x.schools as Row[]).map((s2) => s2.name).join(tr("wp2.wa.67")) : x.area === "central" ? tr("wp2.auRul.54") : tr("wp2.auRul.55") }),
                tr("wp2.auRul.41", { p0: SCHED[x.schedule] ?? x.schedule, p1: x.priority, p2: dt(x.last_run_at), p3: x.next_run_at ? dt(x.next_run_at) : "—" }),
                tr("wp2.auRul.42", { p0: x.ok, p1: x.failed, p2: dt(x.updated_at), p3: x.created_by ?? "" }),
                x.review_note && ["needs_changes", "rejected"].includes(x.status) ? tr("wp2.auRul.43", { p0: x.review_note }) : null,
                x.approved_version ? tr("wp2.auRul.44", { p0: x.approved_version }) : null,
              ]}
              chips={[
                ...(s ? [{ label: s[0], tone: (["active", "approved"].includes(x.status) ? "mint" : ["needs_changes", "rejected"].includes(x.status) ? "danger" : ["pending_review", "pending_approval"].includes(x.status) ? "amber" : "muted") as "mint" | "danger" | "amber" | "muted" }] : []),
                ...(RISK[x.risk] ? [{ label: tr("wp2.auRul.45", { p0: RISK[x.risk]![0] }), tone: (x.risk === "high" ? "danger" : x.risk === "medium" ? "amber" : "muted") as "danger" | "amber" | "muted" }] : []),
              ]}
              onPress={() => setHist(x.id)}>
              <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6, marginTop: 8 }}>{rowActions(x)}</View>
            </StaffRow>
          );
        }} />
      )}
      {rows.length < total ? <OpMore title={tr("wp2.auRul.46", { p0: rows.length, total })} onPress={() => setLimit((n) => n + PAGE)} /> : null}
      {hist ? <VersionsSheet id={hist} onClose={() => setHist(null)} onRestored={refresh} /> : null}
      {chooseNode}{ask.node}
    </View>
  );
}

/** الإصدارات والسجل — Versions في الويب، كورقة سفلية. */
function VersionsSheet({ id, onClose, onRestored }: { id: string; onClose: () => void; onRestored: () => void }) {
  const th = useTheme();
  useLang();
  const st = React.useMemo(() => mk_st(th), [th]);

  const ask = useStaffAsk();
  const runner = useRunner();
  const q = useLoad(() => auRuleGet(id), [id]);
  const restore = async (v: number) => {
    if (!(await ask.confirm(tr("wp2.auRul.47", { v }), undefined, tr("wp2.auRul.48")))) return;
    await runner.run(async () => { try { await auRuleRestoreVersion(id, v); } catch (e) { throw new Error(serverMsg(e instanceof Error ? e.message : String(e))); } }, tr("wp2.auRul.49"), () => { q.reload(); onRestored(); });
  };
  const d = q.data;
  return (
    <Modal visible transparent animationType="slide" onRequestClose={onClose}>
      <Pressable style={st.backdrop} onPress={onClose} accessibilityLabel={tr("wp2.wa.52")}>
        <Pressable style={st.sheet} onPress={() => undefined}>
          <View style={st.grab} />
          <AppText weight="extrabold" color={th.s.ink} style={{ fontSize: 16 }}>{d?.name ?? tr("wp2.auRul.50")}</AppText>
          {q.loading && !d ? <AppText color={th.s.text2} align="center" style={{ paddingVertical: 16 }}>{tr("wp2.wa.88")}</AppText>
            : q.error ? <Notice tone="error">{tr("wp2.auRul.56")}</Notice> : d ? (
            <ScrollView style={{ maxHeight: 480 }} contentContainerStyle={{ gap: 12 }} keyboardShouldPersistTaps="handled">
              <AppText variant="micro" color={th.s.text2}>{tr("wp2.auRul.57")}</AppText>
              {runner.node}
              <View style={{ gap: 6 }}>
                <AppText weight="bold" color={th.s.ink} style={{ fontSize: 13.5 }}>{tr("wp2.auRul.50")}</AppText>
                {(d.versions as Row[]).length === 0 ? <AppText variant="micro" color={th.s.text2}>{tr("wp2.auRul.58")}</AppText> : (
                  (d.versions as Row[]).map((v) => (
                    <View key={v.version} style={st.ver}>
                      <View style={{ flex: 1, gap: 2 }}>
                        <View style={{ flexDirection: "row", gap: 6, alignItems: "center", flexWrap: "wrap" }}>
                          <AppText weight="bold" color={th.s.ink} style={{ fontSize: 12.5 }}>{tr("wp2.extra.14", { p0: v.version })}</AppText>
                          {v.is_live ? <SBadge label={tr("wp2.auOv.18")} tone="mint" /> : v.is_approved ? <SBadge label={tr("wp2.auRul.51")} tone="muted" /> : null}
                        </View>
                        <AppText variant="micro" color={th.s.text2}>{tr("wp2.extra.15", { p0: v.approved_by ?? "—", p1: dt(v.approved_at), p2: ((v.definition?.steps ?? []) as Row[]).length })}</AppText>
                      </View>
                      {d.caps?.restore ? <Button title={tr("wp2.auRul.52")} variant="secondary" disabled={runner.busy} onPress={() => void restore(v.version)} /> : null}
                    </View>
                  ))
                )}
              </View>
              <View style={{ gap: 6 }}>
                <AppText weight="bold" color={th.s.ink} style={{ fontSize: 13.5 }}>{tr("wp2.auRul.59")}</AppText>
                {(d.audit as Row[]).map((a, i) => (
                  <View key={i} style={{ flexDirection: "row", justifyContent: "space-between", gap: 8 }}>
                    <AppText color={th.s.ink} style={{ fontSize: 12, flex: 1 }}>{AUDIT_ACT[a.action] ?? a.action}{a.details?.version ? tr("wp2.auRul.53", { p0: a.details.version }) : ""}</AppText>
                    <AppText variant="micro" color={th.s.text2}>{a.by ?? "—"} · {dt(a.at)}</AppText>
                  </View>
                ))}
              </View>
            </ScrollView>
          ) : null}
          <Button title={tr("wp2.wa.52")} variant="secondary" onPress={onClose} />
          {ask.node}
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const mk_st = (th: Theme) => StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: th.isDark ? th.c.overlay : "rgba(15,42,37,0.45)", justifyContent: "flex-end" },
  sheet: { backgroundColor: th.s.surface, borderTopLeftRadius: 28, borderTopRightRadius: 28, paddingHorizontal: 18, paddingTop: 10, paddingBottom: 22, gap: 12 },
  grab: { alignSelf: "center", width: 44, height: 5, borderRadius: 3, backgroundColor: dk(th, "#D6E3DD", "bg") },
  ver: { flexDirection: "row", alignItems: "center", gap: 8, borderWidth: 1, borderColor: th.s.hairline, borderRadius: 12, padding: 10 },
});
