// Ops (ws/14): support manage panel (assign / cross-branch assign / transfer / escalate) — native mirror of web ManagePanel (support/handling.tsx).
import React, { useState } from "react";
import { StyleSheet, View } from "react-native";
import { AppText, TextField } from "../../../components/ui";
import { StaffBtn as Button, useRunner, useStaffAsk } from "../../../components/staff/StaffKit";
import { useLoad } from "../../../hooks/useLoad";
import { orgSchools, supportAction, supportEscalate, supportRouteDepartments, supportSetDepartment, type Row } from "../../../api/staff-ops";
import { T } from "../../../theme/teacher";
import { OpCheck, OpPanel, ltr, newKey } from "./shared";
import { SpRoutePicker, type SpRouteCand } from "./sp-route";
import { useChoose } from "../../../components/ChoiceSheet";

export function SpManagePanel({ d, onChange }: { d: Row; onChange: () => void }) {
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
    }, "تم");
  const escalate = () =>
    run(async () => {
      if (!esc) return;
      await supportEscalate(String(t.id), esc.title, esc.body, escKey);
      setEsc(null); setEscKey(newKey());
      onChange();
    }, "أُرسلت تذكرة إلى دعم المنصة");
  const saveDept = () =>
    run(async () => {
      await supportSetDepartment(String(t.id), dept || null, Number(t.rev));
      onChange();
    }, "حُدّث القسم");

  if (!open || !(can.assign || can.transfer || can.escalate)) return null;
  const otherBranches = (branches.data ?? []).filter((s) => s.id !== t.school_id);

  return (
    <OpPanel title="الإسناد والتحويل">
      {node}
      {can.assign ? (
        <View style={{ gap: 8 }}>
          <AppText variant="label" color={T.ink}>إسناد المعالجة لشخص <AppText variant="micro" color={T.text2}>— يرى هذه التذكرة فقط، وتُسحب صلاحيته فور تغيير المسؤول</AppText></AppText>
          <AppText variant="micro" color={T.text2}>القسم الموجّه إليه حاليًا: {curDept ?? "بدون قسم"} — اختيار القسم لا يمنح أفراده الاطلاع على التذكرة.</AppText>
          <SpRoutePicker school={String(t.school_id)} ticket={String(t.id)} dept={dept} onDept={setDept} who={who} onWho={setWho} />
          <View style={st.row}>
            <Button title="إسناد" disabled={!who} onPress={() => void action("assign", who!.user_id, null)} />
            {(dept || null) !== (t.department_id ?? null) ? <Button title="حفظ القسم الموجّه إليه" variant="secondary" onPress={() => void saveDept()} /> : null}
            {t.assignee ? <Button title="سحب الإسناد" variant="secondary" onPress={() => void (async () => { if (await ask.confirm("سحب الإسناد من المسؤول الحالي؟")) void action("assign", "", null); })()} /> : null}
          </View>
          {can.transfer ? (
            <View style={st.xbox}>
              <OpCheck label="إسناد لمختص من فرع آخر" checked={xOn} onChange={(v) => { setXOn(v); setXBranch(""); setXWho(null); setXDept(""); }} />
              {xOn ? (
                <>
                  <AppText variant="micro" color={T.text2}>تبقى التذكرة في فرعها الحالي، ويُسجَّل الإسناد بين الفروع في سجل التذكرة. الخادم يتحقق من صلاحيتك للإحالة إلى الفرع المختار.</AppText>
                  <Button title={xBranch ? String(otherBranches.find((s) => s.id === xBranch)?.name ?? "—") : "اختر الفرع"} variant="secondary"
                    onPress={() => choose("فرع المختص", otherBranches.map((s) => String(s.name)), (l) => { const s = otherBranches.find((x) => x.name === l); setXBranch(s ? String(s.id) : ""); setXWho(null); setXDept(""); })} />
                  {xBranch ? <SpRoutePicker school={xBranch} ticket={String(t.id)} dept={xDept} onDept={setXDept} who={xWho} onWho={setXWho} /> : null}
                  <Button title="إسناد للمختص من الفرع الآخر" disabled={!xWho} onPress={() => void action("assign", xWho!.user_id, null)} />
                </>
              ) : null}
            </View>
          ) : null}
        </View>
      ) : null}
      {can.transfer ? (
        <View style={st.section}>
          <AppText variant="label" color={T.ink}>تحويل إلى فرع آخر <AppText variant="micro" color={T.text2}>— ينتقل الاطلاع لمدير الفرع الجديد ويُلغى الإسناد الحالي</AppText></AppText>
          <Button title={branch ? String(otherBranches.find((s) => s.id === branch)?.name ?? "—") : "اختر الفرع"} variant="secondary"
            onPress={() => choose("تحويل إلى فرع", otherBranches.map((s) => String(s.name)), (l) => { const s = otherBranches.find((x) => x.name === l); setBranch(s ? String(s.id) : ""); })} />
          <TextField label="سبب التحويل (إلزامي)" value={reason} onChangeText={setReason} />
          <Button title="تحويل" variant="secondary" disabled={!branch || reason.trim().length < 3} onPress={() => void action("transfer", branch, reason.trim())} />
        </View>
      ) : null}
      {can.escalate ? (
        <View style={st.section}>
          {(t.escalations ?? []).length > 0 ? (
            <AppText color={T.ink} style={{ fontSize: 13 }}>مُصعّدة إلى المنصة: {(t.escalations as Row[]).map((x) => ltr(x.ref)).join(" · ")}</AppText>
          ) : null}
          {!esc ? (
            <Button title="تصعيد إلى دعم المنصة" variant="secondary" onPress={() => setEsc({ title: String(t.title), body: "" })} />
          ) : (
            <View style={{ gap: 8 }}>
              <AppText variant="micro" color={T.text2}>تُنشأ تذكرة منصة جديدة بما تكتبه هنا فقط؛ لا تُرسل التذكرة الداخلية ولا ردودها ولا مرفقاتها.</AppText>
              <TextField label="عنوان تذكرة المنصة" value={esc.title} maxLength={200} onChangeText={(v) => setEsc({ ...esc, title: v })} />
              <TextField label="ما تريد مشاركته مع المنصة" placeholder="اكتب ما تريد مشاركته مع فريق المنصة" value={esc.body} onChangeText={(v) => setEsc({ ...esc, body: v })} multiline />
              <View style={st.row}>
                <Button title="إرسال للمنصة" onPress={() => void escalate()} />
                <Button title="إلغاء" variant="secondary" onPress={() => setEsc(null)} />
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

const st = StyleSheet.create({
  row: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  section: { gap: 8, borderTopWidth: 1, borderTopColor: T.hairline, paddingTop: 10 },
  xbox: { gap: 8, borderWidth: 1, borderStyle: "dashed", borderColor: T.border, borderRadius: 12, padding: 10 },
});
