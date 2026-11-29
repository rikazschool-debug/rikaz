import React, { useEffect, useMemo, useState } from "react";
import { View } from "react-native";
import { AppText, Notice } from "../../../components/ui";
import { DateField } from "../../../components/DateField";
import { SelectField } from "../../../components/SelectField";
import { DataState } from "../../../components/StudentKit";
import { StaffList, useRunner, useStaffAsk } from "../../../components/staff/StaffKit";
import { useLoad } from "../../../hooks/useLoad";
import { useAuth } from "../../../hooks/useAuth";
import { T } from "../../../theme/teacher";
import {
  DAY_NAMES, activateTimetable, addSlot, applyFilter, byCell, createDraft, deleteSlot, discardDraft, dowOf, fetchApprovedAssignments, fetchCurrentTimetable, fetchDaySetup, fetchMyTeacherIds, fetchOptions,
  fetchScope, fetchSlots, fetchTimetables, fetchWeekSubs, publishTimetable, setPinned, slotLabel, startRevision, todayISO, validateTimetable, weekDates, type Row,
} from "../../../api/staff-schedule";
import { canDraft, isDraftEditor, sawWholeSchedule } from "../../../lib/staffCaps.schedule";
import { Banner, DayGrid, FormSheet, Hint, SBadge, SlotCard, StaffActions, StaffBtn, Title } from "./bits";
import { GenerateSheet } from "./GenerateSheet";
import { TextField } from "../../../components/ui";
import { SCard } from "../../../components/student/SKit";

const TT_KINDS: Record<string, string> = { basic: "الجدول الأساسي", prep: "الجدول التمهيدي", summer: "الجدول الصيفي", winter: "الجدول الشتوي", ramadan: "جدول رمضان" };

/** خيارات «عرض حسب»: كل الحصص / الشعب / المعلمون / القاعات (Filter في الويب). */
function filterOptions(slots: Row[], o: { sectionsOnly?: boolean; withRooms?: boolean }) {
  const secs = [...new Map(slots.map((s) => [s["section_id"], slotLabel(s).section])).entries()];
  const tchs = [...new Map(slots.map((s) => [s["teacher_id"], slotLabel(s).teacher])).entries()];
  const rms = [...new Map(slots.filter((s) => s["room_id"]).map((s) => [s["room_id"], slotLabel(s).room])).entries()];
  return [
    { value: "", label: "كل الحصص" },
    ...secs.map(([id, n]) => ({ value: `s:${id}`, label: `شعبة ${n}` })),
    ...(o.sectionsOnly ? [] : tchs.map(([id, n]) => ({ value: `t:${id}`, label: `المعلم: ${n || "معلم"}` }))),
    ...(o.withRooms ? rms.map(([id, n]) => ({ value: `r:${id}`, label: `القاعة: ${n}` })) : []),
  ];
}
const NONE: Row[] = [];

type Ctx = { school: string; role: string; userId: string; departmentId: string | null; perms: Record<string, boolean> | null };

/** تبويب «الجدول»: المحرر (مسودات/نشر/توليد) لمن يملك schedule_drafts.*، وإلا العارض للجدول المنشور. */
export const TimetableTab: React.FC<Ctx> = (c) => (isDraftEditor(c.role, c.perms) ? <Manager {...c} /> : <Viewer {...c} />);

