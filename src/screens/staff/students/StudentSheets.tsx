import { studentStatusOpts } from "./kit";
import React, { useState } from "react";
import { View } from "react-native";
import { AppText, TextField } from "../../../components/ui";
import { DataState } from "../../../components/StudentKit";
import { DateField } from "../../../components/DateField";
import { SelectField } from "../../../components/SelectField";
import { SBadge, SSearch } from "../../../components/student/SKit";
import { StaffActions, StaffBtn, useRunner, useStaffAsk } from "../../../components/staff/StaffKit";
import { fetchPlacements, fetchSectionOptions, fetchActiveEnrollment, fetchStudentLinks, linkGuardian, placeStudent, REL, saveStudent, searchGuardians, setPersonTag, verifyLink, type Row, type StudentForm, type Tag } from "../../../api/staff-students";
import { useLoad } from "../../../hooks/useLoad";
import { dateAr, formatAcademicYearAr } from "./format";
import { useDebounced } from "./hooks";
import { Flags, KV, Panel, Sheet, Toggle, ltr } from "./kit";
import { useTheme, useThemedStyles, type Theme } from "../../../theme/ThemeProvider";

import { tr } from "../../../i18n/tr";
import { lazy } from "../../../i18n/lazyobj";
const ST: Record<string, string> = lazy(() => ({ active: tr("wp5.StudentSheets.1"), ended: tr("wp5.StudentSheets.2"), transferred: tr("wp5.StudentSheets.3"), withdrawn: tr("wp5.StudentSheets.4"), completed: tr("wp5.StudentSheets.5") }));
const placementLabel = (e?: Row | null) => (e ? tr("wp5.StudentSheets.6", { v0: e["sections"]?.grades?.name ?? "", v1: e["sections"]?.name ?? "" }) : "");
const autoDn = (n: unknown) => { const w = String(n ?? "").trim().split(/\s+/).filter(Boolean); return w.length > 1 ? `${w[0]} ${w[w.length - 1]}` : (w[0] ?? ""); };

