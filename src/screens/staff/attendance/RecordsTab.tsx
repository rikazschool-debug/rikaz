/** السجلات + السجل الزمني + طلب التصحيح. مصدر الويب: attendance/staff.tsx (RecordsTab, StudentTimeline). الصلاحيات: طلب التصحيح لمن يشغّل البوابة (gate.operate أو attendance.approve)؛ الخادم يحكم. التصدير غير متاح في التطبيق. */
import React, { useState } from "react";
import { View } from "react-native";
import { ClipboardList } from "../../../lib/icons";
import { SChips, SSearch } from "../../../components/student/SKit";
import { AppText, TextField } from "../../../components/ui";
import { DateField } from "../../../components/DateField";
import { SelectField } from "../../../components/SelectField";
import { StaffActions, StaffBtn, StaffList, StaffRow, useRunner } from "../../../components/staff/StaffKit";
import { DAY_STATUS, fetchDayRows, fetchTimeline, requestCorrection, type Row } from "../../../api/staff-attendance";
import { useLoad } from "../../../hooks/useLoad";
import { riyadhToday } from "../../../lib/studentData";
import { T } from "../../../theme/teacher";
import { Sheet } from "../students/kit";
import { useExport } from "../../../components/staff/useExport";
import { RECORD_HEADERS, recordRow } from "./exports";
import { useAuth } from "../../../hooks/useAuth";
import { Hint, hm, StatusPill, ymd } from "./common";
import { DataState } from "../../../components/StudentKit";

import { t as tr } from "../../../i18n";
<<<<<<< HEAD
import { lazy } from "../../../i18n/wp12lazy";
=======
import { tp } from "../../../i18n/plural";
import { lazy } from "../../../i18n/lazy";
>>>>>>> d3ed487 (feat(i18n): plural keys, admin/collab harness cases [skip eas])
import { usePal } from "../../../theme/wp12Pal";
export const TimelineSheet: React.FC<{ student: { id: string; name: string } | null; days?: number; onClose: () => void }> = ({ student, days = 30, onClose }) => (
  <Sheet visible={!!student} title={tr("wp12.att.100", { p0: student?.name ?? "" })} onClose={onClose} tall>{student ? <Timeline id={student.id} days={days} /> : null}</Sheet>
);
const Timeline: React.FC<{ id: string; days: number }> = ({ id, days }) => {
  const { T, P } = usePal();

  const q = useLoad(() => fetchTimeline(id, days), [id, days]);
  if (q.loading) return <DataState loading />;
  if (q.error) return <DataState error onRetry={q.reload} />;
  if (!q.data?.length) return <DataState empty emptyTitle={tp("wp12.att.101", days, { days })} />;
  return <View style={{ gap: 8 }}>{q.data.map((e, i) => (
    <View key={i} style={{ flexDirection: "row", gap: 10, alignItems: "center", borderWidth: 1, borderColor: P.border, borderRadius: 12, paddingHorizontal: 10, paddingVertical: 8 }}>
      <AppText color={P.muted} style={{ fontSize: 12, width: 78 }}>{ymd(e.date)}</AppText>
      <View style={{ flex: 1, flexDirection: "row", gap: 6, flexWrap: "wrap", alignItems: "center" }}>{e.tone ? <StatusPill s={e.tone} /> : null}{e.text ? <AppText color={T.ink} style={{ fontSize: 12.5, lineHeight: 19 }}>{e.text}</AppText> : null}</View>
    </View>
  ))}</View>;
};

const CORR = lazy(() => ([{ value: "present", label: tr("wp12.adm.381") }, { value: "late", label: tr("wp12.adm.65") }, { value: "absent", label: tr("wp12.adm.382") }, { value: "excused", label: tr("wp12.att.36") }]), true);

