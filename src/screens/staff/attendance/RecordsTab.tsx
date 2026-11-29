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

export const TimelineSheet: React.FC<{ student: { id: string; name: string } | null; days?: number; onClose: () => void }> = ({ student, days = 30, onClose }) => (
  <Sheet visible={!!student} title={`السجل الزمني — ${student?.name ?? ""}`} onClose={onClose} tall>{student ? <Timeline id={student.id} days={days} /> : null}</Sheet>
);
const Timeline: React.FC<{ id: string; days: number }> = ({ id, days }) => {
  const q = useLoad(() => fetchTimeline(id, days), [id, days]);
  if (q.loading) return <DataState loading />;
  if (q.error) return <DataState error onRetry={q.reload} />;
  if (!q.data?.length) return <DataState empty emptyTitle={`لا توجد سجلات في آخر ${days} يومًا`} />;
  return <View style={{ gap: 8 }}>{q.data.map((e, i) => (
    <View key={i} style={{ flexDirection: "row", gap: 10, alignItems: "center", borderWidth: 1, borderColor: "#E1EEE8", borderRadius: 12, paddingHorizontal: 10, paddingVertical: 8 }}>
      <AppText color="#6B7F79" style={{ fontSize: 12, width: 78 }}>{ymd(e.date)}</AppText>
      <View style={{ flex: 1, flexDirection: "row", gap: 6, flexWrap: "wrap", alignItems: "center" }}>{e.tone ? <StatusPill s={e.tone} /> : null}{e.text ? <AppText color={T.ink} style={{ fontSize: 12.5, lineHeight: 19 }}>{e.text}</AppText> : null}</View>
    </View>
  ))}</View>;
};

const CORR = [{ value: "present", label: "حاضر" }, { value: "late", label: "متأخر" }, { value: "absent", label: "غائب" }, { value: "excused", label: "بعذر" }];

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
      <DateField label="من" value={from} onChange={(v) => v && setFrom(v)} />
      <DateField label="إلى" value={to} onChange={(v) => v && setTo(v)} />
      <SSearch value={search} onChange={setSearch} placeholder="ابحث باسم الطالب" label="بحث في السجلات" />
      <SChips label="الحالة" value={status} onChange={setStatus} items={[{ key: "all", label: "كل الحالات" }, ...Object.entries(DAY_STATUS).map(([key, label]) => ({ key, label }))]} />
      {sections.length > 1 ? <SChips label="الشعبة" value={section} onChange={setSection} items={[{ key: "all", label: "كل الشعب" }, ...sections.map((x) => ({ key: x, label: x }))]} /> : null}
      <Hint>{`${rows.length} سجل`}</Hint>
      {rows.length ? <StaffActions><StaffBtn title="تصدير السجلات (Excel / PDF / CSV)" variant="secondary" onPress={() => void ex.exportTable(`سجل الحضور ${from} — ${to}`, RECORD_HEADERS, rows.map(recordRow), [active?.schoolName ?? "", [s && `بحث: ${s}`, status !== "all" && `الحالة: ${DAY_STATUS[status] ?? status}`, section !== "all" && `الشعبة: ${section}`].filter(Boolean).join(" · ")])} /></StaffActions> : null}
      {ex.node}
      <StaffList loading={q.loading} error={q.error} rows={rows.slice(0, 300)} emptyTitle={all.length ? "لا نتائج مطابقة" : "لا توجد سجلات في هذه الفترة"} onRetry={q.reload} render={(d) => (
        <StaffRow key={d["id"]} icon={ClipboardList} tone={d["status"] === "absent" ? "danger" : d["status"] === "late" ? "amber" : "mint"} title={d["student_name"]} onPress={() => setTl({ id: d["student_id"], name: d["student_name"] })}
          lines={[`${ymd(d["date"])} · ${d["section"] ?? ""}`, d["first_in_at"] ? `الدخول ${hm(d["first_in_at"])}${d["status"] === "late" ? ` · ${d["late_minutes"]} د` : ""}` : null]}
          chips={[{ label: DAY_STATUS[d["status"]] ?? d["status"], tone: d["status"] === "absent" ? "danger" : d["status"] === "late" ? "amber" : "mint" }, ...(d["escalated_at"] ? [{ label: "مُصعّد للوكيل", tone: "amber" as const }] : [])]}>
          <StaffActions>
            <StaffBtn title="السجل الزمني" variant="secondary" onPress={() => setTl({ id: d["student_id"], name: d["student_name"] })} />
            {canCorrect && d["status"] !== "pending_review" ? <StaffBtn title="طلب تصحيح" variant="ghost" onPress={() => setCorr(d)} /> : null}
          </StaffActions>
        </StaffRow>
      )} />
      {rows.length > 300 ? <Hint>{`يُعرض أول 300 سجل (${rows.length}).`}</Hint> : null}
      <TimelineSheet student={tl} onClose={() => setTl(null)} />
      <Sheet visible={!!corr} title={`طلب تصحيح — ${corr?.["student_name"] ?? ""}`} onClose={() => setCorr(null)}>{corr ? <CorrectionForm day={corr} onDone={() => { setCorr(null); q.reload(); }} /> : null}</Sheet>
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
      <Hint>{`الحالة الحالية: ${DAY_STATUS[day["status"]] ?? day["status"]}. يُحفظ السجل الأصلي ويُرفع الطلب للاعتماد.`}</Hint>
      <SelectField label="الحالة الصحيحة" value={st || null} options={CORR} onChange={setSt} placeholder="اختر الحالة" />
      {st === "late" ? <TextField label="دقائق التأخر" keyboardType="number-pad" ltr value={late} onChangeText={(v) => setLate(v.replace(/[^0-9]/g, ""))} /> : null}
      <TextField label="سبب التصحيح" value={why} onChangeText={setWhy} multiline />
      <StaffActions>
        <StaffBtn title={busy ? "…" : "رفع الطلب"} disabled={busy || !st || !why.trim()} onPress={() => void run(() => requestCorrection(day["id"], st, lateN, why.trim()), "قُدّم طلب التصحيح للاعتماد", onDone)} />
        <StaffBtn title="إلغاء" variant="secondary" onPress={onDone} />
      </StaffActions>
    </>
  );
};
