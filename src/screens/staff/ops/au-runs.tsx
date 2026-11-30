// Ops (ws/14): automation runs — native mirror of web runs.tsx (RunsTab/JobDetail/AuditTab moved to au-audit.tsx) + page.tsx (EngineHealth/ExistingJobs).
// FlowView (مخطط المسار الرسومي من المصمم) غير منقول؛ يُعرض بدله سجل مراحل التنفيذ والتخطيات.
// Permission keys: au_view.runs / au_view.failed / au_view.jobs عبر au_me؛ إعادة المحاولة حسب x.retryable من الخادم.
import React, { useState } from "react";
import { Modal, Pressable, ScrollView, StyleSheet, View } from "react-native";
import { AppText, Notice } from "../../../components/ui";
import { SBadge } from "../../../components/student/SKit";
import { StaffBtn as Button, StaffList, StaffRow, useRunner, useStaffAsk } from "../../../components/staff/StaffKit";
import { DateField } from "../../../components/DateField";
import { useChoose } from "../../../components/ChoiceSheet";
import { useLoad } from "../../../hooks/useLoad";
import { auExistingJobs, auJobDetail, auJobRetry, auJobsList, auMonitor, auRegistry, auRulesList, type Row } from "../../../api/staff-ops";
import { supabase } from "../../../api/client";
import { Activity, CalendarClock, OctagonAlert, OpEmpty, OpPanel } from "./shared";
import { JOB_ST, jobError, MANAGE, msFmt, skipLabel } from "./au-shared";
import { t as tr, useLang } from "../../../i18n";
import { useTheme, type Theme } from "../../../theme/ThemeProvider";
import { dk } from "../../../theme/dk";
import { fmtDate, fmtNumber, isolate } from "../../../i18n/core";

const dt = (d?: string | null) => d ? fmtDate(d, { calendar: "gregory", dateStyle: "medium", timeStyle: "short" }) : "—";
const ltr = (v: unknown) => isolate(typeof v === "number" ? fmtNumber(v) : String(v ?? ""));

const PAGE = 20;

