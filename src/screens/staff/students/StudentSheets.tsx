import React, { useState } from "react";
import { View } from "react-native";
import { AppText, TextField } from "../../../components/ui";
import { DataState } from "../../../components/StudentKit";
import { DateField } from "../../../components/DateField";
import { SelectField } from "../../../components/SelectField";
import { SBadge, SSearch } from "../../../components/student/SKit";
import { StaffActions, StaffBtn, useRunner, useStaffAsk } from "../../../components/staff/StaffKit";
import { fetchPlacements, fetchSectionOptions, fetchActiveEnrollment, fetchStudentLinks, linkGuardian, placeStudent, REL, saveStudent, searchGuardians, setPersonTag, STUDENT_STATUS, verifyLink, type Row, type StudentForm, type Tag } from "../../../api/staff-students";
import { useLoad } from "../../../hooks/useLoad";
import { dateAr, formatAcademicYearAr } from "./format";
import { useDebounced } from "./hooks";
import { Flags, KV, Panel, Sheet, Toggle, ltr } from "./kit";
import { T } from "../../../theme/teacher";

const ST: Record<string, string> = { active: "حالي", ended: "منتهٍ", transferred: "منقول", withdrawn: "منسحب", completed: "مكتمل" };
const placementLabel = (e?: Row | null) => (e ? `${e["sections"]?.grades?.name ?? ""} / شعبة ${e["sections"]?.name ?? ""}` : "");
const autoDn = (n: unknown) => { const w = String(n ?? "").trim().split(/\s+/).filter(Boolean); return w.length > 1 ? `${w[0]} ${w[w.length - 1]}` : (w[0] ?? ""); };