/** تعديل بيانات الطالب (RecordForm في الويب). الحقول والتسميات مطابقة؛ الاسم المعروض يتبع أول وآخر كلمة حتى يُعدَّل يدويا. */
export const StudentEditSheet: React.FC<{ row: Row | null; tags: Tag[]; rowTags: Tag[]; canTag: boolean; onClose: () => void; onSaved: () => void; onTagChanged: () => void }> = ({ row, tags, rowTags, canTag, onClose, onSaved, onTagChanged }) => (
  <Sheet visible={!!row} title={tr("wp5.StudentSheets.7")} subtitle={tr("wp5.StudentSheets.8")} onClose={onClose} tall>
    {row ? <EditBody key={row["id"]} row={row} tags={tags} rowTags={rowTags} canTag={canTag} onSaved={onSaved} onClose={onClose} onTagChanged={onTagChanged} /> : null}
  </Sheet>
);
const EditBody: React.FC<{ row: Row; tags: Tag[]; rowTags: Tag[]; canTag: boolean; onSaved: () => void; onClose: () => void; onTagChanged: () => void }> = ({ row, tags, rowTags, canTag, onSaved, onClose, onTagChanged }) => { const th = useTheme(); 
  const s = (k: string) => (row[k] ?? "") as string;
  const [f, setF] = useState<StudentForm>({ full_name: s("full_name"), display_name: s("display_name") || autoDn(s("full_name")), national_id: s("national_id"), csmart_no: s("csmart_no"), birth_date: s("birth_date"), gender: s("gender"), email: s("email"), status: s("status") });
  const [touched, setTouched] = useState(!!row["display_name"] && row["display_name"] !== autoDn(row["full_name"]));
  const [mine, setMine] = useState<string[]>(rowTags.map((t) => t.id));
  const { busy, run, node, setMsg } = useRunner();
  const set = (k: keyof StudentForm, v: string) => setF((x) => ({ ...x, [k]: v, ...(k === "full_name" && !touched ? { display_name: autoDn(v) } : {}) }));
  const submit = async () => {
    if (!f.full_name.trim()) return setMsg({ tone: "error", t: tr("wp5.StudentSheets.9") });
    if (!f.status) return setMsg({ tone: "error", t: tr("wp5.StudentSheets.10") });
    await run(() => saveStudent(row["id"], f), tr("wp5.StudentSheets.11"), () => { onSaved(); onClose(); });
  };
  const flip = async (t: Tag, on: boolean) => { try { await setPersonTag("student", row["id"], t.id, on); setMine((m) => (on ? [...m, t.id] : m.filter((x) => x !== t.id))); onTagChanged(); } catch (e) { setMsg({ tone: "error", t: (e as Error).message }); } };
  return (
    <>
      {node}
      {canTag ? (
        <Panel title={tr("wp5.StudentSheets.13")} hint={tr("wp5.StudentSheets.14")}>
          {tags.filter((t) => t.active || mine.includes(t.id)).length === 0 ? <AppText color={th.x.subtitle} style={{ fontSize: 12.5 }}>{tr("wp5.StudentSheets.12")}</AppText> : tags.filter((t) => t.active || mine.includes(t.id)).map((t) => <Toggle key={t.id} label={t.name} on={mine.includes(t.id)} onChange={(on) => void flip(t, on)} />)}
        </Panel>
      ) : null}
      <TextField label={tr("wp5.StudentSheets.15")} value={f.full_name} onChangeText={(v) => set("full_name", v)} />
      <TextField label={tr("wp5.StudentSheets.16")} value={f.display_name} onChangeText={(v) => { setTouched(true); set("display_name", v); }} />
      <TextField label={tr("wp5.StudentSheets.17")} value={f.national_id} onChangeText={(v) => set("national_id", v)} ltr keyboardType="number-pad" />
      <TextField label={tr("wp5.StudentSheets.18")} value={f.csmart_no} onChangeText={(v) => set("csmart_no", v)} ltr />
      <DateField label={tr("wp5.StudentSheets.19")} value={f.birth_date} onChange={(v) => set("birth_date", v)} max={new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Riyadh" }).format(new Date())} />
      <SelectField label={tr("wp5.StudentSheets.20")} value={f.gender || null} options={[{ value: "male", label: tr("wp5.StudentSheets.21") }, { value: "female", label: tr("wp5.StudentSheets.22") }]} onChange={(v) => set("gender", v)} />
      <TextField label={tr("wp5.StudentSheets.23")} value={f.email} onChangeText={(v) => set("email", v)} ltr keyboardType="email-address" autoCapitalize="none" />
      <SelectField label={tr("wp5.StudentSheets.24")} value={f.status || null} options={studentStatusOpts()} onChange={(v) => set("status", v)} />
      <StaffActions><StaffBtn title={busy ? tr("wp5.StudentSheets.25") : tr("wp5.StudentSheets.26")} disabled={busy} onPress={() => void submit()} /><StaffBtn title={tr("wp5.StudentSheets.27")} variant="secondary" onPress={onClose} /></StaffActions>
    </>
  );
};

/** التسكين: السجل الحالي والسابق + اختيار الشعبة (web: placement-history + student_place). */
export const PlaceSheet: React.FC<{ row: Row | null; school: string; onClose: () => void; onDone: () => void }> = ({ row, school, onClose, onDone }) => (
  <Sheet visible={!!row} title={tr("wp5.StudentSheets.28", { v0: row?.["full_name"] ?? "" })} onClose={onClose} tall>{row ? <PlaceBody row={row} school={school} onClose={onClose} onDone={onDone} /> : null}</Sheet>
);
const PlaceBody: React.FC<{ row: Row; school: string; onClose: () => void; onDone: () => void }> = ({ row, school, onClose, onDone }) => { const th = useTheme(); 
  const hist = useLoad(() => fetchPlacements(row["id"]), [row["id"]]);
  const secs = useLoad(() => fetchSectionOptions(school), [school]);
  const [section, setSection] = useState("");
  const ask = useStaffAsk();
  const { busy, run, node } = useRunner();
  const rows = hist.data ?? []; const cur = rows.find((r) => r.status === "active"); const past = rows.filter((r) => r !== cur);
  const submit = async () => {
    await run(async () => {
      if (!section) throw new Error(tr("wp5.StudentSheets.29"));
      const c = await fetchActiveEnrollment(row["id"]);
      if (c) {
        if (c["section_id"] === section) throw new Error(tr("wp5.StudentSheets.30"));
        if (!(await ask.confirm(tr("wp5.StudentSheets.31", { v0: placementLabel(c) }), tr("wp5.StudentSheets.32"), tr("wp5.StudentSheets.33")))) throw new Error(tr("wp5.StudentSheets.34"));
      }
      await placeStudent(row["id"], section);
    }, tr("wp5.StudentSheets.35"), () => { onDone(); onClose(); });
  };
  return (
    <>
      {node}
      {hist.loading && !hist.data ? <DataState loading /> : hist.error ? <DataState error onRetry={hist.reload} /> : (
        <>
          {cur ? (
            <Panel title={tr("wp5.StudentSheets.41")}>
              <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 10 }}>
                <KV k={tr("wp5.StudentSheets.36")} v={cur.sections?.grades?.stages?.name} /><KV k={tr("wp5.StudentSheets.37")} v={cur.sections?.grades?.name} /><KV k={tr("wp5.StudentSheets.38")} v={cur.sections?.name} /><KV k={tr("wp5.StudentSheets.39")} v={formatAcademicYearAr(cur.academic_years?.name)} /><KV k={tr("wp5.StudentSheets.40")} v={dateAr(cur.start_date ?? cur.created_at)} />
              </View>
            </Panel>
          ) : <AppText color={th.x.subtitle} style={{ fontSize: 12.5 }}>{tr("wp5.StudentSheets.42")}</AppText>}
          {past.length ? (
            <Panel title={tr("wp5.StudentSheets.43", { length: past.length })}>
              {past.map((r) => <AppText key={r.id} color={th.s.text2} style={{ fontSize: 12, lineHeight: 19 }}>{`${placementLabel(r as unknown as Row)} · ${formatAcademicYearAr(r.academic_years?.name)} · ${dateAr(r.start_date ?? r.created_at)} ← ${dateAr(r.end_date)} · ${ST[r.status] ?? r.status}`}</AppText>)}
            </Panel>
          ) : null}
        </>
      )}
      <SelectField label={tr("wp5.StudentSheets.44")} value={section || null} options={(secs.data ?? []).map((s) => ({ value: s.id, label: `${s.grade} / ${s.name}` }))} onChange={setSection} />
      <AppText color={th.x.subtitle} style={{ fontSize: 12, lineHeight: 18 }}>{tr("wp5.StudentSheets.45")}</AppText>
      <StaffActions><StaffBtn title={busy ? tr("wp5.StudentSheets.25") : tr("wp5.StudentSheets.26")} disabled={busy} onPress={() => void submit()} /><StaffBtn title={tr("wp5.StudentSheets.27")} variant="secondary" onPress={onClose} /></StaffActions>
      {ask.node}
    </>
  );
};

