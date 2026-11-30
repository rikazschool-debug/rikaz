import { DAYS_AR as DAY_NAMES } from "./ttModel";
import React, { useEffect, useMemo, useState } from "react";
import { View } from "react-native";
import { AppText, Notice } from "../../../components/ui";
import { DateField } from "../../../components/DateField";
import { SelectField } from "../../../components/SelectField";
import { DataState } from "../../../components/StudentKit";
import { StaffList, useRunner, useStaffAsk } from "../../../components/staff/StaffKit";
import { useLoad } from "../../../hooks/useLoad";
import { useAuth } from "../../../hooks/useAuth";
import { useTheme, useThemedStyles, type Theme } from "../../../theme/ThemeProvider";
import {
  activateTimetable, addSlot, applyFilter, byCell, createDraft, deleteSlot, discardDraft, dowOf, fetchApprovedAssignments, fetchCurrentTimetable, fetchDaySetup, fetchMyTeacherIds, fetchOptions,
  fetchScope, fetchSlots, fetchTimetables, fetchWeekSubs, publishTimetable, setPinned, slotLabel, startRevision, todayISO, validateTimetable, weekDates, type Row,
} from "../../../api/staff-schedule";
import { canDraft, isDraftEditor, sawWholeSchedule } from "../../../lib/staffCaps.schedule";
import { Banner, DayGrid, FormSheet, Hint, SBadge, SlotCard, StaffActions, StaffBtn, Title } from "./bits";
import { GenerateSheet } from "./GenerateSheet";
import { TextField } from "../../../components/ui";
import { SCard } from "../../../components/student/SKit";

import { tr } from "../../../i18n/tr";
import { lazy } from "../../../i18n/lazyobj";
const TT_KINDS: Record<string, string> = lazy(() => ({ basic: tr("wp5.Timetable.1"), prep: tr("wp5.Timetable.2"), summer: tr("wp5.Timetable.3"), winter: tr("wp5.Timetable.4"), ramadan: tr("wp5.Timetable.5") }));

/** خيارات «عرض حسب»: كل الحصص / الشعب / المعلمون / القاعات (Filter في الويب). */
function filterOptions(slots: Row[], o: { sectionsOnly?: boolean; withRooms?: boolean }) {
  const secs = [...new Map(slots.map((s) => [s["section_id"], slotLabel(s).section])).entries()];
  const tchs = [...new Map(slots.map((s) => [s["teacher_id"], slotLabel(s).teacher])).entries()];
  const rms = [...new Map(slots.filter((s) => s["room_id"]).map((s) => [s["room_id"], slotLabel(s).room])).entries()];
  return [
    { value: "", label: tr("wp5.Timetable.6") },
    ...secs.map(([id, n]) => ({ value: `s:${id}`, label: tr("wp5.Timetable.7", { n }) })),
    ...(o.sectionsOnly ? [] : tchs.map(([id, n]) => ({ value: `t:${id}`, label: tr("wp5.Timetable.9", { v0: n || tr("wp5.Timetable.8") }) }))),
    ...(o.withRooms ? rms.map(([id, n]) => ({ value: `r:${id}`, label: tr("wp5.Timetable.10", { n }) })) : []),
  ];
}
const NONE: Row[] = [];

type Ctx = { school: string; role: string; userId: string; departmentId: string | null; perms: Record<string, boolean> | null };

/** تبويب «الجدول»: المحرر (مسودات/نشر/توليد) لمن يملك schedule_drafts.*، وإلا العارض للجدول المنشور. */
export const TimetableTab: React.FC<Ctx> = (c) => (isDraftEditor(c.role, c.perms) ? <Manager {...c} /> : <Viewer {...c} />);

