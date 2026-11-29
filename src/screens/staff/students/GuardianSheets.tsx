import React, { useState } from "react";
import { View } from "react-native";
import { AppText, TextField } from "../../../components/ui";
import { DataState } from "../../../components/StudentKit";
import { SelectField } from "../../../components/SelectField";
import { SSearch } from "../../../components/student/SKit";
import { StaffActions, StaffBtn, useRunner, useStaffAsk } from "../../../components/staff/StaffKit";
import { fetchGuardianKids, fetchHrCandidates, fetchPhoneLog, guardianFromEmployee, linkGuardian, localPhone, REL, rejectLink, saveGuardian, searchStudents, setPersonTag, verifyLink, type GuardianForm, type Row, type Tag } from "../../../api/staff-students";
import { useLoad } from "../../../hooks/useLoad";
import { useDebounced } from "./hooks";
import { KV, Panel, Sheet, Toggle, ltr } from "./kit";
import { T } from "../../../theme/teacher";

const autoDn = (n: unknown) => { const w = String(n ?? "").trim().split(/\s+/).filter(Boolean); return w.length > 1 ? `${w[0]} ${w[w.length - 1]}` : (w[0] ?? ""); };

/** إضافة/تعديل ولي أمر (RecordForm في الويب) + «ولي الأمر موظف لدينا» عند الإضافة. */
export const GuardianFormSheet: React.FC<{ open: boolean; row: Row | null; school: string; tags: Tag[]; rowTags: Tag[]; canTag: boolean; onClose: () => void; onSaved: () => void; onTagChanged: () => void }> = ({ open, row, school, tags, rowTags, canTag, onClose, onSaved, onTagChanged }) => (
  <Sheet visible={open} title={`${row ? "تعديل" : "إضافة"} أولياء الأمور`} subtitle="أدخل البيانات ثم اضغط «حفظ». الحقول المطلوبة مميزة بنجمة." onClose={onClose} tall>
    {open ? <FormBody key={row?.["id"] ?? "new"} row={row} school={school} tags={tags} rowTags={rowTags} canTag={canTag} onClose={onClose} onSaved={onSaved} onTagChanged={onTagChanged} /> : null}
  </Sheet>
);
const FormBody: React.FC<{ row: Row | null; school: string; tags: Tag[]; rowTags: Tag[]; canTag: boolean; onClose: () => void; onSaved: () => void; onTagChanged: () => void }> = ({ row, school, tags, rowTags, canTag, onClose, onSaved, onTagChanged }) => {
  const [mine, setMine] = useState<string[]>(rowTags.map((t) => t.id));
  const s = (k: string) => (row?.[k] ?? "") as string;
  const [f, setF] = useState<GuardianForm>({ full_name: s("full_name"), display_name: s("display_name") || autoDn(s("full_name")), national_id: s("national_id"), phone: s("phone"), email: s("email") });
  const [touched, setTouched] = useState(!!row?.["display_name"] && row["display_name"] !== autoDn(row["full_name"]));
  const { busy, run, node, setMsg } = useRunner();
  const set = (k: keyof GuardianForm, v: string) => setF((x) => ({ ...x, [k]: v, ...(k === "full_name" && !touched ? { display_name: autoDn(v) } : {}) }));
  const submit = async () => {
    if (!f.full_name.trim()) return setMsg({ tone: "error", t: "حقل «الاسم الرسمي الكامل» مطلوب" });
    await run(() => saveGuardian(school, row?.["id"] ?? null, f), "تم الحفظ", () => { onSaved(); onClose(); });
  };
  return (
    <>
      {node}
      {row && canTag ? (
        <Panel title="الوسوم" hint="(تُحفظ فور الضغط)">
          {tags.filter((t) => t.active || mine.includes(t.id)).length === 0 ? <AppText color="#6B7F79" style={{ fontSize: 12.5 }}>لا توجد وسوم لهذا النوع بعد — أضفها من قسم «الوسوم».</AppText> : tags.filter((t) => t.active || mine.includes(t.id)).map((t) => <Toggle key={t.id} label={t.name} on={mine.includes(t.id)} onChange={async (on) => { try { await setPersonTag("guardian", row["id"], t.id, on); setMine((m) => (on ? [...m, t.id] : m.filter((x) => x !== t.id))); onTagChanged(); } catch (e) { setMsg({ tone: "error", t: (e as Error).message }); } }} />)}
        </Panel>
      ) : null}
      {!row ? <HrPick school={school} onDone={() => { onSaved(); onClose(); }} /> : null}
      <TextField label="الاسم الرسمي الكامل *" value={f.full_name} onChangeText={(v) => set("full_name", v)} />
      <TextField label="الاسم المعروض (يُملأ تلقائيًا إن تُرك فارغًا)" value={f.display_name} onChangeText={(v) => { setTouched(true); set("display_name", v); }} />
      <TextField label="رقم هوية ولي الأمر أو إقامته" value={f.national_id} onChangeText={(v) => set("national_id", v)} ltr keyboardType="number-pad" />
      <TextField label="الجوال المعتمد لرمز الدخول" value={f.phone} onChangeText={(v) => set("phone", v)} ltr keyboardType="phone-pad" />
      <TextField label="البريد (اختياري)" value={f.email} onChangeText={(v) => set("email", v)} ltr keyboardType="email-address" autoCapitalize="none" />
      <StaffActions><StaffBtn title={busy ? "جارٍ الحفظ…" : "حفظ"} disabled={busy} onPress={() => void submit()} /><StaffBtn title="إلغاء" variant="secondary" onPress={onClose} /></StaffActions>
    </>
  );
};

