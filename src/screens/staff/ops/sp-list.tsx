// Ops (ws/14): support ticket list — native mirror of web TicketList (support/support.tsx). Export: CSV via Share (الويب يصدّر xlsx/pdf).
import React, { useMemo, useState } from "react";
import { Share, StyleSheet, View } from "react-native";
import { SBadge, SChips, SSearch } from "../../../components/student/SKit";
import { AppText, Notice } from "../../../components/ui";
import { StaffBtn as Button, StaffList, StaffRow } from "../../../components/staff/StaffKit";
import { DateField } from "../../../components/DateField";
import { useChoose } from "../../../components/ChoiceSheet";
import { useLoad } from "../../../hooks/useLoad";
import { supportAssignees, supportCategories, supportDeptOptions, supportListDetails, type Row, type SupportCaps } from "../../../api/staff-ops";
import { T } from "../../../theme/teacher";
import { dd, Headset, ltr, OpEmpty, OpMore, Ticket } from "./shared";
import { SP_PAGE, SP_PRIO, SP_STATUS, SP_TONE, spRoleLabel, topicName, type SupportTab } from "./sp-shared";

const csvCell = (v: unknown) => `"${String(v ?? "").replace(/"/g, '""')}"`;
type Box = "mine" | "assigned" | "following" | "manage";
export const boxOfTab = (t: SupportTab): Box => (t === "manage" || t === "reports" ? "manage" : t === "assigned" ? "assigned" : t === "following" ? "following" : "mine");

export const SpStatusPill: React.FC<{ s: string }> = ({ s }) => <SBadge label={SP_STATUS[s] ?? s} tone={SP_TONE[s] ?? "muted"} />;

