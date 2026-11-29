// Ops (ws/14): automation guides — native mirror of web page.tsx (Events/Conditions/Actions/Schedule).
import React, { useState } from "react";
import { View } from "react-native";
import { AppText } from "../../../components/ui";
import { SBadge } from "../../../components/student/SKit";
import { StaffBtn as Button } from "../../../components/staff/StaffKit";
import { useChoose } from "../../../components/ChoiceSheet";
import { useLoad } from "../../../hooks/useLoad";
import { auRegistry, type Row } from "../../../api/staff-ops";
import { T } from "../../../theme/teacher";
import { ltr, OpEmpty, OpPanel } from "./shared";
import { AC_ST, DELIV, EV_ST, SENS, TYPE } from "./au-shared";

export function AuGuidesPanel({ orgId, kind }: { orgId: string; kind: "events" | "conditions" | "actions" | "schedule" }) {
  const q = useLoad(() => auRegistry(orgId), [orgId]);
  if (q.loading && !q.data) return <AppText color={T.text2} align="center" style={{ paddingVertical: 20 }}>جارٍ التحميل…</AppText>;
  if (q.error || !q.data) return <OpEmpty title="تعذّر تحميل الدليل" hint="أعد المحاولة بعد قليل." />;
  const r = q.data;
  if (kind === "events") return <Events r={r} />;
  if (kind === "conditions") return <Conditions r={r} />;
  if (kind === "actions") return <Actions r={r} />;
  return <Schedule r={r} />;
}

function Events({ r }: { r: Row }) {
  const [st, setSt] = useState(""); const [area, setArea] = useState("");
  const [choose, chooseNode] = useChoose();
  const secs = Object.fromEntries((r.sections as Row[]).map((s) => [s.key, s]));
  const rc: Record<string, string> = Object.fromEntries((r.recipients as Row[]).map((x) => [x.code, x.label]));
  const rows = (r.events as Row[]).filter((e) => (!st || e.status === st) && (!area || e.area === area));
  const areaName = { "": "كل النطاقات", school: "المدارس", central: "الإدارة المركزية", shared: "مشترك" }[area] ?? "كل النطاقات";
  return (
    <View style={{ gap: 10 }}>
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
        <Button title={`الحالة: ${st ? EV_ST[st] : "كل الحالات"}`} variant="secondary" onPress={() =>
          choose("الحالة", ["كل الحالات", ...Object.values(EV_ST)], (l) => setSt(Object.keys(EV_ST).find((k) => EV_ST[k] === l) ?? ""), undefined, st ? EV_ST[st] : "كل الحالات")} />
        <Button title={`النطاق: ${areaName}`} variant="secondary" onPress={() =>
          choose("النطاق", ["كل النطاقات", "المدارس", "الإدارة المركزية", "مشترك"], (l) => setArea({ "كل النطاقات": "", "المدارس": "school", "الإدارة المركزية": "central", "مشترك": "shared" }[l] ?? ""), undefined, areaName)} />
      </View>
      <OpPanel title="الأحداث" count={rows.length}>
        {rows.length === 0 ? <AppText color={T.text2} style={{ fontSize: 12.5 }}>لا توجد أحداث مطابقة.</AppText> : (
          <View style={{ gap: 10 }}>
            {rows.map((e) => (
              <View key={e.code} style={{ gap: 3, paddingBottom: 8, borderBottomWidth: 1, borderBottomColor: T.hairline }}>
                <View style={{ flexDirection: "row", alignItems: "center", gap: 6, flexWrap: "wrap" }}>
                  <AppText weight="bold" color={T.ink} style={{ fontSize: 13 }}>{e.label}</AppText>
                  <SBadge label={EV_ST[e.status] ?? e.status} tone={["wired", "tested"].includes(e.status) ? "mint" : e.status === "blocked" ? "danger" : "muted"} />
                </View>
                <AppText variant="micro" color={T.text2}>{ltr(e.code)} · {secs[e.section]?.label ?? e.section} · {ltr(e.source)}</AppText>
                <AppText variant="micro" color={T.text2}>{e.timing} · {DELIV[e.delivery] ?? "—"} · الحساسية: {SENS[e.sensitivity]}</AppText>
                <AppText variant="micro" color={T.text2}>المستلمون: {(e.recipients ?? []).map((c: string) => rc[c] ?? c).join("، ")}{(e.covered ?? []).length > 0 ? ` · مُشعَر أصلًا: ${(e.covered as string[]).map((c) => rc[c] ?? c).join("، ")}` : ""}</AppText>
                <AppText variant="micro" color={T.text2}>منع التكرار: {e.dedupe} · الأتمتة القائمة: {e.existing ?? "—"}{e.note ? ` — ${e.note}` : ""}</AppText>
              </View>
            ))}
          </View>
        )}
      </OpPanel>
      {chooseNode}
    </View>
  );
}

