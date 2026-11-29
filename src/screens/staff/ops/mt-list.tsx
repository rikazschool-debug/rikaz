// Ops (ws/14): maintenance request list — native mirror of web RequestList (maintenance/requests.tsx).
import React, { useMemo, useState } from "react";
import { Share, StyleSheet, View } from "react-native";
import { AlertTriangle } from "../../../lib/icons";
import { SChips, SSearch, SBadge } from "../../../components/student/SKit";
import { AppText, Notice } from "../../../components/ui";
import { StaffBtn as Button, StaffList, StaffRow } from "../../../components/staff/StaffKit";
import { DateField } from "../../../components/DateField";
import { useChoose } from "../../../components/ChoiceSheet";
import { useLoad } from "../../../hooks/useLoad";
import { mtList, type MtKind, type MtMe, type Row } from "../../../api/staff-ops";
import { T } from "../../../theme/teacher";
import { Bus, Wrench, dd, dt, ltr, OpCheck, OpEmpty, OpMore } from "./shared";
import { FOLLOW_LOGS, KIND_LABEL, MGR_LOGS, MT_PAGE, PRIORITY, STATUS, STATUS_TONE } from "./mt-shared";

const csvCell = (v: unknown) => `"${String(v ?? "").replace(/"/g, '""')}"`;

/** شارة حالة الطلب. */
export const MtStatusPill: React.FC<{ s: string }> = ({ s }) => <SBadge label={STATUS[s] ?? s} tone={STATUS_TONE[s] === "primary" ? "primary" : STATUS_TONE[s] === "amber" ? "amber" : STATUS_TONE[s] === "muted" ? "muted" : "mint"} />;
export const PriorityText: React.FC<{ p: string }> = ({ p }) =>
  p === "urgent" || p === "high" ? (
    <View style={{ flexDirection: "row", alignItems: "center", gap: 3 }}>
      <AlertTriangle size={13} color={p === "urgent" ? T.danger : T.amberText} />
      <AppText weight="semibold" color={p === "urgent" ? T.danger : T.amberText} style={{ fontSize: 11.5 }}>{PRIORITY[p]}</AppText>
    </View>
  ) : (
    <AppText color={T.text2} style={{ fontSize: 11.5 }}>{PRIORITY[p]}</AppText>
  );

