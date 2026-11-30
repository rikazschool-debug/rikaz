/**
 * أرشيف الدرجات الفصلية (قراءة فقط للجميع). مصدر الويب: smart-school-management src/routes/_authenticated/app/grades.tsx + components/grades/{common,gradebook,setup,sheet}.tsx.
 * في الويب: admin=false وكل gb_* كتابة ملغاة من الخادم؛ الدرجات تُسجَّل الآن في الواجبات والاختبارات. التبويبات: سجلات الدرجات، خطط التقييم، فترات الرصد، طلبات التصحيح (عرض).
 * لا مفاتيح إضافية؛ القسم يظهر في الويب لمن تمنحه قائمة الدور ولا يوجد له مفتاح في staffNav بعد (يضيفه المُدمِج).
 * خارج النطاق: تبويب «متابعة الفروع» لمالك المؤسسة فقط.
 */
import { useTheme, type Theme } from "../../../theme/ThemeProvider";
import React, { useMemo, useEffect, useState } from "react";
import { StyleSheet, View } from "react-native";
import { Archive, ClipboardList } from "../../../lib/icons";
import { SBadge, SCard, SChips, SSearch, SSection, SSubPage } from "../../../components/student/SKit";
import { DataState } from "../../../components/StudentKit";
import { AppText, Notice } from "../../../components/ui";
import { StaffActions, StaffBtn, StaffList, StaffRow, type StaffTone } from "../../../components/staff/StaffKit";
import { useAuth } from "../../../hooks/useAuth";
import { useLoad } from "../../../hooks/useLoad";
import { fetchGbCorrections, fetchGbOverview, fetchGbPublished, fetchGbSheet, fetchPeriods, fetchPlans, type Row } from "../../../api/staff-academic";
import { T } from "../../../theme/teacher";
import { formatAcademicYear, fmtDateTime, ltr } from "./academicData";
import { ENTRY_STATUS } from "./StaffResults";
import { t as tr } from "../../../i18n";
import { getLang } from "../../../i18n/core";
import { lz } from "../../../i18n/lz";

export const GB_STATUS: Record<string, string> = lz({ not_started: "§w11.181", draft: "§w11.182", submitted: "§w11.183", returned: "§w11.184", reviewed: "§w11.153", approved: "§w11.185", published: "§w11.186" });
const GB_TONE: Record<string, StaffTone> = { not_started: "muted", draft: "muted", submitted: "amber", returned: "danger", reviewed: "blue", approved: "mint", published: "mint" };
export const PLAN_STATUS: Record<string, string> = lz({ draft: "§w11.182", approved: "§w11.187", retired: "§w11.188" });
export const PERIOD_STATUS: Record<string, string> = lz({ open: "§w11.189", closed: "§w11.190", locked: "§w11.191" });
export const CORR_STATUS: Record<string, string> = lz({ pending: "§w11.192", approved: "§w11.154", rejected: "§w11.155" });
export const EVENT_LABEL: Record<string, string> = lz({
  opened: "§w11.193", entries_saved: "§w11.194", homework_linked: "§w11.195", submitted: "§w11.196", reviewed: "§w11.197", returned: "§w11.198", approved: "§w11.199", published: "§w11.200",
  reopened: "§w11.201", correction_requested: "§w11.202", correction_applied: "§w11.203", correction_rejected: "§w11.204", exception_granted: "§w11.205", exception_revoked: "§w11.206", note_saved: "§w11.207",
});
type Tab = "books" | "plans" | "periods" | "corrections";
const TABS: { key: Tab; label: string }[] = lz([{ key: "books", label: "§w11.208" }, { key: "plans", label: "§w11.209" }, { key: "periods", label: "§w11.210" }, { key: "corrections", label: "§w11.211" }]);
const show = (c: Row | undefined) => (!c || c.status === "missing" ? ENTRY_STATUS["missing"] : c.status === "score" ? ltr(String(c.score)) : ENTRY_STATUS[c.status]);

