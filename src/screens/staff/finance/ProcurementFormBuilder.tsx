import React, { useState } from "react";
import { View } from "react-native";
import { AppText, TextField } from "../../../components/ui";
import { SSection } from "../../../components/student/SKit";
import { SelectField } from "../../../components/SelectField";
import { StaffBtn as Button, StaffActions, StaffRow, useRunner, useStaffAsk } from "../../../components/staff/StaffKit";
import { BarChart3 } from "../../../lib/icons";
import { useLoad } from "../../../hooks/useLoad";
import { pcForms, pcFormSave, pcFormPublish, pcFormDiscard, type Row } from "../../../api/staff-finance";
import { Callout } from "./ui";

import { translate as tx } from "../../../i18n/core";
import { useTheme } from "../../../theme/ThemeProvider";
const TYPES: Record<string, string> = { get text() { return tx("fin.215"); }, get longtext() { return tx("fin.216"); }, get number() { return tx("fin.217"); }, get date() { return tx("fin.218"); }, get choice() { return tx("fin.219"); }, get file() { return tx("fin.220"); } };
const move = <T,>(a: T[], i: number, d: number) => { const b = [...a]; const j = i + d; if (j < 0 || j >= b.length) return a; [b[i], b[j]] = [b[j]!, b[i]!]; return b; };/** نموذج إدخال الفواتير: مسودة (ترتيب، تسمية، وصف، إلزامي، حقول إضافية) ثم نشر بسبب. الحقول المالية محمية في الخادم؛ التعديل لمن يملك settings=org. */

/** نموذج إدخال الفواتير: مسودة (ترتيب، تسمية، وصف، إلزامي، حقول إضافية) ثم نشر بسبب. الحقول المالية محمية في الخادم؛ التعديل لمن يملك settings=org. */
export const FormBuilder: React.FC<{ org: string }> = ({ org }) => { const thm = useTheme();
  const q = useLoad(() => pcForms(org), [org]);
  if (!q.data) return <AppText color={thm.x.subtitle}>{tx("fin.64")}</AppText>;
  return <Editor key={q.data.versions.map((v) => v["id"]).join()} org={org} data={q.data} reload={q.reload} />;
};