function RunsPanel({ orgId, failed = false }: { orgId: string; failed?: boolean }) {
  const th = useTheme();
  useLang();
  const st = React.useMemo(() => mk_st(th), [th]);

  const [f, setF] = useState({ status: failed ? "dead" : "", rule: "", school: "", from: "", to: "" });
  const [page, setPage] = useState(0);
  const [open, setOpen] = useState<number | null>(null);
  const [choose, chooseNode] = useChoose();
  const ask = useStaffAsk();
  const runner = useRunner();
  const schoolsQ = useLoad(async () => {
    const r = await supabase.from("schools").select("id,name,is_active").eq("org_id", orgId).order("name");
    if (r.error) throw r.error;
    return (r.data ?? []) as { id: string; name: string }[];
  }, [orgId]);
  const rulesQ = useLoad(() => auRulesList(orgId, { _pick: true, status: null }, 100, 0), [orgId]);
  const q = useLoad(() => auJobsList(orgId, f, PAGE, page * PAGE), [orgId, f, page]);
  const rows = q.data?.rows ?? []; const total = q.data?.total ?? 0;
  const pages = Math.max(1, Math.ceil(total / PAGE));
  const reset = () => setPage(0);

  const retry = async (id: number) => {
    if (!(await ask.confirm(tr("wp2.auRun.1"), undefined, tr("wp2.auRun.2")))) return;
    await runner.run(() => auJobRetry(id), tr("wp2.auRun.3"), q.reload);
  };

  const pick = (title: string, opts: [string, string][], cur: string, key: keyof typeof f) =>
    choose(title, opts.map((o) => o[0]), (l) => { setF({ ...f, [key]: opts.find((o) => o[0] === l)?.[1] ?? "" }); reset(); }, undefined, opts.find((o) => o[1] === cur)?.[0]);
  const ruleName = ((rulesQ.data?.rows ?? []) as Row[]).find((r) => r.id === f.rule)?.name ?? tr("wp2.auRun.4");
  const schName = (schoolsQ.data ?? []).find((s) => s.id === f.school)?.name ?? tr("wp2.auOv.1");
  const stOpts: [string, string][] = [[tr("wp2.auOv.2"), ""], ...Object.entries(JOB_ST).map(([k, v]): [string, string] => [v[0], k]), [tr("wp2.auRun.5"), "deferred"], [tr("wp2.auRun.6"), "retrying"]];

  return (
    <View style={{ gap: 10 }}>
      {failed ? <Notice tone="error">{tr("wp2.auRun.43")}</Notice> : null}
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
        {!failed ? <Button title={tr("wp2.auRun.7", { p0: stOpts.find((o) => o[1] === f.status)?.[0] ?? "" })} variant="secondary" onPress={() => pick(tr("wp2.auOv.12"), stOpts, f.status, "status")} /> : null}
        <Button title={tr("wp2.auRun.8", { ruleName })} variant="secondary" onPress={() => pick(tr("wp2.auRun.9"), [[tr("wp2.auRun.4"), ""], ...(((rulesQ.data?.rows ?? []) as Row[]).map((r): [string, string] => [r.name, r.id]))], f.rule, "rule")} />
        <Button title={tr("wp2.auOv.7", { schName })} variant="secondary" onPress={() => pick(tr("wp2.auOv.8"), [[tr("wp2.auOv.1"), ""], ...((schoolsQ.data ?? []).map((s): [string, string] => [s.name, s.id]))], f.school, "school")} />
      </View>
      <View style={{ flexDirection: "row", gap: 8 }}>
        <View style={{ flex: 1 }}><DateField label={tr("wp2.auOv.13")} value={f.from} onChange={(v) => { setF({ ...f, from: v }); reset(); }} /></View>
        <View style={{ flex: 1 }}><DateField label={tr("wp2.auOv.14")} value={f.to} onChange={(v) => { setF({ ...f, to: v }); reset(); }} /></View>
      </View>
      {runner.node}
      {!q.loading && !q.error && rows.length === 0 ? (
        <OpEmpty title={failed ? tr("wp2.auRun.10") : tr("wp2.auRun.11")} hint={tr("wp2.auRun.12")} />
      ) : (
        <StaffList loading={q.loading} error={q.error} rows={rows} emptyTitle="" onRetry={q.reload} render={(x) => {
          const s = JOB_ST[x.status];
          return (
            <StaffRow key={String(x.id)} icon={failed ? OctagonAlert : Activity} tone={x.status === "dead" ? "danger" : x.status === "done" ? "mint" : "muted"}
              title={tr("wp2.auRun.13", { p0: x.rule_name ?? "—", p1: x.version })}
              lines={[
                `${x.event_label ?? x.event} · ${x.item ?? ""}`,
                `${x.school ?? tr("wp2.auRul.54")} · ${x.section}`,
                tr("wp2.auRun.14", { p0: dt(x.created_at), p1: dt(x.done_at), p2: msFmt(x.ms), p3: x.attempts }),
                x.error ? jobError(x.error) : null,
                x.status === "queued" ? tr("wp2.auRun.15", { p0: dt(x.next_at) }) : null,
                x.path !== "0" ? (/w$/.test(x.path) ? tr("wp2.auRun.16") : x.deferred ? "" : tr("wp2.auRun.17")) : null,
              ]}
              chips={[{ label: x.deferred ? tr("wp2.auOv.33") : s?.[0] ?? x.status, tone: x.status === "dead" ? "danger" : x.status === "done" ? "mint" : x.status === "cancelled" ? "muted" : "amber" }]}
              onPress={() => setOpen(x.id)}>
              <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6, marginTop: 8 }}>
                <Button title={tr("wp2.auRun.18")} variant="secondary" onPress={() => setOpen(x.id)} />
                {x.retryable ? <Button title={tr("wp2.auRun.2")} variant="secondary" disabled={runner.busy} onPress={() => void retry(x.id)} /> : null}
              </View>
            </StaffRow>
          );
        }} />
      )}
      {total > 0 ? (
        <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
          <AppText variant="micro" color={th.s.text2}>{tr("wp2.extra.16", { p0: total, p1: page + 1, p2: pages })}</AppText>
          <View style={{ flexDirection: "row", gap: 6 }}>
            <Button title={tr("wp2.auRun.19")} variant="secondary" disabled={page === 0} onPress={() => setPage(page - 1)} />
            <Button title={tr("wp2.auRun.20")} variant="secondary" disabled={page + 1 >= pages} onPress={() => setPage(page + 1)} />
          </View>
        </View>
      ) : null}
      {open != null ? <JobDetailSheet id={open} onClose={() => setOpen(null)} /> : null}
      {chooseNode}{ask.node}
    </View>
  );
}