export const StaffGrades: React.FC<{ onBack: () => void }> = ({ onBack }) => {
  const { active } = useAuth();
  const school = active?.schoolId ?? "";
  const [tab, setTab] = useState<Tab>("books");
  const [gb, setGb] = useState<string | null>(null);
  const [pid, setPid] = useState("");
  const periods = useLoad(() => fetchPeriods(school), [school]);
  useEffect(() => { if (!pid && periods.data?.length) setPid((periods.data.find((p) => p["status"] === "open") ?? periods.data[0])!["id"]); }, [periods.data, pid]);
  const period = periods.data?.find((p) => p["id"] === pid);
  if (gb) return <Gradebook id={gb} onBack={() => setGb(null)} />;
  return (
    <SSubPage title={tr("w11.212")} subtitle={tr("w11.213")} onBack={onBack} refreshing={periods.loading} onRefresh={periods.reload}>
      <Notice tone="info">{tr("w11.214")}</Notice>
      <SChips label={tr("w11.215")} items={TABS} value={tab} onChange={setTab} />
      {(tab === "books" || tab === "corrections") && periods.data?.length ? <SChips label={tr("w11.216")} items={periods.data.map((p) => ({ key: p["id"], label: p["name"] }))} value={pid} onChange={setPid} /> : null}
      {tab === "books" ? <Books school={school} period={period} onOpen={setGb} /> : null}
      {tab === "plans" ? <Plans school={school} /> : null}
      {tab === "periods" ? <Periods data={periods} /> : null}
      {tab === "corrections" ? <Corrections school={school} period={period} /> : null}
    </SSubPage>
  );
};

function Books({ school, period, onOpen }: { school: string; period: Row | undefined; onOpen: (id: string) => void }) {
  const th = useTheme(); const st2 = useMemo(() => mk_st2(th), [th]); 
  const q = useLoad(() => (period ? fetchGbOverview(school, period["id"]) : Promise.resolve([] as Row[])), [school, period?.["id"]]);
  const [st, setSt] = useState(""); const [search, setSearch] = useState("");
  if (!period) return <DataState empty emptyTitle={tr("w11.217")} emptyHint={tr("w11.218")} />;
  const rows = (q.data ?? []).filter((r) => (!st || r["status"] === st) && (!search || `${r["course_label"]} ${r["teacher_name"] ?? ""}`.includes(search)));
  return (
    <View style={{ gap: 10 }}>
      <SSection title={tr("w11.219", { p0: period["name"] })} />
      <AppText color={th.x.subtitle} style={st2.line}>{tr("w11.220")}</AppText>
      <SSearch value={search} onChange={setSearch} placeholder={tr("w11.221")} label={tr("w11.222")} />
      <SChips label={tr("w11.223")} items={[{ key: "", label: tr("w11.224") }, ...Object.entries(GB_STATUS).map(([k, v]) => ({ key: k, label: v }))]} value={st} onChange={setSt} />
      <StaffList loading={q.loading} error={q.error} rows={rows} emptyTitle={tr("w11.225")} onRetry={q.reload} render={(r) => (
        <StaffRow key={r["course_id"]} icon={Archive} tone={GB_TONE[r["status"]] ?? "muted"} title={r["course_label"]} chips={[{ label: GB_STATUS[r["status"]] ?? r["status"], tone: GB_TONE[r["status"]] }]}
          lines={[tr("w11.176", { p0: r["teacher_name"] ?? "—" }), tr("w11.226", { p0: ltr(r["students"] ?? 0), p1: ltr(r["filled"] ?? 0), p2: ltr(r["missing"] ?? 0) }),
            tr("w11.227", { p0: r["cells"] ? ltr(`${Math.round((1000 * r["filled"]) / r["cells"]) / 10}%`) : "—", p1: ltr(r["computed"] ?? 0), p2: ltr(r["average"] ?? "—") }),
            tr("w11.228", { p0: ltr(r["pending_corrections"] ?? 0) }), r["dept_missing"] ? tr("w11.229") : null, Number(r["drift"]) > 0 ? tr("w11.230", { p0: ltr(r["drift"]) }) : null]}>
          {r["gradebook_id"] ? <StaffActions><StaffBtn title={tr("w11.231")} variant="secondary" onPress={() => onOpen(r["gradebook_id"])} /></StaffActions> : null}
        </StaffRow>
      )} />
    </View>
  );
}