export function SpTicketList({ box, orgId, orgName, role, schoolId, caps, platform, open, initialStatus }: {
  box: Box; orgId: string | null; orgName: string; role: string; schoolId: string | null;
  caps: SupportCaps; platform: boolean; open: (id: string) => void; initialStatus?: string;
}) {
  const [q, setQ] = useState("");
  const [status, setStatus] = useState(initialStatus ?? "");
  const [prio, setPrio] = useState("");
  const [cat, setCat] = useState("");
  const [school, setSchool] = useState("");
  const [assignee, setAssignee] = useState("");
  const [dept, setDept] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [limit, setLimit] = useState(SP_PAGE);
  const [choose, chooseNode] = useChoose();

  const viewBranches = caps.view;
  const owner = box === "manage" && !platform && viewBranches.length > 1;
  const scopeSchool = box === "manage" && !platform && !owner ? (viewBranches[0]?.id ?? schoolId) : null;
  const exportNames = useMemo(() => new Set(caps.export.map((b) => b.name)), [caps]);
  const canExport = box === "manage" && (platform || exportNames.size > 0);
  const cats = useLoad(() => (orgId ? supportCategories(platform ? "platform" : "school", orgId) : Promise.resolve([] as Row[])), [orgId, platform]);
  const assignees = useLoad(() => (box === "manage" ? supportAssignees(scopeSchool) : Promise.resolve([] as Row[])), [box, scopeSchool]);
  const depts = useLoad(() => (box === "manage" ? supportDeptOptions(school || scopeSchool || null) : Promise.resolve([] as Row[])), [box, school, scopeSchool]);

  const reset = () => setLimit(SP_PAGE);
  const args = (offset: number, lim = SP_PAGE): Record<string, unknown> => ({
    _box: box, _school: school || scopeSchool || null, _q: q.trim() || null, _status: status || null, _priority: prio || null,
    _category: cat || null, _from: from || null, _to: to || null, _limit: lim, _offset: offset, _assignee: assignee || null, _dept: dept || null,
  });
  const list = useLoad(() => supportListDetails(args(0, limit)), [box, q, status, prio, cat, school, from, to, assignee, dept, limit, scopeSchool]);
  const rows = list.data ?? [];
  const total = Number(rows[0]?.total ?? 0);

  const pick = (title: string, opts: [string, string][], cur: string, set: (v: string) => void) =>
    choose(title, opts.map((o) => o[0]), (l) => { set(opts.find((o) => o[0] === l)?.[1] ?? ""); reset(); }, undefined, opts.find((o) => o[1] === cur)?.[0]);
  const selBtn = (label: string, onPress: () => void) => <Button key={label} title={label} variant="secondary" onPress={onPress} />;

  const doExport = async () => {
    try {
      const all = (await supportListDetails(args(0, 500))).filter((r) => platform || caps.owner || exportNames.has(String(r.school_name)));
      const head = ["الرقم", "العنوان", "الحالة", "الأولوية", "التصنيف", "الفرع", "القسم", "مقدم الطلب", "الصفة", "المسؤول", "الإنشاء", "آخر تحديث", "موعد الحل", "متأخرة", "التصنيف الرئيسي", "التصنيف الفرعي", "صاحب التواصل", "الهاتف"];
      const filters = [q && `بحث: ${q}`, status && `الحالة: ${SP_STATUS[status] ?? "مفتوحة"}`, prio && `الأولوية: ${SP_PRIO[prio]}`, from && `من ${from}`, to && `إلى ${to}`].filter(Boolean) as string[];
      const lines = [`تذاكر الدعم — ${orgName}`, filters.join(" · "), head.map(csvCell).join(",")]
        .concat(all.map((r) => [r.ref, r.title, SP_STATUS[String(r.status)] ?? "", SP_PRIO[String(r.priority)] ?? "", r.category, r.school_name, r.department_name ?? "", r.requester_name, spRoleLabel(r.requester_role as string), r.assignee_name, dd(r.created_at as string), dd(r.updated_at as string), r.resolve_due ? dd(r.resolve_due as string) : "", r.overdue ? "نعم" : "", topicName(String(r.topic ?? "")), r.subtopic ?? "", r.contact_name ?? "", r.contact_phone ?? ""].map(csvCell).join(",")));
      await Share.share({ message: "﻿" + lines.join("\n") });
    } catch { /* أُلغيت المشاركة */ }
  };

  return (
    <View style={{ gap: 10 }}>
      <SSearch value={q} onChange={(v) => { setQ(v); reset(); }} placeholder="ابحث برقم التذكرة أو العنوان" label="بحث في التذاكر" />
      <View style={st.filters}>
        {selBtn(`الحالة: ${status ? (SP_STATUS[status] ?? { open: "المفتوحة فقط", overdue: "المتأخرة فقط", unassigned: "بلا مسؤول", waiting: "بانتظار رد", done: "المحلولة والمغلقة" }[status] ?? status) : "الكل"}`, () =>
          pick("الحالة", [["كل الحالات", ""], ["المفتوحة فقط", "open"], ...(box !== "mine" ? ([["المتأخرة فقط", "overdue"], ["بلا مسؤول", "unassigned"], ["بانتظار رد", "waiting"], ["المحلولة والمغلقة", "done"]] as [string, string][]) : []), ...Object.entries(SP_STATUS).map(([k, v]): [string, string] => [v, k])], status, setStatus))}
        {selBtn(`الأولوية: ${prio ? SP_PRIO[prio] : "الكل"}`, () => pick("الأولوية", [["كل الأولويات", ""], ...Object.entries(SP_PRIO).map(([k, v]): [string, string] => [v, k])], prio, setPrio))}
        {selBtn(`التصنيف: ${cat ? cats.data?.find((c) => c.id === cat)?.name ?? "—" : "الكل"}`, () =>
          pick("التصنيف", [["كل التصنيفات", ""], ...((cats.data ?? []).map((c): [string, string] => [String(c.name), String(c.id)]))], cat, setCat))}
        {owner ? selBtn(`الفرع: ${viewBranches.find((s) => s.id === school)?.name ?? "كل الفروع"}`, () =>
          pick("الفرع", [["كل الفروع", ""], ...viewBranches.map((s): [string, string] => [s.name, s.id])], school, (v) => { setSchool(v); setDept(""); reset(); })) : null}
        {box === "manage" ? selBtn(`المسؤول: ${assignee ? assignees.data?.find((a) => a.id === assignee)?.name ?? "—" : "الكل"}`, () =>
          pick("المسؤول", [["كل المسؤولين", ""], ...((assignees.data ?? []).map((a): [string, string] => [String(a.name ?? "—"), String(a.id)]))], assignee, setAssignee)) : null}
        {box === "manage" ? selBtn(`القسم: ${dept ? depts.data?.find((d) => d.id === dept)?.name ?? "—" : "الكل"}`, () =>
          pick("القسم", [["كل الأقسام", ""], ...((depts.data ?? []).map((d): [string, string] => [`${d.name}${owner && !school ? ` — ${d.school_name}` : ""}`, String(d.id)]))], dept, setDept)) : null}
        {canExport ? selBtn("تصدير CSV", () => void doExport()) : null}
      </View>
      <View style={st.dates}>
        <View style={{ flex: 1 }}><DateField label="من تاريخ" value={from} onChange={(v) => { setFrom(v); reset(); }} /></View>
        <View style={{ flex: 1 }}><DateField label="إلى تاريخ" value={to} onChange={(v) => { setTo(v); reset(); }} /></View>
      </View>
      {list.error ? <Notice tone="error">تعذّر تحميل التذاكر</Notice> : null}
      {!list.loading && !list.error && !rows.length ? (
        <OpEmpty title="لا توجد تذاكر" hint={box === "mine" ? "أنشئ تذكرة جديدة عند حاجتك للمساعدة." : "لا توجد تذاكر مطابقة في نطاقك."} />
      ) : (
        <StaffList loading={list.loading} error={list.error} rows={rows} emptyTitle="" onRetry={list.reload} render={(r: Row) => (
          <StaffRow key={String(r.id)} icon={Ticket}
            tone={r.overdue ? "danger" : r.priority === "urgent" || r.priority === "high" ? "amber" : "mint"}
            title={String(r.title)}
            lines={[
              box !== "mine" ? `${r.requester_name ?? "—"} (${spRoleLabel(r.requester_role as string)}) · ${r.school_name}` : null,
              `${r.department_name ? `القسم: ${r.department_name} · ` : ""}${r.topic ? `${topicName(String(r.topic))} — ${r.subtopic}` : (r.category ?? "بلا تصنيف")}`,
              `المسؤول: ${r.assignee_name ?? "لم يُستلم بعد"} · آخر تحديث ${dd(r.updated_at as string)}`,
            ]}
            chips={[
              { label: String(r.ref), tone: "muted" as const },
              { label: SP_STATUS[String(r.status)] ?? String(r.status), tone: SP_TONE[String(r.status)] ?? ("muted" as const) },
              ...((r.priority === "high" || r.priority === "urgent") ? [{ label: SP_PRIO[String(r.priority)]!, tone: "danger" as const }] : []),
              ...(r.scope === "platform" ? [{ label: "دعم المنصة", tone: "blue" as const }] : []),
              ...(r.overdue ? [{ label: "متأخرة", tone: "danger" as const }] : []),
            ]}
            onPress={() => open(String(r.id))} />
        )} />
      )}
      {rows.length < total ? <OpMore title={`عرض المزيد (${rows.length} من ${total})`} onPress={() => setLimit((n) => n + SP_PAGE)} /> : null}
      {rows.length > 0 && rows.length >= total ? <AppText variant="micro" color={T.text2} align="center">{total} تذكرة</AppText> : null}
      {chooseNode}
    </View>
  );
}

const st = StyleSheet.create({
  filters: { flexDirection: "row", flexWrap: "wrap", gap: 6 },
  dates: { flexDirection: "row", gap: 8 },
});