/** تعديل بيانات الطالب (RecordForm في الويب). الحقول والتسميات مطابقة؛ الاسم المعروض يتبع أول وآخر كلمة حتى يُعدَّل يدويا. */
export const StudentEditSheet: React.FC<{ row: Row | null; tags: Tag[]; rowTags: Tag[]; canTag: boolean; onClose: () => void; onSaved: () => void; onTagChanged: () => void }> = ({ row, tags, rowTags, canTag, onClose, onSaved, onTagChanged }) => (
  <Sheet visible={!!row} title="تعديل الطلاب" subtitle="أدخل البيانات ثم اضغط «حفظ». الحقول المطلوبة مميزة بنجمة." onClose={onClose} tall>
    {row ? <EditBody key={row["id"]} row={row} tags={tags} rowTags={rowTags} canTag={canTag} onSaved={onSaved} onClose={onClose} onTagChanged={onTagChanged} /> : null}
  </Sheet>
);
const EditBody: React.FC<{ row: Row; tags: Tag[]; rowTags: Tag[]; canTag: boolean; onSaved: () => void; onClose: () => void; onTagChanged: () => void }> = ({ row, tags, rowTags, canTag, onSaved, onClose, onTagChanged }) => {
  const s = (k: string) => (row[k] ?? "") as string;
  const [f, setF] = useState<StudentForm>({ full_name: s("full_name"), display_name: s("display_name") || autoDn(s("full_name")), national_id: s("national_id"), csmart_no: s("csmart_no"), birth_date: s("birth_date"), gender: s("gender"), email: s("email"), status: s("status") });
  const [touched, setTouched] = useState(!!row["display_name"] && row["display_name"] !== autoDn(row["full_name"]));
  const [mine, setMine] = useState<string[]>(rowTags.map((t) => t.id));
  const { busy, run, node, setMsg } = useRunner();
  const set = (k: keyof StudentForm, v: string) => setF((x) => ({ ...x, [k]: v, ...(k === "full_name" && !touched ? { display_name: autoDn(v) } : {}) }));
  const submit = async () => {
    if (!f.full_name.trim()) return setMsg({ tone: "error", t: "حقل «الاسم الرسمي الكامل» مطلوب" });
    if (!f.status) return setMsg({ tone: "error", t: "حقل «الحالة» مطلوب" });
    await run(() => saveStudent(row["id"], f), "تم الحفظ", () => { onSaved(); onClose(); });
  };
  const flip = async (t: Tag, on: boolean) => { try { await setPersonTag("student", row["id"], t.id, on); setMine((m) => (on ? [...m, t.id] : m.filter((x) => x !== t.id))); onTagChanged(); } catch (e) { setMsg({ tone: "error", t: (e as Error).message }); } };
  return (
    <>
      {node}
      {canTag ? (
        <Panel title="الوسوم" hint="(تُحفظ فور الضغط)">
          {tags.filter((t) => t.active || mine.includes(t.id)).length === 0 ? <AppText color="#6B7F79" style={{ fontSize: 12.5 }}>لا توجد وسوم لهذا النوع بعد — أضفها من قسم «الوسوم».</AppText> : tags.filter((t) => t.active || mine.includes(t.id)).map((t) => <Toggle key={t.id} label={t.name} on={mine.includes(t.id)} onChange={(on) => void flip(t, on)} />)}
        </Panel>
      ) : null}
      <TextField label="الاسم الرسمي الكامل *" value={f.full_name} onChangeText={(v) => set("full_name", v)} />
      <TextField label="الاسم المعروض (يُملأ تلقائيًا إن تُرك فارغًا)" value={f.display_name} onChangeText={(v) => { setTouched(true); set("display_name", v); }} />
      <TextField label="رقم هوية الطالب أو إقامته" value={f.national_id} onChangeText={(v) => set("national_id", v)} ltr keyboardType="number-pad" />
      <TextField label={"رقم الطالب الداخلي — C\u2011Smart"} value={f.csmart_no} onChangeText={(v) => set("csmart_no", v)} ltr />
      <DateField label="تاريخ الميلاد" value={f.birth_date} onChange={(v) => set("birth_date", v)} max={new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Riyadh" }).format(new Date())} />
      <SelectField label="الجنس" value={f.gender || null} options={[{ value: "male", label: "ذكر" }, { value: "female", label: "أنثى" }]} onChange={(v) => set("gender", v)} />
      <TextField label="بريد الطالب (اختياري)" value={f.email} onChangeText={(v) => set("email", v)} ltr keyboardType="email-address" autoCapitalize="none" />
      <SelectField label="الحالة *" value={f.status || null} options={STUDENT_STATUS} onChange={(v) => set("status", v)} />
      <StaffActions><StaffBtn title={busy ? "جارٍ الحفظ…" : "حفظ"} disabled={busy} onPress={() => void submit()} /><StaffBtn title="إلغاء" variant="secondary" onPress={onClose} /></StaffActions>
    </>
  );
};

/** التسكين: السجل الحالي والسابق + اختيار الشعبة (web: placement-history + student_place). */
export const PlaceSheet: React.FC<{ row: Row | null; school: string; onClose: () => void; onDone: () => void }> = ({ row, school, onClose, onDone }) => (
  <Sheet visible={!!row} title={`تسكين ${row?.["full_name"] ?? ""}`} onClose={onClose} tall>{row ? <PlaceBody row={row} school={school} onClose={onClose} onDone={onDone} /> : null}</Sheet>
);
const PlaceBody: React.FC<{ row: Row; school: string; onClose: () => void; onDone: () => void }> = ({ row, school, onClose, onDone }) => {
  const hist = useLoad(() => fetchPlacements(row["id"]), [row["id"]]);
  const secs = useLoad(() => fetchSectionOptions(school), [school]);
  const [section, setSection] = useState("");
  const ask = useStaffAsk();
  const { busy, run, node } = useRunner();
  const rows = hist.data ?? []; const cur = rows.find((r) => r.status === "active"); const past = rows.filter((r) => r !== cur);
  const submit = async () => {
    await run(async () => {
      if (!section) throw new Error("اختر الطالب والشعبة");
      const c = await fetchActiveEnrollment(row["id"]);
      if (c) {
        if (c["section_id"] === section) throw new Error("الطالب مسكّن في هذه الشعبة نفسها");
        if (!(await ask.confirm(`الطالب مسكّن حاليًا في ${placementLabel(c)}.`, "هل تريد تعديل التسكين؟ يُنهى التسكين الحالي ويُحفظ في السجل.", "نعم، عدّل التسكين"))) throw new Error("لم يتغير التسكين");
      }
      await placeStudent(row["id"], section);
    }, "تم التسكين", () => { onDone(); onClose(); });
  };
  return (
    <>
      {node}
      {hist.loading && !hist.data ? <DataState loading /> : hist.error ? <DataState error onRetry={hist.reload} /> : (
        <>
          {cur ? (
            <Panel title="التسكين الحالي">
              <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 10 }}>
                <KV k="المرحلة" v={cur.sections?.grades?.stages?.name} /><KV k="الصف" v={cur.sections?.grades?.name} /><KV k="الشعبة" v={cur.sections?.name} /><KV k="العام" v={formatAcademicYearAr(cur.academic_years?.name)} /><KV k="منذ" v={dateAr(cur.start_date ?? cur.created_at)} />
              </View>
            </Panel>
          ) : <AppText color="#6B7F79" style={{ fontSize: 12.5 }}>الطالب غير مسكّن حاليًا.</AppText>}
          {past.length ? (
            <Panel title={`التسكينات السابقة (${past.length})`}>
              {past.map((r) => <AppText key={r.id} color={T.text2} style={{ fontSize: 12, lineHeight: 19 }}>{`${placementLabel(r as unknown as Row)} · ${formatAcademicYearAr(r.academic_years?.name)} · ${dateAr(r.start_date ?? r.created_at)} ← ${dateAr(r.end_date)} · ${ST[r.status] ?? r.status}`}</AppText>)}
            </Panel>
          ) : null}
        </>
      )}
      <SelectField label="الشعبة *" value={section || null} options={(secs.data ?? []).map((s) => ({ value: s.id, label: `${s.grade} / ${s.name}` }))} onChange={setSection} />
      <AppText color="#6B7F79" style={{ fontSize: 12, lineHeight: 18 }}>يُنهى التسكين النشط السابق في نفس السنة تلقائيًا، ويُرفض إن امتلأت الشعبة.</AppText>
      <StaffActions><StaffBtn title={busy ? "جارٍ الحفظ…" : "حفظ"} disabled={busy} onPress={() => void submit()} /><StaffBtn title="إلغاء" variant="secondary" onPress={onClose} /></StaffActions>
      {ask.node}
    </>
  );
};