function Plans({ school }: { school: string }) {
  const th = useTheme(); const st2 = useMemo(() => mk_st2(th), [th]); 
  const q = useLoad(() => fetchPlans(school), [school]);
  return (
    <View style={{ gap: 10 }}>
      <SSection title={tr("w11.209")} />
      <AppText color={th.x.subtitle} style={st2.line}>{tr("w11.232")}</AppText>
      <StaffList loading={q.loading} error={q.error} rows={q.data} emptyTitle={tr("w11.233")} onRetry={q.reload} render={(p) => {
        const items = [...(p["grade_plan_items"] ?? [])].sort((a: Row, b: Row) => a["sort_order"] - b["sort_order"]);
        const sw = items.reduce((s: number, i: Row) => s + Number(i["weight"]), 0);
        return (
          <SCard key={p["id"]}>
            <View style={st2.head}>
              <AppText weight="extrabold" color={th.s.ink} style={st2.title}>{tr("w11.234", { p0: p["name"], p1: ltr(p["version"]) })}</AppText>
              <SBadge label={PLAN_STATUS[p["status"]] ?? p["status"]} tone="muted" />
            </View>
            <AppText color={th.s.text2} style={st2.line}>{tr("w11.235", { p0: formatAcademicYear(p["academic_years"]?.["name"]), p1: p["terms"] ? ` • ${p["terms"]["name"]}` : "", p2: p["scope"] === "subject" ? tr("w11.236", { p0: p["subjects"]?.["name"] }) : p["scope"] === "grade" ? tr("w11.237", { p0: p["grades"]?.["name"] }) : tr("w11.238"), p3: ltr(p["effective_from"]) })}</AppText>
            <View style={{ marginTop: 6 }}>
              {items.map((i: Row) => (
                <View key={i["id"]} style={st2.item}>
                  <AppText color={th.s.ink} style={[st2.line, { flex: 1 }]}>{i["name"]}</AppText>
                  <AppText color={th.s.text2} style={st2.line}>{tr("w11.239", { p0: ltr(i["max_score"]), p1: ltr(i["weight"]), p2: i["source"] === "homework" ? tr("w11.240") : tr("w11.241") })}</AppText>
                </View>
              ))}
            </View>
            <AppText color={sw === Number(p["total"]) ? th.x.subtitle : th.s.danger} style={[st2.line, { marginTop: 6 }]}>{tr("w11.242", { p0: ltr(sw), p1: ltr(p["total"]), p2: ltr(p["decimals"]), p3: p["absent_policy"] === "zero" ? tr("w11.243") : tr("w11.244"), p4: p["exempt_policy"] === "redistribute" ? tr("w11.245") : tr("w11.246") })}</AppText>
          </SCard>
        );
      }} />
    </View>
  );
}

function Periods({ data }: { data: ReturnType<typeof useLoad<Row[]>> }) {
  const th = useTheme(); const st2 = useMemo(() => mk_st2(th), [th]); 
  return (
    <View style={{ gap: 10 }}>
      <SSection title={tr("w11.210")} />
      <AppText color={th.x.subtitle} style={st2.line}>{tr("w11.247")}</AppText>
      <StaffList loading={data.loading} error={data.error} rows={data.data} emptyTitle={tr("w11.248")} onRetry={data.reload} render={(p) => (
        <StaffRow key={p["id"]} icon={ClipboardList} tone="blue" title={p["name"]} chips={[{ label: PERIOD_STATUS[p["status"]] ?? p["status"], tone: p["status"] === "open" ? "mint" : "muted" }]}
          lines={[tr("w11.249", { p0: ltr(p["entry_start"]), p1: ltr(p["entry_end"]) }), tr("w11.250", { p0: ltr(p["submit_by"]), p1: ltr(p["review_by"]) }), tr("w11.251", { p0: ltr(p["approve_by"]), p1: ltr(p["publish_by"]) }), p["status_reason"]]} />
      )} />
    </View>
  );
}

function Corrections({ school, period }: { school: string; period: Row | undefined }) {
  const th = useTheme(); const st2 = useMemo(() => mk_st2(th), [th]); 
  const q = useLoad(() => (period ? fetchGbCorrections(school, period["id"]) : Promise.resolve([] as Row[])), [school, period?.["id"]]);
  if (!period) return <DataState empty emptyTitle={tr("w11.217")} />;
  const v = (s: string, n: unknown) => (s === "score" ? ltr(String(n)) : ENTRY_STATUS[s] ?? s);
  return (
    <View style={{ gap: 10 }}>
      <SSection title={tr("w11.252")} />
      <AppText color={th.x.subtitle} style={st2.line}>{tr("w11.253")}</AppText>
      <StaffList loading={q.loading} error={q.error} rows={q.data} emptyTitle={tr("w11.254")} onRetry={q.reload} render={(r) => (
        <StaffRow key={r["id"]} icon={ClipboardList} tone={r["status"] === "pending" ? "amber" : r["status"] === "approved" ? "mint" : "danger"} title={r["student_name"]} chips={[{ label: CORR_STATUS[r["status"]] ?? r["status"] }]}
          lines={[`${r["course_label"]} — ${r["item_name"]}`, `${v(r["old_status"], r["old_score"])} ← ${v(r["new_status"], r["new_score"])}`, tr("w11.255", { p0: r["reason"] }), r["evidence"], r["decision_note"]]} />
      )} />
    </View>
  );
}

