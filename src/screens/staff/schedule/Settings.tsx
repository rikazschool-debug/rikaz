import { DAYS_AR as DAY_NAMES } from "./ttModel";
import React, { useMemo, useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { AppText, Notice, TextField } from "../../../components/ui";
import { DateField } from "../../../components/DateField";
import { TimeField } from "../../../components/TimeField";
import { SelectField } from "../../../components/SelectField";
import { DataState } from "../../../components/StudentKit";
import { SCard } from "../../../components/student/SKit";
import { ChevronDown } from "../../../lib/icons";
import { useRunner, useStaffAsk } from "../../../components/staff/StaffKit";
import { useLoad } from "../../../hooks/useLoad";
import { useTheme, useThemedStyles, type Theme } from "../../../theme/ThemeProvider";
import { dk } from "../../../theme/dk";
import {
  addPeriod, addRoom, addUnavailability, deleteUnavailability, deletePeriod, fetchDaySetup, fetchLoads, fetchOptions, fetchScopeCourses, fetchTeacherOptions, fetchUnavailability, fetchYearTerm,
  saveCourse, saveLoad, savePeriodDays, saveStudyDays, saveSubsInDaily, setRoomActive, todayISO, type DaySetup, type Row,
} from "../../../api/staff-schedule";
import { canSettingEdit, canSettingView, type SettingKey } from "../../../lib/staffCaps.schedule";
import { ChipPick, Hint, SBadge, StaffActions, StaffBtn, Title, LTR, hm } from "./bits";

import { tr } from "../../../i18n/tr";
import { lazy } from "../../../i18n/lazyobj";
const UNAV_KIND: Record<string, string> = lazy(() => ({ day: tr("wp5.Settings.1"), period: tr("wp5.Settings.2"), first: tr("wp5.Settings.3"), last: tr("wp5.Settings.4"), last2: tr("wp5.Settings.5") }));

const Group: React.FC<{ title: string; hint?: string; open?: boolean; children: React.ReactNode }> = ({ title, hint, open, children }) => { const th = useTheme(); const st = useThemedStyles(mk_st); 
  const [o, setO] = useState(!!open);
  return (
    <SCard>
      <Pressable accessibilityRole="button" accessibilityState={{ expanded: o }} accessibilityLabel={title} onPress={() => setO(!o)} style={st.gh}>
        <View style={{ flex: 1 }}>
          <AppText weight="extrabold" color={th.s.ink} style={{ fontSize: 14.5, lineHeight: 22 }}>{title}</AppText>
          {hint ? <AppText color={th.x.subtitle} style={{ fontSize: 12, lineHeight: 18 }}>{hint}</AppText> : null}
        </View>
        <ChevronDown size={20} color={th.x.link} style={o ? { transform: [{ rotate: "180deg" }] } : undefined} />
      </Pressable>
      {o ? <View style={{ gap: 10, marginTop: 6 }}>{children}</View> : null}
    </SCard>
  );
};
const ViewOnly: React.FC = () => <Notice tone="info">{tr("wp5.Settings.6")}</Notice>;
const Toggle: React.FC<{ label: string; on: boolean; onPress?: () => void; disabled?: boolean }> = ({ label, on, onPress, disabled }) => { const th = useTheme(); const st = useThemedStyles(mk_st); return (
  <Pressable accessibilityRole="button" accessibilityState={{ selected: on, disabled }} disabled={disabled} onPress={onPress} style={[st.tg, on && st.tgOn, disabled && { opacity: 0.6 }]}>
    <AppText weight={on ? "bold" : "medium"} color={on ? dk(th, "#FFFFFF", "fg") : dk(th, "#4E6760", "fg")} style={{ fontSize: 12.5, lineHeight: 19 }}>{label}</AppText>
  </Pressable>
); };

type Ctx = { school: string; role: string; perms: Record<string, boolean> | null };

/** تبويب «الإعدادات»: اليوم الدراسي والحصص، القاعات، متطلبات المقررات، أنصبة المعلمين، التوافر، سياسة البدلاء.
 *  كل مجموعة بمفتاحها: schedule_<key>.view لرؤيتها و.edit لتعديلها (web settings-tab). الخادم يحكم. */
export const SettingsTab: React.FC<Ctx> = ({ school, role, perms }) => {
  const view = (k: SettingKey) => canSettingView(role, perms, k);
  const edit = (k: SettingKey) => canSettingEdit(role, perms, k);
  const yt = useLoad(() => fetchYearTerm(school), [school]);
  const [year, setYear] = useState("");
  const [term, setTerm] = useState("");
  const y = year || yt.data?.years.find((x) => x["is_current"])?.["id"] || yt.data?.years[0]?.["id"] || "";
  if (yt.loading) return <DataState loading />;
  if (yt.error) return <DataState error onRetry={yt.reload} />;
  const terms = (yt.data?.terms ?? []).filter((t) => t["year_id"] === y);
  const needYT = view("schedule_requirements") || view("schedule_loads");
  return (
    <View style={{ gap: 12 }}>
      <DayAndRooms school={school} dayView={view("schedule_day")} dayEdit={edit("schedule_day")} roomsView={view("schedule_rooms")} roomsEdit={edit("schedule_rooms")} />
      {needYT ? (
        <SCard>
          <SelectField label={tr("wp5.Settings.7")} value={y} options={(yt.data?.years ?? []).map((x) => ({ value: x["id"], label: x["name"] }))} onChange={(v) => { setYear(v); setTerm(""); }} />
          <SelectField label={tr("wp5.Settings.8")} value={term} options={[{ value: "", label: tr("wp5.Settings.9") }, ...terms.map((x) => ({ value: x["id"], label: x["name"] }))]} onChange={setTerm} />
          <Hint>{tr("wp5.Settings.10")}</Hint>
        </SCard>
      ) : null}
      {needYT ? (y ? (
        <>
          {view("schedule_requirements") ? <CourseReqs school={school} year={y} term={term} edit={edit("schedule_requirements")} /> : null}
          {view("schedule_loads") ? <Loads school={school} year={y} term={term} edit={edit("schedule_loads")} /> : null}
        </>
      ) : <Hint>{tr("wp5.Settings.11")}</Hint>) : null}
      {view("schedule_availability") ? <Availability school={school} edit={edit("schedule_availability")} /> : null}
      {view("schedule_sub_policy") ? <SubPolicy school={school} edit={edit("schedule_sub_policy")} /> : null}
      <Hint>{tr("wp5.Settings.12")}</Hint>
    </View>
  );
};

const DayAndRooms: React.FC<{ school: string; dayView: boolean; dayEdit: boolean; roomsView: boolean; roomsEdit: boolean }> = ({ school, dayView, dayEdit, roomsView, roomsEdit }) => { const th = useTheme(); const st = useThemedStyles(mk_st); 
  const q = useLoad(() => fetchDaySetup(school), [school]);
  const [p, setP] = useState({ name: "", start: "", end: "", kind: "lesson" });
  const [room, setRoom] = useState({ name: "", kind: "general", capacity: "" });
  const ask = useStaffAsk();
  const { busy, run, node, setMsg } = useRunner();
  if (!dayView && !roomsView) return null;
  if (q.loading) return <DataState loading />;
  if (q.error) return <DataState error onRetry={q.reload} />;
  const d = q.data as DaySetup;
  const kinds = [...new Set(["general", tr("wp5.Settings.13"), tr("wp5.Settings.14"), tr("wp5.Settings.15"), tr("wp5.Settings.16"), ...d.rooms.map((r) => r["kind"] as string)])];
  const err = (t: string) => setMsg({ tone: "error", t });
  return (
    <>
      {node}
      {dayView ? (
        <Group title={tr("wp5.Settings.40")} hint={tr("wp5.Settings.41", { length: d.studyDays.length, length2: d.periods.filter((x) => x["kind"] === "lesson").length })} open>
          {!dayEdit ? <ViewOnly /> : null}
          <Title>{tr("wp5.Settings.17")}</Title>
          <View style={st.wrap}>
            {DAY_NAMES.map((n, i) => {
              const on = d.studyDays.includes(i);
              return <Toggle key={i} label={n} on={on} disabled={!dayEdit || busy} onPress={() => run(() => saveStudyDays(school, on ? d.studyDays.filter((x) => x !== i) : [...d.studyDays, i].sort()), tr("wp5.Settings.18"), q.reload)} />;
            })}
          </View>
          <Title>{tr("wp5.Settings.19")}</Title>
          <Hint>{tr("wp5.Settings.20")}</Hint>
          {d.periods.map((x) => {
            const pd = (x["days"] as number[] | null) ?? null;
            return (
              <View key={x["id"]} style={st.item}>
                <AppText color={th.s.ink} style={{ fontSize: 13, lineHeight: 20 }}>{x["sort_order"]}. {x["name"]}{x["kind"] === "break" ? tr("wp5.Settings.21") : ""} {LTR(`${hm(x["start_time"])}–${hm(x["end_time"])}`)}</AppText>
                {x["kind"] === "lesson" ? (
                  <View style={st.wrap}>
                    {d.studyDays.map((dd) => {
                      const on = !pd || pd.includes(dd);
                      return <Toggle key={dd} label={DAY_NAMES[dd]!} on={on} disabled={!dayEdit || busy} onPress={() => {
                        const cur = pd ?? d.studyDays;
                        const next = on ? cur.filter((z) => z !== dd) : [...cur, dd].sort();
                        run(() => savePeriodDays(x["id"], next.length === d.studyDays.length && d.studyDays.every((z) => next.includes(z)) ? null : next), tr("wp5.Settings.22"), q.reload);
                      }} />;
                    })}
                  </View>
                ) : null}
                {dayEdit ? <StaffActions><StaffBtn title={tr("wp5.Settings.23")} variant="ghost" disabled={busy} onPress={async () => { if (await ask.confirm(tr("wp5.Settings.24"), tr("wp5.Settings.25", { v0: x["name"] }), tr("wp5.Settings.23"))) await run(() => deletePeriod(x["id"]), tr("wp5.Settings.26"), q.reload); }} /></StaffActions> : null}
              </View>
            );
          })}
          {!d.periods.length ? <Hint>{tr("wp5.Settings.27")}</Hint> : null}
          {dayEdit ? (
            <View style={{ gap: 10 }}>
              <Title>{tr("wp5.Settings.28")}</Title>
              <TextField label={tr("wp5.Settings.29")} placeholder={tr("wp5.Settings.30")} value={p.name} onChangeText={(v) => setP({ ...p, name: v })} />
              <TimeField showLabel label={tr("wp5.Settings.31")} value={p.start} onChange={(v) => setP({ ...p, start: v })} />
              <TimeField showLabel label={tr("wp5.Settings.32")} value={p.end} onChange={(v) => setP({ ...p, end: v })} />
              <SelectField label={tr("wp5.Settings.33")} value={p.kind} options={[{ value: "lesson", label: tr("wp5.Settings.34") }, { value: "break", label: tr("wp5.Settings.35") }]} onChange={(v) => setP({ ...p, kind: v })} />
              <StaffActions>
                <StaffBtn title={tr("wp5.Settings.36")} disabled={busy} onPress={async () => {
                  if (!p.name || !p.start || !p.end) return err(tr("wp5.Settings.37"));
                  if (p.end <= p.start) return err(tr("wp5.Settings.38"));
                  const next = Math.max(0, ...d.periods.map((x) => x["sort_order"] as number)) + 1;
                  await run(() => addPeriod({ school_id: school, sort_order: next, name: p.name, start_time: p.start, end_time: p.end, kind: p.kind }), tr("wp5.Settings.39"), () => { setP({ name: "", start: p.end, end: "", kind: "lesson" }); q.reload(); });
                }} />
              </StaffActions>
            </View>
          ) : null}
        </Group>
      ) : null}
      {roomsView ? (
        <Group title={tr("wp5.Settings.55")} hint={tr("wp5.Settings.56", { length: d.rooms.length })}>
          {!roomsEdit ? <ViewOnly /> : null}
          {d.rooms.map((r) => (
            <View key={r["id"]} style={st.item}>
              <AppText color={th.s.ink} style={{ fontSize: 13, lineHeight: 20 }}>{r["name"]} — {r["kind"] === "general" ? tr("wp5.Settings.42") : r["kind"]}{r["capacity"] ? tr("wp5.Settings.43", { v0: r["capacity"] }) : ""}</AppText>
              {!r["is_active"] ? <SBadge label={tr("wp5.Settings.44")} tone="danger" /> : null}
              {roomsEdit ? <StaffActions><StaffBtn title={r["is_active"] ? tr("wp5.Settings.45") : tr("wp5.Settings.46")} variant="ghost" disabled={busy} onPress={() => run(() => setRoomActive(r["id"], !r["is_active"]), tr("wp5.Settings.22"), q.reload)} /></StaffActions> : null}
            </View>
          ))}
          {!d.rooms.length ? <Hint>{tr("wp5.Settings.47")}</Hint> : null}
          {roomsEdit ? (
            <View style={{ gap: 10 }}>
              <Title>{tr("wp5.Settings.48")}</Title>
              <TextField label={tr("wp5.Settings.49")} placeholder={tr("wp5.Settings.50")} value={room.name} onChangeText={(v) => setRoom({ ...room, name: v })} />
              <SelectField label={tr("wp5.Settings.51")} value={room.kind} options={kinds.map((k) => ({ value: k, label: k === "general" ? tr("wp5.Settings.42") : k }))} onChange={(v) => setRoom({ ...room, kind: v })} />
              <TextField label={tr("wp5.Settings.52")} keyboardType="number-pad" ltr value={room.capacity} onChangeText={(v) => setRoom({ ...room, capacity: v.replace(/[^0-9]/g, "") })} />
              <StaffActions>
                <StaffBtn title={tr("wp5.Settings.36")} disabled={busy} onPress={async () => {
                  if (!room.name.trim()) return err(tr("wp5.Settings.53"));
                  await run(() => addRoom({ school_id: school, name: room.name.trim(), kind: room.kind.trim() || "general", capacity: room.capacity ? Number(room.capacity) : null }), tr("wp5.Settings.54"), () => { setRoom({ name: "", kind: room.kind, capacity: "" }); q.reload(); });
                }} />
              </StaffActions>
            </View>
          ) : null}
        </Group>
      ) : null}
      {ask.node}
    </>
  );
};

const CourseReqs: React.FC<{ school: string; year: string; term: string; edit: boolean }> = ({ school, year, term, edit }) => {
  const q = useLoad(() => fetchScopeCourses(school, year, term), [school, year, term]);
  const setup = useLoad(() => fetchDaySetup(school), [school]);
  const [f, setF] = useState("");
  const { busy, run, node } = useRunner();
  const kinds = [...new Set((setup.data?.rooms ?? []).map((r) => r["kind"] as string).filter((k) => k !== "general"))];
  const rows = (q.data ?? []).filter((c) => !f || String(c["label"]).includes(f));
  const missing = (q.data ?? []).filter((c) => !c["live"].length).length;
  const save = (id: string, patch: Row) => run(() => saveCourse(id, patch), tr("wp5.Settings.22"), q.reload);
  return (
    <Group title={tr("wp5.Settings.61")} hint={q.data ? tr("wp5.Settings.63", { length: q.data.length, v1: missing ? tr("wp5.Settings.62", { missing }) : "" }) : ""}>
      {!edit ? <ViewOnly /> : null}
      <Hint>{tr("wp5.Settings.57")}</Hint>
      <TextField label={tr("wp5.Settings.58")} placeholder={tr("wp5.Settings.59")} value={f} onChangeText={setF} />
      {node}
      {q.loading ? <DataState loading /> : q.error ? <DataState error onRetry={q.reload} /> : rows.map((c) => <CourseCard key={c["id"]} c={c} days={setup.data?.studyDays ?? []} kinds={kinds} edit={edit} busy={busy} save={save} />)}
      {!q.loading && !q.error && !rows.length ? <Hint>{tr("wp5.Settings.60")}</Hint> : null}
    </Group>
  );
};
const CourseCard: React.FC<{ c: Row; days: number[]; kinds: string[]; edit: boolean; busy: boolean; save: (id: string, p: Row) => void }> = ({ c, days, kinds, edit, busy, save }) => { const th = useTheme(); const st = useThemedStyles(mk_st); 
  const [w, setW] = useState(String(c["weekly_periods"] ?? ""));
  const pr = (c["day_prefs"] as number[] | null) ?? [];
  return (
    <View style={st.item}>
      <AppText weight="bold" color={th.s.ink} style={{ fontSize: 13.5, lineHeight: 21 }}>{c["label"]}</AppText>
      <AppText color={c["live"].length ? th.s.text2 : th.s.danger} weight={c["live"].length ? "regular" : "bold"} style={{ fontSize: 12, lineHeight: 18 }}>{c["live"].length ? c["live"].map((a: Row) => a["teachers"]?.full_name).join(tr("wp5.Settings.64")) : tr("wp5.Settings.65")}</AppText>
      {edit ? (
        <>
          <TextField label={tr("wp5.Settings.66")} keyboardType="number-pad" ltr value={w} onChangeText={(v) => setW(v.replace(/[^0-9]/g, ""))} onBlur={() => w !== "" && Number(w) !== c["weekly_periods"] && save(c["id"], { weekly_periods: Math.min(20, Number(w)) })} />
          <SelectField label={tr("wp5.Settings.67")} value={c["daily_max"] != null ? String(c["daily_max"]) : ""} options={[{ value: "", label: tr("wp5.Settings.68") }, ...[1, 2, 3].map((n) => ({ value: String(n), label: String(n) }))]} onChange={(v) => save(c["id"], { daily_max: v ? Number(v) : null })} />
          <SelectField label={tr("wp5.Settings.69")} value={c["room_kind"] ?? ""} options={[{ value: "", label: tr("wp5.Settings.70") }, ...kinds.map((k) => ({ value: k, label: k }))]} onChange={(v) => save(c["id"], { room_kind: v || null })} />
          <Toggle label={tr("wp5.Settings.71")} on={!!c["needs_double"]} disabled={busy} onPress={() => save(c["id"], { needs_double: !c["needs_double"] })} />
          <AppText color={th.s.text2} style={{ fontSize: 12, lineHeight: 18 }}>{tr("wp5.Settings.72")}</AppText>
          <View style={st.wrap}>{days.map((dd) => { const on = pr.includes(dd); return <Toggle key={dd} label={DAY_NAMES[dd]!} on={on} disabled={busy} onPress={() => { const n = on ? pr.filter((x) => x !== dd) : [...pr, dd].sort(); save(c["id"], { day_prefs: n.length ? n : null }); }} />; })}</View>
        </>
      ) : (
        <AppText color={th.s.text2} style={{ fontSize: 12, lineHeight: 18 }}>{tr("wp5.Settings.73", { v0: LTR(c["weekly_periods"] ?? 0) })}{c["daily_max"] ?? tr("wp5.Settings.68")} — {c["needs_double"] ? tr("wp5.Settings.74") : ""}{tr("wp5.Settings.75")}{c["room_kind"] ?? tr("wp5.Settings.70")}{pr.length ? tr("wp5.Settings.76", { v0: pr.map((x) => DAY_NAMES[x]).join(tr("wp5.Settings.64")) }) : ""}
        </AppText>
      )}
    </View>
  );
};

const Loads: React.FC<{ school: string; year: string; term: string; edit: boolean }> = ({ school, year, term, edit }) => {
  const courses = useLoad(() => fetchScopeCourses(school, year, term), [school, year, term]);
  const depts = useLoad(() => fetchOptions("departments", "name", school), [school]);
  const data = useLoad(() => fetchLoads(school, year, term), [school, year, term]);
  const [f, setF] = useState({ q: "", dept: "", state: "" });
  const { busy, run, node } = useRunner();
  const required = useMemo(() => {
    const m = new Map<string, number>(), n = new Map<string, number>();
    for (const c of courses.data ?? []) { const a = c["live"][0]; if (a) { m.set(a["teacher_id"], (m.get(a["teacher_id"]) ?? 0) + (c["weekly_periods"] ?? 0)); n.set(a["teacher_id"], (n.get(a["teacher_id"]) ?? 0) + 1); } }
    return { m, n };
  }, [courses.data]);
  const loadOf = (tid: string) => {
    const ls = (data.data?.loads ?? []).filter((x) => x["teacher_id"] === tid);
    return ls.find((x) => (x["term_id"] ?? "") === term) ?? ls.find((x) => !x["term_id"]);
  };
  const onSave = async (tid: string, w: string, d: string) => {
    if (w === "" || d === "") return run(async () => { throw new Error(tr("wp5.Settings.77")); }, "");
    const cur = (data.data?.loads ?? []).find((x) => x["teacher_id"] === tid && (x["term_id"] ?? "") === term);
    await run(() => saveLoad(school, year, term, tid, Number(w), Number(d), cur ? cur["id"] : null), tr("wp5.Settings.78"), data.reload);
  };
  const all = data.data?.teachers ?? [];
  const rows = all.filter((t) => {
    if (f.q && !String(t["full_name"]).includes(f.q)) return false;
    if (f.dept && t["department_id"] !== f.dept) return false;
    const ld = loadOf(t["id"]), req = required.m.get(t["id"]) ?? 0;
    if (f.state === "missing" && (ld || !req)) return false;
    if (f.state === "none" && required.n.get(t["id"])) return false;
    if (f.state === "over" && !(ld && req > ld["weekly_max"])) return false;
    return true;
  });
  const missingN = all.filter((t) => required.m.get(t["id"]) && !loadOf(t["id"])).length;
  const refLabel = data.data?.ref ? (data.data.ref["status"] === "draft" ? tr("wp5.Settings.79") : tr("wp5.Settings.80", { v0: data.data.ref["version"] })) : tr("wp5.Settings.81");
  return (
    <Group title={tr("wp5.Settings.92")} hint={data.data ? tr("wp5.Settings.94", { length: all.length, v1: missingN ? tr("wp5.Settings.93", { missingN }) : "" }) : ""}>
      {!edit ? <ViewOnly /> : null}
      <Hint>{tr("wp5.Settings.82", { refLabel })}</Hint>
      <TextField label={tr("wp5.Settings.83")} placeholder={tr("wp5.Settings.84")} value={f.q} onChangeText={(v) => setF({ ...f, q: v })} />
      <SelectField label={tr("wp5.Settings.85")} value={f.dept} options={[{ value: "", label: tr("wp5.Settings.86") }, ...(depts.data ?? [])]} onChange={(v) => setF({ ...f, dept: v })} />
      <SelectField label={tr("wp5.Settings.87")} value={f.state} options={[{ value: "", label: tr("wp5.Settings.88") }, { value: "missing", label: tr("wp5.Settings.89") }, { value: "over", label: tr("wp5.Settings.90") }, { value: "none", label: tr("wp5.Settings.91") }]} onChange={(v) => setF({ ...f, state: v })} />
      {node}
      {data.loading || courses.loading ? <DataState loading /> : data.error ? <DataState error onRetry={data.reload} /> : rows.map((t) => (
        <LoadCard key={t["id"] + term} t={t} ld={loadOf(t["id"])} req={required.m.get(t["id"]) ?? 0} nCourses={required.n.get(t["id"]) ?? 0} placed={data.data!.placed.get(t["id"]) ?? 0} subs={data.data!.subN.get(t["id"]) ?? 0}
          dept={depts.data?.find((d) => d.value === t["department_id"])?.label} edit={edit} busy={busy} onSave={onSave} />
      ))}
    </Group>
  );
};
const LoadCard: React.FC<{ t: Row; ld: Row | undefined; req: number; nCourses: number; placed: number; subs: number; dept: string | undefined; edit: boolean; busy: boolean; onSave: (tid: string, w: string, d: string) => void }> = ({ t, ld, req, nCourses, placed, subs, dept, edit, busy, onSave }) => { const th = useTheme(); const st = useThemedStyles(mk_st); 
  const [w, setW] = useState(ld ? String(ld["weekly_max"]) : "");
  const [d, setD] = useState(ld ? String(ld["daily_max"]) : "");
  const over = ld && req > ld["weekly_max"];
  return (
    <View style={st.item}>
      <AppText weight="bold" color={th.s.ink} style={{ fontSize: 13.5, lineHeight: 21 }}>{t["full_name"]}{t["has_account"] === false ? tr("wp5.Settings.95") : ""}</AppText>
      <AppText color={th.s.text2} style={{ fontSize: 12, lineHeight: 18 }}>{dept ?? "—"} — {t["status"] === "active" ? tr("wp5.Settings.96") : tr("wp5.Settings.97")}</AppText>
      <AppText color={th.s.text2} style={{ fontSize: 12, lineHeight: 18 }}>{tr("wp5.Settings.98")}{nCourses ? LTR(req) : tr("wp5.Settings.99")}{tr("wp5.Settings.100", { v0: LTR(placed) })}{nCourses ? LTR(Math.max(0, req - placed)) : "—"}{tr("wp5.Settings.101", { v0: LTR(subs) })}</AppText>
      <View style={st.wrap}>
        {!ld && nCourses > 0 ? <SBadge label={tr("wp5.Settings.102")} tone="danger" /> : null}
        {over ? <SBadge label={tr("wp5.Settings.103", { v0: req - ld!["weekly_max"] })} tone="danger" /> : null}
      </View>
      {edit ? (
        <>
          <TextField label={tr("wp5.Settings.104")} keyboardType="number-pad" ltr value={w} onChangeText={(v) => setW(v.replace(/[^0-9]/g, ""))} />
          <TextField label={tr("wp5.Settings.105")} keyboardType="number-pad" ltr value={d} onChangeText={(v) => setD(v.replace(/[^0-9]/g, ""))} />
          <StaffActions><StaffBtn title={tr("wp5.Settings.106")} variant="secondary" disabled={busy} onPress={() => onSave(t["id"], w, d)} /></StaffActions>
        </>
      ) : <AppText color={th.s.text2} style={{ fontSize: 12, lineHeight: 18 }}>{tr("wp5.Settings.107")}{ld ? LTR(ld["weekly_max"]) : tr("wp5.Settings.108")}{tr("wp5.Settings.109")}{ld ? LTR(ld["daily_max"]) : tr("wp5.Settings.108")}</AppText>}
    </View>
  );
};

const Availability: React.FC<{ school: string; edit: boolean }> = ({ school, edit }) => { const th = useTheme(); const st = useThemedStyles(mk_st); 
  const setup = useLoad(() => fetchDaySetup(school), [school]);
  const teachers = useLoad(() => fetchTeacherOptions(school), [school]);
  const list = useLoad(() => fetchUnavailability(school), [school]);
  const today = todayISO();
  const [f, setF] = useState({ teacher: "", kind: "last2", day: "", period: "", hard: "1", from: "", to: "", reason: "" });
  const [filter, setFilter] = useState("");
  const { busy, run, node, setMsg } = useRunner();
  const lessons = (setup.data?.periods ?? []).filter((p) => p["kind"] === "lesson");
  const rows = (list.data ?? []).filter((u) => !filter || u["teacher_id"] === filter);
  const bad = (t: string) => setMsg({ tone: "error", t });
  return (
    <Group title={tr("wp5.Settings.139")} hint={tr("wp5.Settings.140", { v0: list.data?.length ?? 0 })}>
      {!edit ? <ViewOnly /> : null}
      <Hint>{tr("wp5.Settings.110")}</Hint>
      {node}
      {edit ? (
        <View style={{ gap: 10 }}>
          <SelectField label={tr("wp5.Settings.111")} value={f.teacher} placeholder={tr("wp5.Settings.112")} options={teachers.data ?? []} onChange={(v) => setF({ ...f, teacher: v })} />
          <SelectField label={tr("wp5.Settings.113")} value={f.kind} options={Object.entries(UNAV_KIND).map(([k, l]) => ({ value: k, label: l }))} onChange={(v) => setF({ ...f, kind: v })} />
          <SelectField label={tr("wp5.Settings.114")} value={f.day} placeholder={f.kind === "day" || f.kind === "period" ? tr("wp5.Settings.115") : tr("wp5.Settings.116")} options={[{ value: "", label: f.kind === "day" || f.kind === "period" ? tr("wp5.Settings.115") : tr("wp5.Settings.116") }, ...(setup.data?.studyDays ?? []).map((d) => ({ value: String(d), label: DAY_NAMES[d]! }))]} onChange={(v) => setF({ ...f, day: v })} />
          {f.kind === "period" ? <SelectField label={tr("wp5.Settings.117")} value={f.period} placeholder={tr("wp5.Settings.118")} options={lessons.map((p) => ({ value: p["id"], label: p["name"] }))} onChange={(v) => setF({ ...f, period: v })} /> : null}
          <SelectField label={tr("wp5.Settings.119")} value={f.hard} options={[{ value: "1", label: tr("wp5.Settings.120") }, { value: "0", label: tr("wp5.Settings.121") }]} onChange={(v) => setF({ ...f, hard: v })} />
          <DateField label={tr("wp5.Settings.122")} value={f.from} min={today} onChange={(v) => setF({ ...f, from: v })} placeholder={tr("wp5.Settings.123")} />
          <DateField label={tr("wp5.Settings.124")} value={f.to} onChange={(v) => setF({ ...f, to: v })} placeholder={tr("wp5.Settings.123")} />
          <TextField label={tr("wp5.Settings.125")} value={f.reason} onChangeText={(v) => setF({ ...f, reason: v })} />
          <StaffActions>
            <StaffBtn title={tr("wp5.Settings.126")} disabled={busy} onPress={async () => {
              if (!f.teacher) return bad(tr("wp5.Settings.127"));
              if (f.kind === "period" && (!f.period || f.day === "")) return bad(tr("wp5.Settings.128"));
              if (f.kind === "day" && f.day === "") return bad(tr("wp5.Settings.129"));
              if (f.from && f.to && f.to < f.from) return bad(tr("wp5.Settings.130"));
              await run(() => addUnavailability({ school_id: school, teacher_id: f.teacher, kind: f.kind, day: f.day === "" ? null : Number(f.day), period_id: f.kind === "period" ? f.period : null, hard: f.hard === "1", valid_from: f.from || null, valid_to: f.to || null, reason: f.reason.trim() || null }), tr("wp5.Settings.131"), list.reload);
            }} />
          </StaffActions>
        </View>
      ) : null}
      <SelectField label={tr("wp5.Settings.132")} value={filter} options={[{ value: "", label: tr("wp5.Settings.133") }, ...(teachers.data ?? [])]} onChange={setFilter} />
      {list.loading ? <DataState loading /> : list.error ? <DataState error onRetry={list.reload} /> : rows.map((u) => (
        <View key={u["id"]} style={st.item}>
          <AppText color={th.s.ink} style={{ fontSize: 13, lineHeight: 20 }}>
            <AppText weight="bold" color={th.s.ink}>{u["teachers"]?.full_name}</AppText> — {UNAV_KIND[u["kind"]] ?? u["kind"]}{u["kind"] === "period" ? ` (${u["periods"]?.name})` : ""} — {u["day"] == null ? tr("wp5.Settings.116") : DAY_NAMES[u["day"]]}
          </AppText>
          <View style={st.wrap}>
            <SBadge label={u["hard"] ? tr("wp5.Settings.134") : tr("wp5.Settings.135")} tone={u["hard"] ? "danger" : "muted"} />
            {u["valid_to"] && u["valid_to"] < today ? <SBadge label={tr("wp5.Settings.136")} tone="muted" /> : null}
          </View>
          {u["valid_from"] || u["valid_to"] ? <Hint>{LTR(u["valid_from"] ?? "…")} ← {LTR(u["valid_to"] ?? "…")}</Hint> : null}
          {u["reason"] ? <Hint>— {u["reason"]}</Hint> : null}
          {edit ? <StaffActions><StaffBtn title={tr("wp5.Settings.23")} variant="ghost" disabled={busy} onPress={() => run(() => deleteUnavailability(u["id"]), tr("wp5.Settings.137"), list.reload)} /></StaffActions> : null}
        </View>
      ))}
      {!list.loading && !list.error && !rows.length ? <Hint>{tr("wp5.Settings.138")}</Hint> : null}
    </Group>
  );
};

const SubPolicy: React.FC<{ school: string; edit: boolean }> = ({ school, edit }) => {
  const q = useLoad(() => fetchDaySetup(school), [school]);
  const { busy, run, node } = useRunner();
  const on = (q.data?.settings?.["subs_in_daily"] as boolean | undefined) ?? true;
  return (
    <Group title={tr("wp5.Settings.143")}>
      {!edit ? <ViewOnly /> : null}
      {node}
      <Toggle label={tr("wp5.Settings.141")} on={on} disabled={!edit || busy || !q.data} onPress={() => run(() => saveSubsInDaily(school, q.data?.studyDays ?? [0, 1, 2, 3, 4], !on), tr("wp5.Settings.22"), q.reload)} />
      <Hint>{tr("wp5.Settings.142")}</Hint>
    </Group>
  );
};

const mk_st = (th: Theme) => StyleSheet.create({
  gh: { flexDirection: "row", alignItems: "center", gap: 8 },
  wrap: { flexDirection: "row", flexWrap: "wrap", gap: 6 },
  item: { gap: 8, borderRadius: 16, borderWidth: 1, borderColor: th.s.border, padding: 12 },
  tg: { paddingHorizontal: 12, minHeight: 34, borderRadius: 999, backgroundColor: dk(th, "#E6F3EE", "bg"), alignItems: "center", justifyContent: "center", paddingVertical: 4 },
  tgOn: { backgroundColor: th.s.primary },
});
