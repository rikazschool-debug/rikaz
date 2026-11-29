// Ops (ws/14): automation overview — native mirror of web dashboard.tsx (Dashboard) + page.tsx (Overview).
// recharts في الويب تُستبدل ببطاقات KPI وقوائم أشرطة نصية؛ نفس بيانات au_dashboard.
import React, { useState } from "react";
import { StyleSheet, View } from "react-native";
import { AppText, Notice } from "../../../components/ui";
import { StaffBtn as Button } from "../../../components/staff/StaffKit";
import { DateField } from "../../../components/DateField";
import { useChoose } from "../../../components/ChoiceSheet";
import { useLoad } from "../../../hooks/useLoad";
import { supabase } from "../../../api/client";
import { auDashboard, auRegistry, type Row } from "../../../api/staff-ops";
import { T } from "../../../theme/teacher";
import { dd, dt, ltr, OpPanel } from "./shared";
import { jobError, msFmt, STEP } from "./au-shared";

/** قائمة أشرطة نصية بديلة عن الرسوم البيانية. */
function BarRows({ rows, unit }: { rows: { name: string; n: number }[]; unit: string }) {
  const max = Math.max(1, ...rows.map((r) => r.n));
  return (
    <View style={{ gap: 6 }}>
      {rows.map((r, i) => (
        <View key={i} style={{ gap: 3 }}>
          <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
            <AppText color={T.ink} style={{ fontSize: 12.5, flex: 1 }} numberOfLines={1}>{r.name}</AppText>
            <AppText weight="bold" color={T.ink} style={{ fontSize: 12.5 }}>{ltr(r.n)}</AppText>
          </View>
          <View style={st.barTrack}><View style={[st.barFill, { width: `${Math.max(4, Math.round((r.n / max) * 100))}%` }]} /></View>
        </View>
      ))}
      <AppText variant="micro" color={T.text2}>{unit}</AppText>
    </View>
  );
}

const Kpi = ({ l, v, hint }: { l: string; v: React.ReactNode; hint?: string }) => (
  <View style={st.kpi}>
    <AppText variant="micro" color={T.text2}>{l}</AppText>
    <AppText weight="bold" color={T.ink} style={{ fontSize: 20, marginTop: 2 }}>{v}</AppText>
    {hint ? <AppText variant="micro" color={T.text2}>{hint}</AppText> : null}
  </View>
);

