import { useTheme } from "../../../theme/ThemeProvider";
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
import { Hint, hm, ltr, ymd } from "./common";

import { t as tr } from "../../../i18n";
import { tp } from "../../../i18n/plural";
import { usePal, type Pal } from "../../../theme/wp12Pal";
const fmtTick = (v?: string | null) => (v ? `${ymd(new Date(new Date(v).getTime() + 3 * 3600e3).toISOString())} ${hm(v)}` : "—");

const TickStatus: React.FC<{ school: string }> = ({ school }) => {
  const q = useLoad(() => fetchTick(school).catch(() => null), [school]);
  const d = q.data; if (!d) return null;
  const today = d["today"] as Record<string, any> | null; // eslint-disable-line @typescript-eslint/no-explicit-any
  const cutoff = d["cutoff"] ? String(d["cutoff"]).slice(0, 5) : null;
  const bad = d["overdue"] || today?.["status"] === "failed";
  const text = !d["school_day"] ? tr("wp12.att.172")
    : today?.["status"] === "ok" ? tr("wp12.att.173", { p0: fmtTick(today["ran_at"]), p1: today["added"] })
    : today?.["status"] === "failed" ? tr("wp12.att.174", { p0: fmtTick(today["ran_at"]), p1: Number(today["attempts"]) >= 12 ? tr("wp12.att.175") : tr("wp12.att.176", { p0: today["attempts"] }) })
    : tr("wp12.att.177", { p0: ltr(cutoff ?? "—") });
  return (
    <Notice tone={bad ? "error" : "info"}>
      {tr("wp12.att.178", { text, p1: d["overdue"] ? tr("wp12.att.179") : "", p2: fmtTick(d["last_ok_at"]) })}
    </Notice>
  );
};

