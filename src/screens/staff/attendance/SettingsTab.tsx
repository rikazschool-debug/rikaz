/** إعدادات الحضور وإصداراتها. مصدر الويب: attendance/calls-settings.tsx (SettingsTab، save_attendance_policy). الصلاحيات: التبويب لمن يملك attendance.settings (أو المدير)؛ كل حقل مقفل ما لم تسمح السياسة المركزية (principal_editable) والخادم يحكم. نطاق السياسة المركزية لمالك المؤسسة غير متاح في التطبيق. */
import React, { useEffect, useState } from "react";
import { View } from "react-native";
import { Clock } from "../../../lib/icons";
import { AppText, TextField } from "../../../components/ui";
import { DateField } from "../../../components/DateField";
import { SelectField } from "../../../components/SelectField";
import { TimeField } from "../../../components/TimeField";
import { StaffActions, StaffBtn, StaffList, StaffRow, useRunner } from "../../../components/staff/StaffKit";
import { fetchPolicies, savePolicy, type Row } from "../../../api/staff-attendance";
import { useLoad } from "../../../hooks/useLoad";
import { riyadhToday } from "../../../lib/studentData";
import { T } from "../../../theme/teacher";
import { Toggle } from "../students/kit";
import { Hint, ltr, ymd } from "./common";
import { DataState } from "../../../components/StudentKit";

const DAYS = ["الأحد", "الاثنين", "الثلاثاء", "الأربعاء", "الخميس", "الجمعة", "السبت"];
const KEYS = ["holidays", "extra_days", "arrival_open", "day_start", "day_end", "grace_minutes", "absence_review_at", "notify_arrival", "call_point", "study_days", "late_from", "approver_roles", "guardian_cancel_until"];
const DEFAULT_EDITABLE = KEYS.slice(0, 9);
const APPROVERS: [string, string][] = [["vice_principal", "وكيل المدرسة"], ["student_affairs", "شؤون الطلاب"], ["principal", "مدير المدرسة"]];