const SKIPL = (r: string) => r.startsWith("not_allowed") ? tr("wp2.auRun.21") : r.startsWith("conflict") ? tr("wp2.auRun.22") : r.startsWith("cap:deferred") ? tr("wp2.auRun.23") : r.startsWith("cap:cancelled") ? tr("wp2.auRun.24") : r.startsWith("loop_guard") ? tr("wp2.auRun.25") : r.includes("no_authorized") ? tr("wp2.auRun.26") : r;

function JobDetailSheet({ id, onClose }: { id: number; onClose: () => void }) {
  const th = useTheme();
  useLang();
  const st = React.useMemo(() => mk_st(th), [th]);

  const q = useLoad(() => auJobDetail(id), [id]);
  useLoad(() => auRegistry(""), []); // لا حاجة للسجل هنا بدون FlowView
  const d = q.data;
  return (
    <Modal visible transparent animationType="slide" onRequestClose={onClose}>
      <Pressable style={st.backdrop} onPress={onClose} accessibilityLabel={tr("wp2.wa.52")}>
        <Pressable style={st.sheet} onPress={() => undefined}>
          <View style={st.grab} />
          <AppText weight="extrabold" color={th.s.ink} style={{ fontSize: 16 }}>{tr("wp2.extra.17", { p0: ltr(`#${id}`), p1: d?.rule ? ` — ${d.rule.name}` : "" })}</AppText>
          {q.loading && !d ? <AppText color={th.s.text2} align="center" style={{ paddingVertical: 16 }}>{tr("wp2.wa.88")}</AppText>
            : q.error ? <Notice tone="error">{tr("wp2.auRun.44")}</Notice> : d ? (
            <ScrollView style={{ maxHeight: 480 }} contentContainerStyle={{ gap: 12 }}>
              <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
                {[[tr("wp2.auRun.27"), d.item ?? "—"], [tr("wp2.auOv.8"), d.school ?? tr("wp2.auRul.54")], [tr("wp2.auRun.28"), String(d.version)], [tr("wp2.auOv.12"), JOB_ST[d.status]?.[0] ?? d.status]].map(([l, v]) => (
                  <View key={l} style={st.info}><AppText variant="micro" color={th.s.text2}>{l}</AppText><AppText weight="bold" color={th.s.ink} style={{ fontSize: 12.5 }} numberOfLines={1}>{v}</AppText></View>
                ))}
              </View>
              <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
                {[[tr("wp2.auRun.29"), "mint"], [tr("wp2.auRun.30"), "amber"], [tr("wp2.auRun.31"), "muted"], [tr("wp2.auRun.32"), "danger"], [tr("wp2.auRun.33"), "muted"]].map(([l, t]) => <SBadge key={l} label={l} tone={t as "mint" | "amber" | "muted" | "danger"} />)}
                <AppText variant="micro" color={th.s.text2}>{tr("wp2.auRun.45")}</AppText>
              </View>
              <View style={{ gap: 6 }}>
                <AppText weight="bold" color={th.s.ink} style={{ fontSize: 13 }}>{tr("wp2.auRun.46")}</AppText>
                {(d.jobs as Row[]).map((j) => (
                  <View key={j.id} style={{ gap: 1 }}>
                    <AppText color={th.s.ink} style={{ fontSize: 12 }}>{ltr(`#${j.id}`)} {j.path === "0" ? tr("wp2.auRun.34") : /w$/.test(j.path) ? tr("wp2.auRun.35") : /^c/.test(j.path) ? tr("wp2.auRun.36") : j.path}</AppText>
                    <AppText variant="micro" color={th.s.text2}>{JOB_ST[j.status]?.[0]} · {j.status === "queued" ? tr("wp2.auRun.37", { p0: dt(j.next_at) }) : dt(j.done_at)}{j.error ? ` · ${jobError(j.error)}` : ""}</AppText>
                  </View>
                ))}
              </View>
              <View style={{ gap: 6 }}>
                <AppText weight="bold" color={th.s.ink} style={{ fontSize: 13 }}>{tr("wp2.auRun.47")}</AppText>
                {(d.skips as Row[]).length === 0 ? <AppText variant="micro" color={th.s.text2}>{tr("wp2.auRun.48")}</AppText> : (
                  (d.skips as Row[]).map((s, i) => (
                    <View key={i} style={{ flexDirection: "row", justifyContent: "space-between", gap: 8 }}>
                      <AppText color={th.s.ink} style={{ fontSize: 12, flex: 1 }}>{SKIPL(s.reason)}</AppText>
                      <AppText variant="micro" color={th.s.text2}>{dt(s.at)}</AppText>
                    </View>
                  ))
                )}
              </View>
            </ScrollView>
          ) : null}
          <Button title={tr("wp2.wa.52")} variant="secondary" onPress={onClose} />
        </Pressable>
      </Pressable>
    </Modal>
  );
}