type Kid = { id: string; name: string; rel: string };
/** «هل ولي الأمر موظف لدينا؟» ينسخ البيانات من ملف الموارد البشرية (يتحقق الخادم: can_edit_students ونفس المجموعة). */
const HrPick: React.FC<{ school: string; onDone: () => void }> = ({ school, onDone }) => {
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState(""); const dq = useDebounced(q.trim());
  const [chosen, setChosen] = useState<Row | null>(null);
  const [kids, setKids] = useState<Kid[]>([]);
  const res = useLoad(() => (open && !chosen && dq.length >= 2 ? fetchHrCandidates(school, dq) : Promise.resolve(null)), [school, open, chosen, dq]);
  const { busy, run, node } = useRunner();
  const save = async () => {
    if (!chosen) return;
    await run(async () => {
      const r = await guardianFromEmployee(school, chosen["id"]);
      let fail = 0; const errs: string[] = [];
      for (const k of kids) { try { await linkGuardian(school, k.id, r.id, k.rel, true, false); } catch (e) { fail++; errs.push(`${k.name}: ${(e as Error).message}`); } }
      if (errs.length) throw new Error(errs.join("\n"));
      void fail;
    }, "أُضيف ولي الأمر من ملف الموارد البشرية", onDone);
  };
  return (
    <Panel>
      {node}
      <Toggle label="ولي الأمر موظف لدينا في الموارد البشرية — استورد بياناته" on={open} onChange={setOpen} />
      {open && chosen ? (
        <>
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 10 }}>
            <KV k="الاسم" v={chosen["full_name"]} /><KV k="الرقم الوظيفي" v={chosen["employee_no"]} isLtr /><KV k="الوظيفة" v={chosen["job_title"]} /><KV k="الهوية" v={chosen["national_id"]} isLtr /><KV k="الجوال" v={chosen["phone"]} isLtr /><KV k="البريد" v={chosen["email"]} isLtr />
          </View>
          <AppText weight="bold" color={T.ink} style={{ fontSize: 12.5 }}>ربطه بأبنائه (اختياري، يمكن أكثر من ابن)</AppText>
          <KidsPick school={school} value={kids} onChange={setKids} />
          <StaffActions>
            <StaffBtn title={`حفظ ولي الأمر${kids.length ? ` وربط ${kids.length}` : ""}`} disabled={busy} onPress={() => void save()} />
            <StaffBtn title="اختيار موظف آخر" variant="secondary" disabled={busy} onPress={() => { setChosen(null); setKids([]); }} />
          </StaffActions>
        </>
      ) : null}
      {open && !chosen ? (
        <>
          <SSearch value={q} onChange={setQ} placeholder="ابحث بالاسم أو الرقم الوظيفي أو الهوية…" label="بحث في موظفي الموارد البشرية" />
          {res.error ? <AppText color="#B4252A" style={{ fontSize: 12 }}>تعذّر البحث. حاول مرة أخرى.</AppText> : null}
          {res.data && res.data.length === 0 ? <AppText color="#6B7F79" style={{ fontSize: 12.5 }}>لا يوجد موظف مطابق.</AppText> : null}
          {(res.data ?? []).map((e) => <StaffBtn key={e["id"]} variant="secondary" title={`${e["full_name"]}${[e["employee_no"], e["job_title"]].filter(Boolean).length ? ` · ${[e["employee_no"], e["job_title"]].filter(Boolean).join(" · ")}` : ""}`} onPress={() => setChosen(e)} />)}
        </>
      ) : null}
    </Panel>
  );
};