/** ولي الأمر والحساب: الأولياء المرتبطون وتوثيق العلاقة (StudentLinks في الويب). تبويب «المالية والنقل» وحساب الطالب (للمالك) غير مبنيين هنا. */
export const GuardianLinksSheet: React.FC<{ row: Row | null; canWrite: boolean; onClose: () => void; onChanged: () => void }> = ({ row, canWrite, onClose, onChanged }) => (
  <Sheet visible={!!row} title={row?.["full_name"] ?? ""} subtitle="ولي الأمر والحساب" onClose={onClose} tall>{row ? <LinksBody row={row} canWrite={canWrite} onChanged={onChanged} /> : null}</Sheet>
);
const LinksBody: React.FC<{ row: Row; canWrite: boolean; onChanged: () => void }> = ({ row, canWrite, onChanged }) => {
  const q = useLoad(() => fetchStudentLinks(row["id"]), [row["id"]]);
  const { busy, run, node } = useRunner();
  return (
    <>
      {node}
      <AppText weight="extrabold" color={T.ink} style={{ fontSize: 14 }}>أولياء الأمور</AppText>
      {q.loading && !q.data ? <DataState loading /> : q.error ? <DataState error onRetry={q.reload} /> : !q.data?.length ? <AppText color="#6B7F79" style={{ fontSize: 13 }}>لا يوجد ولي أمر مرتبط.</AppText> : q.data.map((l) => (
        <Panel key={l.id}>
          <AppText weight="bold" color={T.ink} style={{ fontSize: 14 }}>{l.guardians?.full_name}</AppText>
          <AppText color={T.text2} style={{ fontSize: 12.5 }}>{REL[l.relationship] ?? l.relationship}</AppText>
          <Flags items={[{ label: l.can_follow ? "متابعة" : "بلا متابعة" }, { label: l.can_pickup ? "مفوض بالاستلام" : "غير مفوض بالاستلام" }, l.verified ? { label: "موثّقة", tone: "mint" } : { label: "غير موثّقة", tone: "amber" }]} />
          {!l.verified && canWrite ? <StaffActions><StaffBtn title="توثيق العلاقة" disabled={busy} onPress={() => run(() => verifyLink(l.id), "وُثّقت العلاقة", () => { q.reload(); onChanged(); })} /></StaffActions> : null}
        </Panel>
      ))}
    </>
  );
};

