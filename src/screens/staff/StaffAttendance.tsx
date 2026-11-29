import React, { useState } from "react";
import { StyleSheet, View } from "react-native";
import { SBadge, SCard, SSection, SSubPage } from "../../components/student/SKit";
import { AppText, Button, Notice, TextField } from "../../components/ui";
import { escalateAbsence, decideCorrection, fetchBoard, fetchCorrections, fetchPendingAbsences, resolveAbsence } from "../../api/staff";
import { useAuth } from "../../hooks/useAuth";
import { errorText, useLoad } from "../../hooks/useLoad";
import { riyadhToday, schoolDate } from "../../lib/studentData";
import { T } from "../../theme/teacher";

const DAY: Record<string, string> = { present: "حاضر", late: "متأخر", absent: "غائب", excused: "بعذر", pending_review: "قيد المراجعة", early_out: "خروج مبكر" };
type Ask = { kind: "excuse" | "escalate" | "reject"; id: string } | null;

/** المواظبة (للكادر الإداري): لوحة اليوم، غياب يحتاج مراجعة، طلبات التصحيح. الاعتماد لمن يملك attendance.approve أو دوره الافتراضي؛ الخادم هو الحكم. */
export const StaffAttendance: React.FC<{ onBack: () => void; canApprove: boolean }> = ({ onBack, canApprove }) => {
  const { active } = useAuth();
  const school = active?.schoolId ?? "";
  const date = riyadhToday();
  const board = useLoad(() => fetchBoard(school, date), [school, date]);
  const rows = useLoad(() => fetchPendingAbsences(school, date).then((r) => r ?? []), [school, date]);
  const corr = useLoad(() => (canApprove ? fetchCorrections(school) : Promise.resolve([])), [school, canApprove]);
  const [ask, setAsk] = useState<Ask>(null);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ tone: "success" | "error"; t: string } | null>(null);
  const refresh = () => { board.reload(); rows.reload(); corr.reload(); };
  const run = async (fn: () => Promise<unknown>, ok: string) => {
    setBusy(true); setMsg(null);
    try { await fn(); setMsg({ tone: "success", t: ok }); setAsk(null); setText(""); refresh(); } catch (e) { setMsg({ tone: "error", t: errorText(e) }); } finally { setBusy(false); }
  };
  const b = board.data;
  const tiles: [string, number | undefined][] = b ? [["المتوقع", b.expected], ["لم يُسجل", b.not_yet], ["حاضر", b.present], ["متأخر", b.late], ["غياب للمراجعة", b.pending_review], ["غائب", b.absent], ["بعذر", b.excused], ["داخل المدرسة", b.inside], ["خروج مبكر", b.early_out], ["طلبات مفتوحة", b.open_requests]] : [];
  const form = (id: string, kind: "excuse" | "escalate" | "reject", title: string, onOk: (t: string) => void) => (ask?.id === id && ask.kind === kind ? (
    <View style={{ gap: 8 }}>
      <TextField label={title} value={text} onChangeText={setText} multiline />
      <View style={st.row}>
        <Button title="تأكيد" disabled={!text.trim() || busy} loading={busy} onPress={() => onOk(text.trim())} />
        <Button title="إلغاء" variant="secondary" onPress={() => { setAsk(null); setText(""); }} />
      </View>
    </View>
  ) : null);
  return (
    <SSubPage title="المواظبة" subtitle={schoolDate(date)} onBack={onBack} refreshing={board.loading || rows.loading} onRefresh={refresh}>
      {msg ? <Notice tone={msg.tone}>{msg.t}</Notice> : null}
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
      {rows.error ? <Notice tone="error">تعذّر تحميل قائمة الغياب</Notice> : null}
      {!rows.loading && !rows.error && !(rows.data ?? []).length ? <Notice tone="info">لا يوجد غياب بانتظار المراجعة</Notice> : null}
      {(rows.data ?? []).map((d) => (
        <SCard key={d.id}>
          <View style={{ gap: 8 }}>
            <View style={st.row}><AppText weight="extrabold" color={T.ink} style={[st.flex, { fontSize: 14.5 }]}>{d.student_name}</AppText>{d.escalated_at ? <SBadge label="مُصعّد للوكيل" tone="amber" /> : null}</View>
            <AppText color={T.text2} style={{ fontSize: 12.5 }}>{d.section}</AppText>
            {canApprove ? (
              <>
                <View style={st.row}>
                  <Button title="اعتماد غياب" disabled={busy} onPress={() => run(() => resolveAbsence(d.id, "absent", null), "اعتُمد الغياب وأُشعر ولي الأمر")} />
                  <Button title="بعذر" variant="secondary" onPress={() => { setText(""); setAsk({ kind: "excuse", id: d.id }); }} />
                  {!d.escalated_at ? <Button title="تصعيد" variant="secondary" onPress={() => { setText(""); setAsk({ kind: "escalate", id: d.id }); }} /> : null}
                </View>
                {form(d.id, "excuse", "سبب العذر", (t) => run(() => resolveAbsence(d.id, "excused", t), "سُجّل العذر"))}
                {form(d.id, "escalate", "سبب التصعيد للوكيل", (t) => run(() => escalateAbsence(d.id, t), "صُعّد للوكيل"))}
              </>
            ) : null}
          </View>
        </SCard>
      ))}
      {canApprove ? (
        <>
          <SSection title="طلبات التصحيح" />
          {corr.error ? <Notice tone="error">تعذّر تحميل طلبات التصحيح</Notice> : null}
          {!corr.loading && !corr.error && !(corr.data ?? []).length ? <Notice tone="info">لا توجد طلبات تصحيح معلقة</Notice> : null}
          {(corr.data ?? []).map((c) => (
            <SCard key={c.id}>
              <View style={{ gap: 8 }}>
                <AppText weight="extrabold" color={T.ink} style={{ fontSize: 14.5 }}>{c.student}</AppText>
                <AppText color={T.text2} style={{ fontSize: 12.5, lineHeight: 19 }}>{`${c.date}: ${DAY[c.old_status] ?? c.old_status} ← ${DAY[c.new_status] ?? c.new_status}${c.new_status === "late" && c.new_late ? ` (${c.new_late} د)` : ""}\nالسبب: ${c.reason}`}</AppText>
                <View style={st.row}>
                  <Button title="اعتماد" disabled={busy} onPress={() => run(() => decideCorrection(c.id, true, null), "اعتُمد التصحيح")} />
                  <Button title="رفض" variant="secondary" onPress={() => { setText(""); setAsk({ kind: "reject", id: c.id }); }} />
                </View>
                {form(c.id, "reject", "سبب الرفض", (t) => run(() => decideCorrection(c.id, false, t), "رُفض الطلب"))}
              </View>
            </SCard>
          ))}
        </>
      ) : null}
    </SSubPage>
  );
};
const st = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", gap: 8, flexWrap: "wrap" },
  flex: { flex: 1 },
  grid: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  tile: { width: "31%", flexGrow: 1, backgroundColor: "#FFFFFF", borderRadius: 16, paddingVertical: 10, alignItems: "center", gap: 2, borderWidth: 1, borderColor: "#D6ECE3" },
});