/** اختيار طالب أو أكثر مع صلة القرابة لكل واحد (StudentMultiPick). */
const KidsPick: React.FC<{ school: string; value: Kid[]; onChange: (v: Kid[]) => void }> = ({ school, value, onChange }) => {
  const [q, setQ] = useState(""); const dq = useDebounced(q.replace(/[,()*%\\]/g, " ").trim());
  const res = useLoad(() => (dq.length >= 2 ? searchStudents(school, dq) : Promise.resolve(null)), [school, dq]);
  const has = new Set(value.map((v) => v.id));
  return (
    <View style={{ gap: 8 }}>
      {value.map((v, i) => (
        <View key={v.id} style={{ gap: 6 }}>
          <AppText weight="bold" color={T.ink} style={{ fontSize: 13 }}>{v.name}</AppText>
          <SelectField label={`صلة القرابة بـ ${v.name}`} value={v.rel} options={Object.entries(REL).map(([value2, label]) => ({ value: value2, label }))} onChange={(rel) => onChange(value.map((x, j) => (j === i ? { ...x, rel } : x)))} />
          <StaffActions><StaffBtn title="إزالة" variant="ghost" onPress={() => onChange(value.filter((x) => x.id !== v.id))} /></StaffActions>
        </View>
      ))}
      <SSearch value={q} onChange={setQ} placeholder="ابحث عن الأبناء بالاسم أو الهوية…" label="ابحث عن طالب" />
      {res.data ? (res.data.length === 0 ? <AppText color="#6B7F79" style={{ fontSize: 12.5 }}>لا يوجد طالب مطابق.</AppText> : res.data.map((s) => (
        <StaffBtn key={s["id"]} variant="secondary" disabled={has.has(s["id"])} title={`${s["full_name"]}${s["national_id"] ? ` ${ltr(s["national_id"])}` : ""}`} onPress={() => { onChange([...value, { id: s["id"], name: s["full_name"], rel: "father" }]); setQ(""); }} />
      ))) : null}
    </View>
  );
};

/** تفاصيل ولي الأمر: الأبناء وتوثيق/رفض العلاقة وسجل تغيير الجوال (GuardianDetail). */
export const GuardianDetailSheet: React.FC<{ row: Row | null; canManage: boolean; onClose: () => void; onChanged: () => void }> = ({ row, canManage, onClose, onChanged }) => (
  <Sheet visible={!!row} title={row?.["full_name"] ?? ""} onClose={onClose} tall>{row ? <Detail row={row} canManage={canManage} onChanged={onChanged} /> : null}</Sheet>
);
const Detail: React.FC<{ row: Row; canManage: boolean; onChanged: () => void }> = ({ row, canManage, onChanged }) => {
  const kids = useLoad(() => fetchGuardianKids(row["id"]), [row["id"]]);
  const log = useLoad(() => (canManage ? fetchPhoneLog(row["id"]) : Promise.resolve([])), [row["id"], canManage]);
  const ask = useStaffAsk();
  const { busy, run, node } = useRunner();
  const reload = () => { kids.reload(); onChanged(); };
  return (
    <>
      {node}
      <AppText weight="extrabold" color={T.ink} style={{ fontSize: 14 }}>الأبناء المرتبطون</AppText>
      {kids.loading && !kids.data ? <DataState loading /> : kids.error ? <DataState error onRetry={kids.reload} /> : !kids.data?.length ? <AppText color="#6B7F79" style={{ fontSize: 13 }}>لا يوجد أبناء مرتبطون.</AppText> : kids.data.map((k) => (
        <Panel key={k["id"]}>
          <AppText weight="bold" color={T.ink} style={{ fontSize: 14 }}>{`${k["students"]?.full_name ?? ""} (${REL[k["relationship"]] ?? k["relationship"]})`}</AppText>
          <AppText color={T.text2} style={{ fontSize: 12 }}>{`C\u2011Smart: ${ltr(k["students"]?.csmart_no)} · ${k["verified"] ? "علاقة موثّقة" : "بانتظار التوثيق"}`}</AppText>
          {canManage && !k["verified"] ? (
            <StaffActions>
              <StaffBtn title="توثيق" disabled={busy} onPress={() => run(() => verifyLink(k["id"]), "وُثّقت العلاقة — يرى ولي الأمر ابنه وفصله الآن", reload)} />
              <StaffBtn title="رفض" variant="ghost" disabled={busy} onPress={async () => { if (await ask.confirm("رفض العلاقة؟", "تُحذف ولا يرى ولي الأمر بيانات هذا الابن.", "رفض")) await run(() => rejectLink(k["id"]), "رُفضت العلاقة", reload); }} />
            </StaffActions>
          ) : null}
        </Panel>
      ))}
      <AppText color="#6B7F79" style={{ fontSize: 11.5, lineHeight: 18 }}>لا يرى ولي الأمر بيانات الابن ولا فصله إلا بعد توثيق العلاقة. راجع الاسم والهوية قبل التوثيق.</AppText>
      {canManage ? (
        <>
          <AppText weight="extrabold" color={T.ink} style={{ fontSize: 14 }}>سجل تغيير الجوال</AppText>
          {!log.data?.length ? <AppText color="#6B7F79" style={{ fontSize: 13 }}>لم يتغير الجوال.</AppText> : log.data.map((l, i) => (
            <AppText key={i} color={T.text2} style={{ fontSize: 12, lineHeight: 19 }}>{`${ltr(`${localPhone(l["old_phone"]) || "—"} ← ${localPhone(l["new_phone"]) || "—"}`)} · ${new Date(l["created_at"]).toLocaleString("ar-SA", { timeZone: "Asia/Riyadh" })}`}</AppText>
          ))}
        </>
      ) : null}
      {ask.node}
    </>
  );
};
