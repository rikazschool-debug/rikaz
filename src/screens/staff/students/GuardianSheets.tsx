import { dateTimeAr } from "./format";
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
import { useTheme, useThemedStyles, type Theme } from "../../../theme/ThemeProvider";
import { dk } from "../../../theme/dk";

import { tr } from "../../../i18n/tr";
const autoDn = (n: unknown) => { const w = String(n ?? "").trim().split(/\s+/).filter(Boolean); return w.length > 1 ? `${w[0]} ${w[w.length - 1]}` : (w[0] ?? ""); };

/** إضافة/تعديل ولي أمر (RecordForm في الويب) + «ولي الأمر موظف لدينا» عند الإضافة. */
export const GuardianFormSheet: React.FC<{ open: boolean; row: Row | null; school: string; tags: Tag[]; rowTags: Tag[]; canTag: boolean; onClose: () => void; onSaved: () => void; onTagChanged: () => void }> = ({ open, row, school, tags, rowTags, canTag, onClose, onSaved, onTagChanged }) => (
  <Sheet visible={open} title={tr("wp5.GuardianSheets.3", { v0: row ? tr("wp5.GuardianSheets.1") : tr("wp5.GuardianSheets.2") })} subtitle={tr("wp5.GuardianSheets.4")} onClose={onClose} tall>
    {open ? <FormBody key={row?.["id"] ?? "new"} row={row} school={school} tags={tags} rowTags={rowTags} canTag={canTag} onClose={onClose} onSaved={onSaved} onTagChanged={onTagChanged} /> : null}
  </Sheet>
);
const FormBody: React.FC<{ row: Row | null; school: string; tags: Tag[]; rowTags: Tag[]; canTag: boolean; onClose: () => void; onSaved: () => void; onTagChanged: () => void }> = ({ row, school, tags, rowTags, canTag, onClose, onSaved, onTagChanged }) => { const th = useTheme(); 
  const [mine, setMine] = useState<string[]>(rowTags.map((t) => t.id));
  const s = (k: string) => (row?.[k] ?? "") as string;
  const [f, setF] = useState<GuardianForm>({ full_name: s("full_name"), display_name: s("display_name") || autoDn(s("full_name")), national_id: s("national_id"), phone: s("phone"), email: s("email") });
  const [touched, setTouched] = useState(!!row?.["display_name"] && row["display_name"] !== autoDn(row["full_name"]));
  const { busy, run, node, setMsg } = useRunner();
  const set = (k: keyof GuardianForm, v: string) => setF((x) => ({ ...x, [k]: v, ...(k === "full_name" && !touched ? { display_name: autoDn(v) } : {}) }));
  const submit = async () => {
    if (!f.full_name.trim()) return setMsg({ tone: "error", t: tr("wp5.GuardianSheets.5") });
    await run(() => saveGuardian(school, row?.["id"] ?? null, f), tr("wp5.GuardianSheets.6"), () => { onSaved(); onClose(); });
  };
  return (
    <>
      {node}
      {row && canTag ? (
        <Panel title={tr("wp5.GuardianSheets.8")} hint={tr("wp5.GuardianSheets.9")}>
          {tags.filter((t) => t.active || mine.includes(t.id)).length === 0 ? <AppText color={th.x.subtitle} style={{ fontSize: 12.5 }}>{tr("wp5.GuardianSheets.7")}</AppText> : tags.filter((t) => t.active || mine.includes(t.id)).map((t) => <Toggle key={t.id} label={t.name} on={mine.includes(t.id)} onChange={async (on) => { try { await setPersonTag("guardian", row["id"], t.id, on); setMine((m) => (on ? [...m, t.id] : m.filter((x) => x !== t.id))); onTagChanged(); } catch (e) { setMsg({ tone: "error", t: (e as Error).message }); } }} />)}
        </Panel>
      ) : null}
      {!row ? <HrPick school={school} onDone={() => { onSaved(); onClose(); }} /> : null}
      <TextField label={tr("wp5.GuardianSheets.10")} value={f.full_name} onChangeText={(v) => set("full_name", v)} />
      <TextField label={tr("wp5.GuardianSheets.11")} value={f.display_name} onChangeText={(v) => { setTouched(true); set("display_name", v); }} />
      <TextField label={tr("wp5.GuardianSheets.12")} value={f.national_id} onChangeText={(v) => set("national_id", v)} ltr keyboardType="number-pad" />
      <TextField label={tr("wp5.GuardianSheets.13")} value={f.phone} onChangeText={(v) => set("phone", v)} ltr keyboardType="phone-pad" />
      <TextField label={tr("wp5.GuardianSheets.14")} value={f.email} onChangeText={(v) => set("email", v)} ltr keyboardType="email-address" autoCapitalize="none" />
      <StaffActions><StaffBtn title={busy ? tr("wp5.GuardianSheets.15") : tr("wp5.GuardianSheets.16")} disabled={busy} onPress={() => void submit()} /><StaffBtn title={tr("wp5.GuardianSheets.17")} variant="secondary" onPress={onClose} /></StaffActions>
    </>
  );
};