/** أولياء الأمر المرتبطون + إضافة ولي أمر آخر (StudentGuardianLinks في الويب). للمعدِّل فقط (people_family.edit). */
export const LinkAddSheet: React.FC<{ row: Row | null; school: string; onClose: () => void; onChanged: () => void }> = ({ row, school, onClose, onChanged }) => (
  <Sheet visible={!!row} title={`أولياء أمر ${row?.["full_name"] ?? ""}`} onClose={onClose} tall>{row ? <AddBody row={row} school={school} onChanged={onChanged} /> : null}</Sheet>
);
const AddBody: React.FC<{ row: Row; school: string; onChanged: () => void }> = ({ row, school, onChanged }) => {
  const links = useLoad(() => fetchStudentLinks(row["id"]), [row["id"]]);
  const [q, setQ] = useState(""); const dq = useDebounced(q.replace(/[,()*%\\]/g, " ").trim());
  const cands = useLoad(() => (dq.length >= 2 ? searchGuardians(school, dq) : Promise.resolve(null)), [school, dq]);
  const [pick, setPick] = useState<Row | null>(null);
  const [rel, setRel] = useState(""); const [follow, setFollow] = useState(true); const [pickup, setPickup] = useState(false);
  const { busy, run, node } = useRunner();
  const linked = new Set((links.data ?? []).map((l) => l.guardian_id));
  return (
    <>
      {node}
      <Panel title="أولياء الأمور المرتبطون">
        {links.loading && !links.data ? <DataState loading /> : links.error ? <DataState error onRetry={links.reload} /> : !links.data?.length ? <AppText color="#6B7F79" style={{ fontSize: 12.5 }}>لا يوجد ولي أمر مرتبط بعد</AppText> : links.data.map((l) => (
          <View key={l.id} style={{ gap: 4 }}>
            <AppText weight="bold" color={T.ink} style={{ fontSize: 13.5 }}>{l.guardians?.full_name}</AppText>
            <AppText color={T.text2} style={{ fontSize: 12 }}>{`${REL[l.relationship] ?? l.relationship}${l.guardians?.national_id ? ` · ${ltr(l.guardians.national_id)}` : ""}`}</AppText>
            <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
              {l.can_follow ? <SBadge label="متابعة" tone="mint" /> : null}{l.can_pickup ? <SBadge label="استلام" tone="blue" /> : null}
              <SBadge label={l.guardians?.user_id ? "له حساب" : "بلا حساب"} tone={l.guardians?.user_id ? "mint" : "muted"} />
            </View>
          </View>
        ))}
      </Panel>
      <Panel title="إضافة ولي أمر آخر" hint="لكل ولي أمر (الأب، الأم…) سجلّه وحسابه المستقل.">
        {pick ? (
          <View style={{ gap: 6 }}>
            <AppText weight="bold" color={T.ink} style={{ fontSize: 13.5 }}>{`${pick["full_name"]}${pick["national_id"] ? ` ${ltr(pick["national_id"])}` : ""}`}</AppText>
            <StaffActions><StaffBtn title="تغيير ولي الأمر" variant="secondary" onPress={() => setPick(null)} /></StaffActions>
          </View>
        ) : (
          <>
            <SSearch value={q} onChange={setQ} placeholder="ابحث بالاسم أو رقم الهوية…" label="ابحث عن ولي أمر" />
            {cands.data ? (cands.data.length === 0 ? <AppText color="#6B7F79" style={{ fontSize: 12.5, lineHeight: 19 }}>لا يوجد ولي أمر مطابق — أضفه أولًا من صفحة أولياء الأمور.</AppText> : cands.data.map((g) => (
              <StaffBtn key={g["id"]} variant="secondary" disabled={linked.has(g["id"])} title={`${g["full_name"]}${g["national_id"] ? ` ${ltr(g["national_id"])}` : ""}${linked.has(g["id"]) ? " · مرتبط" : ""}`} onPress={() => setPick(g)} />
            ))) : null}
          </>
        )}
        <SelectField label="صلة القرابة" value={rel || null} placeholder="صلة القرابة" options={Object.entries(REL).map(([value, label]) => ({ value, label }))} onChange={setRel} />
        <Toggle label="متابعة الطالب" on={follow} onChange={setFollow} />
        <Toggle label="مفوّض بالاستلام" on={pickup} onChange={setPickup} />
        <StaffActions><StaffBtn title="ربط" disabled={busy || !pick || !rel} onPress={() => run(() => linkGuardian(school, row["id"], pick!["id"], rel, follow, pickup), `تم ربط ${pick?.["full_name"]}`, () => { setPick(null); setQ(""); setRel(""); links.reload(); onChanged(); })} /></StaffActions>
      </Panel>
    </>
  );
};