export const TodayTab: React.FC<{ school: string; canApprove: boolean }> = ({ school, canApprove }) => { const th = useTheme();
  const { T } = usePal(); const st = use_st();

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
    [tr("wp12.att.180"), b?.["expected"]], [tr("wp12.att.181"), b?.["not_yet"]], [tr("wp12.adm.381"), b?.["present"]], [tr("wp12.adm.65"), b?.["late"]], [tr("wp12.att.182"), b?.["pending_review"]], [tr("wp12.att.114"), b?.["escalated"]],
    [tr("wp12.att.183"), b?.["absent"]], [tr("wp12.att.36"), b?.["excused"]], [tr("wp12.att.94"), b?.["in_school_absent"]], [tr("wp12.att.184"), b?.["inside"]], [tr("wp12.att.38"), b?.["early_out"]], [tr("wp12.att.185"), b?.["open_requests"]],
  ];
  return (
    <View style={{ gap: 14 }}>
      {node}
      <TickStatus school={school} />
      <DateField label={tr("wp12.adm.315")} value={date} max={riyadhToday()} onChange={(v) => v && setDate(v)} />
      {pol ? <Hint>{tr("wp12.att.186", { p0: ltr(String(pol["day_start"]).slice(0, 5)), p1: pol["grace_minutes"], p2: pol["late_from"] === "grace_end" ? tr("wp12.att.158") : tr("wp12.att.145"), p3: ltr(String(pol["absence_review_at"]).slice(0, 5)) })}</Hint>
        : b && !board.error ? <Notice tone="error">{tr("wp12.att.187")}</Notice> : null}
      {canApprove ? <StaffActions><StaffBtn title={tr("wp12.att.188")} variant="secondary" disabled={busy} onPress={async () => { let n: number | null = null; if (await run(async () => { n = await buildAbsenceReview(school, date); }, tr("wp12.att.189"), refresh)) setMsg({ tone: "success", t: n ? tp("wp12.att.190", n, { n }) : tr("wp12.att.189") }); }} /></StaffActions> : null}
      {board.error ? <Notice tone="error">{tr("wp12.att.191")}</Notice> : null}
      {!board.loading && !b && !board.error ? <Notice tone="info">{tr("wp12.att.192")}</Notice> : null}
      {b ? <View style={st.grid}>{tiles.map(([l, v]) => (
        <View key={l} style={st.tile}><AppText weight="extrabold" color={th.s.ink} style={{ fontSize: 20, lineHeight: 28 }}>{String(v ?? 0)}</AppText><AppText color={th.s.text2} style={{ fontSize: 11.5, lineHeight: 16, textAlign: "center" }}>{l}</AppText></View>
      ))}</View> : null}
      <SSection title={tr("wp12.att.182")} />
      <Hint>{tr("wp12.att.193")}</Hint>
      <StaffList loading={rows.loading} error={rows.error} rows={rows.data} emptyTitle={tr("wp12.att.194")} onRetry={rows.reload} render={(d) => (
        <StaffRow key={d.id} icon={ScanLine} tone="amber" title={d.student_name} lines={[d.section, d.escalated_at ? d.escalation_note : null]} chips={d.escalated_at ? [{ label: tr("wp12.att.114"), tone: "amber" }] : undefined}>
          {canApprove ? (
            <StaffActions>
              <StaffBtn title={tr("wp12.att.195")} disabled={busy} onPress={async () => { if (await ask.confirm(tr("wp12.att.196"), tr("wp12.att.197"), tr("wp12.att.51"))) await run(() => resolveAbsence(d.id, "absent", null), tr("wp12.att.198"), refresh); }} />
              <StaffBtn title={tr("wp12.att.36")} variant="secondary" disabled={busy} onPress={async () => { const t = await ask.askText({ title: tr("wp12.att.199"), label: tr("wp12.att.199"), required: true }); if (t) await run(() => resolveAbsence(d.id, "excused", t), tr("wp12.att.200"), refresh); }} />
              {!d.escalated_at ? <StaffBtn title={tr("wp12.att.201")} variant="secondary" disabled={busy} onPress={async () => { const t = await ask.askText({ title: tr("wp12.att.202"), label: tr("wp12.att.203"), required: true }); if (t) await run(() => escalateAbsence(d.id, t), tr("wp12.att.204"), refresh); }} /> : null}
            </StaffActions>
          ) : null}
        </StaffRow>
      )} />
      {canApprove ? (
        <>
          <SSection title={tr("wp12.att.205")} />
          <Hint>{tr("wp12.att.206")}</Hint>
          <StaffList loading={corr.loading} error={corr.error} rows={corr.data} emptyTitle={tr("wp12.att.207")} onRetry={corr.reload} render={(c) => (
            <StaffRow key={c.id} icon={ClipboardCheck} tone="blue" title={c.student} lines={[`${ymd(c.date)}: ${DAY_STATUS[c.old_status] ?? c.old_status} ← ${DAY_STATUS[c.new_status] ?? c.new_status}${c.new_status === "late" ? tr("wp12.att.208", { p0: c.new_late ?? 0 }) : ""}`, tr("wp12.adm.145", { p0: c.reason })]}>
              <StaffActions>
                <StaffBtn title={tr("wp12.att.51")} disabled={busy} onPress={() => run(() => decideCorrection(c.id, true, null), tr("wp12.att.209"), refresh)} />
                <StaffBtn title={tr("wp12.adm.24")} variant="secondary" disabled={busy} onPress={async () => { const t = await ask.askText({ title: tr("wp12.adm.230"), label: tr("wp12.adm.230"), required: true }); if (t) await run(() => decideCorrection(c.id, false, t), tr("wp12.adm.232"), refresh); }} />
              </StaffActions>
            </StaffRow>
          )} />
        </>
      ) : !board.loading ? <Notice tone="info">{tr("wp12.att.210")}</Notice> : null}
      {ask.node}
    </View>
  );
};
const mk_st = ({ T, P }: Pal) => StyleSheet.create({
  grid: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  tile: { width: "31%", flexGrow: 1, backgroundColor: P.surface, borderRadius: 16, paddingVertical: 10, paddingHorizontal: 4, alignItems: "center", gap: 2, borderWidth: 1, borderColor: P.borderTile },
});
const use_st = () => { const pal = usePal(); return React.useMemo(() => mk_st(pal), [pal]); };