/** ولي الأمر والحساب: الأولياء المرتبطون وتوثيق العلاقة (StudentLinks في الويب). تبويب «المالية والنقل» وحساب الطالب (للمالك) غير مبنيين هنا. */
export const GuardianLinksSheet: React.FC<{ row: Row | null; canWrite: boolean; onClose: () => void; onChanged: () => void }> = ({ row, canWrite, onClose, onChanged }) => (
  <Sheet visible={!!row} title={row?.["full_name"] ?? ""} subtitle={tr("wp5.StudentSheets.46")} onClose={onClose} tall>{row ? <LinksBody row={row} canWrite={canWrite} onChanged={onChanged} /> : null}</Sheet>
);
const LinksBody: React.FC<{ row: Row; canWrite: boolean; onChanged: () => void }> = ({ row, canWrite, onChanged }) => { const th = useTheme(); 
  const q = useLoad(() => fetchStudentLinks(row["id"]), [row["id"]]);
  const { busy, run, node } = useRunner();
  return (
    <>
      {node}
      <AppText weight="extrabold" color={th.s.ink} style={{ fontSize: 14 }}>{tr("wp5.StudentSheets.47")}</AppText>
      {q.loading && !q.data ? <DataState loading /> : q.error ? <DataState error onRetry={q.reload} /> : !q.data?.length ? <AppText color={th.x.subtitle} style={{ fontSize: 13 }}>{tr("wp5.StudentSheets.48")}</AppText> : q.data.map((l) => (
        <Panel key={l.id}>
          <AppText weight="bold" color={th.s.ink} style={{ fontSize: 14 }}>{l.guardians?.full_name}</AppText>
          <AppText color={th.s.text2} style={{ fontSize: 12.5 }}>{REL[l.relationship] ?? l.relationship}</AppText>
          <Flags items={[{ label: l.can_follow ? tr("wp5.StudentSheets.49") : tr("wp5.StudentSheets.50") }, { label: l.can_pickup ? tr("wp5.StudentSheets.51") : tr("wp5.StudentSheets.52") }, l.verified ? { label: tr("wp5.StudentSheets.53"), tone: "mint" } : { label: tr("wp5.StudentSheets.54"), tone: "amber" }]} />
          {!l.verified && canWrite ? <StaffActions><StaffBtn title={tr("wp5.StudentSheets.55")} disabled={busy} onPress={() => run(() => verifyLink(l.id), tr("wp5.StudentSheets.56"), () => { q.reload(); onChanged(); })} /></StaffActions> : null}
        </Panel>
      ))}
    </>
  );
};

