/** لوحة اليوم. مصدر الويب: components/attendance/staff.tsx (TodayTab + TickStatus). الصلاحيات: attendance.approve (تحديث قائمة الغياب، اعتماد/عذر/تصعيد، قرارات التصحيح)؛ غير ذلك عرض فقط. */
import React, { useState } from "react";
import { StyleSheet, View } from "react-native";
import { ClipboardCheck, ScanLine } from "../../../lib/icons";
import { SSection } from "../../../components/student/SKit";
import { AppText, Notice } from "../../../components/ui";
import { DateField } from "../../../components/DateField";
import { StaffActions, StaffBtn, StaffList, StaffRow, useRunner, useStaffAsk } from "../../../components/staff/StaffKit";
import { decideCorrection, escalateAbsence, fetchCorrections, fetchPendingAbsences, resolveAbsence } from "../../../api/staff";
import { buildAbsenceReview, DAY_STATUS, fetchBoardFull, fetchTick } from "../../../api/staff-attendance";
import { useLoad } from "../../../hooks/useLoad";
import { riyadhToday } from "../../../lib/studentData";
import { T } from "../../../theme/teacher";
import { Hint, hm, ltr, ymd } from "./common";

const fmtTick = (v?: string | null) => (v ? `${ymd(new Date(new Date(v).getTime() + 3 * 3600e3).toISOString())} ${hm(v)}` : "—");

const TickStatus: React.FC<{ school: string }> = ({ school }) => {
  const q = useLoad(() => fetchTick(school).catch(() => null), [school]);
  const d = q.data; if (!d) return null;
  const today = d["today"] as Record<string, any> | null; // eslint-disable-line @typescript-eslint/no-explicit-any
  const cutoff = d["cutoff"] ? String(d["cutoff"]).slice(0, 5) : null;
  const bad = d["overdue"] || today?.["status"] === "failed";
  const text = !d["school_day"] ? "اليوم ليس يوم دراسة"
    : today?.["status"] === "ok" ? `تم اليوم الساعة ${fmtTick(today["ran_at"])} — أضيف ${today["added"]} للمراجعة`
    : today?.["status"] === "failed" ? `فشل آخر تشغيل (${fmtTick(today["ran_at"])}) — ${Number(today["attempts"]) >= 12 ? "توقفت المحاولات التلقائية بعد 12 محاولة — استخدم «تحديث قائمة الغياب»" : `ستُعاد المحاولة تلقائيًا خلال 10 دقائق (محاولة ${today["attempts"]} من 12)`}`
    : `مجدول بعد الساعة ${ltr(cutoff ?? "—")}`;
  return (
    <Notice tone={bad ? "error" : "info"}>
      {`الحصر التلقائي للغياب: ${text}${d["overdue"] ? " — متأخر عن موعده بأكثر من 30 دقيقة، استخدم «تحديث قائمة الغياب» وأبلغ الدعم" : ""} · آخر حصر ناجح: ${fmtTick(d["last_ok_at"])}`}
    </Notice>
  );
};

