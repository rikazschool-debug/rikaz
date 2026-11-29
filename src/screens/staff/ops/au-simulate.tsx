// Ops (ws/14): automation simulation — native mirror of web simulation.tsx (SimulationTab) + designer/sim.tsx (SimResult).
// Permission key: au_manage.simulate عبر au_me؛ au_rule_simulate محاكاة بلا آثار جانبية ينفذها المحرك.
import React, { useState } from "react";
import { View } from "react-native";
import { AppText, Notice } from "../../../components/ui";
import { SBadge } from "../../../components/student/SKit";
import { StaffBtn as Button, useRunner } from "../../../components/staff/StaffKit";
import { useChoose } from "../../../components/ChoiceSheet";
import { useLoad } from "../../../hooks/useLoad";
import { auRegistry, auRuleSimulate, auRulesList, type Row } from "../../../api/staff-ops";
import { T } from "../../../theme/teacher";
import { dt, FlaskConical, OpEmpty, OpPanel, PencilRuler } from "./shared";
import { groupLabel, RULE_ST, serverMsg, SIM_EXCL, SIM_STEP, simRC } from "./au-shared";

export function AuSimulatePanel({ orgId, openDesigner }: { orgId: string; openDesigner: () => void }) {
  const [choose, chooseNode] = useChoose();
  const runner = useRunner();
  const regQ = useLoad(() => auRegistry(orgId), [orgId]);
  const rulesQ = useLoad(() => auRulesList(orgId, {}, 100, 0), [orgId]);
  const [id, setId] = useState("");
  const [res, setRes] = useState<Row | null>(null);

  if ((rulesQ.loading || regQ.loading) && !rulesQ.data) return <AppText color={T.text2} align="center" style={{ paddingVertical: 20 }}>جارٍ التحميل…</AppText>;
  if (rulesQ.error) return <Notice tone="error">تعذّر تحميل القواعد</Notice>;
  const rows = (rulesQ.data?.rows ?? []) as Row[];
  if (rows.length === 0) return <OpEmpty title="لا توجد قواعد للمحاكاة" hint="أنشئ قاعدة من المصمم المرئي ثم حاكِها هنا أو من المصمم مباشرة." />;
  const selName = rows.find((r) => r.id === id) ? `${rows.find((r) => r.id === id)!.name} — ${RULE_ST[rows.find((r) => r.id === id)!.status]?.[0] ?? ""}` : "—";

  const run = () => void runner.run(async () => {
    try {
      const r = await auRuleSimulate(id);
      setRes(r);
    } catch (e) { throw new Error(e instanceof Error ? e.message : String(e)); }
  }, "", () => rulesQ.reload());

  return (
    <View style={{ gap: 12 }}>
      <OpPanel title="اختر قاعدة">
        <Button title={`القاعدة: ${selName}`} variant="secondary" onPress={() =>
          choose("القاعدة", rows.map((r) => `${r.name} — ${RULE_ST[r.status]?.[0] ?? r.status}`), (l) => { setId(rows.find((r) => `${r.name} — ${RULE_ST[r.status]?.[0] ?? r.status}` === l)?.id ?? ""); setRes(null); }, undefined, id ? selName : undefined)} />
        <AppText variant="micro" color={T.text2} style={{ marginTop: 6 }}>تُحاكى المسودة الحالية على البيانات الفعلية: السجلات المطابقة والمستبعدة وأسبابها، والمستلمون المؤهلون والمستبعدون، والتعارضات والحدود والتوقيت. لا يُرسل شيء ولا يُكتب شيء.</AppText>
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6, marginTop: 8 }}>
          <Button title={runner.busy ? "جارٍ المحاكاة…" : "محاكاة"} disabled={!id || runner.busy} onPress={run} />
          {id ? <Button title="فتح في المصمم" variant="secondary" onPress={openDesigner} /> : null}
        </View>
        {runner.node}
      </OpPanel>
      <OpPanel title="النتيجة">
        {res ? <SimResult s={res} r={regQ.data} /> : <AppText color={T.text2} style={{ fontSize: 12.5 }}>النتيجة تظهر هنا.</AppText>}
      </OpPanel>
      {chooseNode}
    </View>
  );
}

