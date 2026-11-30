// Ops (ws/14): support manage panel (assign / cross-branch assign / transfer / escalate) — native mirror of web ManagePanel (support/handling.tsx).
import React, { useState } from "react";
import { View } from "react-native";
import { AppText, TextField } from "../../../components/ui";
import { StaffBtn as Button, useRunner, useStaffAsk } from "../../../components/staff/StaffKit";
import { useLoad } from "../../../hooks/useLoad";
import { orgSchools, supportAction, supportEscalate, supportRouteDepartments, supportSetDepartment, type Row } from "../../../api/staff-ops";
import { useTheme, useThemedStyles } from "../../../theme/ThemeProvider";
import { OpCheck, OpPanel, ltr, newKey } from "./shared";
import { SpRoutePicker, type SpRouteCand } from "./sp-route";
import { useChoose } from "../../../components/ChoiceSheet";

import { translate as tx } from "../../../i18n/core";
export function SpManagePanel({ d, onChange }: { d: Row; onChange: () => void }) {
  const T = useTheme().s;
  const st = useThemedStyles((t) => ({
    row: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
    section: { gap: 8, borderTopWidth: 1, borderTopColor: t.s.hairline, paddingTop: 10 },
    xbox: { gap: 8, borderWidth: 1, borderStyle: "dashed", borderColor: t.s.border, borderRadius: 12, padding: 10 },
  }));
  const t = d.ticket as Row;
  const can = d.can as Row;
  const open = !["closed", "cancelled"].includes(t.status);
  const [who, setWho] = useState<SpRouteCand | null>(null);
  const [dept, setDept] = useState<string>(t.department_id ?? "");
  const depts = useLoad(() => (can.assign ? supportRouteDepartments(String(t.school_id), String(t.id)) : Promise.resolve([] as Row[])), [can.assign, t.school_id, t.id]);
  const curDept = (depts.data ?? []).find((x) => x.id === t.department_id)?.name as string | undefined;
  const [branch, setBranch] = useState("");
  const [xOn, setXOn] = useState(false);
  const [xBranch, setXBranch] = useState("");
  const [xDept, setXDept] = useState("");
  const [xWho, setXWho] = useState<SpRouteCand | null>(null);
  const [reason, setReason] = useState("");
  const [esc, setEsc] = useState<{ title: string; body: string } | null>(null);
  const [escKey, setEscKey] = useState(newKey);
  const { run, node } = useRunner();
  const ask = useStaffAsk();
  const [choose, chooseNode] = useChoose();
  const branches = useLoad(() => (can.transfer ? orgSchools(String(t.org_id), true) : Promise.resolve([] as Row[])), [can.transfer, t.org_id]);

  const action = (a: string, value: string | null, r: string | null) =>
    run(async () => {
      await supportAction(String(t.id), a, Number(t.rev), r, value);
      setWho(null); setXWho(null); setXOn(false); setBranch(""); setReason("");
      onChange();
    }, tx("ops8.171"));
  const escalate = () =>
    run(async () => {
      if (!esc) return;
      await supportEscalate(String(t.id), esc.title, esc.body, escKey);
      setEsc(null); setEscKey(newKey());
      onChange();
    }, tx("ops8.172"));
  const saveDept = () =>
    run(async () => {
      await supportSetDepartment(String(t.id), dept || null, Number(t.rev));
      onChange();
    }, tx("ops8.173"));

  if (!open || !(can.assign || can.transfer || can.escalate)) return null;
  const otherBranches = (branches.data ?? []).filter((s) => s.id !== t.school_id);

  return (
    <OpPanel title={tx("ops8.174")}>
      {node}
      {can.assign ? (
        <View style={{ gap: 8 }}>
          <AppText variant="label" color={T.ink}>{tx("ops8.162")}<AppText variant="micro" color={T.text2}>{tx("ops8.163")}</AppText></AppText>
          <AppText variant="micro" color={T.text2}>{tx("ops8.164")}{curDept ?? tx("ops8.175")}{tx("ops8.165")}</AppText>
          <SpRoutePicker school={String(t.school_id)} ticket={String(t.id)} dept={dept} onDept={setDept} who={who} onWho={setWho} />
          <View style={st.row}>
            <Button title={tx("ops8.30")} disabled={!who} onPress={() => void action("assign", who!.user_id, null)} />
            {(dept || null) !== (t.department_id ?? null) ? <Button title={tx("ops8.176")} variant="secondary" onPress={() => void saveDept()} /> : null}
            {t.assignee ? <Button title={tx("ops8.177")} variant="secondary" onPress={() => void (async () => { if (await ask.confirm(tx("ops8.178"))) void action("assign", "", null); })()} /> : null}
          </View>
          {can.transfer ? (
            <View style={st.xbox}>
              <OpCheck label={tx("ops8.179")} checked={xOn} onChange={(v) => { setXOn(v); setXBranch(""); setXWho(null); setXDept(""); }} />
              {xOn ? (
                <>
                  <AppText variant="micro" color={T.text2}>{tx("ops8.166")}</AppText>
                  <Button title={xBranch ? String(otherBranches.find((s) => s.id === xBranch)?.name ?? "—") : tx("ops8.180")} variant="secondary"
                    onPress={() => choose(tx("ops8.181"), otherBranches.map((s) => String(s.name)), (l) => { const s = otherBranches.find((x) => x.name === l); setXBranch(s ? String(s.id) : ""); setXWho(null); setXDept(""); })} />
                  {xBranch ? <SpRoutePicker school={xBranch} ticket={String(t.id)} dept={xDept} onDept={setXDept} who={xWho} onWho={setXWho} /> : null}
                  <Button title={tx("ops8.182")} disabled={!xWho} onPress={() => void action("assign", xWho!.user_id, null)} />
                </>
              ) : null}
            </View>
          ) : null}
        </View>
      ) : null}
      {can.transfer ? (
        <View style={st.section}>
          <AppText variant="label" color={T.ink}>{tx("ops8.167")}<AppText variant="micro" color={T.text2}>{tx("ops8.168")}</AppText></AppText>
          <Button title={branch ? String(otherBranches.find((s) => s.id === branch)?.name ?? "—") : tx("ops8.180")} variant="secondary"
            onPress={() => choose(tx("ops8.183"), otherBranches.map((s) => String(s.name)), (l) => { const s = otherBranches.find((x) => x.name === l); setBranch(s ? String(s.id) : ""); })} />
          <TextField label={tx("ops8.184")} value={reason} onChangeText={setReason} />
          <Button title={tx("ops8.185")} variant="secondary" disabled={!branch || reason.trim().length < 3} onPress={() => void action("transfer", branch, reason.trim())} />
        </View>
      ) : null}
      {can.escalate ? (
        <View style={st.section}>
          {(t.escalations ?? []).length > 0 ? (
            <AppText color={T.ink} style={{ fontSize: 13 }}>{tx("ops8.169")}{(t.escalations as Row[]).map((x) => ltr(x.ref)).join(" · ")}</AppText>
          ) : null}
          {!esc ? (
            <Button title={tx("ops8.81")} variant="secondary" onPress={() => setEsc({ title: String(t.title), body: "" })} />
          ) : (
            <View style={{ gap: 8 }}>
              <AppText variant="micro" color={T.text2}>{tx("ops8.170")}</AppText>
              <TextField label={tx("ops8.186")} value={esc.title} maxLength={200} onChangeText={(v) => setEsc({ ...esc, title: v })} />
              <TextField label={tx("ops8.187")} placeholder={tx("ops8.188")} value={esc.body} onChangeText={(v) => setEsc({ ...esc, body: v })} multiline />
              <View style={st.row}>
                <Button title={tx("ops8.189")} onPress={() => void escalate()} />
                <Button title={tx("ops8.48")} variant="secondary" onPress={() => setEsc(null)} />
              </View>
            </View>
          )}
        </View>
      ) : null}
      {ask.node}
      {chooseNode}
    </OpPanel>
  );
}

