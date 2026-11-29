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
import { T } from "../../../theme/teacher";
import { Activity, CalendarClock, dt, ltr, OctagonAlert, OpEmpty, OpPanel } from "./shared";
import { JOB_ST, jobError, MANAGE, msFmt, skipLabel } from "./au-shared";

const PAGE = 20;

function RunsPanel({ orgId, failed = false }: { orgId: string; failed?: boolean }) {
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
    if (!(await ask.confirm("إعادة محاولة العملية؟ يعيد المحرك التحقق من الشرط والصلاحيات قبل التنفيذ، ولا يكرر ما وصل سابقًا.", undefined, "إعادة المحاولة"))) return;
    await runner.run(() => auJobRetry(id), "أُعيدت العملية إلى الطابور", q.reload);
  };

  const pick = (title: string, opts: [string, string][], cur: string, key: keyof typeof f) =>
    choose(title, opts.map((o) => o[0]), (l) => { setF({ ...f, [key]: opts.find((o) => o[0] === l)?.[1] ?? "" }); reset(); }, undefined, opts.find((o) => o[1] === cur)?.[0]);
  const ruleName = ((rulesQ.data?.rows ?? []) as Row[]).find((r) => r.id === f.rule)?.name ?? "كل القواعد";
  const schName = (schoolsQ.data ?? []).find((s) => s.id === f.school)?.name ?? "كل المدارس";
  const stOpts: [string, string][] = [["كل الحالات", ""], ...Object.entries(JOB_ST).map(([k, v]): [string, string] => [v[0], k]), ["مؤجلة بسبب الحد", "deferred"], ["بانتظار إعادة المحاولة", "retrying"]];

  return (
    <View style={{ gap: 10 }}>
      {failed ? <Notice tone="error">العمليات التي فشلت 5 مرات متتالية تُعزل هنا. إعادة المحاولة متاحة لها فقط، ويعيد المحرك التحقق قبل التنفيذ.</Notice> : null}
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
        {!failed ? <Button title={`الحالة: ${stOpts.find((o) => o[1] === f.status)?.[0]}`} variant="secondary" onPress={() => pick("الحالة", stOpts, f.status, "status")} /> : null}
        <Button title={`القاعدة: ${ruleName}`} variant="secondary" onPress={() => pick("القاعدة", [["كل القواعد", ""], ...(((rulesQ.data?.rows ?? []) as Row[]).map((r): [string, string] => [r.name, r.id]))], f.rule, "rule")} />
        <Button title={`المدرسة: ${schName}`} variant="secondary" onPress={() => pick("المدرسة", [["كل المدارس", ""], ...((schoolsQ.data ?? []).map((s): [string, string] => [s.name, s.id]))], f.school, "school")} />
      </View>
      <View style={{ flexDirection: "row", gap: 8 }}>
        <View style={{ flex: 1 }}><DateField label="من" value={f.from} onChange={(v) => { setF({ ...f, from: v }); reset(); }} /></View>
        <View style={{ flex: 1 }}><DateField label="إلى" value={f.to} onChange={(v) => { setF({ ...f, to: v }); reset(); }} /></View>
      </View>
      {runner.node}
      {!q.loading && !q.error && rows.length === 0 ? (
        <OpEmpty title={failed ? "لا توجد عمليات فاشلة" : "لا توجد عمليات مطابقة"} hint="تظهر هنا العمليات بعد تفعيل قاعدة واعتمادها." />
      ) : (
        <StaffList loading={q.loading} error={q.error} rows={rows} emptyTitle="" onRetry={q.reload} render={(x) => {
          const s = JOB_ST[x.status];
          return (
            <StaffRow key={String(x.id)} icon={failed ? OctagonAlert : Activity} tone={x.status === "dead" ? "danger" : x.status === "done" ? "mint" : "muted"}
              title={`${x.rule_name ?? "—"} · الإصدار ${x.version}`}
              lines={[
                `${x.event_label ?? x.event} · ${x.item ?? ""}`,
                `${x.school ?? "الإدارة المركزية"} · ${x.section}`,
                `${dt(x.created_at)} → ${dt(x.done_at)} · ${msFmt(x.ms)} · محاولات ${x.attempts}`,
                x.error ? jobError(x.error) : null,
                x.status === "queued" ? `المحاولة التالية ${dt(x.next_at)}` : null,
                x.path !== "0" ? (/w$/.test(x.path) ? "متابعة بعد انتظار" : x.deferred ? "" : "خطوة لاحقة") : null,
              ]}
              chips={[{ label: x.deferred ? "مؤجلة (الحد اليومي)" : s?.[0] ?? x.status, tone: x.status === "dead" ? "danger" : x.status === "done" ? "mint" : x.status === "cancelled" ? "muted" : "amber" }]}
              onPress={() => setOpen(x.id)}>
              <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6, marginTop: 8 }}>
                <Button title="عرض المسار" variant="secondary" onPress={() => setOpen(x.id)} />
                {x.retryable ? <Button title="إعادة المحاولة" variant="secondary" disabled={runner.busy} onPress={() => void retry(x.id)} /> : null}
              </View>
            </StaffRow>
          );
        }} />
      )}
      {total > 0 ? (
        <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
          <AppText variant="micro" color={T.text2}>{total} نتيجة · صفحة {page + 1} من {pages}</AppText>
          <View style={{ flexDirection: "row", gap: 6 }}>
            <Button title="السابق" variant="secondary" disabled={page === 0} onPress={() => setPage(page - 1)} />
            <Button title="التالي" variant="secondary" disabled={page + 1 >= pages} onPress={() => setPage(page + 1)} />
          </View>
        </View>
      ) : null}
      {open != null ? <JobDetailSheet id={open} onClose={() => setOpen(null)} /> : null}
      {chooseNode}{ask.node}
    </View>
  );
}