export const RecordsTab: React.FC<{ school: string; canCorrect: boolean }> = ({ school, canCorrect }) => {
  const ex = useExport(); const { active } = useAuth();
  const [from, setFrom] = useState(riyadhToday()); const [to, setTo] = useState(riyadhToday());
  const [status, setStatus] = useState("all"); const [section, setSection] = useState("all"); const [search, setSearch] = useState("");
  const [tl, setTl] = useState<{ id: string; name: string } | null>(null);
  const [corr, setCorr] = useState<Row | null>(null);
  const q = useLoad(() => fetchDayRows(school, from, to), [school, from, to]);
  const all = q.data ?? [];
  const sections = [...new Set(all.map((d) => String(d["section"] ?? "")))].sort();
  const s = search.trim();
  const rows = all.filter((d) => (status === "all" || d["status"] === status) && (section === "all" || d["section"] === section) && (!s || String(d["student_name"] ?? "").includes(s)));
  return (
    <View style={{ gap: 12 }}>
      <DateField label={tr("wp12.adm.215")} value={from} onChange={(v) => v && setFrom(v)} />
      <DateField label={tr("wp12.adm.216")} value={to} onChange={(v) => v && setTo(v)} />
      <SSearch value={search} onChange={setSearch} placeholder={tr("wp12.att.4")} label={tr("wp12.att.102")} />
      <SChips label={tr("wp12.adm.52")} value={status} onChange={setStatus} items={[{ key: "all", label: tr("wp12.adm.53") }, ...Object.entries(DAY_STATUS).map(([key, label]) => ({ key, label }))]} />
      {sections.length > 1 ? <SChips label={tr("wp12.att.103")} value={section} onChange={setSection} items={[{ key: "all", label: tr("wp12.att.104") }, ...sections.map((x) => ({ key: x, label: x }))]} /> : null}
      <Hint>{tp("wp12.att.105", rows.length, { p0: rows.length })}</Hint>
      {rows.length ? <StaffActions><StaffBtn title={tr("wp12.att.106")} variant="secondary" onPress={() => void ex.exportTable(tr("wp12.att.107", { from, to }), RECORD_HEADERS, rows.map(recordRow), [active?.schoolName ?? "", [s && tr("wp12.att.108", { s }), status !== "all" && tr("wp12.adm.14", { p0: DAY_STATUS[status] ?? status }), section !== "all" && tr("wp12.att.109", { section })].filter(Boolean).join(" · ")])} /></StaffActions> : null}
      {ex.node}
      <StaffList loading={q.loading} error={q.error} rows={rows.slice(0, 300)} emptyTitle={all.length ? tr("wp12.att.110") : tr("wp12.att.111")} onRetry={q.reload} render={(d) => (
        <StaffRow key={d["id"]} icon={ClipboardList} tone={d["status"] === "absent" ? "danger" : d["status"] === "late" ? "amber" : "mint"} title={d["student_name"]} onPress={() => setTl({ id: d["student_id"], name: d["student_name"] })}
          lines={[`${ymd(d["date"])} · ${d["section"] ?? ""}`, d["first_in_at"] ? tr("wp12.att.112", { p0: hm(d["first_in_at"]), p1: d["status"] === "late" ? tr("wp12.att.113", { p0: d["late_minutes"] }) : "" }) : null]}
          chips={[{ label: DAY_STATUS[d["status"]] ?? d["status"], tone: d["status"] === "absent" ? "danger" : d["status"] === "late" ? "amber" : "mint" }, ...(d["escalated_at"] ? [{ label: tr("wp12.att.114"), tone: "amber" as const }] : [])]}>
          <StaffActions>
            <StaffBtn title={tr("wp12.att.115")} variant="secondary" onPress={() => setTl({ id: d["student_id"], name: d["student_name"] })} />
            {canCorrect && d["status"] !== "pending_review" ? <StaffBtn title={tr("wp12.att.116")} variant="ghost" onPress={() => setCorr(d)} /> : null}
          </StaffActions>
        </StaffRow>
      )} />
      {rows.length > 300 ? <Hint>{tr("wp12.att.117", { p0: rows.length })}</Hint> : null}
      <TimelineSheet student={tl} onClose={() => setTl(null)} />
      <Sheet visible={!!corr} title={tr("wp12.att.118", { p0: corr?.["student_name"] ?? "" })} onClose={() => setCorr(null)}>{corr ? <CorrectionForm day={corr} onDone={() => { setCorr(null); q.reload(); }} /> : null}</Sheet>
    </View>
  );
};

export const CorrectionForm: React.FC<{ day: Row; onDone: () => void }> = ({ day, onDone }) => {
  const [st, setSt] = useState(""); const [late, setLate] = useState(""); const [why, setWhy] = useState("");
  const { busy, run, node } = useRunner();
  const lateN = st === "late" ? Number(late) || 1 : 0;
  return (
    <>
      {node}
      <Hint>{tr("wp12.att.119", { p0: DAY_STATUS[day["status"]] ?? day["status"] })}</Hint>
      <SelectField label={tr("wp12.att.120")} value={st || null} options={CORR} onChange={setSt} placeholder={tr("wp12.att.121")} />
      {st === "late" ? <TextField label={tr("wp12.att.122")} keyboardType="number-pad" ltr value={late} onChangeText={(v) => setLate(v.replace(/[^0-9]/g, ""))} /> : null}
      <TextField label={tr("wp12.att.123")} value={why} onChangeText={setWhy} multiline />
      <StaffActions>
        <StaffBtn title={busy ? "…" : tr("wp12.att.124")} disabled={busy || !st || !why.trim()} onPress={() => void run(() => requestCorrection(day["id"], st, lateN, why.trim()), tr("wp12.att.125"), onDone)} />
        <StaffBtn title={tr("wp12.adm.121")} variant="secondary" onPress={onDone} />
      </StaffActions>
    </>
  );
};