type Kid = { id: string; name: string; rel: string };
/** «هل ولي الأمر موظف لدينا؟» ينسخ البيانات من ملف الموارد البشرية (يتحقق الخادم: can_edit_students ونفس المجموعة). */
const HrPick: React.FC<{ school: string; onDone: () => void }> = ({ school, onDone }) => { const th = useTheme(); 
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
    }, tr("wp5.GuardianSheets.18"), onDone);
  };
  return (
    <Panel>
      {node}
      <Toggle label={tr("wp5.GuardianSheets.19")} on={open} onChange={setOpen} />
      {open && chosen ? (
        <>
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 10 }}>
            <KV k={tr("wp5.GuardianSheets.20")} v={chosen["full_name"]} /><KV k={tr("wp5.GuardianSheets.21")} v={chosen["employee_no"]} isLtr /><KV k={tr("wp5.GuardianSheets.22")} v={chosen["job_title"]} /><KV k={tr("wp5.GuardianSheets.23")} v={chosen["national_id"]} isLtr /><KV k={tr("wp5.GuardianSheets.24")} v={chosen["phone"]} isLtr /><KV k={tr("wp5.GuardianSheets.25")} v={chosen["email"]} isLtr />
          </View>
          <AppText weight="bold" color={th.s.ink} style={{ fontSize: 12.5 }}>{tr("wp5.GuardianSheets.26")}</AppText>
          <KidsPick school={school} value={kids} onChange={setKids} />
          <StaffActions>
            <StaffBtn title={tr("wp5.GuardianSheets.28", { v0: kids.length ? tr("wp5.GuardianSheets.27", { length: kids.length }) : "" })} disabled={busy} onPress={() => void save()} />
            <StaffBtn title={tr("wp5.GuardianSheets.29")} variant="secondary" disabled={busy} onPress={() => { setChosen(null); setKids([]); }} />
          </StaffActions>
        </>
      ) : null}
      {open && !chosen ? (
        <>
          <SSearch value={q} onChange={setQ} placeholder={tr("wp5.GuardianSheets.30")} label={tr("wp5.GuardianSheets.31")} />
          {res.error ? <AppText color={dk(th, "#B4252A", "fg")} style={{ fontSize: 12 }}>{tr("wp5.GuardianSheets.32")}</AppText> : null}
          {res.data && res.data.length === 0 ? <AppText color={th.x.subtitle} style={{ fontSize: 12.5 }}>{tr("wp5.GuardianSheets.33")}</AppText> : null}
          {(res.data ?? []).map((e) => <StaffBtn key={e["id"]} variant="secondary" title={`${e["full_name"]}${[e["employee_no"], e["job_title"]].filter(Boolean).length ? ` · ${[e["employee_no"], e["job_title"]].filter(Boolean).join(" · ")}` : ""}`} onPress={() => setChosen(e)} />)}
        </>
      ) : null}
    </Panel>
  );
};

/** اختيار طالب أو أكثر مع صلة القرابة لكل واحد (StudentMultiPick). */
const KidsPick: React.FC<{ school: string; value: Kid[]; onChange: (v: Kid[]) => void }> = ({ school, value, onChange }) => { const th = useTheme(); 
  const [q, setQ] = useState(""); const dq = useDebounced(q.replace(/[,()*%\\]/g, " ").trim());
  const res = useLoad(() => (dq.length >= 2 ? searchStudents(school, dq) : Promise.resolve(null)), [school, dq]);
  const has = new Set(value.map((v) => v.id));
  return (
    <View style={{ gap: 8 }}>
      {value.map((v, i) => (
        <View key={v.id} style={{ gap: 6 }}>
          <AppText weight="bold" color={th.s.ink} style={{ fontSize: 13 }}>{v.name}</AppText>
          <SelectField label={tr("wp5.GuardianSheets.34", { name: v.name })} value={v.rel} options={Object.entries(REL).map(([value2, label]) => ({ value: value2, label }))} onChange={(rel) => onChange(value.map((x, j) => (j === i ? { ...x, rel } : x)))} />
          <StaffActions><StaffBtn title={tr("wp5.GuardianSheets.35")} variant="ghost" onPress={() => onChange(value.filter((x) => x.id !== v.id))} /></StaffActions>
        </View>
      ))}
      <SSearch value={q} onChange={setQ} placeholder={tr("wp5.GuardianSheets.36")} label={tr("wp5.GuardianSheets.37")} />
      {res.data ? (res.data.length === 0 ? <AppText color={th.x.subtitle} style={{ fontSize: 12.5 }}>{tr("wp5.GuardianSheets.38")}</AppText> : res.data.map((s) => (
        <StaffBtn key={s["id"]} variant="secondary" disabled={has.has(s["id"])} title={`${s["full_name"]}${s["national_id"] ? ` ${ltr(s["national_id"])}` : ""}`} onPress={() => { onChange([...value, { id: s["id"], name: s["full_name"], rel: "father" }]); setQ(""); }} />
      ))) : null}
    </View>
  );
};