export const SettingsTab: React.FC<{ org: string; school: string; owner?: boolean }> = ({ org, school, owner = false }) => {
  const q = useLoad(() => fetchPolicies(org, school), [org, school]);
  const today = riyadhToday();
  const list = q.data ?? [];
  const current = list.filter((p) => p["effective_from"] <= today).sort((a, b) => Number(!!b["school_id"]) - Number(!!a["school_id"]))[0];
  const orgPol = list.find((p) => !p["school_id"] && p["effective_from"] <= today);
  const editable: string[] = orgPol?.["principal_editable"] ?? DEFAULT_EDITABLE;
  const [f, setF] = useState<Row | null>(null); const [eff, setEff] = useState(today);
  const { busy, run, node } = useRunner();
  useEffect(() => {
    if (q.data && !f) {
      const c = current ?? {};
      setF({ study_days: c["study_days"] ?? [0, 1, 2, 3, 4], holidays: (c["holidays"] ?? []).join("، "), extra_days: (c["extra_days"] ?? []).join("، "), arrival_open: (c["arrival_open"] ?? "06:30").slice(0, 5), day_start: (c["day_start"] ?? "07:00").slice(0, 5), day_end: (c["day_end"] ?? "13:00").slice(0, 5), grace_minutes: String(c["grace_minutes"] ?? 10), late_from: c["late_from"] ?? "day_start", absence_review_at: (c["absence_review_at"] ?? "09:00").slice(0, 5), approver_roles: c["approver_roles"] ?? ["vice_principal", "student_affairs"], guardian_cancel_until: c["guardian_cancel_until"] ?? "arrived", notify_arrival: c["notify_arrival"] ?? true, call_point: c["call_point"] ?? "البوابة الرئيسية" });
    }
  }, [q.data]); // eslint-disable-line react-hooks/exhaustive-deps
  if (q.loading && !f) return <DataState loading />;
  if (q.error || !f) return <DataState error onRetry={q.reload} />;
  const can = (k: string) => owner || editable.includes(k);
  const lab = (k: string, l: string) => (can(k) ? l : `${l} (تحدده المؤسسة)`);
  const set = (k: string, v: unknown) => setF((p) => ({ ...(p as Row), [k]: v }));
  const dates = (s: string) => s.split(/[،,\s]+/).map((x) => x.trim()).filter(Boolean);
  const save = () => {
    const all: Row = { ...f, grace_minutes: Number(f["grace_minutes"]) || 0, holidays: dates(f["holidays"]), extra_days: dates(f["extra_days"]) };
    const v: Row = {}; for (const k of KEYS) if (can(k)) v[k] = all[k];
    void run(() => savePolicy(org, school, eff, v), "حُفظ إصدار جديد من الإعدادات", () => { setF(null); q.reload(); });
  };
  const togg = (k: string, val: unknown) => { const a: unknown[] = f[k]; set(k, a.includes(val) ? a.filter((x) => x !== val) : [...a, val]); };
  return (
    <View style={{ gap: 12 }}>
      {node}
      <DateField label="تاريخ السريان" value={eff} min={today} onChange={(v) => v && setEff(v)} />
      <Hint>كل حفظ ينشئ إصدارًا جديدًا يسري من التاريخ المحدد، ولا يغيّر تصنيف الأيام السابقة.</Hint>
      <TimeField label={lab("arrival_open", "بداية استقبال الطلاب")} value={f["arrival_open"]} onChange={(v) => can("arrival_open") && set("arrival_open", v)} />
      <TimeField label={lab("day_start", "بداية الدوام")} value={f["day_start"]} onChange={(v) => can("day_start") && set("day_start", v)} />
      <TimeField label={lab("day_end", "نهاية الدوام")} value={f["day_end"]} onChange={(v) => can("day_end") && set("day_end", v)} />
      <TextField label={lab("grace_minutes", "فترة السماح (دقيقة)")} ltr keyboardType="number-pad" editable={can("grace_minutes")} value={f["grace_minutes"]} onChangeText={(v) => set("grace_minutes", v.replace(/[^0-9]/g, ""))} />
      <SelectField label={lab("late_from", "دقائق التأخر تُحسب من")} value={f["late_from"]} options={[{ value: "day_start", label: "بداية الدوام" }, { value: "grace_end", label: "نهاية فترة السماح" }]} onChange={(v) => can("late_from") && set("late_from", v)} />
      <TimeField label={lab("absence_review_at", "موعد إعداد قائمة الغياب")} value={f["absence_review_at"]} onChange={(v) => can("absence_review_at") && set("absence_review_at", v)} />
      <TextField label={lab("call_point", "نقطة الاستلام في النداء")} editable={can("call_point")} value={f["call_point"]} onChangeText={(v) => set("call_point", v)} />
      <SelectField label={lab("guardian_cancel_until", "يلغي ولي الأمر حتى")} value={f["guardian_cancel_until"]} options={[{ value: "approved", label: "الاعتماد" }, { value: "arrived", label: "وصول المستلم" }, { value: "preparing", label: "بدء التجهيز" }]} onChange={(v) => can("guardian_cancel_until") && set("guardian_cancel_until", v)} />
      <SelectField label={lab("notify_arrival", "إشعار الأسرة بالوصول")} value={String(f["notify_arrival"])} options={[{ value: "true", label: "نعم" }, { value: "false", label: "لا" }]} onChange={(v) => can("notify_arrival") && set("notify_arrival", v === "true")} />
      <Hint>{`مثال بالإعداد الحالي: من يصل حتى ${ltr(f["day_start"])} + ${ltr(f["grace_minutes"])} دقيقة «حاضر»، وبعدها «متأخر» وتُحسب الدقائق من ${f["late_from"] === "grace_end" ? "نهاية السماح" : "بداية الدوام"}.`}</Hint>
      <AppText weight="bold" color={can("study_days") ? T.ink : T.text2}>{lab("study_days", "أيام الدراسة")}</AppText>
      <View style={{ gap: 6 }}>{DAYS.map((d, i) => <Toggle key={d} label={d} on={f["study_days"].includes(i)} disabled={!can("study_days")} onChange={() => togg("study_days", i)} />)}</View>
      <TextField label={lab("holidays", "العطلات (تواريخ مفصولة بفاصلة، مثل 2026-11-20)")} ltr editable={can("holidays")} value={f["holidays"]} onChangeText={(v) => set("holidays", v)} />
      <TextField label={lab("extra_days", "أيام دراسة استثنائية")} ltr editable={can("extra_days")} value={f["extra_days"]} onChangeText={(v) => set("extra_days", v)} />
      <AppText weight="bold" color={can("approver_roles") ? T.ink : T.text2}>{lab("approver_roles", "المسؤولون عن اعتماد الاستئذان والتصحيحات (إضافة إلى المدير)")}</AppText>
      <View style={{ gap: 6 }}>{APPROVERS.map(([r, l]) => <Toggle key={r} label={l} on={f["approver_roles"].includes(r)} disabled={!can("approver_roles")} onChange={() => togg("approver_roles", r)} />)}</View>
      <StaffActions><StaffBtn title="حفظ إصدار جديد" disabled={busy} onPress={save} /></StaffActions>
      <AppText weight="extrabold" color={T.ink}>الإصدارات</AppText>
      <StaffList loading={false} error={false} rows={list} emptyTitle="لا توجد إصدارات بعد" onRetry={q.reload} render={(p) => (
        <StaffRow key={p["id"]} icon={Clock} tone="blue" title={`${p["school_id"] ? "المدرسة" : "المؤسسة"} • إصدار ${p["version"]}`} lines={[`يسري من ${ymd(p["effective_from"])}`, `الدوام ${ltr(String(p["day_start"]).slice(0, 5))} • السماح ${p["grace_minutes"]} د`]} chips={p["id"] === current?.["id"] ? [{ label: "الساري", tone: "mint" }] : undefined} />
      )} />
      {list.length === 0 ? <Hint>لن يعمل المسح قبل حفظ أول سياسة.</Hint> : null}
    </View>
  );
};
