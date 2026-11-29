/**
 * أرشيف الدرجات الفصلية (قراءة فقط للجميع). مصدر الويب: smart-school-management src/routes/_authenticated/app/grades.tsx + components/grades/{common,gradebook,setup,sheet}.tsx.
 * في الويب: admin=false وكل gb_* كتابة ملغاة من الخادم؛ الدرجات تُسجَّل الآن في الواجبات والاختبارات. التبويبات: سجلات الدرجات، خطط التقييم، فترات الرصد، طلبات التصحيح (عرض).
 * لا مفاتيح إضافية؛ القسم يظهر في الويب لمن تمنحه قائمة الدور ولا يوجد له مفتاح في staffNav بعد (يضيفه المُدمِج).
 * خارج النطاق: تبويب «متابعة الفروع» لمالك المؤسسة فقط.
 */
import React, { useEffect, useState } from "react";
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

export const GB_STATUS: Record<string, string> = { not_started: "لم يُفتح", draft: "مسودة", submitted: "بانتظار المراجعة", returned: "معاد للمعلم", reviewed: "بانتظار الاعتماد", approved: "معتمد (مقفل)", published: "منشور" };
const GB_TONE: Record<string, StaffTone> = { not_started: "muted", draft: "muted", submitted: "amber", returned: "danger", reviewed: "blue", approved: "mint", published: "mint" };
export const PLAN_STATUS: Record<string, string> = { draft: "مسودة", approved: "معتمدة", retired: "موقوفة" };
export const PERIOD_STATUS: Record<string, string> = { open: "مفتوحة", closed: "مغلقة", locked: "مقفلة" };
export const CORR_STATUS: Record<string, string> = { pending: "معلّق", approved: "معتمد", rejected: "مرفوض" };
export const EVENT_LABEL: Record<string, string> = {
  opened: "فُتح السجل", entries_saved: "حُفظت درجات", homework_linked: "رُبطت درجات واجبات", submitted: "أُرسل للمراجعة", reviewed: "قُبلت المراجعة", returned: "أُعيد للمعلم", approved: "اعتُمد وقُفل", published: "نُشر للطلاب والأسر",
  reopened: "أُعيد الفتح", correction_requested: "طُلب تصحيح", correction_applied: "طُبق تصحيح", correction_rejected: "رُفض تصحيح", exception_granted: "مُنح استثناء موعد", exception_revoked: "أُلغي استثناء موعد", note_saved: "حُفظت ملاحظة للأسرة",
};
type Tab = "books" | "plans" | "periods" | "corrections";
const TABS: { key: Tab; label: string }[] = [{ key: "books", label: "سجلات الدرجات" }, { key: "plans", label: "خطط التقييم" }, { key: "periods", label: "فترات الرصد" }, { key: "corrections", label: "طلبات التصحيح" }];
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
    <SSubPage title="أرشيف الدرجات الفصلية" subtitle="أرشيف إداري للقراءة فقط" onBack={onBack} refreshing={periods.loading} onRefresh={periods.reload}>
      <Notice tone="info">أرشيف إداري للقراءة فقط. الدرجات الآن تُسجَّل في «الواجبات والاختبارات»: يصحح المعلم ويحفظ فتظهر مباشرة للطالب وولي أمره. لا تُحذف بيانات هذا الأرشيف ولا تُنشر منه درجات قديمة.</Notice>
      <SChips label="أقسام الأرشيف" items={TABS} value={tab} onChange={setTab} />
      {(tab === "books" || tab === "corrections") && periods.data?.length ? <SChips label="فترة الرصد" items={periods.data.map((p) => ({ key: p["id"], label: p["name"] }))} value={pid} onChange={setPid} /> : null}
      {tab === "books" ? <Books school={school} period={period} onOpen={setGb} /> : null}
      {tab === "plans" ? <Plans school={school} /> : null}
      {tab === "periods" ? <Periods data={periods} /> : null}
      {tab === "corrections" ? <Corrections school={school} period={period} /> : null}
    </SSubPage>
  );
};

