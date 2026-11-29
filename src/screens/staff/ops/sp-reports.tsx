// Ops (ws/14): support reports — native mirror of web SupportReports (support/support.tsx). Export: CSV via Share (الويب يصدّر xlsx/pdf).
import React, { useState } from "react";
import { Share, StyleSheet, View } from "react-native";
import { AppText, Notice } from "../../../components/ui";
import { StaffBtn as Button } from "../../../components/staff/StaffKit";
import { DateField } from "../../../components/DateField";
import { useChoose } from "../../../components/ChoiceSheet";
import { useLoad } from "../../../hooks/useLoad";
import { orgSchools, supportStats, type Row } from "../../../api/staff-ops";
import { T } from "../../../theme/teacher";
import { OpPanel } from "./shared";

const hrs = (v: unknown) => (v == null ? "—" : `${v} س`);
const pct = (v: unknown) => (v == null ? "—" : `${v}%`);
const csvCell = (v: unknown) => `"${String(v ?? "").replace(/"/g, '""')}"`;

function StatTable({ title, head, rows }: { title: string; head: string[]; rows: (string | number)[][] }) {
  return (
    <OpPanel title={title}>
      {!rows.length ? <AppText variant="micro" color={T.text2}>لا توجد بيانات.</AppText> : (
        <View style={{ gap: 0 }}>
          <View style={st.tr}>
            {head.map((h) => <AppText key={h} variant="micro" color={T.text2} style={{ flex: 1 }}>{h}</AppText>)}
          </View>
          {rows.map((r, i) => (
            <View key={i} style={[st.tr, st.trBody]}>
              {r.map((c, j) => <AppText key={j} color={T.ink} style={{ flex: 1, fontSize: 12.5 }}>{c}</AppText>)}
            </View>
          ))}
        </View>
      )}
    </OpPanel>
  );
}

export function SpSupportReports({ role, orgId, schoolId }: { role: string; orgId: string | null; schoolId: string | null }) {
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [school, setSchool] = useState("");
  const owner = role === "org_owner";
  const scopeSchool = role === "principal" ? schoolId : school || null;
  const [choose, chooseNode] = useChoose();
  const branches = useLoad(() => (owner && orgId ? orgSchools(orgId) : Promise.resolve([])), [owner, orgId]);
  const st2 = useLoad(() => supportStats(scopeSchool, from || null, to || null), [scopeSchool, from, to]);
  const d = st2.data;

  const doExport = async () => {
    if (!d) return;
    try {
      const head = ["البند", "المفتوحة", "المتأخرة", "المحلولة / الإجمالي", "متوسط الحل", "التقييم"];
      const rows = [
        ...(d.by_branch as Row[]).map((b) => [`فرع: ${b.name}`, b.open, b.overdue, b.total, "", b.avg_rating ?? ""]),
        ...(d.by_assignee as Row[]).map((a) => [`مسؤول: ${a.name}`, a.open, a.overdue, a.resolved, a.avg_resolution_h ?? "", ""]),
      ];
      const filters = [from && `من ${from}`, to && `إلى ${to}`, `متوسط أول رد: ${hrs(d.avg_first_response_h)}`, `متوسط الحل: ${hrs(d.avg_resolution_h)}`, `متوسط التقييم: ${d.avg_rating ?? "—"}`].filter(Boolean) as string[];
      const lines = ["تقرير الدعم والمساعدة", filters.join(" · "), head.map(csvCell).join(",")].concat(rows.map((r) => r.map(csvCell).join(",")));
      await Share.share({ message: "﻿" + lines.join("\n") });
    } catch { /* أُلغيت المشاركة */ }
  };

  const cards: [string, string | number][] = d ? [
    ["المفتوحة", d.open as number], ["المتأخرة", d.overdue as number], ["بلا مسؤول", d.unassigned as number], ["أُنشئت في الفترة", d.created as number], ["حُلّت في الفترة", d.resolved as number],
    ["متوسط أول رد", hrs(d.avg_first_response_h)], ["متوسط زمن الحل", hrs(d.avg_resolution_h)], ["الرد ضمن الموعد", pct(d.response_on_time_pct)],
    ["الحل ضمن الموعد", pct(d.resolve_on_time_pct)], ["تقييم مقدمي الطلبات", d.avg_rating ? `${d.avg_rating} / 5 (${d.ratings})` : "—"],
  ] : [];

  return (
    <View style={{ gap: 10 }}>
      {owner ? (
        <Button variant="secondary" title={school ? String((branches.data ?? []).find((s) => s.id === school)?.name ?? "—") : "كل الفروع"}
          onPress={() => choose("الفرع", ["كل الفروع", ...(branches.data ?? []).map((s) => String(s.name))], (l) => {
            const s = (branches.data ?? []).find((x) => x.name === l);
            setSchool(s ? String(s.id) : "");
          })} />
      ) : null}
      <View style={st.dates}>
        <View style={{ flex: 1 }}><DateField label="من تاريخ" value={from} onChange={setFrom} /></View>
        <View style={{ flex: 1 }}><DateField label="إلى تاريخ" value={to} onChange={setTo} /></View>
      </View>
      <View style={st.dates}><Button variant="secondary" title="تصدير CSV" onPress={() => void doExport()} disabled={!d} /></View>
      <AppText variant="micro" color={T.text2}>المفتوحة والمتأخرة وحجم العمل للحالة الآن؛ الأزمنة والتقييم للتذاكر المنشأة في الفترة المختارة. الأزمنة بالساعات الفعلية.</AppText>
      {st2.error ? <Notice tone="error">تعذّر تحميل التقرير</Notice> : null}
      {st2.loading && !d ? <AppText color={T.text2} align="center">جارٍ التحميل…</AppText> : null}
      {d ? (
        <>
          <View style={st.cards}>
            {cards.map(([k, v]) => (
              <View key={k} style={st.card}>
                <AppText variant="micro" color={T.text2}>{k}</AppText>
                <AppText weight="bold" color={k === "المتأخرة" && Number(v) > 0 ? T.danger : T.ink} style={{ fontSize: 17 }}>{v}</AppText>
              </View>
            ))}
          </View>
          <StatTable title="حسب الفرع" head={["الفرع", "المفتوحة", "المتأخرة", "في الفترة", "التقييم"]}
            rows={(d.by_branch as Row[]).map((b) => [String(b.name), b.open as number, b.overdue as number, b.total as number, (b.avg_rating as number) ?? "—"])} />
          <StatTable title="حسب المسؤول" head={["المسؤول", "المفتوحة", "المتأخرة", "حُلّت", "متوسط الحل"]}
            rows={(d.by_assignee as Row[]).map((a) => [String(a.name), a.open as number, a.overdue as number, a.resolved as number, hrs(a.avg_resolution_h)])} />
        </>
      ) : null}
      {chooseNode}
    </View>
  );
}

const st = StyleSheet.create({
  dates: { flexDirection: "row", gap: 8 },
  cards: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  card: { minWidth: "30%", flexGrow: 1, gap: 2, borderWidth: 1, borderColor: T.hairline, borderRadius: 14, padding: 10, backgroundColor: "#FFFFFF" },
  tr: { flexDirection: "row", gap: 6, paddingVertical: 6 },
  trBody: { borderTopWidth: 1, borderTopColor: T.hairline },
});