const Editor: React.FC<{ org: string; data: { default_core: Row[]; can_edit: boolean; versions: Row[] }; reload: () => void }> = ({ org, data, reload }) => { const thm = useTheme();
  const draft = data.versions.find((v) => v["status"] === "draft"); const pub = data.versions.find((v) => v["status"] === "published");
  const base = draft ?? pub;
  const [core, setCore] = useState<Row[]>((base?.["core"] as Row[]) ?? data.default_core);
  const [fields, setFields] = useState<Row[]>(((base?.["fields"] as Row[]) ?? []).map((f) => ({ ...f, optionsText: ((f["options"] as string[]) ?? []).join(tx("fin.89")) })));
  const [preview, setPreview] = useState(false);
  const ask = useStaffAsk(); const { busy, run, node } = useRunner();
  const ro = !data.can_edit;
  const body = () => fields.map((f) => ({ key: f["key"], label: f["label"], help: f["help"], type: f["type"], required: f["required"], options: f["type"] === "choice" ? String(f["optionsText"] ?? "").split(/[،,]/).map((x) => x.trim()).filter(Boolean) : [] }));
  const setC = (i: number, p: Row) => setCore(core.map((x, j) => (j === i ? { ...x, ...p } : x)));
  const setF = (i: number, p: Row) => setFields(fields.map((x, j) => (j === i ? { ...x, ...p } : x)));
  const publish = async () => {
    const why = await ask.askText({ title: tx("fin.221"), label: tx("fin.66"), required: true }); if (!why) return;
    await run(async () => { await pcFormSave(org, core, body()); await pcFormPublish(org, why); }, tx("fin.222"), reload);
  };
  return (
    <>
      {ask.node}{node}
      <SSection title={tx("fin.223")} />
      <AppText color={thm.x.subtitle} style={{ fontSize: 12.5, lineHeight: 20 }}>{pub ? tx("fin.224", { n: pub["version"], n2: pub["published_by"] ? ` — ${pub["published_by"]}` : "" }) : tx("fin.225")}{draft ? tx("fin.226", { n: draft["version"] }) : ""}</AppText>
      <Callout>{tx("fin.214")}{ro ? tx("fin.227") : ""}</Callout>
      <SSection title={tx("fin.228")} />
      {core.map((c, i) => (
        <StaffRow key={String(c["key"])} icon={BarChart3} tone={c["hidden"] ? "muted" : "mint"} title={String(c["label"] ?? c["key"])} lines={[`${c["protected"] ? tx("fin.229") : ""}${c["hidden"] ? tx("fin.230") : c["required"] ? tx("fin.231") : tx("fin.232")}`]}>
          {ro ? null : <View style={{ gap: 6 }}>
            <TextField label={tx("fin.233")} value={String(c["label"] ?? "")} onChangeText={(v) => setC(i, { label: v })} />
            <TextField label={tx("fin.234")} value={String(c["help"] ?? "")} onChangeText={(v) => setC(i, { help: v })} />
            <StaffActions>
              <Button title="↑" variant="ghost" onPress={() => setCore(move(core, i, -1))} /><Button title="↓" variant="ghost" onPress={() => setCore(move(core, i, 1))} />
              {c["protected"] ? null : <>{c["hidden"] ? null : <Button title={c["required"] ? tx("fin.235") : tx("fin.231")} variant="secondary" onPress={() => setC(i, { required: !c["required"] })} />}
                <Button title={c["hidden"] ? tx("fin.236") : tx("fin.237")} variant="ghost" onPress={() => setC(i, { hidden: !c["hidden"], required: false })} /></>}
            </StaffActions>
          </View>}
        </StaffRow>
      ))}
      <SSection title={tx("fin.238")} />
      {fields.map((f, i) => (
        <View key={i} style={{ gap: 6 }}>
          <TextField label={tx("fin.239", { n: i + 1 })} value={String(f["label"] ?? "")} onChangeText={(v) => setF(i, { label: v })} editable={!ro} />
          <SelectField label={tx("fin.240")} value={String(f["type"])} onChange={(v) => setF(i, { type: v })} options={Object.entries(TYPES).map(([value, label]) => ({ value, label }))} />
          {f["type"] === "choice" ? <TextField label={tx("fin.241")} value={String(f["optionsText"] ?? "")} onChangeText={(v) => setF(i, { optionsText: v })} editable={!ro} /> : null}
          <TextField label={tx("fin.234")} value={String(f["help"] ?? "")} onChangeText={(v) => setF(i, { help: v })} editable={!ro} />
          {ro ? null : <StaffActions>
            <Button title="↑" variant="ghost" onPress={() => setFields(move(fields, i, -1))} /><Button title="↓" variant="ghost" onPress={() => setFields(move(fields, i, 1))} />
            <Button title={f["required"] ? tx("fin.235") : tx("fin.231")} variant="secondary" onPress={() => setF(i, { required: !f["required"] })} />
            <Button title={tx("fin.242")} variant="ghost" onPress={() => setFields(fields.filter((_, j) => j !== i))} />
          </StaffActions>}
        </View>
      ))}
      {!ro && fields.length < 20 ? <StaffActions><Button title={tx("fin.243")} variant="secondary" onPress={() => setFields([...fields, { label: "", type: "text", required: false, help: "" }])} /></StaffActions> : null}
      <StaffActions>
        <Button title={preview ? tx("fin.244") : tx("fin.245")} variant="ghost" onPress={() => setPreview(!preview)} />
        {ro ? null : <>
          <Button title={tx("fin.246")} variant="secondary" disabled={busy} onPress={() => void run(() => pcFormSave(org, core, body()), tx("fin.247"), reload)} />
          <Button title={tx("fin.248")} disabled={busy} onPress={() => void publish()} />
          {draft ? <Button title={tx("fin.249")} variant="ghost" onPress={async () => { if (await ask.confirm(tx("fin.250"), tx("fin.251"))) await run(() => pcFormDiscard(org), tx("fin.252"), reload); }} /> : null}
        </>}
      </StaffActions>
      {preview ? <Callout>{tx("fin.253", { n: [...core.filter((c) => !c["hidden"]).map((c) => `${c["label"]}${c["required"] && !c["protected"] ? " *" : ""}`), ...fields.map((f) => `${f["label"] || "—"}${f["required"] ? " *" : ""} (${TYPES[String(f["type"])]})`)].join(" · ") })}</Callout> : null}
      {data.versions.filter((v) => v["status"] !== "draft").length ? <AppText color={thm.x.subtitle} style={{ fontSize: 12, lineHeight: 19 }}>{tx("fin.256", { n: data.versions.filter((v) => v["status"] !== "draft").map((v) => `${v["version"]} ${v["status"] === "published" ? tx("fin.254") : tx("fin.255")}`).join(" · ") })}</AppText> : null}
    </>
  );
};