/** مراقبة التنفيذ = RunsTab + EngineHealth (page.tsx). */
export function AuMonitorPanel({ orgId }: { orgId: string }) {
  const th = useTheme();
  useLang();
  const st = React.useMemo(() => mk_st(th), [th]);

  const m = useLoad(() => auMonitor(orgId), [orgId]);
  const d = m.data ?? {};
  return (
    <View style={{ gap: 12 }}>
      <RunsPanel orgId={orgId} />
      <OpPanel title={tr("wp2.auRun.38")}>
        {m.loading && !m.data ? <AppText color={th.s.text2} style={{ fontSize: 12.5 }}>{tr("wp2.wa.88")}</AppText>
          : m.error ? <Notice tone="error">{tr("wp2.auRun.49")}</Notice>
          : Object.keys(d.skips_24h ?? {}).length === 0 ? <AppText color={th.s.text2} style={{ fontSize: 12.5 }}>{tr("wp2.auRun.50")}</AppText> : (
          <View style={{ gap: 6 }}>
            {Object.entries(d.skips_24h as Record<string, number>).map(([k, n]) => (
              <View key={k} style={{ flexDirection: "row", justifyContent: "space-between", gap: 8 }}>
                <AppText color={th.s.ink} style={{ fontSize: 12.5, flex: 1 }}>{skipLabel(k)}</AppText>
                <AppText weight="bold" color={th.s.ink} style={{ fontSize: 12.5 }}>{ltr(n)}</AppText>
              </View>
            ))}
          </View>
        )}
        {m.data ? <AppText variant="micro" color={th.s.text2} style={{ marginTop: 6 }}>{tr("wp2.extra.18", { p0: d.deferred_cap ?? 0, p1: d.outbox_pending ?? 0, p2: d.oldest_queued_s != null ? tr("wp2.auRun.39", { p0: d.oldest_queued_s }) : "" })}</AppText> : null}
      </OpPanel>
      <OpPanel title={tr("wp2.auRun.40")}>
        {(d.runs ?? []).length === 0 && !m.loading ? <AppText color={th.s.text2} style={{ fontSize: 12.5 }}>{tr("wp2.auRun.51")}</AppText> : (
          <View style={{ gap: 6 }}>
            {((d.runs ?? []) as Row[]).map((x) => (
              <View key={x.id} style={{ gap: 1, paddingBottom: 6, borderBottomWidth: 1, borderBottomColor: th.s.hairline }}>
                <AppText color={th.s.ink} style={{ fontSize: 12 }}>{dt(x.started_at)} · {x.ms} ms</AppText>
                <AppText variant="micro" color={th.s.text2}>{tr("wp2.extra.19", { p0: x.scanned ?? 0, p1: x.events ?? 0, p2: x.jobs_done ?? 0, p3: x.cancelled ?? 0, p4: x.deferred ?? 0, p5: x.jobs_failed ?? 0, p6: x.lat_avg_ms != null ? `${x.lat_avg_ms} ms` : "—" })}</AppText>
              </View>
            ))}
          </View>
        )}
      </OpPanel>
    </View>
  );
}