export function MtRequestList({ orgId, orgName, kind, me, open, onNew, preset }: {
  orgId: string; orgName: string; kind: MtKind; me: MtMe; open: (id: string) => void; onNew?: () => void; preset?: Record<string, string>;
}) {
  const followOnly = !me.owner && !(me.caps?.[kind].execute.length);
  const LOGS = followOnly ? FOLLOW_LOGS : MGR_LOGS;
  const presetLog = LOGS.find((l) => l[2] && l[2] === preset?.["status"])?.[0];
  const [q, setQ] = useState("");
  const [status, setStatus] = useState(presetLog ? "" : (preset?.["status"] ?? ""));
  const [priority, setPriority] = useState("");
  const [school, setSchool] = useState("");
  const [mine, setMine] = useState(preset?.["mine"] ?? "");
  const [overdue, setOverdue] = useState(preset?.["overdue"] === "1");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [log, setLog] = useState(presetLog ?? (followOnly ? "current" : ""));
  const [limit, setLimit] = useState(MT_PAGE);
  const [choose, chooseNode] = useChoose();
  const f = useMemo(() => ({ kind, q, status: status || (LOGS.find((l) => l[0] === log)?.[2] ?? ""), priority, school, mine, overdue, from, to }), [kind, q, status, log, LOGS, priority, school, mine, overdue, from, to]);
  const list = useLoad(() => mtList(orgId, { ...f, limit, offset: 0 }), [orgId, f, limit]);
  const schools = useMemo(() => [...new Map(Object.values(me.caps?.[kind] ?? {}).flat().map((s) => [s.id, s])).values()], [me, kind]);
  const filters = [log && `السجل: ${LOGS.find((l) => l[0] === log)?.[1]}`, status && `الحالة: ${STATUS[status]}`, priority && `الأولوية: ${PRIORITY[priority]}`, school && `الفرع: ${schools.find((s) => s.id === school)?.name}`, mine && (mine === "assigned" ? "المسند إليّ" : "طلباتي"), overdue && "المتأخرة", from && `من ${from}`, to && `إلى ${to}`, q && `بحث: ${q}`].filter(Boolean) as string[];
  const rows = useMemo(() => [...(list.data?.rows ?? [])].sort((a, b) => String(a.school).localeCompare(String(b.school), "ar")), [list.data]);
  const total = list.data?.total ?? 0;

  const pick = (title: string, opts: [string, string][], cur: string, set: (v: string) => void) =>
    choose(title, opts.map((o) => o[0]), (l) => set(opts.find((o) => o[0] === l)?.[1] ?? ""), undefined, opts.find((o) => o[1] === cur)?.[0]);

  const doExport = async () => {
    try {
      const d = await mtList(orgId, { ...f, limit: 500, offset: 0 });
      const head = ["المرجع", "العنوان", "الفرع", "التصنيف", "المكان/الباص", "الأولوية", "الحالة", "المسؤول", "مقدم الطلب", "التاريخ", "التقدم %"];
      const lines = [`طلبات ${KIND_LABEL[kind]} — ${orgName}`, filters.join(" · "), head.map(csvCell).join(",")]
        .concat(d.rows.map((r) => [r.ref, r.title, r.school, r.category, r.place, PRIORITY[r.priority] ?? "", STATUS[r.status] ?? "", r.assignee ?? "—", r.requester, dd(r.created_at), r.progress].map(csvCell).join(",")));
      await Share.share({ message: "﻿" + lines.join("\n") });
    } catch { /* أُلغيت المشاركة */ }
  };

  const selBtn = (label: string, onPress: () => void) => (
    <Button key={label} title={label} variant="secondary" onPress={onPress} />
  );

  return (
    <View style={{ gap: 10 }}>
      <View style={st.intro}>
        {kind === "school" ? <Wrench size={20} color={T.primary} /> : <Bus size={20} color={T.primary} />}
        <View style={{ flex: 1, gap: 2 }}>
          <AppText weight="bold" color={T.ink} style={{ fontSize: 15 }}>{KIND_LABEL[kind]}</AppText>
          <AppText color={T.text2} style={{ fontSize: 12, lineHeight: 17 }}>
            {kind === "school" ? "أعطال المباني والمرافق والأجهزة في الفروع ومتابعتها حتى اعتماد الإنجاز." : "أعطال الباصات وصيانتها الدورية؛ حالة الباص التشغيلية منفصلة عن حالة الطلب."}
          </AppText>
        </View>
        {onNew ? <Button title="طلب جديد" onPress={onNew} /> : null}
      </View>
      <SChips items={LOGS.map(([k, label]) => ({ key: k, label }))} value={log} onChange={(k) => { setLog(k); setStatus(""); setLimit(MT_PAGE); }} label="سجل الطلبات" />
      <SSearch value={q} onChange={(v) => { setQ(v); setLimit(MT_PAGE); }} placeholder="رقم، عنوان أو مكان" label="بحث في الطلبات" />
      <View style={st.filters}>
        {selBtn(`الحالة: ${status ? STATUS[status] : "الكل"}`, () => pick("الحالة", [["الكل", ""], ...Object.entries(STATUS).filter(([k]) => k !== "new").map(([k, v]): [string, string] => [v, k])], status, (v) => { setStatus(v); setLimit(MT_PAGE); }))}
        {!followOnly && selBtn(`الأولوية: ${priority ? PRIORITY[priority] : "الكل"}`, () => pick("الأولوية", [["الكل", ""], ...Object.entries(PRIORITY).map(([k, v]): [string, string] => [v, k])], priority, (v) => { setPriority(v); setLimit(MT_PAGE); }))}
        {!followOnly && schools.length > 1 && selBtn(`الفرع: ${schools.find((s) => s.id === school)?.name ?? "كل الفروع"}`, () => pick("الفرع", [["كل الفروع", ""], ...schools.map((s): [string, string] => [s.name, s.id])], school, (v) => { setSchool(v); setLimit(MT_PAGE); }))}
        {!followOnly && selBtn(`عرض: ${mine === "assigned" ? "المسند إليّ" : mine === "requested" ? "طلباتي" : "الكل"}`, () => pick("عرض", [["الكل", ""], ["المسند إليّ", "assigned"], ["طلباتي", "requested"]], mine, (v) => { setMine(v); setLimit(MT_PAGE); }))}
        {selBtn("تصدير CSV", () => void doExport())}
      </View>
      {!followOnly ? <OpCheck label="المتأخرة فقط" checked={overdue} onChange={(v) => { setOverdue(v); setLimit(MT_PAGE); }} /> : null}
      <View style={st.dates}>
        <View style={{ flex: 1 }}><DateField label="من" value={from} onChange={(v) => { setFrom(v); setLimit(MT_PAGE); }} /></View>
        <View style={{ flex: 1 }}><DateField label="إلى" value={to} onChange={(v) => { setTo(v); setLimit(MT_PAGE); }} /></View>
      </View>
      {list.error ? <Notice tone="error">تعذّر تحميل الطلبات</Notice> : null}
      {!list.loading && !list.error && !rows.length ? (
        <OpEmpty title="لا توجد طلبات مطابقة" hint={filters.length ? "غيّر الفلاتر لعرض طلبات أخرى." : "ستظهر هنا الطلبات التي تملك الاطلاع عليها."} />
      ) : (
        <StaffList loading={list.loading} error={list.error} rows={rows} emptyTitle="" onRetry={list.reload} render={(r: Row, i: number) => {
          const newBranch = i === 0 || rows[i - 1]!.school !== r.school;
          return (
            <View key={r.id}>
              {newBranch ? (
                <View style={st.branch}><AppText weight="bold" color={T.primary} style={{ fontSize: 12 }}>الفرع: {r.school} ({rows.filter((x) => x.school === r.school).length})</AppText></View>
              ) : null}
              <StaffRow icon={kind === "school" ? Wrench : Bus} tone={r.overdue ? "danger" : r.priority === "urgent" ? "amber" : "mint"}
                title={r.title}
                lines={[
                  `${ltr(r.ref)} · ${r.category}${r.subcategory ? ` ← ${r.subcategory}` : ""}`,
                  r.place ?? null,
                  `${r.assignee ?? "غير مسند"} · ${r.visit_at ? dt(r.visit_at) : "بدون موعد"} · التقدم ${r.progress ?? 0}%`,
                ]}
                chips={[
                  { label: STATUS[r.status] ?? r.status, tone: STATUS_TONE[r.status] === "amber" ? "amber" : STATUS_TONE[r.status] === "muted" ? "muted" : "mint" },
                  ...(r.overdue ? [{ label: "متأخر", tone: "danger" as const }] : []),
                  ...(r.priority === "urgent" ? [{ label: PRIORITY[r.priority]!, tone: "danger" as const }] : r.priority === "high" ? [{ label: PRIORITY[r.priority]!, tone: "amber" as const }] : []),
                ]}
                onPress={() => open(r.id)} />
            </View>
          );
        }} />
      )}
      {rows.length < total ? <OpMore title={`عرض المزيد (${rows.length} من ${total})`} onPress={() => setLimit((n) => n + MT_PAGE)} /> : null}
      {rows.length > 0 && rows.length >= total ? <AppText variant="micro" color={T.text2} align="center">{total} طلب</AppText> : null}
      {chooseNode}
    </View>
  );
}

const st = StyleSheet.create({
  intro: { flexDirection: "row", alignItems: "flex-start", gap: 10, backgroundColor: "#FFFFFF", borderRadius: 20, borderWidth: 1, borderColor: T.hairline, padding: 14 },
  filters: { flexDirection: "row", flexWrap: "wrap", gap: 6 },
  dates: { flexDirection: "row", gap: 8 },
  branch: { backgroundColor: T.mint, borderRadius: 10, paddingHorizontal: 10, paddingVertical: 5, marginBottom: 6, marginTop: 2 },
});
