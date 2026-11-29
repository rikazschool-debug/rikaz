import React, { useEffect, useState } from "react";
import { View } from "react-native";
import { AppText, TextField } from "../../../components/ui";
import { SCard, SSection } from "../../../components/student/SKit";
import { SelectField } from "../../../components/SelectField";
import { StaffBtn as Button, StaffActions, useRunner } from "../../../components/staff/StaffKit";
import { useLoad } from "../../../hooks/useLoad";
import { finPayGet, finPaySave, sfOrgSchools, type PayBank, type PayLink } from "../../../api/staff-finance";
import { Callout } from "./ui";

const ERR: Record<string, string> = {
  invalid_iban: "رقم الآيبان يجب أن يبدأ بـ SA ويليه 22 رقمًا.", invalid_url: "رابط السداد يجب أن يبدأ بـ https://",
  bank_required: "اكتب اسم البنك واسم صاحب الحساب.", label_required: "اكتب اسمًا لرابط السداد.", not_allowed: "هذا الإعداد لمدير النظام فقط.",
};
const friendly = (e: unknown) => { const m = String((e as { message?: string })?.message ?? ""); const k = Object.keys(ERR).find((x) => m.includes(x)); return k ? ERR[k]! : null; };

/** «الحسابات البنكية وروابط السداد» (مالك المنصة فقط): تظهر لأولياء الأمور بحسب مدرسة كل ابن. */
export const SfPaySettings: React.FC<{ org: string }> = ({ org }) => {
  const schools = useLoad(() => sfOrgSchools(org), [org]);
  const [school, setSchool] = useState("");
  useEffect(() => { if (!school && schools.data?.[0]) setSchool(schools.data[0].id); }, [schools.data, school]);
  return (
    <>
      <SSection title="الحسابات البنكية وروابط السداد" />
      <AppText color="#6B7F79" style={{ fontSize: 12, lineHeight: 19 }}>تظهر لأولياء الأمور بحسب مدرسة كل ابن. تأكيد الدفع يأتي من النظام المالي فقط، لا من فتح الرابط.</AppText>
      {schools.loading && !schools.data ? <AppText color="#6B7F79">جارٍ التحميل…</AppText> : schools.error ? <Callout>لا تتوفر لك صلاحية هذا الإعداد (لمدير النظام فقط).</Callout> : (
        <>
          <SelectField label="الفرع" value={school} onChange={setSchool} options={(schools.data ?? []).map((s) => ({ value: s.id, label: s.name }))} />
          {school ? <Editor key={school} school={school} /> : null}
        </>
      )}
    </>
  );
};

const Editor: React.FC<{ school: string }> = ({ school }) => {
  const q = useLoad(() => finPayGet(school), [school]);
  const [banks, setBanks] = useState<PayBank[]>([]); const [links, setLinks] = useState<PayLink[]>([]); const [note, setNote] = useState("");
  const { busy, run, node } = useRunner();
  useEffect(() => { if (q.data) { setBanks(q.data.banks ?? []); setLinks(q.data.links ?? []); setNote(q.data.note ?? ""); } }, [q.data]);
  if (q.loading && !q.data) return <AppText color="#6B7F79">جارٍ التحميل…</AppText>;
  if (q.error) return <Callout>لا تتوفر لك صلاحية هذا الإعداد (لمدير النظام فقط).</Callout>;
  const setB = (i: number, k: keyof PayBank, v: string) => setBanks((b) => b.map((x, j) => (j === i ? { ...x, [k]: v } : x)));
  const setL = (i: number, k: keyof PayLink, v: string) => setLinks((b) => b.map((x, j) => (j === i ? { ...x, [k]: v } : x)));
  const save = async () => {
    const ok = await run(() => finPaySave(school, { banks, links, note }), "حُفظت إعدادات السداد للفرع", q.reload);
    if (!ok) return;
  };
  return (
    <View style={{ gap: 10 }}>
      {node}
      <AppText weight="bold" color="#0F2A25">الحسابات البنكية</AppText>
      {banks.map((b, i) => (
        <SCard key={i} style={{ gap: 8 }}>
          <TextField label="اسم البنك" value={b.bank} onChangeText={(t) => setB(i, "bank", t)} />
          <TextField label="اسم صاحب الحساب" value={b.holder} onChangeText={(t) => setB(i, "holder", t)} />
          <TextField label="رقم الآيبان" placeholder="SA…" ltr value={b.iban} onChangeText={(t) => setB(i, "iban", t)} autoCapitalize="characters" />
          <StaffActions><Button title="حذف الحساب" variant="ghost" onPress={() => setBanks((x) => x.filter((_, j) => j !== i))} /></StaffActions>
        </SCard>
      ))}
      {banks.length < 5 ? <StaffActions><Button title="إضافة حساب" variant="secondary" onPress={() => setBanks((x) => [...x, { bank: "", holder: "", iban: "" }])} /></StaffActions> : null}
      <AppText weight="bold" color="#0F2A25">روابط السداد</AppText>
      {links.map((l, i) => (
        <SCard key={i} style={{ gap: 8 }}>
          <TextField label="اسم الرابط" placeholder="مثال: سداد الرسوم" value={l.label} onChangeText={(t) => setL(i, "label", t)} />
          <TextField label="رابط السداد" placeholder="https://" ltr value={l.url} onChangeText={(t) => setL(i, "url", t)} autoCapitalize="none" keyboardType="url" />
          <StaffActions><Button title="حذف الرابط" variant="ghost" onPress={() => setLinks((x) => x.filter((_, j) => j !== i))} /></StaffActions>
        </SCard>
      ))}
      {links.length < 5 ? <StaffActions><Button title="إضافة رابط" variant="secondary" onPress={() => setLinks((x) => [...x, { label: "", url: "" }])} /></StaffActions> : null}
      <TextField label="ملاحظة لأولياء الأمور (اختياري)" value={note} onChangeText={(t) => setNote(t.slice(0, 500))} multiline />
      <StaffActions><Button title={busy ? "جارٍ الحفظ…" : "حفظ إعدادات الفرع"} disabled={busy} onPress={() => void save()} /></StaffActions>
    </View>
  );
};