export function AuFailedPanel({ orgId }: { orgId: string }) {
  return <RunsPanel orgId={orgId} failed />;
}

/** الوظائف القائمة (مراقبة فقط) — ExistingJobs في الويب. */
export function AuExistingPanel({ orgId }: { orgId: string }) {
  const th = useTheme();
  useLang();
  const st = React.useMemo(() => mk_st(th), [th]);

  const q = useLoad(() => auExistingJobs(orgId), [orgId]);
  if (q.loading && !q.data) return <AppText color={th.s.text2} align="center" style={{ paddingVertical: 20 }}>{tr("wp2.wa.88")}</AppText>;
  if (q.error) return <Notice tone="error">{tr("wp2.auRun.52")}</Notice>;
  return (
    <View style={{ gap: 12 }}>
      <Notice tone="info">{tr("wp2.auRun.53")}</Notice>
      <OpPanel title={tr("wp2.auRun.41")}>
        <View style={{ gap: 10 }}>
          {((q.data?.jobs ?? []) as Row[]).map((x) => (
            <View key={x.job} style={{ gap: 3, paddingBottom: 8, borderBottomWidth: 1, borderBottomColor: th.s.hairline }}>
              <View style={{ flexDirection: "row", alignItems: "center", gap: 6, flexWrap: "wrap" }}>
                <CalendarClock size={14} color={th.x.link} />
                <AppText weight="bold" color={th.s.ink} style={{ fontSize: 12.5 }}>{ltr(x.job)}</AppText>
                <SBadge label={MANAGE[x.manage] ?? x.manage} tone={x.manage === "engine" || x.manage === "candidate" ? "mint" : "muted"} />
              </View>
              <AppText variant="micro" color={th.s.text2}>{x.section ?? "—"} · {x.purpose}</AppText>
              <AppText variant="micro" color={th.s.text2}>{x.recipients} · {ltr(x.settings)}</AppText>
              <AppText variant="micro" color={th.s.text2}>{tr("wp2.extra.20", { p0: ltr(x.schedule), p1: dt(x.last?.start), p2: x.last?.status === "succeeded" ? "✓" : x.last ? "✗" : "" })}</AppText>
              <AppText variant="micro" color={th.s.text2}>{tr("wp2.extra.21", { p0: x.runs_24h, p1: x.failed_24h, p2: x.avg_ms_24h != null ? `${x.avg_ms_24h} ms` : "—" })}</AppText>
              {x.reason ? <AppText variant="micro" color={th.s.text2}>{x.reason}</AppText> : null}
            </View>
          ))}
        </View>
      </OpPanel>
      <OpPanel title={tr("wp2.auRun.42")}>
        <View style={{ gap: 10 }}>
          {((q.data?.blocked ?? []) as Row[]).map((g) => (
            <View key={g.section} style={{ gap: 4 }}>
              <AppText weight="bold" color={th.s.ink} style={{ fontSize: 12.5 }}>{g.section}</AppText>
              {(g.events as Row[]).map((e) => (
                <AppText key={e.code} variant="micro" color={th.s.text2}>{e.label} — {e.existing ?? e.note ?? ""}</AppText>
              ))}
            </View>
          ))}
        </View>
        <AppText variant="micro" color={th.s.text2} style={{ marginTop: 6 }}>{tr("wp2.auRun.54")}</AppText>
      </OpPanel>
    </View>
  );
}

const mk_st = (th: Theme) => StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: th.isDark ? th.c.overlay : "rgba(15,42,37,0.45)", justifyContent: "flex-end" },
  sheet: { backgroundColor: th.s.surface, borderTopLeftRadius: 28, borderTopRightRadius: 28, paddingHorizontal: 18, paddingTop: 10, paddingBottom: 22, gap: 12 },
  grab: { alignSelf: "center", width: 44, height: 5, borderRadius: 3, backgroundColor: dk(th, "#D6E3DD", "bg") },
  info: { flexGrow: 1, flexBasis: "45%", borderWidth: 1, borderColor: th.s.hairline, borderRadius: 10, padding: 8, gap: 2 },
});