function Books({ school, period, onOpen }: { school: string; period: Row | undefined; onOpen: (id: string) => void }) {
  const q = useLoad(() => (period ? fetchGbOverview(school, period["id"]) : Promise.resolve([] as Row[])), [school, period?.["id"]]);
  const [st, setSt] = useState(""); const [search, setSearch] = useState("");
  if (!period) return <DataState empty emptyTitle="لا توجد فترة رصد" emptyHint="تُنشئها الإدارة من تبويب فترات الرصد." />;
  const rows = (q.data ?? []).filter((r) => (!st || r["status"] === st) && (!search || `${r["course_label"]} ${r["teacher_name"] ?? ""}`.includes(search)));
  return (
    <View style={{ gap: 10 }}>
      <SSection title={`سجلات الدرجات — ${period["name"]}`} />
      <AppText color="#6B7F79" style={st2.line}>المتوسط يُحسب من النتائج المكتملة فقط، ولا تُعدّ الخانات غير المرصودة أصفارًا؛ يظهر بجانبه عدد الطلاب الداخلين فيه.</AppText>
      <SSearch value={search} onChange={setSearch} placeholder="ابحث بالمقرر أو الشعبة أو المعلم" label="بحث السجلات" />
      <SChips label="الحالة" items={[{ key: "", label: "كل الحالات" }, ...Object.entries(GB_STATUS).map(([k, v]) => ({ key: k, label: v }))]} value={st} onChange={setSt} />
      <StaffList loading={q.loading} error={q.error} rows={rows} emptyTitle="لا توجد مقررات ضمن صلاحيتك" onRetry={q.reload} render={(r) => (
        <StaffRow key={r["course_id"]} icon={Archive} tone={GB_TONE[r["status"]] ?? "muted"} title={r["course_label"]} chips={[{ label: GB_STATUS[r["status"]] ?? r["status"], tone: GB_TONE[r["status"]] }]}
          lines={[`المعلم: ${r["teacher_name"] ?? "—"}`, `الطلاب: ${ltr(r["students"] ?? 0)} · الخانات المرصودة: ${ltr(r["filled"] ?? 0)} · غير المرصودة: ${ltr(r["missing"] ?? 0)}`,
            `اكتمال الرصد: ${r["cells"] ? ltr(`${Math.round((1000 * r["filled"]) / r["cells"]) / 10}%`) : "—"} · نتائج مكتملة: ${ltr(r["computed"] ?? 0)} · المتوسط: ${ltr(r["average"] ?? "—")}`,
            `تصحيحات معلقة: ${ltr(r["pending_corrections"] ?? 0)}`, r["dept_missing"] ? "لا رئيس قسم مخوّل — تراجع الإدارة" : null, Number(r["drift"]) > 0 ? `تغيّر مصدر واجبات في ${ltr(r["drift"])} خانة` : null]}>
          {r["gradebook_id"] ? <StaffActions><StaffBtn title="فتح" variant="secondary" onPress={() => onOpen(r["gradebook_id"])} /></StaffActions> : null}
        </StaffRow>
      )} />
    </View>
  );
}