export const TodayTab: React.FC<{ school: string; canApprove: boolean }> = ({ school, canApprove }) => {
  const [date, setDate] = useState(riyadhToday());
  const board = useLoad(() => fetchBoardFull(school, date), [school, date]);
  const rows = useLoad(() => fetchPendingAbsences(school, date).then((r) => r ?? []), [school, date]);
  const corr = useLoad(() => (canApprove ? fetchCorrections(school) : Promise.resolve([])), [school, canApprove]);
  const ask = useStaffAsk();
  const { busy, run, setMsg, node } = useRunner();
  const refresh = () => { board.reload(); rows.reload(); corr.reload(); };
  const b = board.data;
  const pol = b?.["policy"] as Record<string, any> | null | undefined; // eslint-disable-line @typescript-eslint/no-explicit-any
  const tiles: [string, unknown][] = [
    ["المتوقع حضورهم", b?.["expected"]], ["لم يُسجل حضوره بعد", b?.["not_yet"]], ["حاضر", b?.["present"]], ["متأخر", b?.["late"]], ["غياب يحتاج مراجعة", b?.["pending_review"]], ["مُصعّد للوكيل", b?.["escalated"]],
    ["غائب بعد المراجعة", b?.["absent"]], ["بعذر", b?.["excused"]], ["دخل المدرسة ولم يحضر الفصل", b?.["in_school_absent"]], ["داخل المدرسة الآن", b?.["inside"]], ["خروج مبكر", b?.["early_out"]], ["طلبات مفتوحة", b?.["open_requests"]],
  ];
  return (
    <View style={{ gap: 14 }}>
      {node}
      <TickStatus school={school} />
      <DateField label="التاريخ" value={date} max={riyadhToday()} onChange={(v) => v && setDate(v)} />
      {pol ? <Hint>{`الدوام ${ltr(String(pol["day_start"]).slice(0, 5))} • السماح ${pol["grace_minutes"]} د • التأخر يُحسب من ${pol["late_from"] === "grace_end" ? "نهاية السماح" : "بداية الدوام"} • المراجعة ${ltr(String(pol["absence_review_at"]).slice(0, 5))}`}</Hint>
        : b && !board.error ? <Notice tone="error">لم تُعتمد سياسة حضور لهذه المدرسة بعد — يحددها المالك أو المدير من «الإعدادات».</Notice> : null}
      {canApprove ? <StaffActions><StaffBtn title="تحديث قائمة الغياب" variant="secondary" disabled={busy} onPress={async () => { let n: number | null = null; if (await run(async () => { n = await buildAbsenceReview(school, date); }, "القائمة محدّثة", refresh)) setMsg({ tone: "success", t: n ? `أُضيف ${n} طالب إلى قائمة المراجعة` : "القائمة محدّثة" }); }} /></StaffActions> : null}
      {board.error ? <Notice tone="error">تعذّر تحميل لوحة اليوم</Notice> : null}
      {!board.loading && !b && !board.error ? <Notice tone="info">لا تملك صلاحية عرض لوحة الحضور</Notice> : null}
      {b ? <View style={st.grid}>{tiles.map(([l, v]) => (
        <View key={l} style={st.tile}><AppText weight="extrabold" color={T.ink} style={{ fontSize: 20, lineHeight: 28 }}>{String(v ?? 0)}</AppText><AppText color={T.text2} style={{ fontSize: 11.5, lineHeight: 16, textAlign: "center" }}>{l}</AppText></View>
      ))}</View> : null}
      <SSection title="غياب يحتاج مراجعة" />
      <Hint>تُعد القائمة تلقائيًا بعد موعد الحصر لمن لم يسجل دخوله من المسكنين في هذا اليوم. لا يُعتمد الغياب قبل المراجعة، ووصول الطالب لاحقًا يحوّله إلى «متأخر» مع حفظ القرار السابق.</Hint>
      <StaffList loading={rows.loading} error={rows.error} rows={rows.data} emptyTitle="لا يوجد غياب بانتظار المراجعة" onRetry={rows.reload} render={(d) => (
        <StaffRow key={d.id} icon={ScanLine} tone="amber" title={d.student_name} lines={[d.section, d.escalated_at ? d.escalation_note : null]} chips={d.escalated_at ? [{ label: "مُصعّد للوكيل", tone: "amber" }] : undefined}>
          {canApprove ? (
            <StaffActions>
              <StaffBtn title="اعتماد غياب" disabled={busy} onPress={async () => { if (await ask.confirm("اعتماد الغياب؟", "سيُشعر ولي الأمر.", "اعتماد")) await run(() => resolveAbsence(d.id, "absent", null), "اعتُمد الغياب", refresh); }} />
              <StaffBtn title="بعذر" variant="secondary" disabled={busy} onPress={async () => { const t = await ask.askText({ title: "سبب العذر", label: "سبب العذر", required: true }); if (t) await run(() => resolveAbsence(d.id, "excused", t), "سُجّل العذر", refresh); }} />
              {!d.escalated_at ? <StaffBtn title="تصعيد" variant="secondary" disabled={busy} onPress={async () => { const t = await ask.askText({ title: "سبب التصعيد للوكيل", label: "سبب التصعيد", required: true }); if (t) await run(() => escalateAbsence(d.id, t), "صُعّد للوكيل", refresh); }} /> : null}
            </StaffActions>
          ) : null}
        </StaffRow>
      )} />
      {canApprove ? (
        <>
          <SSection title="طلبات التصحيح" />
          <Hint>يُحفظ السجل الأصلي والقيمة السابقة دائمًا.</Hint>
          <StaffList loading={corr.loading} error={corr.error} rows={corr.data} emptyTitle="لا توجد طلبات تصحيح معلقة" onRetry={corr.reload} render={(c) => (
            <StaffRow key={c.id} icon={ClipboardCheck} tone="blue" title={c.student} lines={[`${ymd(c.date)}: ${DAY_STATUS[c.old_status] ?? c.old_status} ← ${DAY_STATUS[c.new_status] ?? c.new_status}${c.new_status === "late" ? ` (${c.new_late} د)` : ""}`, `السبب: ${c.reason}`]}>
              <StaffActions>
                <StaffBtn title="اعتماد" disabled={busy} onPress={() => run(() => decideCorrection(c.id, true, null), "اعتُمد التصحيح", refresh)} />
                <StaffBtn title="رفض" variant="secondary" disabled={busy} onPress={async () => { const t = await ask.askText({ title: "سبب الرفض", label: "سبب الرفض", required: true }); if (t) await run(() => decideCorrection(c.id, false, t), "رُفض الطلب", refresh); }} />
              </StaffActions>
            </StaffRow>
          )} />
        </>
      ) : !board.loading ? <Notice tone="info">عرض فقط: الاعتماد لمن يملك صلاحية «اعتماد الحضور».</Notice> : null}
      {ask.node}
    </View>
  );
};
const st = StyleSheet.create({
  grid: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  tile: { width: "31%", flexGrow: 1, backgroundColor: "#FFFFFF", borderRadius: 16, paddingVertical: 10, paddingHorizontal: 4, alignItems: "center", gap: 2, borderWidth: 1, borderColor: "#D6ECE3" },
});