/* ============ العارض: الجدول المنشور حسب النطاق ============ */
const Viewer: React.FC<Ctx> = ({ school, role, userId, departmentId, perms }) => {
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
    role === "vice_principal" && scope.data?.length === 0 ? <DataState empty emptyTitle="لم يُحدد نطاقك بعد" emptyHint="يحدد مدير المدرسة الأقسام والمعلمين الذين يشملهم نطاقك من «الإعداد الأكاديمي ← نطاق الوكلاء والمشرفين»." />
    : role === "supervisor" && scope.data?.length === 0 ? <DataState empty emptyTitle="لم يُسند إليك معلمون بعد" emptyHint="يُسند مدير المدرسة المعلمين للمشرف من «الإعداد الأكاديمي ← نطاق الوكلاء والمشرفين»." />
    : role === "dept_head" && !departmentId ? <DataState empty emptyTitle="لم يُسند إليك قسم بعد" emptyHint="يحدد مالك المؤسسة قسمك من المستخدمين والأدوار." />
    : !cur.data ? <DataState empty emptyTitle="لا يوجد جدول منشور ساري لهذا التاريخ" />
    : slots.loading ? <DataState loading />
    : !base.length ? <DataState empty emptyTitle="لا توجد حصص ضمن صلاحيتك في هذا الجدول" /> : null;
  return (
    <View style={{ gap: 12 }}>
      <Hint>الجدول المنشور الساري في الأسبوع المحدد، مع التبديلات اليومية.</Hint>
      <DateField label="الأسبوع الذي يتضمن" value={date} onChange={(v) => v && setDate(v)} />
      {needsFilter && base.length > 0 ? <SelectField label="عرض" value={filter} options={filterOptions(base, {})} onChange={setFilter} /> : null}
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
          <Title>حصص التغطية المسندة إليك هذا الأسبوع</Title>
          {myCover.map((x) => { const s = allSlots.get(x["slot_id"]); const l = s ? slotLabel(s) : null; return <AppText key={x["id"]} color={T.text2} style={{ fontSize: 12.5, lineHeight: 19 }}>{x["date"]} — {s?.["periods"]?.name} — {l?.subject} — {l?.section}</AppText>; })}
          <Hint>التغطية لا تمنحك صلاحية إدارة المقرر أو درجاته.</Hint>
        </SCard>
      ) : null}
      {!perms || !Object.keys(perms).some((k) => k.startsWith("schedule_drafts.") && perms[k]) ? <Notice tone="info">عرض فقط. الإعداد والتوليد والنشر لمدير المدرسة.</Notice> : null}
    </View>
  );
};