function Plans({ school }: { school: string }) {
  const q = useLoad(() => fetchPlans(school), [school]);
  return (
    <View style={{ gap: 10 }}>
      <SSection title="خطط التقييم" />
      <AppText color="#6B7F79" style={st2.line}>الدرجة القصوى هي ما يُرصد للبند (مثلًا من 50)، والوزن هو نصيبه من مجموع الخطة (مثلًا 30). المساهمة = الدرجة ÷ القصوى × الوزن، ويُطبق الوزن مرة واحدة. الخطة المعتمدة لا تُعدَّل؛ يُنشأ لها إصدار جديد، والسجلات القائمة تبقى على إصدارها.</AppText>
      <StaffList loading={q.loading} error={q.error} rows={q.data} emptyTitle="لا توجد خطط تقييم" onRetry={q.reload} render={(p) => {
        const items = [...(p["grade_plan_items"] ?? [])].sort((a: Row, b: Row) => a["sort_order"] - b["sort_order"]);
        const sw = items.reduce((s: number, i: Row) => s + Number(i["weight"]), 0);
        return (
          <SCard key={p["id"]}>
            <View style={st2.head}>
              <AppText weight="extrabold" color={T.ink} style={st2.title}>{`${p["name"]} · إصدار ${ltr(p["version"])}`}</AppText>
              <SBadge label={PLAN_STATUS[p["status"]] ?? p["status"]} tone="muted" />
            </View>
            <AppText color={T.text2} style={st2.line}>{`${formatAcademicYear(p["academic_years"]?.["name"])}${p["terms"] ? ` • ${p["terms"]["name"]}` : ""} • ${p["scope"] === "subject" ? `مقرر: ${p["subjects"]?.["name"]}` : p["scope"] === "grade" ? `صف: ${p["grades"]?.["name"]}` : "كل المدرسة"} • يسري من ${ltr(p["effective_from"])}`}</AppText>
            <View style={{ marginTop: 6 }}>
              {items.map((i: Row) => (
                <View key={i["id"]} style={st2.item}>
                  <AppText color={T.ink} style={[st2.line, { flex: 1 }]}>{i["name"]}</AppText>
                  <AppText color={T.text2} style={st2.line}>{`القصوى ${ltr(i["max_score"])} · الوزن ${ltr(i["weight"])} · ${i["source"] === "homework" ? "من الواجبات" : "يدوي"}`}</AppText>
                </View>
              ))}
            </View>
            <AppText color={sw === Number(p["total"]) ? "#6B7F79" : "#B3261E"} style={[st2.line, { marginTop: 6 }]}>{`مجموع الأوزان ${ltr(sw)} من ${ltr(p["total"])} • تقريب ${ltr(p["decimals"])} منزلة • الغائب: ${p["absent_policy"] === "zero" ? "يُحتسب صفرًا معلنًا" : "النتيجة غير مكتملة"} • الإعفاء: ${p["exempt_policy"] === "redistribute" ? "إعادة توزيع الأوزان المعلنة" : "غير مسموح"}`}</AppText>
          </SCard>
        );
      }} />
    </View>
  );
}

function Periods({ data }: { data: ReturnType<typeof useLoad<Row[]>> }) {
  return (
    <View style={{ gap: 10 }}>
      <SSection title="فترات الرصد" />
      <AppText color="#6B7F79" style={st2.line}>الرصد متاح للمعلم فقط والفترة مفتوحة وتاريخ اليوم (بتوقيت الرياض) بين بداية الرصد ونهايته، أو خلال إعادة فتح محددة لسجل بعينه.</AppText>
      <StaffList loading={data.loading} error={data.error} rows={data.data} emptyTitle="لا توجد فترات رصد" onRetry={data.reload} render={(p) => (
        <StaffRow key={p["id"]} icon={ClipboardList} tone="blue" title={p["name"]} chips={[{ label: PERIOD_STATUS[p["status"]] ?? p["status"], tone: p["status"] === "open" ? "mint" : "muted" }]}
          lines={[`الرصد: ${ltr(p["entry_start"])} ← ${ltr(p["entry_end"])}`, `الإرسال: ${ltr(p["submit_by"])} · المراجعة: ${ltr(p["review_by"])}`, `الاعتماد: ${ltr(p["approve_by"])} · النشر: ${ltr(p["publish_by"])}`, p["status_reason"]]} />
      )} />
    </View>
  );
}

function Corrections({ school, period }: { school: string; period: Row | undefined }) {
  const q = useLoad(() => (period ? fetchGbCorrections(school, period["id"]) : Promise.resolve([] as Row[])), [school, period?.["id"]]);
  if (!period) return <DataState empty emptyTitle="لا توجد فترة رصد" />;
  const v = (s: string, n: unknown) => (s === "score" ? ltr(String(n)) : ENTRY_STATUS[s] ?? s);
  return (
    <View style={{ gap: 10 }}>
      <SSection title="طلبات تصحيح النتائج" />
      <AppText color="#6B7F79" style={st2.line}>لا يعدّل المعلم نتيجة مقفلة مباشرة. القرار لمدير المدرسة، ويُحفظ القديم والجديد والفاعل والسبب.</AppText>
      <StaffList loading={q.loading} error={q.error} rows={q.data} emptyTitle="لا توجد طلبات تصحيح" onRetry={q.reload} render={(r) => (
        <StaffRow key={r["id"]} icon={ClipboardList} tone={r["status"] === "pending" ? "amber" : r["status"] === "approved" ? "mint" : "danger"} title={r["student_name"]} chips={[{ label: CORR_STATUS[r["status"]] ?? r["status"] }]}
          lines={[`${r["course_label"]} — ${r["item_name"]}`, `${v(r["old_status"], r["old_score"])} ← ${v(r["new_status"], r["new_score"])}`, `السبب: ${r["reason"]}`, r["evidence"], r["decision_note"]]} />
      )} />
    </View>
  );
}