function Conditions({ r }: { r: Row }) {
  const ev = Object.fromEntries((r.events as Row[]).map((e) => [e.code, e.label]));
  return (
    <View style={{ gap: 12 }}>
      <OpPanel title="المتغيرات المتاحة للأحداث المرتبطة">
        <View style={{ gap: 8 }}>
          {(r.variables as Row[]).map((v) => (
            <View key={v.event_code + v.key} style={{ gap: 2, paddingBottom: 6, borderBottomWidth: 1, borderBottomColor: T.hairline }}>
              <AppText weight="bold" color={T.ink} style={{ fontSize: 12.5 }}>{v.label} <AppText variant="micro" color={T.text2}>{TYPE[v.type]}</AppText></AppText>
              <AppText variant="micro" color={T.text2}>{ev[v.event_code]}{(v.options ?? []).length ? ` · ${ltr((v.options as string[]).join(" · "))}` : ""}</AppText>
            </View>
          ))}
        </View>
      </OpPanel>
      <OpPanel title="عمليات المقارنة والربط المنطقي">
        <View style={{ gap: 8 }}>
          {(r.operators as Row[]).map((o) => (
            <View key={o.code} style={{ gap: 2, paddingBottom: 6, borderBottomWidth: 1, borderBottomColor: T.hairline }}>
              <AppText weight="bold" color={T.ink} style={{ fontSize: 12.5 }}>{o.label}</AppText>
              <AppText variant="micro" color={T.text2}>{(o.types as string[]).map((t) => TYPE[t]).join("، ")}</AppText>
            </View>
          ))}
        </View>
        <AppText variant="micro" color={T.text2} style={{ marginTop: 8 }}>تدعم القواعد «و» و«أو» و«ليس» بتداخل حتى 5 مستويات و20 شرطًا كحد أقصى. يُتحقق من نوع كل قيمة قبل الحفظ، ولا يُسمح بأي استعلام أو كود حر.</AppText>
      </OpPanel>
    </View>
  );
}

function Actions({ r }: { r: Row }) {
  return (
    <View style={{ gap: 12 }}>
      <OpPanel title="الإجراءات">
        <View style={{ gap: 10 }}>
          {(r.actions as Row[]).map((a) => (
            <View key={a.code} style={{ gap: 3, paddingBottom: 8, borderBottomWidth: 1, borderBottomColor: T.hairline }}>
              <View style={{ flexDirection: "row", alignItems: "center", gap: 6, flexWrap: "wrap" }}>
                <AppText weight="bold" color={T.ink} style={{ fontSize: 13 }}>{a.label}</AppText>
                <SBadge label={AC_ST[a.readiness] ?? a.readiness} tone={a.readiness === "ready" ? "mint" : a.readiness === "forbidden" ? "danger" : "muted"} />
              </View>
              {a.note ? <AppText variant="micro" color={T.text2}>{a.note}</AppText> : null}
              <AppText variant="micro" color={T.text2}>الخدمة المنفذة: {a.service} · الحقول المطلوبة: {(a.required ?? []).join("، ") || "—"}</AppText>
              <AppText variant="micro" color={T.text2}>الخطورة: {a.risk} · موافقة بشرية: {a.needs_human ? "نعم" : "لا"} · إعادة المحاولة: {a.retry ?? "—"}</AppText>
            </View>
          ))}
        </View>
      </OpPanel>
      <OpPanel title="المستلمون">
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
          {(r.recipients as Row[]).map((x) => (
            <SBadge key={x.code} label={`${x.label}${x.available ? " · متاح" : ""}`} tone={x.available ? "mint" : "muted"} />
          ))}
        </View>
        <View style={{ gap: 4, marginTop: 8 }}>
          {(r.recipients as Row[]).filter((x) => ["teacher", "supervisor", "manager", "guardian"].includes(x.code) || !x.available).map((x) => (
            <AppText key={x.code} variant="micro" color={T.text2}><AppText weight="bold" color={T.ink} variant="micro">{x.label}: </AppText>{x.resolver}</AppText>
          ))}
        </View>
        <AppText variant="micro" color={T.text2} style={{ marginTop: 8 }}>يُعاد التحقق من نشاط المستلم وفرعه ومجموعته وصلاحيته على القسم لحظة كل تنفيذ. إشعارات أولياء الأمور داخلية فقط، ولا تُرسل في الأحداث التي تُبلغ فيها الأسرة أصلًا أو الأحداث المقيدة.</AppText>
      </OpPanel>
    </View>
  );
}

function Schedule({ r }: { r: Row }) {
  return (
    <OpPanel title="أنواع التشغيل">
      <View style={{ gap: 8 }}>
        {(r.triggers as Row[]).map((t) => (
          <View key={t.code} style={{ flexDirection: "row", justifyContent: "space-between", gap: 8, paddingBottom: 6, borderBottomWidth: 1, borderBottomColor: T.hairline }}>
            <View style={{ flex: 1, gap: 2 }}>
              <AppText weight="bold" color={T.ink} style={{ fontSize: 12.5 }}>{t.label}</AppText>
              {t.note ? <AppText variant="micro" color={T.text2}>{t.note}</AppText> : null}
            </View>
            <SBadge label={t.available ? "متاح" : "غير متاح بعد"} tone={t.available ? "mint" : "muted"} />
          </View>
        ))}
      </View>
      <AppText variant="micro" color={T.text2} style={{ marginTop: 8 }}>التوقيت المعتمد: الرياض. الأقسام في هذا الدليل بحالتها: مرتبط / بانتظار الربط / مستثنى.</AppText>
    </OpPanel>
  );
}