function Gradebook({ id, onBack }: { id: string; onBack: () => void }) {
  const th = useTheme(); const st2 = useMemo(() => mk_st2(th), [th]); 
  const q = useLoad(() => fetchGbSheet(id), [id]);
  const pub = useLoad(() => (q.data?.["gradebook"]?.["status"] === "published" ? fetchGbPublished(id) : Promise.resolve([] as Row[])), [id, q.data?.["gradebook"]?.["status"]]);
  const [search, setSearch] = useState(""); const [filter, setFilter] = useState("all");
  if (q.loading && !q.data) return <SSubPage title={tr("w11.256")} onBack={onBack}><DataState loading /></SSubPage>;
  if (q.error || !q.data) return <SSubPage title={tr("w11.256")} onBack={onBack}><DataState error onRetry={q.reload} /></SSubPage>;
  const { gradebook: g, plan, items, students, events, period, exceptions, drift } = q.data as { gradebook: Row; plan: Row; items: Row[]; students: Row[]; events: Row[]; period: Row; exceptions: Row[]; drift: Row[]; entries: Row[] };
  const entries = (q.data["entries"] ?? []) as Row[];
  const cell = (sid: string, iid: string) => entries.find((e) => e["student_id"] === sid && e["item_id"] === iid);
  const active = students.filter((s) => s["active"]);
  const filled = active.reduce((n, s) => n + items.filter((i) => (cell(s["id"], i["id"])?.["status"] ?? "missing") !== "missing").length, 0);
  const cellsTotal = active.length * items.length;
  const incomplete = (s: Row) => items.some((i) => (cell(s["id"], i["id"])?.["status"] ?? "missing") === "missing");
  const shown = students.filter((s) => (!search || String(s["name"]).includes(search.trim())) && (filter === "all" || (s["active"] && (filter === "incomplete" ? incomplete(s) : !incomplete(s)))));
  return (
    <SSubPage title={g["course_label"]} subtitle={tr("w11.257", { p0: period["name"], p1: plan["name"], p2: plan["version"] })} onBack={onBack} refreshing={q.loading} onRefresh={q.reload}>
      <View style={st2.head}><SBadge label={GB_STATUS[g["status"]] ?? g["status"]} tone={g["status"] === "returned" ? "danger" : g["status"] === "approved" || g["status"] === "published" ? "mint" : "muted"} /></View>
      <SCard>
        <AppText color={th.s.text2} style={st2.line}>{tr("w11.258", { p0: ltr(period["entry_start"]), p1: ltr(period["entry_end"]), p2: ltr(plan["total"]) })}</AppText>
        <AppText color={th.s.ink} style={st2.line}>{tr("w11.259", { p0: ltr(`${cellsTotal ? Math.round((1000 * filled) / cellsTotal) / 10 : 0}%`), p1: ltr(filled), p2: ltr(cellsTotal) })}</AppText>
        <AppText color={th.s.ink} style={st2.line}>{tr("w11.260", { p0: fmtDateTime(g["last_saved_at"]), p1: g["last_saved_by_name"] ? ` — ${g["last_saved_by_name"]}` : "" })}</AppText>
        <AppText color={th.s.ink} style={st2.line}>{tr("w11.261", { p0: ltr(g["revision"]), p1: g["reviewed_revision"] != null ? tr("w11.262", { p0: ltr(g["reviewed_revision"]) }) : "", p2: g["approved_revision"] != null ? tr("w11.263", { p0: ltr(g["approved_revision"]) }) : "" })}</AppText>
        <AppText color={th.s.ink} style={st2.line}>{tr("w11.264", { p0: ltr(active.length), p1: students.length > active.length ? tr("w11.265", { p0: ltr(students.length - active.length) }) : "" })}</AppText>
      </SCard>
      {g["dept_missing"] ? <Notice tone="warning">{tr("w11.266")}</Notice> : null}
      {g["return_reason"] ? <Notice tone="error">{tr("w11.267", { p0: g["return_reason"], p1: g["reopen_until"] ? tr("w11.268", { p0: fmtDateTime(g["reopen_until"]) }) : "" })}</Notice> : null}
      {exceptions.length ? <Notice tone="info">{tr("w11.269", { p0: exceptions.map((x) => tr("w11.270", { p0: x["student_name"] ?? tr("w11.271"), p1: fmtDateTime(x["expires_at"]), p2: x["reason"] })).join(" • ") })}</Notice> : null}
      {drift.length ? <Notice tone="warning">{tr("w11.272", { length: drift.length, p1: drift.slice(0, 3).map((d) => `${d["student_name"]}/${d["item_name"]}: ${d["stored"]} ← ${d["current"] ?? tr("w11.273")}`).join(getLang() === "ar" ? "، " : ", ") })}</Notice> : null}
      <SSearch value={search} onChange={setSearch} placeholder={tr("w11.274")} label={tr("w11.275")} />
      <SChips label={tr("w11.276")} items={[{ key: "all", label: tr("w11.277", { length: students.length }) }, { key: "incomplete", label: tr("w11.278") }, { key: "complete", label: tr("w11.279") }]} value={filter} onChange={setFilter} />
      {!students.length ? <DataState empty emptyTitle={tr("w11.280")} /> : !shown.length ? <DataState empty emptyTitle={tr("w11.281")} /> : shown.map((s) => (
        <SCard key={s["id"]}>
          <View style={st2.head}>
            <AppText weight="extrabold" color={th.s.ink} style={st2.title}>{`${s["name"]}${s["active"] ? "" : tr("w11.282")}`}</AppText>
            <AppText weight="bold" color={th.s.ink} style={st2.line}>{s["total"] != null ? `${ltr(s["total"])} / ${ltr(plan["total"])}` : tr("w11.283")}</AppText>
          </View>
          {items.map((i) => (
            <View key={i["id"]} style={st2.item}>
              <AppText color={th.s.text2} style={[st2.line, { flex: 1 }]}>{tr("w11.284", { p0: i["name"], p1: ltr(i["max_score"]), p2: ltr(i["weight"]) })}</AppText>
              <AppText weight="bold" color={th.s.ink} style={st2.line}>{show(cell(s["id"], i["id"]))}</AppText>
            </View>
          ))}
          {s["note"] ? <AppText color={th.x.subtitle} style={[st2.line, { marginTop: 4 }]}>{tr("w11.285", { p0: s["note"] })}</AppText> : null}
        </SCard>
      ))}
      <SSection title={tr("w11.286")} />
      {!events.length ? <DataState empty emptyTitle={tr("w11.287")} /> : events.map((e, i) => (
        <SCard key={i}>
          <AppText weight="bold" color={th.s.ink} style={st2.line}>{EVENT_LABEL[e["action"]] ?? e["action"]}</AppText>
          <AppText color={th.s.text2} style={st2.line}>{`${e["by"] ?? "—"} • ${fmtDateTime(e["at"])}${e["details"]?.["revision"] != null ? tr("w11.288", { p0: ltr(e["details"]["revision"]) }) : ""}${e["details"]?.["errors"] ? tr("w11.289", { p0: ltr(e["details"]["errors"]) }) : ""}${e["details"]?.["reason"] ? ` — ${e["details"]["reason"]}` : ""}`}</AppText>
        </SCard>
      ))}
      {pub.data?.length ? <AppText color={th.x.subtitle} style={st2.line}>{tr("w11.290", { p0: ltr(pub.data.length), p1: ltr(Math.max(0, ...pub.data.map((r) => r["version"] as number))) })}</AppText> : null}
    </SSubPage>
  );
}

const mk_st2 = (th: Theme) => StyleSheet.create({
  head: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 8 },
  title: { fontSize: 14.5, lineHeight: 22, flex: 1 },
  line: { fontSize: 12.5, lineHeight: 19 },
  item: { flexDirection: "row", justifyContent: "space-between", gap: 8, paddingVertical: 6, borderTopWidth: 1, borderTopColor: th.s.hairline },
});