/** أولياء الأمر المرتبطون + إضافة ولي أمر آخر (StudentGuardianLinks في الويب). للمعدِّل فقط (people_family.edit). */
export const LinkAddSheet: React.FC<{ row: Row | null; school: string; onClose: () => void; onChanged: () => void }> = ({ row, school, onClose, onChanged }) => (
  <Sheet visible={!!row} title={tr("wp5.StudentSheets.57", { v0: row?.["full_name"] ?? "" })} onClose={onClose} tall>{row ? <AddBody row={row} school={school} onChanged={onChanged} /> : null}</Sheet>
);
const AddBody: React.FC<{ row: Row; school: string; onChanged: () => void }> = ({ row, school, onChanged }) => { const th = useTheme(); 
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
      <Panel title={tr("wp5.StudentSheets.62")}>
        {links.loading && !links.data ? <DataState loading /> : links.error ? <DataState error onRetry={links.reload} /> : !links.data?.length ? <AppText color={th.x.subtitle} style={{ fontSize: 12.5 }}>{tr("wp5.StudentSheets.58")}</AppText> : links.data.map((l) => (
          <View key={l.id} style={{ gap: 4 }}>
            <AppText weight="bold" color={th.s.ink} style={{ fontSize: 13.5 }}>{l.guardians?.full_name}</AppText>
            <AppText color={th.s.text2} style={{ fontSize: 12 }}>{`${REL[l.relationship] ?? l.relationship}${l.guardians?.national_id ? ` · ${ltr(l.guardians.national_id)}` : ""}`}</AppText>
            <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
              {l.can_follow ? <SBadge label={tr("wp5.StudentSheets.49")} tone="mint" /> : null}{l.can_pickup ? <SBadge label={tr("wp5.StudentSheets.59")} tone="blue" /> : null}
              <SBadge label={l.guardians?.user_id ? tr("wp5.StudentSheets.60") : tr("wp5.StudentSheets.61")} tone={l.guardians?.user_id ? "mint" : "muted"} />
            </View>
          </View>
        ))}
      </Panel>
      <Panel title={tr("wp5.StudentSheets.73")} hint={tr("wp5.StudentSheets.74")}>
        {pick ? (
          <View style={{ gap: 6 }}>
            <AppText weight="bold" color={th.s.ink} style={{ fontSize: 13.5 }}>{`${pick["full_name"]}${pick["national_id"] ? ` ${ltr(pick["national_id"])}` : ""}`}</AppText>
            <StaffActions><StaffBtn title={tr("wp5.StudentSheets.63")} variant="secondary" onPress={() => setPick(null)} /></StaffActions>
          </View>
        ) : (
          <>
            <SSearch value={q} onChange={setQ} placeholder={tr("wp5.StudentSheets.64")} label={tr("wp5.StudentSheets.65")} />
            {cands.data ? (cands.data.length === 0 ? <AppText color={th.x.subtitle} style={{ fontSize: 12.5, lineHeight: 19 }}>{tr("wp5.StudentSheets.66")}</AppText> : cands.data.map((g) => (
              <StaffBtn key={g["id"]} variant="secondary" disabled={linked.has(g["id"])} title={`${g["full_name"]}${g["national_id"] ? ` ${ltr(g["national_id"])}` : ""}${linked.has(g["id"]) ? tr("wp5.StudentSheets.67") : ""}`} onPress={() => setPick(g)} />
            ))) : null}
          </>
        )}
        <SelectField label={tr("wp5.StudentSheets.68")} value={rel || null} placeholder={tr("wp5.StudentSheets.68")} options={Object.entries(REL).map(([value, label]) => ({ value, label }))} onChange={setRel} />
        <Toggle label={tr("wp5.StudentSheets.69")} on={follow} onChange={setFollow} />
        <Toggle label={tr("wp5.StudentSheets.70")} on={pickup} onChange={setPickup} />
        <StaffActions><StaffBtn title={tr("wp5.StudentSheets.71")} disabled={busy || !pick || !rel} onPress={() => run(() => linkGuardian(school, row["id"], pick!["id"], rel, follow, pickup), tr("wp5.StudentSheets.72", { v0: pick?.["full_name"] }), () => { setPick(null); setQ(""); setRel(""); links.reload(); onChanged(); })} /></StaffActions>
      </Panel>
    </>
  );
};