/** SimResult من الويب: قراءة فقط لنتيجة المحرك. */
function SimResult({ s, r }: { s: Row; r: Row | null | undefined }) {
  if (!s.ok) return <Notice tone="error">لا يمكن المحاكاة: {serverMsg(String(s.error ?? ""))}</Notice>;
  const items = (s.items ?? []) as Row[];
  return (
    <View style={{ gap: 10 }}>
      <Notice tone="info">محاكاة فعلية من المحرك على البيانات الحالية — لم يُرسل أي إشعار ولم يُنشأ أي سجل.</Notice>
      {s.partial ? <Notice tone="error">معاينة جزئية: البيانات كبيرة، فحُسبت المعاينة على أول 5,000 سجل لكل مدرسة. التشغيل الفعلي يحسب كل السجلات.</Notice> : null}
      <View style={{ flexDirection: "row", gap: 8 }}>
        {([["سجلات مطابقة", s.matched], ["مستبعدة", s.excluded], ["التشغيل التالي", s.next_run ? dt(s.next_run) : "عند وقوع الحدث/يدويًا"]] as [string, React.ReactNode][]).map(([l, v]) => (
          <View key={l} style={{ flex: 1, borderWidth: 1, borderColor: T.hairline, borderRadius: 10, padding: 8, gap: 2 }}>
            <AppText variant="micro" color={T.text2}>{l}</AppText>
            <AppText weight="bold" color={T.ink} style={{ fontSize: 15 }}>{String(v)}</AppText>
          </View>
        ))}
      </View>
      <AppText variant="micro" color={T.text2}>
        {s.quiet?.on && s.quiet?.start ? `منع الإشعارات ${String(s.quiet.start).slice(0, 5)}–${String(s.quiet.end).slice(0, 5)}` : "لا فترة منع"} · الحد اليومي {s.limits?.max_per_user_day} لكل مستخدم و{s.limits?.family_max_day} لولي الأمر · التأجيل {s.limits?.cap_defer_days} أيام{s.workdays_only ? " · أيام العمل فقط" : ""}
      </AppText>
      {(s.other_rules ?? []).length > 0 ? (
        <Notice tone="error">قواعد معتمدة أخرى على الحدث نفسه (عند التعارض تُرسل الأعلى أولوية): {(s.other_rules as Row[]).map((x) => `${x.name} (أولوية ${x.priority}${x.active ? "، مفعّلة" : ""})`).join("، ")}</Notice>
      ) : null}
      {(s.preview ?? []).length > 0 ? (
        <View style={{ gap: 6 }}>
          <AppText weight="bold" color={T.ink} style={{ fontSize: 12.5 }}>معاينة الرسالة على أول سجل مطابق</AppText>
          {(s.preview as Row[]).map((p, i) => (
            <View key={i} style={{ borderWidth: 1, borderColor: T.hairline, borderRadius: 10, padding: 8, gap: 3 }}>
              <AppText weight="bold" color={T.ink} style={{ fontSize: 12.5 }}>{p.step === "escalate" ? "تصعيد: " : ""}{p.title}</AppText>
              <AppText variant="micro" color={T.text2}>{p.body}</AppText>
              {p.wa_text ? (
                <View style={{ borderTopWidth: 1, borderTopColor: T.hairline, paddingTop: 6, marginTop: 4, gap: 3 }}>
                  <AppText variant="micro" weight="bold" color={T.ink}>واتساب · {p.wa_template} · محاكاة</AppText>
                  <AppText color={T.ink} style={{ fontSize: 12.5, lineHeight: 19 }}>{p.wa_text}</AppText>
                </View>
              ) : null}
              {p.wa_missing?.length > 0 ? <AppText variant="micro" color={T.danger}>قيم مفقودة: {(p.wa_missing as string[]).join("، ")}</AppText> : null}
            </View>
          ))}
        </View>
      ) : null}
      <View style={{ gap: 6 }}>
        <AppText weight="bold" color={T.ink} style={{ fontSize: 12.5 }}>السجلات المطابقة ومستلموها المتوقعون {s.matched > items.length ? `(أول ${items.length})` : ""}</AppText>
        {items.length === 0 ? <AppText variant="micro" color={T.text2}>لا توجد سجلات مطابقة الآن.</AppText> : (
          items.map((it, i) => (
            <View key={i} style={{ borderWidth: 1, borderColor: T.hairline, borderRadius: 10, padding: 8, gap: 4 }}>
              <View style={{ flexDirection: "row", justifyContent: "space-between", gap: 6 }}>
                <AppText weight="bold" color={T.ink} style={{ fontSize: 12.5, flex: 1 }}>{it.label}</AppText>
                <AppText variant="micro" color={T.text2}>{it.school ?? "الإدارة المركزية"}</AppText>
              </View>
              {it.grouped ? <AppText variant="micro" color={T.text2}>عدد السجلات: {it.count}{it.partial ? " (من أول 5,000 فقط)" : ""} · الإجمالي: {it.total}</AppText> : null}
              <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 4 }}>
                {(it.recipients as Row[]).map((x, j) => (
                  <SBadge key={j} tone={x.eligible ? "mint" : "muted"}
                    label={`${SIM_STEP[x.step] ?? x.step}: ${x.group ? `مجموعة ${x.group} (${groupLabel(x.via)})${x.names?.length ? " — " + (x.names as string[]).join("، ") : ""}` : simRC(r, x.code)} — ${x.eligible} مؤهل${x.none ? " · لا يوجد مستلم (تعذر التنفيذ)" : ""}${x.excluded ? ` · ${x.excluded} مستبعد` : ""}${x.would_defer ? ` · ${x.would_defer} سيؤجَّل (الحد)` : ""}${x.conflicts ? ` · ${x.conflicts} تعارض` : ""}`} />
                ))}
              </View>
            </View>
          ))
        )}
      </View>
      {(s.excluded_items ?? []).length > 0 ? (
        <View style={{ gap: 4 }}>
          <AppText weight="bold" color={T.ink} style={{ fontSize: 12.5 }}>السجلات المستبعدة وأسبابها</AppText>
          {(s.excluded_items as Row[]).map((x, i) => (
            <AppText key={i} variant="micro" color={T.text2}>{x.label} — {SIM_EXCL[x.reason] ?? x.reason}</AppText>
          ))}
        </View>
      ) : null}
    </View>
  );
}

export { FlaskConical as AuSimulateIcon, PencilRuler as AuDesignerIcon };