function Gradebook({ id, onBack }: { id: string; onBack: () => void }) {
  const q = useLoad(() => fetchGbSheet(id), [id]);
  const pub = useLoad(() => (q.data?.["gradebook"]?.["status"] === "published" ? fetchGbPublished(id) : Promise.resolve([] as Row[])), [id, q.data?.["gradebook"]?.["status"]]);
  const [search, setSearch] = useState(""); const [filter, setFilter] = useState("all");
  if (q.loading && !q.data) return <SSubPage title="سجل الدرجات" onBack={onBack}><DataState loading /></SSubPage>;
  if (q.error || !q.data) return <SSubPage title="سجل الدرجات" onBack={onBack}><DataState error onRetry={q.reload} /></SSubPage>;
  const { gradebook: g, plan, items, students, events, period, exceptions, drift } = q.data as { gradebook: Row; plan: Row; items: Row[]; students: Row[]; events: Row[]; period: Row; exceptions: Row[]; drift: Row[]; entries: Row[] };
  const entries = (q.data["entries"] ?? []) as Row[];
  const cell = (sid: string, iid: string) => entries.find((e) => e["student_id"] === sid && e["item_id"] === iid);
  const active = students.filter((s) => s["active"]);
  const filled = active.reduce((n, s) => n + items.filter((i) => (cell(s["id"], i["id"])?.["status"] ?? "missing") !== "missing").length, 0);
  const cellsTotal = active.length * items.length;
  const incomplete = (s: Row) => items.some((i) => (cell(s["id"], i["id"])?.["status"] ?? "missing") === "missing");
  const shown = students.filter((s) => (!search || String(s["name"]).includes(search.trim())) && (filter === "all" || (s["active"] && (filter === "incomplete" ? incomplete(s) : !incomplete(s)))));
  return (
    <SSubPage title={g["course_label"]} subtitle={`${period["name"]} • الخطة: ${plan["name"]} إصدار ${plan["version"]}`} onBack={onBack} refreshing={q.loading} onRefresh={q.reload}>
      <View style={st2.head}><SBadge label={GB_STATUS[g["status"]] ?? g["status"]} tone={g["status"] === "returned" ? "danger" : g["status"] === "approved" || g["status"] === "published" ? "mint" : "muted"} /></View>
      <SCard>
        <AppText color={T.text2} style={st2.line}>{`الفترة: ${ltr(period["entry_start"])} ← ${ltr(period["entry_end"])} • المجموع ${ltr(plan["total"])}`}</AppText>
        <AppText color={T.ink} style={st2.line}>{`اكتمال الرصد: ${ltr(`${cellsTotal ? Math.round((1000 * filled) / cellsTotal) / 10 : 0}%`)} (${ltr(filled)} من ${ltr(cellsTotal)} خانة للطلاب الحاليين؛ «لم تُرصد» لا تُحتسب)`}</AppText>
        <AppText color={T.ink} style={st2.line}>{`آخر حفظ: ${fmtDateTime(g["last_saved_at"])}${g["last_saved_by_name"] ? ` — ${g["last_saved_by_name"]}` : ""}`}</AppText>
        <AppText color={T.ink} style={st2.line}>{`نسخة السجل: ${ltr(g["revision"])}${g["reviewed_revision"] != null ? ` • روجعت النسخة ${ltr(g["reviewed_revision"])}` : ""}${g["approved_revision"] != null ? ` • اعتُمدت ${ltr(g["approved_revision"])}` : ""}`}</AppText>
        <AppText color={T.ink} style={st2.line}>{`الطلاب: ${ltr(active.length)} حالي${students.length > active.length ? ` • ${ltr(students.length - active.length)} منقول (محفوظ تاريخيًا)` : ""}`}</AppText>
      </SCard>
      {g["dept_missing"] ? <Notice tone="warning">لا يوجد رئيس قسم مخوّل لهذا المقرر؛ تتولى إدارة المدرسة المراجعة بدلًا منه، ولا تُتجاوز المراجعة.</Notice> : null}
      {g["return_reason"] ? <Notice tone="error">{`سبب الإعادة: ${g["return_reason"]}${g["reopen_until"] ? ` • مفتوح حتى ${fmtDateTime(g["reopen_until"])}` : ""}`}</Notice> : null}
      {exceptions.length ? <Notice tone="info">{`استثناء موعد ساري: ${exceptions.map((x) => `${x["student_name"] ?? "المقرر كاملًا"} حتى ${fmtDateTime(x["expires_at"])} (${x["reason"]})`).join(" • ")}`}</Notice> : null}
      {drift.length ? <Notice tone="warning">{`تغيّرت درجات واجبات مصدر بعد ربطها في ${drift.length} خانة (${drift.slice(0, 3).map((d) => `${d["student_name"]}/${d["item_name"]}: ${d["stored"]} ← ${d["current"] ?? "لا قيمة"}`).join("، ")}). لا تُعدَّل القيم تلقائيًا.`}</Notice> : null}
      <SSearch value={search} onChange={setSearch} placeholder="ابحث باسم الطالب" label="بحث الطلاب" />
      <SChips label="تصفية الطلاب" items={[{ key: "all", label: `كل الطلاب (${students.length})` }, { key: "incomplete", label: "ناقص الرصد" }, { key: "complete", label: "مكتمل الرصد" }]} value={filter} onChange={setFilter} />
      {!students.length ? <DataState empty emptyTitle="لا يوجد طلاب في هذا المقرر" /> : !shown.length ? <DataState empty emptyTitle="لا يوجد طلاب مطابقون" /> : shown.map((s) => (
        <SCard key={s["id"]}>
          <View style={st2.head}>
            <AppText weight="extrabold" color={T.ink} style={st2.title}>{`${s["name"]}${s["active"] ? "" : " (منقول)"}`}</AppText>
            <AppText weight="bold" color={T.ink} style={st2.line}>{s["total"] != null ? `${ltr(s["total"])} / ${ltr(plan["total"])}` : "غير مكتمل"}</AppText>
          </View>
          {items.map((i) => (
            <View key={i["id"]} style={st2.item}>
              <AppText color={T.text2} style={[st2.line, { flex: 1 }]}>{`${i["name"]} — من ${ltr(i["max_score"])} • وزن ${ltr(i["weight"])}`}</AppText>
              <AppText weight="bold" color={T.ink} style={st2.line}>{show(cell(s["id"], i["id"]))}</AppText>
            </View>
          ))}
          {s["note"] ? <AppText color="#6B7F79" style={[st2.line, { marginTop: 4 }]}>{`ملاحظة للأسرة: ${s["note"]}`}</AppText> : null}
        </SCard>
      ))}
      <SSection title="سجل العمليات" />
      {!events.length ? <DataState empty emptyTitle="لا توجد عمليات" /> : events.map((e, i) => (
        <SCard key={i}>
          <AppText weight="bold" color={T.ink} style={st2.line}>{EVENT_LABEL[e["action"]] ?? e["action"]}</AppText>
          <AppText color={T.text2} style={st2.line}>{`${e["by"] ?? "—"} • ${fmtDateTime(e["at"])}${e["details"]?.["revision"] != null ? ` • نسخة ${ltr(e["details"]["revision"])}` : ""}${e["details"]?.["errors"] ? ` • ${ltr(e["details"]["errors"])} خانة مرفوضة` : ""}${e["details"]?.["reason"] ? ` — ${e["details"]["reason"]}` : ""}`}</AppText>
        </SCard>
      ))}
      {pub.data?.length ? <AppText color="#6B7F79" style={st2.line}>{`نتائج منشورة حالية: ${ltr(pub.data.length)} طالب (إصدار ${ltr(Math.max(0, ...pub.data.map((r) => r["version"] as number)))})`}</AppText> : null}
    </SSubPage>
  );
}

const st2 = StyleSheet.create({
  head: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 8 },
  title: { fontSize: 14.5, lineHeight: 22, flex: 1 },
  line: { fontSize: 12.5, lineHeight: 19 },
  item: { flexDirection: "row", justifyContent: "space-between", gap: 8, paddingVertical: 6, borderTopWidth: 1, borderTopColor: "#EDF3F0" },
});