const SKIPL = (r: string) => r.startsWith("not_allowed") ? "مستلم غير مخوّل" : r.startsWith("conflict") ? "تعارض مع قاعدة أعلى أولوية" : r.startsWith("cap:deferred") ? "أُجّل بسبب الحد اليومي" : r.startsWith("cap:cancelled") ? "أُلغي بعد مهلة التأجيل" : r.startsWith("loop_guard") ? "منع الحلقات" : r.includes("no_authorized") ? "لا يوجد مكلَّف مخوّل" : r;

function JobDetailSheet({ id, onClose }: { id: number; onClose: () => void }) {
  const q = useLoad(() => auJobDetail(id), [id]);
  useLoad(() => auRegistry(""), []); // لا حاجة للسجل هنا بدون FlowView
  const d = q.data;
  return (
    <Modal visible transparent animationType="slide" onRequestClose={onClose}>
      <Pressable style={st.backdrop} onPress={onClose} accessibilityLabel="إغلاق">
        <Pressable style={st.sheet} onPress={() => undefined}>
          <View style={st.grab} />
          <AppText weight="extrabold" color={T.ink} style={{ fontSize: 16 }}>العملية {ltr(`#${id}`)}{d?.rule ? ` — ${d.rule.name}` : ""}</AppText>
          {q.loading && !d ? <AppText color={T.text2} align="center" style={{ paddingVertical: 16 }}>جارٍ التحميل…</AppText>
            : q.error ? <Notice tone="error">تعذّر تحميل العملية</Notice> : d ? (
            <ScrollView style={{ maxHeight: 480 }} contentContainerStyle={{ gap: 12 }}>
              <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
                {[["السجل", d.item ?? "—"], ["المدرسة", d.school ?? "الإدارة المركزية"], ["الإصدار", String(d.version)], ["الحالة", JOB_ST[d.status]?.[0] ?? d.status]].map(([l, v]) => (
                  <View key={l} style={st.info}><AppText variant="micro" color={T.text2}>{l}</AppText><AppText weight="bold" color={T.ink} style={{ fontSize: 12.5 }} numberOfLines={1}>{v}</AppText></View>
                ))}
              </View>
              <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
                {[["نُفِّذ", "mint"], ["بانتظار", "amber"], ["تخطٍّ موثق", "muted"], ["فشل", "danger"], ["أُلغي", "muted"]].map(([l, t]) => <SBadge key={l} label={l} tone={t as "mint" | "amber" | "muted" | "danger"} />)}
                <AppText variant="micro" color={T.text2}>العناصر بلا لون لم تُنفّذ.</AppText>
              </View>
              <View style={{ gap: 6 }}>
                <AppText weight="bold" color={T.ink} style={{ fontSize: 13 }}>مراحل التنفيذ</AppText>
                {(d.jobs as Row[]).map((j) => (
                  <View key={j.id} style={{ gap: 1 }}>
                    <AppText color={T.ink} style={{ fontSize: 12 }}>{ltr(`#${j.id}`)} {j.path === "0" ? "البداية" : /w$/.test(j.path) ? "بعد الانتظار" : /^c/.test(j.path) ? "تسليم مؤجل" : j.path}</AppText>
                    <AppText variant="micro" color={T.text2}>{JOB_ST[j.status]?.[0]} · {j.status === "queued" ? `موعد ${dt(j.next_at)}` : dt(j.done_at)}{j.error ? ` · ${jobError(j.error)}` : ""}</AppText>
                  </View>
                ))}
              </View>
              <View style={{ gap: 6 }}>
                <AppText weight="bold" color={T.ink} style={{ fontSize: 13 }}>ما لم يُرسل وسببه</AppText>
                {(d.skips as Row[]).length === 0 ? <AppText variant="micro" color={T.text2}>لا شيء.</AppText> : (
                  (d.skips as Row[]).map((s, i) => (
                    <View key={i} style={{ flexDirection: "row", justifyContent: "space-between", gap: 8 }}>
                      <AppText color={T.ink} style={{ fontSize: 12, flex: 1 }}>{SKIPL(s.reason)}</AppText>
                      <AppText variant="micro" color={T.text2}>{dt(s.at)}</AppText>
                    </View>
                  ))
                )}
              </View>
            </ScrollView>
          ) : null}
          <Button title="إغلاق" variant="secondary" onPress={onClose} />
        </Pressable>
      </Pressable>
    </Modal>
  );
}

