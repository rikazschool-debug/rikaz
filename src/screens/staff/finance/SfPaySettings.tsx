import React, { useEffect, useState } from "react";
import { View } from "react-native";
import { AppText, TextField } from "../../../components/ui";
import { SCard, SSection } from "../../../components/student/SKit";
import { SelectField } from "../../../components/SelectField";
import { StaffBtn as Button, StaffActions, useRunner } from "../../../components/staff/StaffKit";
import { useLoad } from "../../../hooks/useLoad";
import { finPayGet, finPaySave, sfOrgSchools, type PayBank, type PayLink } from "../../../api/staff-finance";
import { Callout } from "./ui";

import { translate as tx } from "../../../i18n/core";
import { useTheme } from "../../../theme/ThemeProvider";
const ERR: Record<string, string> = {
  get invalid_iban() { return tx("fin.785"); }, get invalid_url() { return tx("fin.786"); },
  get bank_required() { return tx("fin.787"); }, get label_required() { return tx("fin.788"); }, get not_allowed() { return tx("fin.789"); },
};
const friendly = (e: unknown) => { const m = String((e as { message?: string })?.message ?? ""); const k = Object.keys(ERR).find((x) => m.includes(x)); return k ? ERR[k]! : null; };/** «الحسابات البنكية وروابط السداد» (مالك المنصة فقط): تظهر لأولياء الأمور بحسب مدرسة كل ابن. */

/** «الحسابات البنكية وروابط السداد» (مالك المنصة فقط): تظهر لأولياء الأمور بحسب مدرسة كل ابن. */
export const SfPaySettings: React.FC<{ org: string }> = ({ org }) => { const thm = useTheme();
  const schools = useLoad(() => sfOrgSchools(org), [org]);
  const [school, setSchool] = useState("");
  useEffect(() => { if (!school && schools.data?.[0]) setSchool(schools.data[0].id); }, [schools.data, school]);
  return (
    <>
      <SSection title={tx("fin.790")} />
      <AppText color={thm.x.subtitle} style={{ fontSize: 12, lineHeight: 19 }}>{tx("fin.781")}</AppText>
      {schools.loading && !schools.data ? <AppText color={thm.x.subtitle}>{tx("fin.64")}</AppText> : schools.error ? <Callout>{tx("fin.782")}</Callout> : (
        <>
          <SelectField label={tx("fin.13")} value={school} onChange={setSchool} options={(schools.data ?? []).map((s) => ({ value: s.id, label: s.name }))} />
          {school ? <Editor key={school} school={school} /> : null}
        </>
      )}
    </>
  );
};

const Editor: React.FC<{ school: string }> = ({ school }) => { const thm = useTheme();
  const q = useLoad(() => finPayGet(school), [school]);
  const [banks, setBanks] = useState<PayBank[]>([]); const [links, setLinks] = useState<PayLink[]>([]); const [note, setNote] = useState("");
  const { busy, run, node } = useRunner();
  useEffect(() => { if (q.data) { setBanks(q.data.banks ?? []); setLinks(q.data.links ?? []); setNote(q.data.note ?? ""); } }, [q.data]);
  if (q.loading && !q.data) return <AppText color={thm.x.subtitle}>{tx("fin.64")}</AppText>;
  if (q.error) return <Callout>{tx("fin.782")}</Callout>;
  const setB = (i: number, k: keyof PayBank, v: string) => setBanks((b) => b.map((x, j) => (j === i ? { ...x, [k]: v } : x)));
  const setL = (i: number, k: keyof PayLink, v: string) => setLinks((b) => b.map((x, j) => (j === i ? { ...x, [k]: v } : x)));
  const save = async () => {
    const ok = await run(() => finPaySave(school, { banks, links, note }), tx("fin.791"), q.reload);
    if (!ok) return;
  };
  return (
    <View style={{ gap: 10 }}>
      {node}
      <AppText weight="bold" color={thm.x.title}>{tx("fin.783")}</AppText>
      {banks.map((b, i) => (
        <SCard key={i} style={{ gap: 8 }}>
          <TextField label={tx("fin.792")} value={b.bank} onChangeText={(t) => setB(i, "bank", t)} />
          <TextField label={tx("fin.793")} value={b.holder} onChangeText={(t) => setB(i, "holder", t)} />
          <TextField label={tx("fin.794")} placeholder="SA…" ltr value={b.iban} onChangeText={(t) => setB(i, "iban", t)} autoCapitalize="characters" />
          <StaffActions><Button title={tx("fin.795")} variant="ghost" onPress={() => setBanks((x) => x.filter((_, j) => j !== i))} /></StaffActions>
        </SCard>
      ))}
      {banks.length < 5 ? <StaffActions><Button title={tx("fin.796")} variant="secondary" onPress={() => setBanks((x) => [...x, { bank: "", holder: "", iban: "" }])} /></StaffActions> : null}
      <AppText weight="bold" color={thm.x.title}>{tx("fin.784")}</AppText>
      {links.map((l, i) => (
        <SCard key={i} style={{ gap: 8 }}>
          <TextField label={tx("fin.797")} placeholder={tx("fin.798")} value={l.label} onChangeText={(t) => setL(i, "label", t)} />
          <TextField label={tx("fin.799")} placeholder="https://" ltr value={l.url} onChangeText={(t) => setL(i, "url", t)} autoCapitalize="none" keyboardType="url" />
          <StaffActions><Button title={tx("fin.800")} variant="ghost" onPress={() => setLinks((x) => x.filter((_, j) => j !== i))} /></StaffActions>
        </SCard>
      ))}
      {links.length < 5 ? <StaffActions><Button title={tx("fin.801")} variant="secondary" onPress={() => setLinks((x) => [...x, { label: "", url: "" }])} /></StaffActions> : null}
      <TextField label={tx("fin.802")} value={note} onChangeText={(t) => setNote(t.slice(0, 500))} multiline />
      <StaffActions><Button title={busy ? tx("fin.803") : tx("fin.804")} disabled={busy} onPress={() => void save()} /></StaffActions>
    </View>
  );
};
