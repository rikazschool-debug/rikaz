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
import { T } from "../../../theme/teacher";
import {
  DAY_NAMES, addPeriod, addRoom, addUnavailability, deleteUnavailability, deletePeriod, fetchDaySetup, fetchLoads, fetchOptions, fetchScopeCourses, fetchTeacherOptions, fetchUnavailability, fetchYearTerm,
  saveCourse, saveLoad, savePeriodDays, saveStudyDays, saveSubsInDaily, setRoomActive, todayISO, type DaySetup, type Row,
} from "../../../api/staff-schedule";
import { canSettingEdit, canSettingView, type SettingKey } from "../../../lib/staffCaps.schedule";
import { ChipPick, Hint, SBadge, StaffActions, StaffBtn, Title, LTR, hm } from "./bits";

const UNAV_KIND: Record<string, string> = { day: "يوم كامل", period: "حصة محددة", first: "أول حصة", last: "آخر حصة", last2: "آخر حصتين" };

const Group: React.FC<{ title: string; hint?: string; open?: boolean; children: React.ReactNode }> = ({ title, hint, open, children }) => {
  const [o, setO] = useState(!!open);
  return (
    <SCard>
      <Pressable accessibilityRole="button" accessibilityState={{ expanded: o }} accessibilityLabel={title} onPress={() => setO(!o)} style={st.gh}>
        <View style={{ flex: 1 }}>
          <AppText weight="extrabold" color={T.ink} style={{ fontSize: 14.5, lineHeight: 22 }}>{title}</AppText>
          {hint ? <AppText color="#6B7F79" style={{ fontSize: 12, lineHeight: 18 }}>{hint}</AppText> : null}
        </View>
        <ChevronDown size={20} color="#0F5145" style={o ? { transform: [{ rotate: "180deg" }] } : undefined} />
      </Pressable>
      {o ? <View style={{ gap: 10, marginTop: 6 }}>{children}</View> : null}
    </SCard>
  );
};
const ViewOnly: React.FC = () => <Notice tone="info">عرض فقط</Notice>;
const Toggle: React.FC<{ label: string; on: boolean; onPress?: () => void; disabled?: boolean }> = ({ label, on, onPress, disabled }) => (
  <Pressable accessibilityRole="button" accessibilityState={{ selected: on, disabled }} disabled={disabled} onPress={onPress} style={[st.tg, on && st.tgOn, disabled && { opacity: 0.6 }]}>
    <AppText weight={on ? "bold" : "medium"} color={on ? "#FFFFFF" : "#4E6760"} style={{ fontSize: 12.5, lineHeight: 19 }}>{label}</AppText>
  </Pressable>
);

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
          <SelectField label="السنة الدراسية" value={y} options={(yt.data?.years ?? []).map((x) => ({ value: x["id"], label: x["name"] }))} onChange={(v) => { setYear(v); setTerm(""); }} />
          <SelectField label="الفصل" value={term} options={[{ value: "", label: "كل السنة" }, ...terms.map((x) => ({ value: x["id"], label: x["name"] }))]} onChange={setTerm} />
          <Hint>متطلبات المقررات وأنصبة المعلمين مرتبطة بالسنة والفصل المختارين.</Hint>
        </SCard>
      ) : null}
      {needYT ? (y ? (
        <>
          {view("schedule_requirements") ? <CourseReqs school={school} year={y} term={term} edit={edit("schedule_requirements")} /> : null}
          {view("schedule_loads") ? <Loads school={school} year={y} term={term} edit={edit("schedule_loads")} /> : null}
        </>
      ) : <Hint>أضف سنة دراسية من الإعداد الأكاديمي أولًا.</Hint>) : null}
      {view("schedule_availability") ? <Availability school={school} edit={edit("schedule_availability")} /> : null}
      {view("schedule_sub_policy") ? <SubPolicy school={school} edit={edit("schedule_sub_policy")} /> : null}
      <Hint>إسناد المعلمين للمشرفين ونطاق الوكلاء صار في «الإعداد الأكاديمي ← نطاق الوكلاء والمشرفين».</Hint>
    </View>
  );
};