/* ============ العارض: الجدول المنشور حسب النطاق ============ */
const Viewer: React.FC<Ctx> = ({ school, role, userId, departmentId, perms }) => { const th = useTheme(); 
  const [date, setDate] = useState(todayISO());
  const [day, setDay] = useState<number | null>(null);
  const [filter, setFilter] = useState("");
  const whole = sawWholeSchedule(role, perms);
  const setup = useLoad(() => fetchDaySetup(school), [school]);
  const cur = useLoad(() => fetchCurrentTimetable(school, date), [school, date]);
  const slots = useLoad(() => fetchSlots(cur.data), [cur.data]);
  const week = useMemo(() => weekDates(date), [date]);
  const subs = useLoad(() => fetchWeekSubs(school, week[0]!, week[6]!), [school, week[0]]);
  const mine = useLoad(() => fetchMyTeacherIds(school, userId), [school, userId]);
  const scopedRole = role === "supervisor" || role === "vice_principal";
  const scope = useLoad(() => (scopedRole ? fetchScope(school, role, userId) : Promise.resolve([] as string[])), [school, role, userId]);
  useEffect(() => { setDay(null); }, [date]);

  if (setup.loading || cur.loading) return <DataState loading />;
  if (setup.error || cur.error) return <DataState error onRetry={() => { setup.reload(); cur.reload(); }} />;
  const d = setup.data!;
  let base = slots.data ?? [];
  if (role === "teacher" && !whole) base = base.filter((s) => mine.data?.includes(s["teacher_id"]));
  if (role === "supervisor") base = base.filter((s) => scope.data?.includes(s["teacher_id"]));
  const subBySlot = new Map((subs.data ?? []).map((x) => [`${x["slot_id"]}|${x["date"]}`, x]));
  const myCover = role === "teacher" ? (subs.data ?? []).filter((x) => mine.data?.includes(x["substitute_teacher_id"])) : [];
  const allSlots = new Map((slots.data ?? []).map((s) => [s["id"], s]));
  const shown = applyFilter(base, filter);
  const cells = byCell(shown);
  const needsFilter = whole || ["dept_head", "supervisor", "student_affairs", "vice_principal"].includes(role);
  const curDay = day ?? (d.studyDays.includes(dowOf(date)) ? dowOf(date) : d.studyDays[0] ?? 0);
  const empty =
    role === "vice_principal" && scope.data?.length === 0 ? <DataState empty emptyTitle={tr("wp5.Timetable.11")} emptyHint={tr("wp5.Timetable.12")} />
    : role === "supervisor" && scope.data?.length === 0 ? <DataState empty emptyTitle={tr("wp5.Timetable.13")} emptyHint={tr("wp5.Timetable.14")} />
    : role === "dept_head" && !departmentId ? <DataState empty emptyTitle={tr("wp5.Timetable.15")} emptyHint={tr("wp5.Timetable.16")} />
    : !cur.data ? <DataState empty emptyTitle={tr("wp5.Timetable.17")} />
    : slots.loading ? <DataState loading />
    : !base.length ? <DataState empty emptyTitle={tr("wp5.Timetable.18")} /> : null;
  return (
    <View style={{ gap: 12 }}>
      <Hint>{tr("wp5.Timetable.19")}</Hint>
      <DateField label={tr("wp5.Timetable.20")} value={date} onChange={(v) => v && setDate(v)} />
      {needsFilter && base.length > 0 ? <SelectField label={tr("wp5.Timetable.21")} value={filter} options={filterOptions(base, {})} onChange={setFilter} /> : null}
      {empty ?? (
        <DayGrid days={d.studyDays} periods={d.periods} day={curDay} onDay={setDay} cell={(dd, p) => (
          <>
            {(cells.get(`${dd}|${p["id"]}`) ?? NONE).map((s) => (
              <SlotCard key={s["id"]} s={s} show={role === "teacher" && !whole ? ["section"] : ["teacher", "section"]} sub={subBySlot.get(`${s["id"]}|${week[dd]}`)} />
            ))}
          </>
        )} />
      )}
      {myCover.length > 0 ? (
        <SCard>
          <Title>{tr("wp5.Timetable.22")}</Title>
          {myCover.map((x) => { const s = allSlots.get(x["slot_id"]); const l = s ? slotLabel(s) : null; return <AppText key={x["id"]} color={th.s.text2} style={{ fontSize: 12.5, lineHeight: 19 }}>{x["date"]} — {s?.["periods"]?.name} — {l?.subject} — {l?.section}</AppText>; })}
          <Hint>{tr("wp5.Timetable.23")}</Hint>
        </SCard>
      ) : null}
      {!perms || !Object.keys(perms).some((k) => k.startsWith("schedule_drafts.") && perms[k]) ? <Notice tone="info">{tr("wp5.Timetable.24")}</Notice> : null}
    </View>
  );
};

