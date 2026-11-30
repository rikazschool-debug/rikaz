import { useTheme } from "../../../theme/ThemeProvider";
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
import { Toggle } from "../students/kit";
import { Hint, ltr, ymd } from "./common";
import { DataState } from "../../../components/StudentKit";

import { t as tr } from "../../../i18n";
import { lazy } from "../../../i18n/wp12lazy";
import { usePal } from "../../../theme/wp12Pal";
const DAYS = lazy(() => ([tr("wp12.att.131"), tr("wp12.att.132"), tr("wp12.att.133"), tr("wp12.att.134"), tr("wp12.att.135"), tr("wp12.att.136"), tr("wp12.att.137")]), true);
const KEYS = ["holidays", "extra_days", "arrival_open", "day_start", "day_end", "grace_minutes", "absence_review_at", "notify_arrival", "call_point", "study_days", "late_from", "approver_roles", "guardian_cancel_until"];
const DEFAULT_EDITABLE = KEYS.slice(0, 9);
const APPROVERS: [string, string][] = lazy(() => ([["vice_principal", tr("wp12.att.138")], ["student_affairs", tr("wp12.ads.287")], ["principal", tr("wp12.ads.283")]]), true);

export const SettingsTab: React.FC<{ org: string; school: string; owner?: boolean }> = ({ org, school, owner = false }) => { const th = useTheme();
  const { T } = usePal();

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
      setF({ study_days: c["study_days"] ?? [0, 1, 2, 3, 4], holidays: (c["holidays"] ?? []).join(tr("wp12.adm.94")), extra_days: (c["extra_days"] ?? []).join(tr("wp12.adm.94")), arrival_open: (c["arrival_open"] ?? "06:30").slice(0, 5), day_start: (c["day_start"] ?? "07:00").slice(0, 5), day_end: (c["day_end"] ?? "13:00").slice(0, 5), grace_minutes: String(c["grace_minutes"] ?? 10), late_from: c["late_from"] ?? "day_start", absence_review_at: (c["absence_review_at"] ?? "09:00").slice(0, 5), approver_roles: c["approver_roles"] ?? ["vice_principal", "student_affairs"], guardian_cancel_until: c["guardian_cancel_until"] ?? "arrived", notify_arrival: c["notify_arrival"] ?? true, call_point: c["call_point"] ?? tr("wp12.att.139") });
    }
  }, [q.data]); // eslint-disable-line react-hooks/exhaustive-deps
  if (q.loading && !f) return <DataState loading />;
  if (q.error || !f) return <DataState error onRetry={q.reload} />;
  const can = (k: string) => owner || editable.includes(k);
  const lab = (k: string, l: string) => (can(k) ? l : tr("wp12.att.140", { l }));
  const set = (k: string, v: unknown) => setF((p) => ({ ...(p as Row), [k]: v }));
  const dates = (s: string) => s.split(/[،,\s]+/).map((x) => x.trim()).filter(Boolean);
  const save = () => {
    const all: Row = { ...f, grace_minutes: Number(f["grace_minutes"]) || 0, holidays: dates(f["holidays"]), extra_days: dates(f["extra_days"]) };
    const v: Row = {}; for (const k of KEYS) if (can(k)) v[k] = all[k];
    void run(() => savePolicy(org, school, eff, v), tr("wp12.att.141"), () => { setF(null); q.reload(); });
  };
  const togg = (k: string, val: unknown) => { const a: unknown[] = f[k]; set(k, a.includes(val) ? a.filter((x) => x !== val) : [...a, val]); };
  return (
    <View style={{ gap: 12 }}>
      {node}
      <DateField label={tr("wp12.att.142")} value={eff} min={today} onChange={(v) => v && setEff(v)} />
      <Hint>{tr("wp12.att.143")}</Hint>
      <TimeField label={lab("arrival_open", tr("wp12.att.144"))} value={f["arrival_open"]} onChange={(v) => can("arrival_open") && set("arrival_open", v)} />
      <TimeField label={lab("day_start", tr("wp12.att.145"))} value={f["day_start"]} onChange={(v) => can("day_start") && set("day_start", v)} />
      <TimeField label={lab("day_end", tr("wp12.att.146"))} value={f["day_end"]} onChange={(v) => can("day_end") && set("day_end", v)} />
      <TextField label={lab("grace_minutes", tr("wp12.att.147"))} ltr keyboardType="number-pad" editable={can("grace_minutes")} value={f["grace_minutes"]} onChangeText={(v) => set("grace_minutes", v.replace(/[^0-9]/g, ""))} />
      <SelectField label={lab("late_from", tr("wp12.att.148"))} value={f["late_from"]} options={[{ value: "day_start", label: tr("wp12.att.145") }, { value: "grace_end", label: tr("wp12.att.149") }]} onChange={(v) => can("late_from") && set("late_from", v)} />
      <TimeField label={lab("absence_review_at", tr("wp12.att.150"))} value={f["absence_review_at"]} onChange={(v) => can("absence_review_at") && set("absence_review_at", v)} />
      <TextField label={lab("call_point", tr("wp12.att.151"))} editable={can("call_point")} value={f["call_point"]} onChangeText={(v) => set("call_point", v)} />
      <SelectField label={lab("guardian_cancel_until", tr("wp12.att.152"))} value={f["guardian_cancel_until"]} options={[{ value: "approved", label: tr("wp12.att.153") }, { value: "arrived", label: tr("wp12.att.154") }, { value: "preparing", label: tr("wp12.att.155") }]} onChange={(v) => can("guardian_cancel_until") && set("guardian_cancel_until", v)} />
      <SelectField label={lab("notify_arrival", tr("wp12.att.156"))} value={String(f["notify_arrival"])} options={[{ value: "true", label: tr("wp12.adm.222") }, { value: "false", label: tr("wp12.adm.223") }]} onChange={(v) => can("notify_arrival") && set("notify_arrival", v === "true")} />
      <Hint>{tr("wp12.att.157", { p0: ltr(f["day_start"]), p1: ltr(f["grace_minutes"]), p2: f["late_from"] === "grace_end" ? tr("wp12.att.158") : tr("wp12.att.145") })}</Hint>
      <AppText weight="bold" color={can("study_days") ? th.s.ink : th.s.text2}>{lab("study_days", tr("wp12.att.159"))}</AppText>
      <View style={{ gap: 6 }}>{DAYS.map((d, i) => <Toggle key={d} label={d} on={f["study_days"].includes(i)} disabled={!can("study_days")} onChange={() => togg("study_days", i)} />)}</View>
      <TextField label={lab("holidays", tr("wp12.att.160"))} ltr editable={can("holidays")} value={f["holidays"]} onChangeText={(v) => set("holidays", v)} />
      <TextField label={lab("extra_days", tr("wp12.att.161"))} ltr editable={can("extra_days")} value={f["extra_days"]} onChangeText={(v) => set("extra_days", v)} />
      <AppText weight="bold" color={can("approver_roles") ? th.s.ink : th.s.text2}>{lab("approver_roles", tr("wp12.att.162"))}</AppText>
      <View style={{ gap: 6 }}>{APPROVERS.map(([r, l]) => <Toggle key={r} label={l} on={f["approver_roles"].includes(r)} disabled={!can("approver_roles")} onChange={() => togg("approver_roles", r)} />)}</View>
      <StaffActions><StaffBtn title={tr("wp12.att.163")} disabled={busy} onPress={save} /></StaffActions>
      <AppText weight="extrabold" color={th.s.ink}>{tr("wp12.att.164")}</AppText>
      <StaffList loading={false} error={false} rows={list} emptyTitle={tr("wp12.att.165")} onRetry={q.reload} render={(p) => (
        <StaffRow key={p["id"]} icon={Clock} tone="blue" title={tr("wp12.att.166", { p0: p["school_id"] ? tr("wp12.ads.195") : tr("wp12.att.167"), p1: p["version"] })} lines={[tr("wp12.att.168", { p0: ymd(p["effective_from"]) }), tr("wp12.att.169", { p0: ltr(String(p["day_start"]).slice(0, 5)), p1: p["grace_minutes"] })]} chips={p["id"] === current?.["id"] ? [{ label: tr("wp12.att.170"), tone: "mint" }] : undefined} />
      )} />
      {list.length === 0 ? <Hint>{tr("wp12.att.171")}</Hint> : null}
    </View>
  );
};