const DayAndRooms: React.FC<{ school: string; dayView: boolean; dayEdit: boolean; roomsView: boolean; roomsEdit: boolean }> = ({ school, dayView, dayEdit, roomsView, roomsEdit }) => {
  const q = useLoad(() => fetchDaySetup(school), [school]);
  const [p, setP] = useState({ name: "", start: "", end: "", kind: "lesson" });
  const [room, setRoom] = useState({ name: "", kind: "general", capacity: "" });
  const ask = useStaffAsk();
  const { busy, run, node, setMsg } = useRunner();
  if (!dayView && !roomsView) return null;
  if (q.loading) return <DataState loading />;
  if (q.error) return <DataState error onRetry={q.reload} />;
  const d = q.data as DaySetup;
  const kinds = [...new Set(["general", "معمل", "حاسب", "صالة رياضية", "فنية", ...d.rooms.map((r) => r["kind"] as string)])];
  const err = (t: string) => setMsg({ tone: "error", t });
  return (
    <>
      {node}
      {dayView ? (
        <Group title="اليوم الدراسي" hint={`${d.studyDays.length} أيام — ${d.periods.filter((x) => x["kind"] === "lesson").length} حصص`} open>
          {!dayEdit ? <ViewOnly /> : null}
          <Title>أيام الدراسة</Title>
          <View style={st.wrap}>
            {DAY_NAMES.map((n, i) => {
              const on = d.studyDays.includes(i);
              return <Toggle key={i} label={n} on={on} disabled={!dayEdit || busy} onPress={() => run(() => saveStudyDays(school, on ? d.studyDays.filter((x) => x !== i) : [...d.studyDays, i].sort()), "تم حفظ أيام الدراسة", q.reload)} />;
            })}
          </View>
          <Title>الحصص والفسح</Title>
          <Hint>الفسحة ليست حصة قابلة للتوزيع. حدد أيام الحصة إن كانت لا تُعقد كل يوم (يوم أقصر).</Hint>
          {d.periods.map((x) => {
            const pd = (x["days"] as number[] | null) ?? null;
            return (
              <View key={x["id"]} style={st.item}>
                <AppText color={T.ink} style={{ fontSize: 13, lineHeight: 20 }}>{x["sort_order"]}. {x["name"]}{x["kind"] === "break" ? " (فسحة)" : ""} {LTR(`${hm(x["start_time"])}–${hm(x["end_time"])}`)}</AppText>
                {x["kind"] === "lesson" ? (
                  <View style={st.wrap}>
                    {d.studyDays.map((dd) => {
                      const on = !pd || pd.includes(dd);
                      return <Toggle key={dd} label={DAY_NAMES[dd]!} on={on} disabled={!dayEdit || busy} onPress={() => {
                        const cur = pd ?? d.studyDays;
                        const next = on ? cur.filter((z) => z !== dd) : [...cur, dd].sort();
                        run(() => savePeriodDays(x["id"], next.length === d.studyDays.length && d.studyDays.every((z) => next.includes(z)) ? null : next), "تم الحفظ", q.reload);
                      }} />;
                    })}
                  </View>
                ) : null}
                {dayEdit ? <StaffActions><StaffBtn title="حذف" variant="ghost" disabled={busy} onPress={async () => { if (await ask.confirm("حذف الفترة", `حذف «${x["name"]}»؟`, "حذف")) await run(() => deletePeriod(x["id"]), "حُذفت", q.reload); }} /></StaffActions> : null}
              </View>
            );
          })}
          {!d.periods.length ? <Hint>لم تُضف حصص بعد.</Hint> : null}
          {dayEdit ? (
            <View style={{ gap: 10 }}>
              <Title>إضافة فترة</Title>
              <TextField label="الاسم" placeholder="الحصة الأولى" value={p.name} onChangeText={(v) => setP({ ...p, name: v })} />
              <TimeField showLabel label="البداية" value={p.start} onChange={(v) => setP({ ...p, start: v })} />
              <TimeField showLabel label="النهاية" value={p.end} onChange={(v) => setP({ ...p, end: v })} />
              <SelectField label="النوع" value={p.kind} options={[{ value: "lesson", label: "حصة" }, { value: "break", label: "فسحة" }]} onChange={(v) => setP({ ...p, kind: v })} />
              <StaffActions>
                <StaffBtn title="إضافة" disabled={busy} onPress={async () => {
                  if (!p.name || !p.start || !p.end) return err("أكمل بيانات الفترة");
                  if (p.end <= p.start) return err("وقت النهاية يجب أن يكون بعد البداية");
                  const next = Math.max(0, ...d.periods.map((x) => x["sort_order"] as number)) + 1;
                  await run(() => addPeriod({ school_id: school, sort_order: next, name: p.name, start_time: p.start, end_time: p.end, kind: p.kind }), "أضيفت الفترة", () => { setP({ name: "", start: p.end, end: "", kind: "lesson" }); q.reload(); });
                }} />
              </StaffActions>
            </View>
          ) : null}
        </Group>
      ) : null}
      {roomsView ? (
        <Group title="القاعات" hint={`${d.rooms.length} قاعة`}>
          {!roomsEdit ? <ViewOnly /> : null}
          {d.rooms.map((r) => (
            <View key={r["id"]} style={st.item}>
              <AppText color={T.ink} style={{ fontSize: 13, lineHeight: 20 }}>{r["name"]} — {r["kind"] === "general" ? "عادية" : r["kind"]}{r["capacity"] ? ` — ${r["capacity"]} مقعدًا` : ""}</AppText>
              {!r["is_active"] ? <SBadge label="غير متاحة" tone="danger" /> : null}
              {roomsEdit ? <StaffActions><StaffBtn title={r["is_active"] ? "إيقاف" : "تفعيل"} variant="ghost" disabled={busy} onPress={() => run(() => setRoomActive(r["id"], !r["is_active"]), "تم الحفظ", q.reload)} /></StaffActions> : null}
            </View>
          ))}
          {!d.rooms.length ? <Hint>لا توجد قاعات. القاعات مطلوبة فقط للمقررات التي تشترط قاعة متخصصة.</Hint> : null}
          {roomsEdit ? (
            <View style={{ gap: 10 }}>
              <Title>إضافة قاعة</Title>
              <TextField label="اسم القاعة" placeholder="معمل العلوم" value={room.name} onChangeText={(v) => setRoom({ ...room, name: v })} />
              <SelectField label="نوع القاعة" value={room.kind} options={kinds.map((k) => ({ value: k, label: k === "general" ? "عادية" : k }))} onChange={(v) => setRoom({ ...room, kind: v })} />
              <TextField label="السعة" keyboardType="number-pad" ltr value={room.capacity} onChangeText={(v) => setRoom({ ...room, capacity: v.replace(/[^0-9]/g, "") })} />
              <StaffActions>
                <StaffBtn title="إضافة" disabled={busy} onPress={async () => {
                  if (!room.name.trim()) return err("اكتب اسم القاعة");
                  await run(() => addRoom({ school_id: school, name: room.name.trim(), kind: room.kind.trim() || "general", capacity: room.capacity ? Number(room.capacity) : null }), "أضيفت القاعة", () => { setRoom({ name: "", kind: room.kind, capacity: "" }); q.reload(); });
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
  const save = (id: string, patch: Row) => run(() => saveCourse(id, patch), "تم الحفظ", q.reload);
  return (
    <Group title="متطلبات المقررات" hint={q.data ? `${q.data.length} مقرر${missing ? ` — ${missing} بلا تكليف ساري` : ""}` : ""}>
      {!edit ? <ViewOnly /> : null}
      <Hint>المعلم من التكليف المعتمد الساري فقط؛ لا يختار التوليد معلمًا غير مسند.</Hint>
      <TextField label="بحث المقررات" placeholder="بحث بالمقرر أو الشعبة" value={f} onChangeText={setF} />
      {node}
      {q.loading ? <DataState loading /> : q.error ? <DataState error onRetry={q.reload} /> : rows.map((c) => <CourseCard key={c["id"]} c={c} days={setup.data?.studyDays ?? []} kinds={kinds} edit={edit} busy={busy} save={save} />)}
      {!q.loading && !q.error && !rows.length ? <Hint>لا توجد مقررات لهذه السنة/الفصل.</Hint> : null}
    </Group>
  );
};
const CourseCard: React.FC<{ c: Row; days: number[]; kinds: string[]; edit: boolean; busy: boolean; save: (id: string, p: Row) => void }> = ({ c, days, kinds, edit, busy, save }) => {
  const [w, setW] = useState(String(c["weekly_periods"] ?? ""));
  const pr = (c["day_prefs"] as number[] | null) ?? [];
  return (
    <View style={st.item}>
      <AppText weight="bold" color={T.ink} style={{ fontSize: 13.5, lineHeight: 21 }}>{c["label"]}</AppText>
      <AppText color={c["live"].length ? T.text2 : T.danger} weight={c["live"].length ? "regular" : "bold"} style={{ fontSize: 12, lineHeight: 18 }}>{c["live"].length ? c["live"].map((a: Row) => a["teachers"]?.full_name).join("، ") : "⚠ لا يوجد تكليف ساري"}</AppText>
      {edit ? (
        <>
          <TextField label="حصص أسبوعية" keyboardType="number-pad" ltr value={w} onChangeText={(v) => setW(v.replace(/[^0-9]/g, ""))} onBlur={() => w !== "" && Number(w) !== c["weekly_periods"] && save(c["id"], { weekly_periods: Math.min(20, Number(w)) })} />
          <SelectField label="حد يومي" value={c["daily_max"] != null ? String(c["daily_max"]) : ""} options={[{ value: "", label: "بلا حد" }, ...[1, 2, 3].map((n) => ({ value: String(n), label: String(n) }))]} onChange={(v) => save(c["id"], { daily_max: v ? Number(v) : null })} />
          <SelectField label="قاعة متخصصة" value={c["room_kind"] ?? ""} options={[{ value: "", label: "لا يشترط" }, ...kinds.map((k) => ({ value: k, label: k }))]} onChange={(v) => save(c["id"], { room_kind: v || null })} />
          <Toggle label="حصتان متتاليتان" on={!!c["needs_double"]} disabled={busy} onPress={() => save(c["id"], { needs_double: !c["needs_double"] })} />
          <AppText color={T.text2} style={{ fontSize: 12, lineHeight: 18 }}>أيام مفضلة</AppText>
          <View style={st.wrap}>{days.map((dd) => { const on = pr.includes(dd); return <Toggle key={dd} label={DAY_NAMES[dd]!} on={on} disabled={busy} onPress={() => { const n = on ? pr.filter((x) => x !== dd) : [...pr, dd].sort(); save(c["id"], { day_prefs: n.length ? n : null }); }} />; })}</View>
        </>
      ) : (
        <AppText color={T.text2} style={{ fontSize: 12, lineHeight: 18 }}>
          حصص أسبوعية: {LTR(c["weekly_periods"] ?? 0)} — حد يومي: {c["daily_max"] ?? "بلا حد"} — {c["needs_double"] ? "حصتان متتاليتان — " : ""}قاعة: {c["room_kind"] ?? "لا يشترط"}{pr.length ? ` — مفضلة: ${pr.map((x) => DAY_NAMES[x]).join("، ")}` : ""}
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
    if (w === "" || d === "") return run(async () => { throw new Error("حدد النصاب الأسبوعي والحد اليومي معًا"); }, "");
    const cur = (data.data?.loads ?? []).find((x) => x["teacher_id"] === tid && (x["term_id"] ?? "") === term);
    await run(() => saveLoad(school, year, term, tid, Number(w), Number(d), cur ? cur["id"] : null), "حُفظ النصاب", data.reload);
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
  const refLabel = data.data?.ref ? (data.data.ref["status"] === "draft" ? "المسودة الحالية" : `الإصدار المنشور ${data.data.ref["version"]}`) : "— (لا يوجد جدول لهذه الفترة)";
  return (
    <Group title="أنصبة المعلمين" hint={data.data ? `${all.length} معلم${missingN ? ` — ${missingN} بنصاب غير محدد` : ""}` : ""}>
      {!edit ? <ViewOnly /> : null}
      <Hint>النصاب حد أقصى لا يُملأ بحصص غير مطلوبة. النصاب غير المحدد ليس صفرًا ولا مفتوحًا: يجب استكماله قبل التوليد. «الموزع» من {refLabel}. حصص البدلاء معروضة منفصلة ولا تُحسب ضمن النصاب الأسبوعي.</Hint>
      <TextField label="بحث المعلمين" placeholder="بحث بالاسم" value={f.q} onChangeText={(v) => setF({ ...f, q: v })} />
      <SelectField label="القسم" value={f.dept} options={[{ value: "", label: "كل الأقسام" }, ...(depts.data ?? [])]} onChange={(v) => setF({ ...f, dept: v })} />
      <SelectField label="الحالة" value={f.state} options={[{ value: "", label: "الكل" }, { value: "missing", label: "نصاب غير محدد" }, { value: "over", label: "المطلوب يتجاوز النصاب" }, { value: "none", label: "بلا مقررات" }]} onChange={(v) => setF({ ...f, state: v })} />
      {node}
      {data.loading || courses.loading ? <DataState loading /> : data.error ? <DataState error onRetry={data.reload} /> : rows.map((t) => (
        <LoadCard key={t["id"] + term} t={t} ld={loadOf(t["id"])} req={required.m.get(t["id"]) ?? 0} nCourses={required.n.get(t["id"]) ?? 0} placed={data.data!.placed.get(t["id"]) ?? 0} subs={data.data!.subN.get(t["id"]) ?? 0}
          dept={depts.data?.find((d) => d.value === t["department_id"])?.label} edit={edit} busy={busy} onSave={onSave} />
      ))}
    </Group>
  );
};
const LoadCard: React.FC<{ t: Row; ld: Row | undefined; req: number; nCourses: number; placed: number; subs: number; dept: string | undefined; edit: boolean; busy: boolean; onSave: (tid: string, w: string, d: string) => void }> = ({ t, ld, req, nCourses, placed, subs, dept, edit, busy, onSave }) => {
  const [w, setW] = useState(ld ? String(ld["weekly_max"]) : "");
  const [d, setD] = useState(ld ? String(ld["daily_max"]) : "");
  const over = ld && req > ld["weekly_max"];
  return (
    <View style={st.item}>
      <AppText weight="bold" color={T.ink} style={{ fontSize: 13.5, lineHeight: 21 }}>{t["full_name"]}{t["has_account"] === false ? " (بلا حساب دخول)" : ""}</AppText>
      <AppText color={T.text2} style={{ fontSize: 12, lineHeight: 18 }}>{dept ?? "—"} — {t["status"] === "active" ? "نشط" : "غير نشط"}</AppText>
      <AppText color={T.text2} style={{ fontSize: 12, lineHeight: 18 }}>
        المطلوب: {nCourses ? LTR(req) : "لم تُسند إليه مقررات"} — الموزع: {LTR(placed)} — المتبقي: {nCourses ? LTR(Math.max(0, req - placed)) : "—"} — بديل هذا الأسبوع: {LTR(subs)}
      </AppText>
      <View style={st.wrap}>
        {!ld && nCourses > 0 ? <SBadge label="⚠ غير محدد" tone="danger" /> : null}
        {over ? <SBadge label={`⚠ تجاوز ${req - ld!["weekly_max"]}`} tone="danger" /> : null}
      </View>
      {edit ? (
        <>
          <TextField label="النصاب الأسبوعي" keyboardType="number-pad" ltr value={w} onChangeText={(v) => setW(v.replace(/[^0-9]/g, ""))} />
          <TextField label="الحد اليومي" keyboardType="number-pad" ltr value={d} onChangeText={(v) => setD(v.replace(/[^0-9]/g, ""))} />
          <StaffActions><StaffBtn title="حفظ" variant="secondary" disabled={busy} onPress={() => onSave(t["id"], w, d)} /></StaffActions>
        </>
      ) : <AppText color={T.text2} style={{ fontSize: 12, lineHeight: 18 }}>النصاب الأسبوعي: {ld ? LTR(ld["weekly_max"]) : "غير محدد"} — الحد اليومي: {ld ? LTR(ld["daily_max"]) : "غير محدد"}</AppText>}
    </View>
  );
};

const Availability: React.FC<{ school: string; edit: boolean }> = ({ school, edit }) => {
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
    <Group title="توافر المعلمين" hint={`${list.data?.length ?? 0} قيد`}>
      {!edit ? <ViewOnly /> : null}
      <Hint>«آخر حصتين» تعني آخر حصتين تعليميتين في يوم المعلم دون الفسح، وتتكيف مع قِصر اليوم. القيد الإلزامي يمنع التوليد والتعديل اليدوي والتبديل المخالف؛ التفضيل يمكن مخالفته وتظهر المخالفة في المعاينة. هذه ليست إجازات موظفين.</Hint>
      {node}
      {edit ? (
        <View style={{ gap: 10 }}>
          <SelectField label="معلم القيد" value={f.teacher} placeholder="— المعلم —" options={teachers.data ?? []} onChange={(v) => setF({ ...f, teacher: v })} />
          <SelectField label="نوع القيد" value={f.kind} options={Object.entries(UNAV_KIND).map(([k, l]) => ({ value: k, label: l }))} onChange={(v) => setF({ ...f, kind: v })} />
          <SelectField label="يوم القيد" value={f.day} placeholder={f.kind === "day" || f.kind === "period" ? "— اليوم —" : "طوال الأسبوع"} options={[{ value: "", label: f.kind === "day" || f.kind === "period" ? "— اليوم —" : "طوال الأسبوع" }, ...(setup.data?.studyDays ?? []).map((d) => ({ value: String(d), label: DAY_NAMES[d]! }))]} onChange={(v) => setF({ ...f, day: v })} />
          {f.kind === "period" ? <SelectField label="حصة القيد" value={f.period} placeholder="— الحصة —" options={lessons.map((p) => ({ value: p["id"], label: p["name"] }))} onChange={(v) => setF({ ...f, period: v })} /> : null}
          <SelectField label="إلزامي أو تفضيل" value={f.hard} options={[{ value: "1", label: "إلزامي" }, { value: "0", label: "تفضيل" }]} onChange={(v) => setF({ ...f, hard: v })} />
          <DateField label="يسري من" value={f.from} min={today} onChange={(v) => setF({ ...f, from: v })} placeholder="اختياري" />
          <DateField label="يسري إلى" value={f.to} onChange={(v) => setF({ ...f, to: v })} placeholder="اختياري" />
          <TextField label="سبب القيد (اختياري)" value={f.reason} onChangeText={(v) => setF({ ...f, reason: v })} />
          <StaffActions>
            <StaffBtn title="إضافة القيد" disabled={busy} onPress={async () => {
              if (!f.teacher) return bad("اختر المعلم");
              if (f.kind === "period" && (!f.period || f.day === "")) return bad("اختر اليوم والحصة");
              if (f.kind === "day" && f.day === "") return bad("اختر اليوم");
              if (f.from && f.to && f.to < f.from) return bad("نهاية السريان قبل بدايته");
              await run(() => addUnavailability({ school_id: school, teacher_id: f.teacher, kind: f.kind, day: f.day === "" ? null : Number(f.day), period_id: f.kind === "period" ? f.period : null, hard: f.hard === "1", valid_from: f.from || null, valid_to: f.to || null, reason: f.reason.trim() || null }), "حُفظ القيد", list.reload);
            }} />
          </StaffActions>
        </View>
      ) : null}
      <SelectField label="تصفية القيود" value={filter} options={[{ value: "", label: "كل المعلمين" }, ...(teachers.data ?? [])]} onChange={setFilter} />
      {list.loading ? <DataState loading /> : list.error ? <DataState error onRetry={list.reload} /> : rows.map((u) => (
        <View key={u["id"]} style={st.item}>
          <AppText color={T.ink} style={{ fontSize: 13, lineHeight: 20 }}>
            <AppText weight="bold" color={T.ink}>{u["teachers"]?.full_name}</AppText> — {UNAV_KIND[u["kind"]] ?? u["kind"]}{u["kind"] === "period" ? ` (${u["periods"]?.name})` : ""} — {u["day"] == null ? "طوال الأسبوع" : DAY_NAMES[u["day"]]}
          </AppText>
          <View style={st.wrap}>
            <SBadge label={u["hard"] ? "🔒 إلزامي" : "☆ تفضيل"} tone={u["hard"] ? "danger" : "muted"} />
            {u["valid_to"] && u["valid_to"] < today ? <SBadge label="منتهٍ" tone="muted" /> : null}
          </View>
          {u["valid_from"] || u["valid_to"] ? <Hint>{LTR(u["valid_from"] ?? "…")} ← {LTR(u["valid_to"] ?? "…")}</Hint> : null}
          {u["reason"] ? <Hint>— {u["reason"]}</Hint> : null}
          {edit ? <StaffActions><StaffBtn title="حذف" variant="ghost" disabled={busy} onPress={() => run(() => deleteUnavailability(u["id"]), "حُذف القيد", list.reload)} /></StaffActions> : null}
        </View>
      ))}
      {!list.loading && !list.error && !rows.length ? <Hint>لا توجد قيود.</Hint> : null}
    </Group>
  );
};

const SubPolicy: React.FC<{ school: string; edit: boolean }> = ({ school, edit }) => {
  const q = useLoad(() => fetchDaySetup(school), [school]);
  const { busy, run, node } = useRunner();
  const on = (q.data?.settings?.["subs_in_daily"] as boolean | undefined) ?? true;
  return (
    <Group title="سياسة حصص البدلاء">
      {!edit ? <ViewOnly /> : null}
      {node}
      <Toggle label="تُحسب حصص التبديل ضمن الحد اليومي للمعلم (لا يُقترح بديل بلغ حده اليومي)" on={on} disabled={!edit || busy || !q.data} onPress={() => run(() => saveSubsInDaily(school, q.data?.studyDays ?? [0, 1, 2, 3, 4], !on), "تم الحفظ", q.reload)} />
      <Hint>حصص التبديل لا تُحسب ضمن النصاب الأسبوعي للجدول الأساسي، وتظهر منفصلة في الأنصبة.</Hint>
    </Group>
  );
};

const st = StyleSheet.create({
  gh: { flexDirection: "row", alignItems: "center", gap: 8 },
  wrap: { flexDirection: "row", flexWrap: "wrap", gap: 6 },
  item: { gap: 8, borderRadius: 16, borderWidth: 1, borderColor: "#E2E8F0", padding: 12 },
  tg: { paddingHorizontal: 12, minHeight: 34, borderRadius: 999, backgroundColor: "#E6F3EE", alignItems: "center", justifyContent: "center", paddingVertical: 4 },
  tgOn: { backgroundColor: "#0F5145" },
});