/* ============ المحرر: مسودات، تحرير، توليد، فحص، نشر، إصدارات ============ */
const Manager: React.FC<Ctx> = ({ school, role, perms }) => { const th = useTheme(); 
  const can = (a: "view" | "create" | "edit" | "generate" | "publish" | "revise") => canDraft(role, perms, a);
  const setup = useLoad(() => fetchDaySetup(school), [school]);
  const tts = useLoad(() => fetchTimetables(school), [school]);
  const years = useLoad(() => fetchOptions("academic_years", "name", school), [school]);
  const terms = useLoad(() => fetchOptions("terms", "name", school), [school]);
  const [sel, setSel] = useState("");
  const [nf, setNf] = useState({ name: tr("wp5.Timetable.1"), year: "", term: "", kind: "basic" });
  const [filter, setFilter] = useState("");
  const [eff, setEff] = useState(todayISO());
  const [day, setDay] = useState<number | null>(null);
  const [adding, setAdding] = useState<{ day: number; period: Row } | null>(null);
  const [gen, setGen] = useState(false);
  const [versions, setVersions] = useState(false);
  const [problems, setProblems] = useState<Row[] | null>(null);
  useEffect(() => { if (!sel && tts.data?.length) setSel(tts.data[0]!["id"]); }, [tts.data, sel]);
  const tt = tts.data?.find((t) => t["id"] === sel);
  const slots = useLoad(() => fetchSlots(tt?.["id"]), [tt?.["id"]]);
  useEffect(() => setProblems(null), [sel]);
  const ask = useStaffAsk();
  const { busy, run, node, setMsg } = useRunner();
  const refresh = () => { tts.reload(); slots.reload(); };
  const validate = async () => { if (tt) await run(async () => setProblems(await validateTimetable(tt["id"])), tr("wp5.Timetable.25")); };

  if (setup.loading || tts.loading) return <DataState loading />;
  if (setup.error || tts.error) return <DataState error onRetry={() => { setup.reload(); tts.reload(); }} />;
  const d = setup.data!;
  if (!d.periods.some((p) => p["kind"] === "lesson")) return <DataState empty emptyTitle={tr("wp5.Timetable.26")} emptyHint={tr("wp5.Timetable.27")} />;
  const isDraft = tt?.["status"] === "draft";
  const shown = applyFilter(slots.data ?? [], filter);
  const cells = byCell(shown);
  const ttLabel = (t: Row) => `${TT_KINDS[t["kind"] as string] ?? ""} — ` + (t["status"] === "draft" ? (t["based_on"] ? tr("wp5.Timetable.28") : tr("wp5.Timetable.29")) : tr("wp5.Timetable.31", { v0: t["version"], v1: t["is_active"] ? tr("wp5.Timetable.30") : "" }));
  const activeTt = tts.data?.find((t) => t["is_active"]);
  const activate = async (t: Row) => {
    if (!(await ask.confirm(tr("wp5.Timetable.32"), activeTt ? tr("wp5.Timetable.33", { v0: t["name"], v1: activeTt["name"] }) : tr("wp5.Timetable.34", { v0: t["name"] })))) return;
    await run(() => activateTimetable(t["id"]), tr("wp5.Timetable.35"), refresh);
  };
  const problemBySlot = new Map((problems ?? []).filter((p) => p["slot_id"]).map((p) => [p["slot_id"], p["message"]]));
  const curDay = day ?? d.studyDays[0] ?? 0;
  const canEditSlots = isDraft && can("edit");
  const creating = nf;
  return (
    <View style={{ gap: 12 }}>
      <Hint>{tr("wp5.Timetable.36")}</Hint>
      {node}
      <SCard>
        <SelectField label={tr("wp5.Timetable.37")} value={sel} placeholder={tr("wp5.Timetable.38")} options={(tts.data ?? []).map((t) => ({ value: t["id"], label: `${t["name"]} — ${ttLabel(t)}` }))} onChange={setSel} />
        {tt ? (
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
            <SBadge label={isDraft ? tr("wp5.Timetable.39") : tr("wp5.Timetable.40", { v0: tt["version"] })} tone={isDraft ? "amber" : "mint"} />
            {tt["is_active"] ? <SBadge label={tr("wp5.Timetable.42", { v0: tt["activated_at"] ? tr("wp5.Timetable.41", { v0: String(tt["activated_at"]).slice(0, 10) }) : "" })} tone="primary" /> : null}
          </View>
        ) : null}
        <StaffActions>
          <StaffBtn title={tr("wp5.Timetable.43")} variant="secondary" onPress={() => setVersions((v) => !v)} />
          {tt && !isDraft && !tt["is_active"] && can("publish") ? <StaffBtn title={tr("wp5.Timetable.32")} disabled={busy} onPress={() => activate(tt)} /> : null}
        </StaffActions>
      </SCard>
      {tts.data && tts.data.length > 0 && !activeTt ? <Banner>{tr("wp5.Timetable.44")}</Banner> : null}
      {versions ? (
        <SCard>
          <Title>{tr("wp5.Timetable.45")}</Title>
          {(tts.data ?? []).map((t) => (
            <SCard key={t["id"]} onPress={() => setSel(t["id"])} label={t["name"]} style={t["id"] === sel ? { borderWidth: 1.5, borderColor: th.s.primary } : undefined}>
              <AppText weight="bold" color={th.s.ink} style={{ fontSize: 13.5, lineHeight: 21 }}>{t["name"]}</AppText>
              <AppText color={th.s.text2} style={{ fontSize: 12, lineHeight: 18 }}>{ttLabel(t)}</AppText>
            </SCard>
          ))}
          {!tts.data?.length ? <Hint>{tr("wp5.Timetable.46")}</Hint> : null}
          {can("create") ? (
            <View style={{ gap: 10, marginTop: 6 }}>
              <Title>{tr("wp5.Timetable.47")}</Title>
              <SelectField label={tr("wp5.Timetable.48")} value={creating.kind} options={Object.entries(TT_KINDS).map(([k, l]) => ({ value: k, label: l }))} onChange={(k) => setNf({ ...nf, kind: k, name: TT_KINDS[k] ?? nf.name })} />
              <TextField label={tr("wp5.Timetable.49")} value={nf.name} onChangeText={(v) => setNf({ ...nf, name: v })} />
              <SelectField label={tr("wp5.Timetable.50")} value={nf.year} placeholder={tr("wp5.Timetable.51")} options={years.data ?? []} onChange={(v) => setNf({ ...nf, year: v })} />
              <SelectField label={tr("wp5.Timetable.52")} value={nf.term} placeholder={tr("wp5.Timetable.53")} options={[{ value: "", label: tr("wp5.Timetable.53") }, ...(terms.data ?? [])]} onChange={(v) => setNf({ ...nf, term: v })} />
              <StaffActions>
                <StaffBtn title={tr("wp5.Timetable.47")} disabled={busy} onPress={async () => {
                  if (!nf.year) return setMsg({ tone: "error", t: tr("wp5.Timetable.54") });
                  await run(async () => { const r = await createDraft(school, nf); setSel(r["id"]); setVersions(false); }, tr("wp5.Timetable.55"), refresh);
                }} />
              </StaffActions>
            </View>
          ) : null}
        </SCard>
      ) : null}
      {!tts.data?.length && !versions ? <DataState empty emptyTitle={tr("wp5.Timetable.56")} emptyHint={tr("wp5.Timetable.57")} /> : null}
      {tt ? (
        <>
          <SCard>
            <SelectField label={tr("wp5.Timetable.58")} value={filter} options={filterOptions(slots.data ?? [], { withRooms: true })} onChange={setFilter} />
            {isDraft ? (
              <>
                <DateField label={tr("wp5.Timetable.59")} value={eff} onChange={(v) => v && setEff(v)} />
                <StaffActions>
                  {can("generate") ? <StaffBtn title={tr("wp5.Timetable.60")} disabled={busy} onPress={() => setGen(true)} /> : null}
                  <StaffBtn title={tr("wp5.Timetable.61")} variant="secondary" disabled={busy} onPress={validate} />
                  {can("publish") ? <StaffBtn title={tr("wp5.Timetable.62")} disabled={busy} onPress={async () => {
                    if (!(await ask.confirm(tr("wp5.Timetable.63"), tr("wp5.Timetable.64", { eff }), tr("wp5.Timetable.62")))) return;
                    const ok = await run(async () => { const v = await publishTimetable(tt["id"], eff); setMsg({ tone: "success", t: tr("wp5.Timetable.65", { v: String(v) }) }); }, tr("wp5.Timetable.66"), refresh);
                    if (!ok) await validate();
                  }} /> : null}
                  {can("edit") ? <StaffBtn title={tr("wp5.Timetable.67")} variant="ghost" disabled={busy} onPress={async () => {
                    if (!(await ask.confirm(tr("wp5.Timetable.67"), tr("wp5.Timetable.68"), tr("wp5.Timetable.69")))) return;
                    await run(() => discardDraft(tt["id"]), tr("wp5.Timetable.70"), () => { setSel(""); refresh(); });
                  }} /> : null}
                </StaffActions>
              </>
            ) : can("revise") ? (
              <StaffActions>
                <StaffBtn title={tr("wp5.Timetable.71")} variant="secondary" disabled={busy} onPress={() => run(async () => { const id = await startRevision(tt["id"]); setSel(id); }, tr("wp5.Timetable.72"), refresh)} />
              </StaffActions>
            ) : null}
            <Hint>{slots.data?.length ?? 0}{tr("wp5.Timetable.73")}{isDraft ? tr("wp5.Timetable.75", { length: (slots.data ?? []).filter((x) => x["pinned"]).length, v1: can("edit") ? tr("wp5.Timetable.74") : "" }) : ""}</Hint>
          </SCard>
          {problems ? (
            <Banner tone={problems.length ? "danger" : "ok"}>{problems.length ? tr("wp5.Timetable.76", { length: problems.length }) : tr("wp5.Timetable.77")}</Banner>
          ) : null}
          {problems?.map((p, i) => <AppText key={i} color={th.s.text2} style={{ fontSize: 12.5, lineHeight: 19 }}>• {p["message"]}</AppText>)}
          {slots.loading ? <DataState loading /> : slots.error ? <DataState error onRetry={slots.reload} /> : (
            <DayGrid days={d.studyDays} periods={d.periods} day={curDay} onDay={setDay} cell={(dd, p) => {
              const pd = p["days"] as number[] | null;
              if (pd && !pd.includes(dd)) return <AppText color={th.x.subtitle} style={{ fontSize: 12, lineHeight: 18 }}>{tr("wp5.Timetable.78")}</AppText>;
              const here = cells.get(`${dd}|${p["id"]}`) ?? NONE;
              return (
                <>
                  {here.map((s) => (
                    <SlotCard key={s["id"]} s={s} show={filter.startsWith("t:") ? ["section"] : filter.startsWith("s:") ? ["teacher"] : ["teacher", "section"]} problem={problemBySlot.get(s["id"])}>
                      {canEditSlots ? (
                        <StaffActions>
                          <StaffBtn title={s["pinned"] ? tr("wp5.Timetable.79") : tr("wp5.Timetable.80")} variant="secondary" disabled={busy} onPress={() => run(() => setPinned(s["id"], !s["pinned"]), s["pinned"] ? tr("wp5.Timetable.81") : tr("wp5.Timetable.82"), refresh)} />
                          <StaffBtn title={tr("wp5.Timetable.83")} variant="ghost" disabled={busy} onPress={() => run(() => deleteSlot(s["id"]), tr("wp5.Timetable.84"), refresh)} />
                        </StaffActions>
                      ) : null}
                    </SlotCard>
                  ))}
                  {canEditSlots ? <StaffBtn title={tr("wp5.Timetable.85", { v0: DAY_NAMES[dd], v1: p["name"] })} variant="secondary" onPress={() => setAdding({ day: dd, period: p })} /> : null}
                </>
              );
            }} />
          )}
          <AddSlotSheet school={school} tt={tt} rooms={d.rooms} target={adding} filter={filter} onClose={() => setAdding(null)} onDone={refresh} />
          {isDraft && can("generate") ? <GenerateSheet tt={tt} open={gen} onClose={() => setGen(false)} onApplied={() => { refresh(); setProblems(null); }} /> : null}
        </>
      ) : null}
      {!can("create") && !can("edit") && !can("publish") && !can("generate") && !can("revise") ? <Notice tone="info">{tr("wp5.Timetable.86")}</Notice> : null}
      {ask.node}
    </View>
  );
};

