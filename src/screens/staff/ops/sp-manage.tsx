// Ops (ws/14): support manage panel (assign / cross-branch assign / transfer / escalate) — native mirror of web ManagePanel (support/handling.tsx).
import React, { useState } from "react";
import { StyleSheet, View } from "react-native";
import { AppText, TextField } from "../../../components/ui";
import { StaffBtn as Button, useRunner, useStaffAsk } from "../../../components/staff/StaffKit";
import { useLoad } from "../../../hooks/useLoad";
import { orgSchools, supportAction, supportEscalate, supportRouteDepartments, supportSetDepartment, type Row } from "../../../api/staff-ops";
import { useTheme } from "../../../theme/ThemeProvider";
import { useT } from "../../../i18n";
import { OpCheck, OpPanel, ltr, newKey } from "./shared";
import { SpRoutePicker, type SpRouteCand } from "./sp-route";
import { useChoose } from "../../../components/ChoiceSheet";

export function SpManagePanel({ d, onChange }: { d: Row; onChange: () => void }) {
  const tr = useT();
  const th = useTheme();
  const tk = d.ticket as Row;
  const can = d.can as Row;
  const open = !["closed", "cancelled"].includes(tk.status);
  const [who, setWho] = useState<SpRouteCand | null>(null);
  const [dept, setDept] = useState<string>(tk.department_id ?? "");
  const depts = useLoad(() => (can.assign ? supportRouteDepartments(String(tk.school_id), String(tk.id)) : Promise.resolve([] as Row[])), [can.assign, tk.school_id, tk.id]);
  const curDept = (depts.data ?? []).find((x) => x.id === tk.department_id)?.name as string | undefined;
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
  const branches = useLoad(() => (can.transfer ? orgSchools(String(tk.org_id), true) : Promise.resolve([] as Row[])), [can.transfer, tk.org_id]);

  const action = (a: string, value: string | null, r: string | null) =>
    run(async () => {
      await supportAction(String(tk.id), a, Number(tk.rev), r, value);
      setWho(null); setXWho(null); setXOn(false); setBranch(""); setReason("");
      onChange();
    }, tr("sp.mg.done"));
  const escalate = () =>
    run(async () => {
      if (!esc) return;
      await supportEscalate(String(tk.id), esc.title, esc.body, escKey);
      setEsc(null); setEscKey(newKey());
      onChange();
    }, tr("sp.mg.escSent"));
  const saveDept = () =>
    run(async () => {
      await supportSetDepartment(String(tk.id), dept || null, Number(tk.rev));
      onChange();
    }, tr("sp.mg.deptSaved"));

  if (!open || !(can.assign || can.transfer || can.escalate)) return null;
  const otherBranches = (branches.data ?? []).filter((s) => s.id !== tk.school_id);

  return (
    <OpPanel title={tr("sp.mg.panel")}>
      {node}
      {can.assign ? (
        <View style={{ gap: 8 }}>
          <AppText variant="label" color={th.s.ink}>{tr("sp.mg.assignLabel")} <AppText variant="micro" color={th.s.text2}>{tr("sp.mg.assignNote")}</AppText></AppText>
          <AppText variant="micro" color={th.s.text2}>{tr("sp.mg.curDept", { v: curDept ?? tr("sp.mg.noDept") })}</AppText>
          <SpRoutePicker school={String(tk.school_id)} ticket={String(tk.id)} dept={dept} onDept={setDept} who={who} onWho={setWho} />
          <View style={st(th).row}>
            <Button title={tr("sp.mg.assign")} disabled={!who} onPress={() => void action("assign", who!.user_id, null)} />
            {(dept || null) !== (tk.department_id ?? null) ? <Button title={tr("sp.mg.saveDept")} variant="secondary" onPress={() => void saveDept()} /> : null}
            {tk.assignee ? <Button title={tr("sp.mg.unassign")} variant="secondary" onPress={() => void (async () => { if (await ask.confirm(tr("sp.mg.unassignConfirm"))) void action("assign", "", null); })()} /> : null}
          </View>
          {can.transfer ? (
            <View style={st(th).xbox}>
              <OpCheck label={tr("sp.mg.xToggle")} checked={xOn} onChange={(v) => { setXOn(v); setXBranch(""); setXWho(null); setXDept(""); }} />
              {xOn ? (
                <>
                  <AppText variant="micro" color={th.s.text2}>{tr("sp.mg.xNote")}</AppText>
                  <Button title={xBranch ? String(otherBranches.find((s) => s.id === xBranch)?.name ?? "—") : tr("sp.mg.pickBranch")} variant="secondary"
                    onPress={() => choose(tr("sp.mg.xBranchTitle"), otherBranches.map((s) => String(s.name)), (l) => { const s = otherBranches.find((x) => x.name === l); setXBranch(s ? String(s.id) : ""); setXWho(null); setXDept(""); })} />
                  {xBranch ? <SpRoutePicker school={xBranch} ticket={String(tk.id)} dept={xDept} onDept={setXDept} who={xWho} onWho={setXWho} /> : null}
                  <Button title={tr("sp.mg.xAssign")} disabled={!xWho} onPress={() => void action("assign", xWho!.user_id, null)} />
                </>
              ) : null}
            </View>
          ) : null}
        </View>
      ) : null}
      {can.transfer ? (
        <View style={st(th).section}>
          <AppText variant="label" color={th.s.ink}>{tr("sp.mg.transferLabel")} <AppText variant="micro" color={th.s.text2}>{tr("sp.mg.transferNote")}</AppText></AppText>
          <Button title={branch ? String(otherBranches.find((s) => s.id === branch)?.name ?? "—") : tr("sp.mg.pickBranch")} variant="secondary"
            onPress={() => choose(tr("sp.mg.transferTo"), otherBranches.map((s) => String(s.name)), (l) => { const s = otherBranches.find((x) => x.name === l); setBranch(s ? String(s.id) : ""); })} />
          <TextField label={tr("sp.mg.reason")} value={reason} onChangeText={setReason} />
          <Button title={tr("sp.mg.transfer")} variant="secondary" disabled={!branch || reason.trim().length < 3} onPress={() => void action("transfer", branch, reason.trim())} />
        </View>
      ) : null}
      {can.escalate ? (
        <View style={st(th).section}>
          {(tk.escalations ?? []).length > 0 ? (
            <AppText color={th.s.ink} style={{ fontSize: 13 }}>{tr("sp.mg.escalated", { list: (tk.escalations as Row[]).map((x) => ltr(x.ref)).join(" · ") })}</AppText>
          ) : null}
          {!esc ? (
            <Button title={tr("sp.mg.escalate")} variant="secondary" onPress={() => setEsc({ title: String(tk.title), body: "" })} />
          ) : (
            <View style={{ gap: 8 }}>
              <AppText variant="micro" color={th.s.text2}>{tr("sp.mg.escNote")}</AppText>
              <TextField label={tr("sp.mg.escTitle")} value={esc.title} maxLength={200} onChangeText={(v) => setEsc({ ...esc, title: v })} />
              <TextField label={tr("sp.mg.escBody")} placeholder={tr("sp.mg.escPh")} value={esc.body} onChangeText={(v) => setEsc({ ...esc, body: v })} multiline />
              <View style={st(th).row}>
                <Button title={tr("sp.mg.escSend")} onPress={() => void escalate()} />
                <Button title={tr("common.cancel")} variant="secondary" onPress={() => setEsc(null)} />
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

const st = (th: ReturnType<typeof useTheme>) => StyleSheet.create({
  row: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  section: { gap: 8, borderTopWidth: 1, borderTopColor: th.s.hairline, paddingTop: 10 },
  xbox: { gap: 8, borderWidth: 1, borderStyle: "dashed", borderColor: th.s.border, borderRadius: 12, padding: 10 },
});