/** تفاصيل ولي الأمر: الأبناء وتوثيق/رفض العلاقة وسجل تغيير الجوال (GuardianDetail). */
export const GuardianDetailSheet: React.FC<{ row: Row | null; canManage: boolean; onClose: () => void; onChanged: () => void }> = ({ row, canManage, onClose, onChanged }) => (
  <Sheet visible={!!row} title={row?.["full_name"] ?? ""} onClose={onClose} tall>{row ? <Detail row={row} canManage={canManage} onChanged={onChanged} /> : null}</Sheet>
);
const Detail: React.FC<{ row: Row; canManage: boolean; onChanged: () => void }> = ({ row, canManage, onChanged }) => { const th = useTheme(); 
  const kids = useLoad(() => fetchGuardianKids(row["id"]), [row["id"]]);
  const log = useLoad(() => (canManage ? fetchPhoneLog(row["id"]) : Promise.resolve([])), [row["id"], canManage]);
  const ask = useStaffAsk();
  const { busy, run, node } = useRunner();
  const reload = () => { kids.reload(); onChanged(); };
  return (
    <>
      {node}
      <AppText weight="extrabold" color={th.s.ink} style={{ fontSize: 14 }}>{tr("wp5.GuardianSheets.39")}</AppText>
      {kids.loading && !kids.data ? <DataState loading /> : kids.error ? <DataState error onRetry={kids.reload} /> : !kids.data?.length ? <AppText color={th.x.subtitle} style={{ fontSize: 13 }}>{tr("wp5.GuardianSheets.40")}</AppText> : kids.data.map((k) => (
        <Panel key={k["id"]}>
          <AppText weight="bold" color={th.s.ink} style={{ fontSize: 14 }}>{`${k["students"]?.full_name ?? ""} (${REL[k["relationship"]] ?? k["relationship"]})`}</AppText>
          <AppText color={th.s.text2} style={{ fontSize: 12 }}>{`C\u2011Smart: ${ltr(k["students"]?.csmart_no)} · ${k["verified"] ? tr("wp5.GuardianSheets.41") : tr("wp5.GuardianSheets.42")}`}</AppText>
          {canManage && !k["verified"] ? (
            <StaffActions>
              <StaffBtn title={tr("wp5.GuardianSheets.43")} disabled={busy} onPress={() => run(() => verifyLink(k["id"]), tr("wp5.GuardianSheets.44"), reload)} />
              <StaffBtn title={tr("wp5.GuardianSheets.45")} variant="ghost" disabled={busy} onPress={async () => { if (await ask.confirm(tr("wp5.GuardianSheets.46"), tr("wp5.GuardianSheets.47"), tr("wp5.GuardianSheets.45"))) await run(() => rejectLink(k["id"]), tr("wp5.GuardianSheets.48"), reload); }} />
            </StaffActions>
          ) : null}
        </Panel>
      ))}
      <AppText color={th.x.subtitle} style={{ fontSize: 11.5, lineHeight: 18 }}>{tr("wp5.GuardianSheets.49")}</AppText>
      {canManage ? (
        <>
          <AppText weight="extrabold" color={th.s.ink} style={{ fontSize: 14 }}>{tr("wp5.GuardianSheets.50")}</AppText>
          {!log.data?.length ? <AppText color={th.x.subtitle} style={{ fontSize: 13 }}>{tr("wp5.GuardianSheets.51")}</AppText> : log.data.map((l, i) => (
            <AppText key={i} color={th.s.text2} style={{ fontSize: 12, lineHeight: 19 }}>{`${ltr(`${localPhone(l["old_phone"]) || "—"} ← ${localPhone(l["new_phone"]) || "—"}`)} · ${dateTimeAr(l["created_at"])}`}</AppText>
          ))}
        </>
      ) : null}
      {ask.node}
    </>
  );
};