/* ============ المحرر: مسودات، تحرير، توليد، فحص، نشر، إصدارات ============ */
const Manager: React.FC<Ctx> = ({ school, role, perms }) => {
  const can = (a: "view" | "create" | "edit" | "generate" | "publish" | "revise") => canDraft(role, perms, a);
  const setup = useLoad(() => fetchDaySetup(school), [school]);
  const tts = useLoad(() => fetchTimetables(school), [school]);
  const years = useLoad(() => fetchOptions("academic_years", "name", school), [school]);
  const terms = useLoad(() => fetchOptions("terms", "name", school), [school]);
  const [sel, setSel] = useState("");
  const [nf, setNf] = useState({ name: "الجدول الأساسي", year: "", term: "", kind: "basic" });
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
  const validate = async () => { if (tt) await run(async () => setProblems(await validateTimetable(tt["id"])), "تم فحص الجدول"); };

  if (setup.loading || tts.loading) return <DataState loading />;
  if (setup.error || tts.error) return <DataState error onRetry={() => { setup.reload(); tts.reload(); }} />;
  const d = setup.data!;
  if (!d.periods.some((p) => p["kind"] === "lesson")) return <DataState empty emptyTitle="أضف الحصص أولًا" emptyHint="من تبويب «الإعدادات» حدّد أيام الدراسة والحصص." />;
  const isDraft = tt?.["status"] === "draft";
  const shown = applyFilter(slots.data ?? [], filter);
  const cells = byCell(shown);
  const ttLabel = (t: Row) => `${TT_KINDS[t["kind"] as string] ?? ""} — ` + (t["status"] === "draft" ? (t["based_on"] ? "مسودة تعديل" : "مسودة") : `منشور — إصدار ${t["version"]}${t["is_active"] ? " — الجدول المعتمد حالياً" : ""}`);
  const activeTt = tts.data?.find((t) => t["is_active"]);
  const activate = async (t: Row) => {
    if (!(await ask.confirm("اعتماد الجدول", activeTt ? `اعتماد «${t["name"]}» بدل «${activeTt["name"]}»؟ سيصبح وحده الجدول الظاهر في الحصص والبدلاء والمناوبات، ولا يُحذف أي جدول.` : `اعتماد «${t["name"]}» جدولًا تشغيليًا للمدرسة؟`))) return;
    await run(() => activateTimetable(t["id"]), "اعتُمد الجدول", refresh);
  };
  const problemBySlot = new Map((problems ?? []).filter((p) => p["slot_id"]).map((p) => [p["slot_id"], p["message"]]));
  const curDay = day ?? d.studyDays[0] ?? 0;
  const canEditSlots = isDraft && can("edit");
  const creating = nf;
  return (
    <View style={{ gap: 12 }}>
      <Hint>الجدول والبدلاء والإعدادات في مكان واحد. المسودة لا تظهر للمعلمين والطلاب والأسر حتى تنشرها.</Hint>
      {node}
      <SCard>
        <SelectField label="الجدول / الإصدار" value={sel} placeholder="لا توجد جداول بعد" options={(tts.data ?? []).map((t) => ({ value: t["id"], label: `${t["name"]} — ${ttLabel(t)}` }))} onChange={setSel} />
        {tt ? (
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
            <SBadge label={isDraft ? "✎ مسودة — غير منشورة" : `✓ منشور — إصدار ${tt["version"]}`} tone={isDraft ? "amber" : "mint"} />
            {tt["is_active"] ? <SBadge label={`★ الجدول المعتمد حالياً${tt["activated_at"] ? ` — منذ ${String(tt["activated_at"]).slice(0, 10)}` : ""}`} tone="primary" /> : null}
          </View>
        ) : null}
        <StaffActions>
          <StaffBtn title="الجداول والإصدارات" variant="secondary" onPress={() => setVersions((v) => !v)} />
          {tt && !isDraft && !tt["is_active"] && can("publish") ? <StaffBtn title="اعتماد الجدول" disabled={busy} onPress={() => activate(tt)} /> : null}
        </StaffActions>
      </SCard>
      {tts.data && tts.data.length > 0 && !activeTt ? <Banner>لا يوجد جدول معتمد لهذه المدرسة؛ لن تظهر الحصص للمعلمين والطلاب ولا في البدلاء والمناوبات حتى تعتمد جدولًا منشورًا.</Banner> : null}
      {versions ? (
        <SCard>
          <Title>الإصدارات والمسودات</Title>
          {(tts.data ?? []).map((t) => (
            <SCard key={t["id"]} onPress={() => setSel(t["id"])} label={t["name"]} style={t["id"] === sel ? { borderWidth: 1.5, borderColor: T.primary } : undefined}>
              <AppText weight="bold" color={T.ink} style={{ fontSize: 13.5, lineHeight: 21 }}>{t["name"]}</AppText>
              <AppText color={T.text2} style={{ fontSize: 12, lineHeight: 18 }}>{ttLabel(t)}</AppText>
            </SCard>
          ))}
          {!tts.data?.length ? <Hint>لا توجد جداول بعد.</Hint> : null}
          {can("create") ? (
            <View style={{ gap: 10, marginTop: 6 }}>
              <Title>إنشاء مسودة</Title>
              <SelectField label="نوع الجدول" value={creating.kind} options={Object.entries(TT_KINDS).map(([k, l]) => ({ value: k, label: l }))} onChange={(k) => setNf({ ...nf, kind: k, name: TT_KINDS[k] ?? nf.name })} />
              <TextField label="اسم الجدول" value={nf.name} onChangeText={(v) => setNf({ ...nf, name: v })} />
              <SelectField label="السنة" value={nf.year} placeholder="— السنة الدراسية —" options={years.data ?? []} onChange={(v) => setNf({ ...nf, year: v })} />
              <SelectField label="الفصل الدراسي" value={nf.term} placeholder="— كل السنة —" options={[{ value: "", label: "— كل السنة —" }, ...(terms.data ?? [])]} onChange={(v) => setNf({ ...nf, term: v })} />
              <StaffActions>
                <StaffBtn title="إنشاء مسودة" disabled={busy} onPress={async () => {
                  if (!nf.year) return setMsg({ tone: "error", t: "اختر السنة الدراسية" });
                  await run(async () => { const r = await createDraft(school, nf); setSel(r["id"]); setVersions(false); }, "أُنشئت المسودة", refresh);
                }} />
              </StaffActions>
            </View>
          ) : null}
        </SCard>
      ) : null}
      {!tts.data?.length && !versions ? <DataState empty emptyTitle="لا يوجد جدول بعد" emptyHint="افتح «الإصدارات» وأنشئ مسودة للسنة الدراسية." /> : null}
      {tt ? (
        <>
          <SCard>
            <SelectField label="عرض حسب" value={filter} options={filterOptions(slots.data ?? [], { withRooms: true })} onChange={setFilter} />
            {isDraft ? (
              <>
                <DateField label="تاريخ السريان" value={eff} onChange={(v) => v && setEff(v)} />
                <StaffActions>
                  {can("generate") ? <StaffBtn title="توليد الجدول" disabled={busy} onPress={() => setGen(true)} /> : null}
                  <StaffBtn title="فحص الجدول" variant="secondary" disabled={busy} onPress={validate} />
                  {can("publish") ? <StaffBtn title="نشر" disabled={busy} onPress={async () => {
                    if (!(await ask.confirm("نشر الجدول", `نشر الجدول ليسري من ${eff}؟ سيُشعَر المعلمون والطلاب والأسر مرة واحدة.`, "نشر"))) return;
                    const ok = await run(async () => { const v = await publishTimetable(tt["id"], eff); setMsg({ tone: "success", t: `نُشر الإصدار ${v}` }); }, "نُشر الجدول", refresh);
                    if (!ok) await validate();
                  }} /> : null}
                  {can("edit") ? <StaffBtn title="تجاهل المسودة" variant="ghost" disabled={busy} onPress={async () => {
                    if (!(await ask.confirm("تجاهل المسودة", "تجاهل هذه المسودة؟ لا يتأثر الجدول المنشور.", "تجاهل"))) return;
                    await run(() => discardDraft(tt["id"]), "تم تجاهل المسودة", () => { setSel(""); refresh(); });
                  }} /> : null}
                </StaffActions>
              </>
            ) : can("revise") ? (
              <StaffActions>
                <StaffBtn title="نسخة تعديل" variant="secondary" disabled={busy} onPress={() => run(async () => { const id = await startRevision(tt["id"]); setSel(id); }, "فُتحت نسخة تعديل", refresh)} />
              </StaffActions>
            ) : null}
            <Hint>{slots.data?.length ?? 0} حصة{isDraft ? ` — ${(slots.data ?? []).filter((x) => x["pinned"]).length} مثبتة${can("edit") ? " — اضغط «+ حصة» للإضافة" : ""}` : ""}</Hint>
          </SCard>
          {problems ? (
            <Banner tone={problems.length ? "danger" : "ok"}>{problems.length ? `⚠ ${problems.length} مشكلة تمنع النشر` : "✓ لا توجد تعارضات أو متطلبات ناقصة"}</Banner>
          ) : null}
          {problems?.map((p, i) => <AppText key={i} color={T.text2} style={{ fontSize: 12.5, lineHeight: 19 }}>• {p["message"]}</AppText>)}
          {slots.loading ? <DataState loading /> : slots.error ? <DataState error onRetry={slots.reload} /> : (
            <DayGrid days={d.studyDays} periods={d.periods} day={curDay} onDay={setDay} cell={(dd, p) => {
              const pd = p["days"] as number[] | null;
              if (pd && !pd.includes(dd)) return <AppText color="#6B7F79" style={{ fontSize: 12, lineHeight: 18 }}>— لا تُعقد</AppText>;
              const here = cells.get(`${dd}|${p["id"]}`) ?? NONE;
              return (
                <>
                  {here.map((s) => (
                    <SlotCard key={s["id"]} s={s} show={filter.startsWith("t:") ? ["section"] : filter.startsWith("s:") ? ["teacher"] : ["teacher", "section"]} problem={problemBySlot.get(s["id"])}>
                      {canEditSlots ? (
                        <StaffActions>
                          <StaffBtn title={s["pinned"] ? "إلغاء التثبيت" : "تثبيت الحصة"} variant="secondary" disabled={busy} onPress={() => run(() => setPinned(s["id"], !s["pinned"]), s["pinned"] ? "أُلغي التثبيت" : "ثُبّتت الحصة", refresh)} />
                          <StaffBtn title="حذف" variant="ghost" disabled={busy} onPress={() => run(() => deleteSlot(s["id"]), "حُذفت الحصة", refresh)} />
                        </StaffActions>
                      ) : null}
                    </SlotCard>
                  ))}
                  {canEditSlots ? <StaffBtn title={`+ حصة ${DAY_NAMES[dd]} ${p["name"]}`} variant="secondary" onPress={() => setAdding({ day: dd, period: p })} /> : null}
                </>
              );
            }} />
          )}
          <AddSlotSheet school={school} tt={tt} rooms={d.rooms} target={adding} filter={filter} onClose={() => setAdding(null)} onDone={refresh} />
          {isDraft && can("generate") ? <GenerateSheet tt={tt} open={gen} onClose={() => setGen(false)} onApplied={() => { refresh(); setProblems(null); }} /> : null}
        </>
      ) : null}
      {!can("create") && !can("edit") && !can("publish") && !can("generate") && !can("revise") ? <Notice tone="info">عرض فقط: لا تملك صلاحية تعديل الجدول.</Notice> : null}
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
    <FormSheet open={!!target} onClose={onClose} title={`إضافة حصة — ${target ? DAY_NAMES[target.day] : ""} — ${target?.period["name"] ?? ""}`}>
      <SelectField label="المقرر — الشعبة — المعلم المكلّف" value={pick} placeholder="— اختر —" onChange={setPick}
        options={opts.map((a) => ({ value: `${a["course_id"]}|${a["teacher_id"]}`, label: `${a["courses"]?.subjects?.name} — ${a["courses"]?.sections?.grades?.name}/${a["courses"]?.sections?.name} — ${a["teachers"]?.full_name}` }))} />
      {!asg.loading && !opts.length ? <Hint>لا توجد تكليفات معتمدة مطابقة. اعتمد التكليفات من صفحة المقررات.</Hint> : null}
      {rooms.length > 0 ? <SelectField label="القاعة (اختياري)" value={room} placeholder="—" onChange={setRoom} options={[{ value: "", label: "—" }, ...rooms.map((r) => ({ value: r["id"], label: r["name"] }))]} /> : null}
      {err ? <Notice tone="error">{err}</Notice> : null}
      {node}
      <StaffActions>
        <StaffBtn title="إضافة" disabled={busy} onPress={async () => {
          const a = opts.find((x) => `${x["course_id"]}|${x["teacher_id"]}` === pick);
          if (!a || !target) return setErr("اختر المقرر والمعلم");
          const ok = await run(() => addSlot({ timetable_id: tt["id"], school_id: school, day: target.day, period_id: target.period["id"], course_id: a["course_id"], section_id: a["courses"].section_id, teacher_id: a["teacher_id"], room_id: room || null }), "أضيفت الحصة");
          if (ok) { onDone(); onClose(); }
        }} />
        <StaffBtn title="إلغاء" variant="secondary" onPress={onClose} />
      </StaffActions>
    </FormSheet>
  );
};