/** مراقبة التنفيذ = RunsTab + EngineHealth (page.tsx). */
export function AuMonitorPanel({ orgId }: { orgId: string }) {
  const m = useLoad(() => auMonitor(orgId), [orgId]);
  const d = m.data ?? {};
  return (
    <View style={{ gap: 12 }}>
      <RunsPanel orgId={orgId} />
      <OpPanel title="عمليات لم تُرسل خلال 24 ساعة وسببها (لا إسقاط صامت)">
        {m.loading && !m.data ? <AppText color={T.text2} style={{ fontSize: 12.5 }}>جارٍ التحميل…</AppText>
          : m.error ? <Notice tone="error">تعذّر تحميل مؤشرات المحرك</Notice>
          : Object.keys(d.skips_24h ?? {}).length === 0 ? <AppText color={T.text2} style={{ fontSize: 12.5 }}>لا توجد عمليات متخطاة.</AppText> : (
          <View style={{ gap: 6 }}>
            {Object.entries(d.skips_24h as Record<string, number>).map(([k, n]) => (
              <View key={k} style={{ flexDirection: "row", justifyContent: "space-between", gap: 8 }}>
                <AppText color={T.ink} style={{ fontSize: 12.5, flex: 1 }}>{skipLabel(k)}</AppText>
                <AppText weight="bold" color={T.ink} style={{ fontSize: 12.5 }}>{ltr(n)}</AppText>
              </View>
            ))}
          </View>
        )}
        {m.data ? <AppText variant="micro" color={T.text2} style={{ marginTop: 6 }}>مؤجلة بسبب الحد اليومي الآن: {d.deferred_cap ?? 0} · أحداث بانتظار المعالجة: {d.outbox_pending ?? 0}{d.oldest_queued_s != null ? ` · أقدم عملية منذ ${d.oldest_queued_s} ث` : ""}.</AppText> : null}
      </OpPanel>
      <OpPanel title="آخر دورات المحرك">
        {(d.runs ?? []).length === 0 && !m.loading ? <AppText color={T.text2} style={{ fontSize: 12.5 }}>لا توجد دورات مسجلة.</AppText> : (
          <View style={{ gap: 6 }}>
            {((d.runs ?? []) as Row[]).map((x) => (
              <View key={x.id} style={{ gap: 1, paddingBottom: 6, borderBottomWidth: 1, borderBottomColor: T.hairline }}>
                <AppText color={T.ink} style={{ fontSize: 12 }}>{dt(x.started_at)} · {x.ms} ms</AppText>
                <AppText variant="micro" color={T.text2}>قواعد مفحوصة {x.scanned ?? 0} · أحداث {x.events ?? 0} · منفّذة {x.jobs_done ?? 0} · ملغاة {x.cancelled ?? 0} · مؤجلة {x.deferred ?? 0} · فشل {x.jobs_failed ?? 0} · متوسط الانتظار {x.lat_avg_ms != null ? `${x.lat_avg_ms} ms` : "—"}</AppText>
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
  const q = useLoad(() => auExistingJobs(orgId), [orgId]);
  if (q.loading && !q.data) return <AppText color={T.text2} align="center" style={{ paddingVertical: 20 }}>جارٍ التحميل…</AppText>;
  if (q.error) return <Notice tone="error">تعذّر تحميل الوظائف القائمة</Notice>;
  return (
    <View style={{ gap: 12 }}>
      <Notice tone="info">هذه الوظائف تعمل كما هي بإعداداتها ومواعيدها الحالية؛ تُعرض للمراقبة فقط ولا يمكن تعديلها من المركز.</Notice>
      <OpPanel title="الوظائف التلقائية القائمة (مراقبة فقط — مواعيدها كما هي)">
        <View style={{ gap: 10 }}>
          {((q.data?.jobs ?? []) as Row[]).map((x) => (
            <View key={x.job} style={{ gap: 3, paddingBottom: 8, borderBottomWidth: 1, borderBottomColor: T.hairline }}>
              <View style={{ flexDirection: "row", alignItems: "center", gap: 6, flexWrap: "wrap" }}>
                <CalendarClock size={14} color={T.primary} />
                <AppText weight="bold" color={T.ink} style={{ fontSize: 12.5 }}>{ltr(x.job)}</AppText>
                <SBadge label={MANAGE[x.manage] ?? x.manage} tone={x.manage === "engine" || x.manage === "candidate" ? "mint" : "muted"} />
              </View>
              <AppText variant="micro" color={T.text2}>{x.section ?? "—"} · {x.purpose}</AppText>
              <AppText variant="micro" color={T.text2}>{x.recipients} · {ltr(x.settings)}</AppText>
              <AppText variant="micro" color={T.text2}>الجدولة (UTC): {ltr(x.schedule)} · آخر تشغيل {dt(x.last?.start)} {x.last?.status === "succeeded" ? "✓" : x.last ? "✗" : ""}</AppText>
              <AppText variant="micro" color={T.text2}>تشغيلات/فشل 24 ساعة: {x.runs_24h} / {x.failed_24h} · متوسط المدة {x.avg_ms_24h != null ? `${x.avg_ms_24h} ms` : "—"}</AppText>
              {x.reason ? <AppText variant="micro" color={T.text2}>{x.reason}</AppText> : null}
            </View>
          ))}
        </View>
      </OpPanel>
      <OpPanel title="الأحداث المغلقة لأن وظيفة قائمة تغطيها (حسب القسم)">
        <View style={{ gap: 10 }}>
          {((q.data?.blocked ?? []) as Row[]).map((g) => (
            <View key={g.section} style={{ gap: 4 }}>
              <AppText weight="bold" color={T.ink} style={{ fontSize: 12.5 }}>{g.section}</AppText>
              {(g.events as Row[]).map((e) => (
                <AppText key={e.code} variant="micro" color={T.text2}>{e.label} — {e.existing ?? e.note ?? ""}</AppText>
              ))}
            </View>
          ))}
        </View>
        <AppText variant="micro" color={T.text2} style={{ marginTop: 6 }}>لا يمكن إنشاء قاعدة على هذه الأحداث حتى لا يُنفَّذ الإجراء نفسه من مسارين. مواعيد الوظائف القائمة لا تتغير دون موافقتك.</AppText>
      </OpPanel>
    </View>
  );
}

const st = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: "rgba(15,42,37,0.45)", justifyContent: "flex-end" },
  sheet: { backgroundColor: "#FFFFFF", borderTopLeftRadius: 28, borderTopRightRadius: 28, paddingHorizontal: 18, paddingTop: 10, paddingBottom: 22, gap: 12 },
  grab: { alignSelf: "center", width: 44, height: 5, borderRadius: 3, backgroundColor: "#D6E3DD" },
  info: { flexGrow: 1, flexBasis: "45%", borderWidth: 1, borderColor: T.hairline, borderRadius: 10, padding: 8, gap: 2 },
});