export function AuOverviewPanel({ orgId }: { orgId: string }) {
  const [f, setF] = useState({ from: "", to: "", school: "", section: "", status: "" });
  const [choose, chooseNode] = useChoose();
  const regQ = useLoad(() => auRegistry(orgId), [orgId]);
  const schoolsQ = useLoad(async () => {
    const r = await supabase.from("schools").select("id,name,is_active").eq("org_id", orgId).order("name");
    if (r.error) throw r.error;
    return (r.data ?? []) as { id: string; name: string; is_active: boolean }[];
  }, [orgId]);
  const q = useLoad(() => auDashboard(orgId, f), [orgId, f]);

  if (q.loading && !q.data) return <AppText color={T.text2} align="center" style={{ paddingVertical: 20 }}>جارٍ التحميل…</AppText>;
  if (q.error) return <Notice tone="error">تعذّر تحميل نظرة الأتمتة العامة</Notice>;
  const d = q.data ?? {};
  const j = d.jobs ?? {}; const ru = d.rules ?? {}; const eng = d.engine ?? {}; const sc = d.scheduler ?? {};
  const fin = (j.done ?? 0) + (j.dead ?? 0);
  const rate = fin ? Math.round(((j.done ?? 0) / fin) * 100) : null;
  const killed = eng.kill || eng.platform_kill;
  const secs = ((regQ.data?.sections ?? []) as Row[]).filter((s) => ((regQ.data?.events ?? []) as Row[]).some((e) => e.section === s.key && ["wired", "tested"].includes(e.status)));

  const pick = (title: string, opts: [string, string][], cur: string, key: keyof typeof f) =>
    choose(title, opts.map((o) => o[0]), (l) => setF({ ...f, [key]: opts.find((o) => o[0] === l)?.[1] ?? "" }), undefined, opts.find((o) => o[1] === cur)?.[0]);
  const schName = (schoolsQ.data ?? []).find((s) => s.id === f.school)?.name ?? "كل المدارس";
  const secName = secs.find((s) => s.key === f.section)?.label ?? "كل الأقسام";
  const stName = ["", "done", "dead", "cancelled", "queued"].includes(f.status)
    ? ({ "": "كل الحالات", done: "منفّذة", dead: "فاشلة", cancelled: "ملغاة", queued: "بالانتظار" } as Record<string, string>)[f.status] : "كل الحالات";

  const r0 = regQ.data;
  const ev: Row[] = r0?.events ?? []; const ac: Row[] = r0?.actions ?? []; const sec2: Row[] = r0?.sections ?? []; const g = r0?.gaps;
  const n = (a: Row[], fn: (x: Row) => boolean) => a.filter(fn).length;

  return (
    <View style={{ gap: 12 }}>
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
        <Button title={`المدرسة: ${schName}`} variant="secondary" onPress={() => pick("المدرسة", [["كل المدارس", ""], ...((schoolsQ.data ?? []).map((s): [string, string] => [s.name, s.id]))], f.school, "school")} />
        <Button title={`القسم: ${secName}`} variant="secondary" onPress={() => pick("القسم", [["كل الأقسام", ""], ...(secs.map((s): [string, string] => [s.label, s.key]))], f.section, "section")} />
        <Button title={`الحالة: ${stName}`} variant="secondary" onPress={() => pick("الحالة", [["كل الحالات", ""], ["منفّذة", "done"], ["فاشلة", "dead"], ["ملغاة", "cancelled"], ["بالانتظار", "queued"]], f.status, "status")} />
      </View>
      <View style={{ flexDirection: "row", gap: 8 }}>
        <View style={{ flex: 1 }}><DateField label="من" value={f.from || d.filters?.from || ""} onChange={(v) => setF({ ...f, from: v })} /></View>
        <View style={{ flex: 1 }}><DateField label="إلى" value={f.to || d.filters?.to || ""} onChange={(v) => setF({ ...f, to: v })} /></View>
      </View>

      <Notice tone={killed ? "error" : "info"}>
        المحرك المركزي: {eng.platform_kill ? "موقوف من مالك المنصة" : eng.kill ? "الإيقاف الطارئ مفعّل للمجموعة" : "يعمل"} · آخر دورة {dt(eng.last_tick)}{eng.last_tick_ms != null ? ` (${msFmt(eng.last_tick_ms)})` : ""} · المشغّل المجدول «{sc.job}»: {sc.active ? "مفعّل" : "غير مفعّل"} — آخر تشغيل {dt(sc.last_start)} · التالي المتوقع {dt(sc.next_expected)} · 24 ساعة: {sc.runs_24h ?? 0} تشغيلًا، {sc.failed_24h ?? 0} فشل
      </Notice>

      <View style={st.kpis}>
        <Kpi l="إجمالي القواعد" v={ru.total ?? 0} hint={`مؤرشفة ${ru.archived ?? 0}`} />
        <Kpi l="مفعّلة" v={ru.active ?? 0} />
        <Kpi l="معتمدة أو متوقفة" v={(ru.paused ?? 0) + (ru.approved ?? 0)} />
        <Kpi l="مسودات" v={ru.draft ?? 0} />
        <Kpi l="بانتظار المراجعة أو الاعتماد" v={ru.pending ?? 0} hint={`أُعيدت أو رُفضت: ${ru.returned ?? 0}`} />
        <Kpi l="نسبة النجاح" v={rate == null ? "—" : `${rate}٪`} hint="منفّذة ÷ (منفّذة + فاشلة)" />
        <Kpi l="عمليات ناجحة" v={j.done ?? 0} />
        <Kpi l="فاشلة" v={j.dead ?? 0} hint={j.retrying ? `${j.retrying} بانتظار إعادة المحاولة` : undefined} />
        <Kpi l="منتظرة" v={j.queued ?? 0} />
        <Kpi l="مؤجلة (الحد اليومي)" v={j.deferred ?? 0} />
        <Kpi l="ملغاة" v={j.cancelled ?? 0} hint="تغيّر الشرط أو النطاق" />
        <Kpi l="متوسط التنفيذ / الانتظار" v={`${msFmt(j.avg_exec_ms)} / ${msFmt(j.avg_wait_ms)}`} hint="الانتظار: من التقاط الحدث حتى التنفيذ" />
      </View>

      <OpPanel title="العمليات خلال الفترة">
        {((d.series ?? []) as Row[]).length === 0 ? <AppText color={T.text2} style={{ fontSize: 12.5 }}>لا توجد بيانات في الفترة المختارة.</AppText> : (
          <View style={{ gap: 4 }}>
            {(d.series as Row[]).slice(-14).map((x, i) => (
              <View key={i} style={{ flexDirection: "row", justifyContent: "space-between" }}>
                <AppText color={T.ink} style={{ fontSize: 12.5 }}>{dd(x.day)}</AppText>
                <AppText variant="micro" color={T.text2}>منفّذة {x.done ?? 0} · فاشلة {x.dead ?? 0} · ملغاة {x.cancelled ?? 0}</AppText>
              </View>
            ))}
          </View>
        )}
      </OpPanel>
      <OpPanel title="أكثر القواعد تنفيذًا">
        {(d.top_rules ?? []).length === 0 ? <AppText color={T.text2} style={{ fontSize: 12.5 }}>لا توجد بيانات في الفترة المختارة.</AppText> : <BarRows rows={(d.top_rules as Row[]).map((x) => ({ name: x.name, n: x.n }))} unit="عمليات" />}
      </OpPanel>
      <OpPanel title="التوزيع حسب المدارس">
        {(d.by_school ?? []).length === 0 ? <AppText color={T.text2} style={{ fontSize: 12.5 }}>لا توجد بيانات في الفترة المختارة.</AppText> : <BarRows rows={(d.by_school as Row[]).map((x) => ({ name: x.name, n: x.n }))} unit="عمليات" />}
      </OpPanel>
      <OpPanel title="التوزيع حسب الأقسام">
        {(d.by_section ?? []).length === 0 ? <AppText color={T.text2} style={{ fontSize: 12.5 }}>لا توجد بيانات في الفترة المختارة.</AppText> : <BarRows rows={(d.by_section as Row[]).map((x) => ({ name: x.name, n: x.n }))} unit="عمليات" />}
      </OpPanel>
      <OpPanel title="الإجراءات الأكثر استخدامًا في القواعد المعتمدة">
        {(d.actions ?? []).length === 0 ? <AppText color={T.text2} style={{ fontSize: 12.5 }}>لا توجد بيانات في الفترة المختارة.</AppText> : <BarRows rows={(d.actions as Row[]).map((x) => ({ name: STEP[x.type] ?? x.type, n: x.n }))} unit="مرات الاستخدام" />}
      </OpPanel>
      <OpPanel title="أسباب الفشل والإلغاء والتخطي">
        {(d.failures ?? []).length === 0 ? <AppText color={T.text2} style={{ fontSize: 12.5 }}>لا توجد بيانات في الفترة المختارة.</AppText> : (
          <View style={{ gap: 6 }}>
            {(d.failures as Row[]).map((x, i) => (
              <View key={i} style={{ flexDirection: "row", justifyContent: "space-between", gap: 8 }}>
                <AppText color={T.ink} style={{ fontSize: 12.5, flex: 1 }}>{jobError(x.reason)}</AppText>
                <AppText weight="bold" color={T.ink} style={{ fontSize: 12.5 }}>{ltr(x.n)}</AppText>
              </View>
            ))}
          </View>
        )}
      </OpPanel>

      {r0 ? (
        <>
          <Notice tone="info">لا توجد قاعدة تعمل دون اعتمادك وتفعيلك. لكل قاعدة توقيتها الخاص، والتنفيذ الفوري يتم بعد حفظ العملية دون أن يؤخر الشاشة. الإرسال الخارجي (واتساب والبريد وWebhooks) غير مفعّل للأتمتة.</Notice>
          <View style={st.kpis}>
            <Kpi l="الأقسام المحصورة" v={sec2.length} hint={`${n(sec2, (s) => s.status === "wired")} مرتبط · ${n(sec2, (s) => s.status === "pending")} بانتظار الربط · ${n(sec2, (s) => s.status === "excluded")} مستثنى`} />
            <Kpi l="الأحداث المسجلة" v={ev.length} hint={`${n(ev, (e) => ["wired", "tested"].includes(e.status))} جاهز للتشغيل · ${n(ev, (e) => e.status === "blocked")} مغطى بوظيفة قائمة`} />
            <Kpi l="المتغيرات والعمليات" v={`${r0.variables.length} / ${r0.operators.length}`} hint="متغيرات الأحداث المرتبطة / عمليات المقارنة" />
            <Kpi l="الإجراءات" v={ac.length} hint={`${n(ac, (a) => a.readiness === "ready")} جاهز · ${n(ac, (a) => a.readiness === "forbidden")} ممنوع`} />
          </View>
          <OpPanel title="اكتمال الدليل">
            {!g || (g.unregistered_sections.length + g.sections_without_events.length + g.events_bad_section.length + g.excluded_without_reason.length) === 0 ? (
              <AppText color={T.text2} style={{ fontSize: 12.5 }}>كل أقسام المنصة مسجلة في الدليل، ولكل قسم مستثنى سبب موثق.</AppText>
            ) : (
              <View style={{ gap: 4 }}>
                {(g.unregistered_sections as Row[]).map((s) => <AppText key={s.key} color={T.ink} style={{ fontSize: 12.5 }}>• قسم غير مسجل: {s.label}</AppText>)}
                {(g.sections_without_events as string[]).map((s) => <AppText key={s} color={T.ink} style={{ fontSize: 12.5 }}>• قسم بلا أحداث: {s}</AppText>)}
              </View>
            )}
          </OpPanel>
        </>
      ) : null}
      {chooseNode}
    </View>
  );
}


const st = StyleSheet.create({
  kpis: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  kpi: { flexGrow: 1, flexBasis: "30%", backgroundColor: "#FFFFFF", borderRadius: 14, borderWidth: 1, borderColor: T.hairline, padding: 10, gap: 2 },
  barTrack: { height: 6, borderRadius: 3, backgroundColor: T.muted, overflow: "hidden" },
  barFill: { height: 6, borderRadius: 3, backgroundColor: T.primary },
});
