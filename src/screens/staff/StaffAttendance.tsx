import React from "react";
import { StyleSheet, View } from "react-native";
import { ClipboardCheck, ScanLine } from "../../lib/icons";
import { SSection, SSubPage } from "../../components/student/SKit";
import { AppText, Notice } from "../../components/ui";
import { clock as hm, StaffBtn as Button, StaffActions, StaffList, StaffRow, useRunner, useStaffAsk } from "../../components/staff/StaffKit";
import { escalateAbsence, decideCorrection, fetchBoard, fetchCorrections, fetchPendingAbsences, resolveAbsence } from "../../api/staff";
import { useAuth } from "../../hooks/useAuth";
import { useStaffCan } from "../../hooks/useStaffCan";
import { useLoad } from "../../hooks/useLoad";
import { riyadhToday, schoolDate } from "../../lib/studentData";
import { T } from "../../theme/teacher";

const DAY: Record<string, string> = { present: "حاضر", late: "متأخر", absent: "غائب", excused: "بعذر", pending_review: "قيد المراجعة", early_out: "خروج مبكر" };

/** المواظبة (للكادر الإداري): لوحة اليوم (attendance.view/record)، مراجعة الغياب والتصحيح (attendance.approve فقط؛ غير ذلك للعرض). */
export const StaffAttendance: React.FC<{ onBack: () => void }> = ({ onBack }) => {
  const { active } = useAuth();
  const cap = useStaffCan();
  const canApprove = cap.approveAttendance;
  const school = active?.schoolId ?? "";
  const date = riyadhToday();
  const board = useLoad(() => fetchBoard(school, date), [school, date]);
  const rows = useLoad(() => fetchPendingAbsences(school, date).then((r) => r ?? []), [school, date]);
  const corr = useLoad(() => (canApprove ? fetchCorrections(school) : Promise.resolve([])), [school, canApprove]);
  const ask = useStaffAsk();
  const { busy, run, node } = useRunner();
  const refresh = () => { board.reload(); rows.reload(); corr.reload(); };
  const b = board.data;
  const tiles: [string, number | undefined][] = b ? [["المتوقع", b.expected], ["لم يُسجل", b.not_yet], ["حاضر", b.present], ["متأخر", b.late], ["غياب للمراجعة", b.pending_review], ["غائب", b.absent], ["بعذر", b.excused], ["داخل المدرسة", b.inside], ["خروج مبكر", b.early_out], ["طلبات مفتوحة", b.open_requests]] : [];
  return (
    <SSubPage title="المواظبة" subtitle={schoolDate(date)} onBack={onBack} refreshing={board.loading || rows.loading} onRefresh={refresh}>
      {node}
      {board.error ? <Notice tone="error">تعذّر تحميل لوحة اليوم</Notice> : null}
      {!board.loading && !b && !board.error ? <Notice tone="info">لا تملك صلاحية عرض لوحة الحضور</Notice> : null}
      {tiles.length ? (
        <View style={st.grid}>
          {tiles.map(([l, v]) => (
            <View key={l} style={st.tile}><AppText weight="extrabold" color={T.ink} style={{ fontSize: 20, lineHeight: 28 }}>{String(v ?? 0)}</AppText><AppText color={T.text2} style={{ fontSize: 11.5, lineHeight: 16, textAlign: "center" }}>{l}</AppText></View>
          ))}
        </View>
      ) : null}
      <SSection title="غياب يحتاج مراجعة" />
      <StaffList loading={rows.loading} error={rows.error} rows={rows.data} emptyTitle="لا يوجد غياب بانتظار المراجعة" onRetry={rows.reload} render={(d) => (
        <StaffRow key={d.id} icon={ScanLine} tone="amber" title={d.student_name} lines={[d.section, d.escalated_at ? d.escalation_note : null]} chips={d.escalated_at ? [{ label: "مُصعّد للوكيل", tone: "amber" }] : undefined}>
          {canApprove ? (
            <StaffActions>
              <Button title="اعتماد غياب" disabled={busy} onPress={async () => { if (await ask.confirm("اعتماد الغياب", "سيُشعر ولي الأمر.", "اعتماد")) await run(() => resolveAbsence(d.id, "absent", null), "اعتُمد الغياب", refresh); }} />
              <Button title="بعذر" variant="secondary" disabled={busy} onPress={async () => { const t = await ask.askText({ title: "تسجيل عذر", label: "سبب العذر" }); if (t) await run(() => resolveAbsence(d.id, "excused", t), "سُجّل العذر", refresh); }} />
              {!d.escalated_at ? <Button title="تصعيد" variant="secondary" disabled={busy} onPress={async () => { const t = await ask.askText({ title: "تصعيد للوكيل", label: "سبب التصعيد" }); if (t) await run(() => escalateAbsence(d.id, t), "صُعّد للوكيل", refresh); }} /> : null}
            </StaffActions>
          ) : null}
        </StaffRow>
      )} />
      {canApprove ? (
        <>
          <SSection title="طلبات التصحيح" />
          <StaffList loading={corr.loading} error={corr.error} rows={corr.data} emptyTitle="لا توجد طلبات تصحيح معلقة" onRetry={corr.reload} render={(c) => (
            <StaffRow key={c.id} icon={ClipboardCheck} tone="blue" title={c.student} lines={[`\u2066${c.date}\u2069: ${DAY[c.old_status] ?? c.old_status} ← ${DAY[c.new_status] ?? c.new_status}${c.new_status === "late" && c.new_late ? ` (${c.new_late} د)` : ""}`, `السبب: ${c.reason}`]}>
              <StaffActions>
                <Button title="اعتماد" disabled={busy} onPress={() => run(() => decideCorrection(c.id, true, null), "اعتُمد التصحيح", refresh)} />
                <Button title="رفض" variant="secondary" disabled={busy} onPress={async () => { const t = await ask.askText({ title: "رفض التصحيح", label: "سبب الرفض" }); if (t) await run(() => decideCorrection(c.id, false, t), "رُفض الطلب", refresh); }} />
              </StaffActions>
            </StaffRow>
          )} />
        </>
      ) : !board.loading ? <Notice tone="info">عرض فقط: الاعتماد لمن يملك صلاحية «اعتماد الحضور».</Notice> : null}
      {ask.node}
    </SSubPage>
  );
};
const st = StyleSheet.create({
  grid: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  tile: { width: "31%", flexGrow: 1, backgroundColor: "#FFFFFF", borderRadius: 16, paddingVertical: 10, alignItems: "center", gap: 2, borderWidth: 1, borderColor: "#D6ECE3" },
});