const AddSlotSheet: React.FC<{ school: string; tt: Row; rooms: Row[]; target: { day: number; period: Row } | null; filter: string; onClose: () => void; onDone: () => void }> = ({ school, tt, rooms, target, filter, onClose, onDone }) => {
  const asg = useLoad(() => fetchApprovedAssignments(school, tt["year_id"]), [school, tt["year_id"]]);
  const [pick, setPick] = useState("");
  const [room, setRoom] = useState("");
  const [err, setErr] = useState<string | null>(null);
  const { busy, run, node } = useRunner();
  useEffect(() => { setPick(""); setErr(null); }, [target]);
  const opts = (asg.data ?? []).filter((a) => !filter || filter.startsWith("r:") || (filter.startsWith("s:") ? a["courses"]?.section_id === filter.slice(2) : a["teacher_id"] === filter.slice(2)));
  return (
    <FormSheet open={!!target} onClose={onClose} title={tr("wp5.Timetable.95", { v0: target ? DAY_NAMES[target.day] : "", v1: target?.period["name"] ?? "" })}>
      <SelectField label={tr("wp5.Timetable.87")} value={pick} placeholder={tr("wp5.Timetable.88")} onChange={setPick}
        options={opts.map((a) => ({ value: `${a["course_id"]}|${a["teacher_id"]}`, label: `${a["courses"]?.subjects?.name} — ${a["courses"]?.sections?.grades?.name}/${a["courses"]?.sections?.name} — ${a["teachers"]?.full_name}` }))} />
      {!asg.loading && !opts.length ? <Hint>{tr("wp5.Timetable.89")}</Hint> : null}
      {rooms.length > 0 ? <SelectField label={tr("wp5.Timetable.90")} value={room} placeholder="—" onChange={setRoom} options={[{ value: "", label: "—" }, ...rooms.map((r) => ({ value: r["id"], label: r["name"] }))]} /> : null}
      {err ? <Notice tone="error">{err}</Notice> : null}
      {node}
      <StaffActions>
        <StaffBtn title={tr("wp5.Timetable.91")} disabled={busy} onPress={async () => {
          const a = opts.find((x) => `${x["course_id"]}|${x["teacher_id"]}` === pick);
          if (!a || !target) return setErr(tr("wp5.Timetable.92"));
          const ok = await run(() => addSlot({ timetable_id: tt["id"], school_id: school, day: target.day, period_id: target.period["id"], course_id: a["course_id"], section_id: a["courses"].section_id, teacher_id: a["teacher_id"], room_id: room || null }), tr("wp5.Timetable.93"));
          if (ok) { onDone(); onClose(); }
        }} />
        <StaffBtn title={tr("wp5.Timetable.94")} variant="secondary" onPress={onClose} />
      </StaffActions>
    </FormSheet>
  );
};
