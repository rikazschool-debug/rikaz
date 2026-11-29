// Ops (ws/14): Maqsam live dialer panel — native mirror of web LivePanel + LiveNew + LiveLink (support/calls.tsx).
// لوحة الاتصال تُفتح في المتصفح الخارجي (الويب يفتحها نافذة منبثقة دائمة).
import React, { useState } from "react";
import { Linking, StyleSheet, View } from "react-native";
import { SBadge } from "../../../components/student/SKit";
import { AppText, TextField } from "../../../components/ui";
import { StaffBtn as Button, useRunner } from "../../../components/staff/StaffKit";
import { useChoose } from "../../../components/ChoiceSheet";
import { useLoad } from "../../../hooks/useLoad";
import {
  mqCallLinkTicket, mqLiveTicket, mqRecentCalls, mqTicketSearch, supportCategories, supportNewAssignees, type MqCaps, type Row,
} from "../../../api/staff-ops";
import { ROLE_LABELS, type Role } from "../../../api/types";
import { T } from "../../../theme/teacher";
import { dt, ltr, newKey, OpPanel, Ticket } from "./shared";
import { SP_PRIO } from "./sp-shared";

const DIALER = "https://portal.mq.maqsam.com/phone/dialer";

export function MqLivePanel({ orgId, caps, assignable }: { orgId: string; caps: MqCaps; assignable: { id: string; name: string }[] }) {
  const [side, setSide] = useState<"" | "new" | "link">("");
  return (
    <View style={{ gap: 12 }}>
      <OpPanel title="لوحة الاتصال (Maqsam)">
        <AppText variant="micro" color={T.text2}>تُفتح لوحة Maqsam في المتصفح. اختر الفرع حسب موضوع المكالمة؛ إن لم يظهر سجل المكالمة بعد تُحفظ التذكرة «بانتظار ربط المكالمة».</AppText>
        <Button title="فتح لوحة Maqsam في المتصفح" onPress={() => void Linking.openURL(caps.dialer_url || DIALER).catch(() => undefined)} />
        {caps.link ? (
          <View style={st.row}>
            <Button title="إنشاء تذكرة" variant={side === "new" ? "primary" : "secondary"} onPress={() => setSide(side === "new" ? "" : "new")} />
            <Button title="ربط بتذكرة قائمة" variant={side === "link" ? "primary" : "secondary"} onPress={() => setSide(side === "link" ? "" : "link")} />
          </View>
        ) : null}
      </OpPanel>
      {side === "new" ? <MqLiveNew orgId={orgId} caps={caps} assignable={assignable} onClose={() => setSide("")} /> : null}
      {side === "link" ? <MqLiveLink orgId={orgId} onClose={() => setSide("")} /> : null}
    </View>
  );
}

function MqLiveNew({ orgId, caps, assignable, onClose }: { orgId: string; caps: MqCaps; assignable: { id: string; name: string }[]; onClose: () => void }) {
  const schools = caps.link_schools ?? [];
  const [school, setSchool] = useState(schools.length === 1 ? schools[0]!.id : "");
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [prio, setPrio] = useState("normal");
  const [cat, setCat] = useState("");
  const [who, setWho] = useState<{ user_id: string; name: string; role: string } | null>(null);
  const [call, setCall] = useState("");
  const [phone, setPhone] = useState("");
  const [done, setDone] = useState<{ ticket: string; pending: boolean } | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [key] = useState(newKey);
  const { busy, run, node } = useRunner();
  const [choose, chooseNode] = useChoose();
  const cats = useLoad(() => supportCategories("school", orgId), [orgId]);
  const recent = useLoad(() => mqRecentCalls(orgId, 120), [orgId]);
  const canAssign = assignable.some((b) => b.id === school);
  const newAssignees = useLoad(() => (school && canAssign ? supportNewAssignees(school) : Promise.resolve([] as Row[])), [school, canAssign]);

  const save = () => {
    if (!school) return setErr("اختر الفرع حسب موضوع المكالمة");
    setErr(null);
    void run(async () => {
      const r = await mqLiveTicket(orgId, { school, title: title.trim(), body: body.trim(), priority: prio, category: cat || null, assignee: who?.user_id ?? null, call: call || null, phone: phone || null, client_key: key });
      setDone(r);
    }, "حُفظت التذكرة");
  };

  if (done) return (
    <OpPanel title="حُفظت التذكرة">
      <SBadge label={done.pending ? "بانتظار ربط المكالمة" : "مرتبطة بالمكالمة"} tone={done.pending ? "amber" : "mint"} />
      {done.pending ? <AppText variant="micro" color={T.text2}>بعد مزامنة المكالمة، اربطها من سجل المكالمات.</AppText> : null}
      <Button title="إغلاق" variant="secondary" onPress={onClose} />
    </OpPanel>
  );

  return (
    <OpPanel title="تذكرة من المكالمة">
      {node}
      {err ? <AppText color={T.danger} style={{ fontSize: 12.5 }}>{err}</AppText> : null}
      <AppText variant="label" color={T.ink}>الفرع (حسب موضوع المكالمة)</AppText>
      <Button variant="secondary" title={school ? String(schools.find((s) => s.id === school)?.name ?? "—") : "اختر"}
        onPress={() => choose("الفرع", schools.map((s) => s.name), (l) => { const s = schools.find((x) => x.name === l); setSchool(s?.id ?? ""); setWho(null); })} />
      <TextField label="العنوان" value={title} onChangeText={setTitle} maxLength={200} />
      <TextField label="الوصف" value={body} onChangeText={setBody} multiline />
      <Button variant="secondary" title={`التصنيف: ${(cats.data ?? []).find((c) => c.id === cat)?.name ?? "بدون"}`}
        onPress={() => choose("التصنيف", ["بدون", ...(cats.data ?? []).filter((c) => c.is_active).map((c) => String(c.name))], (l) => setCat(String((cats.data ?? []).find((c) => c.name === l)?.id ?? "")))} />
      <Button variant="secondary" title={`الأولوية: ${SP_PRIO[prio]}`}
        onPress={() => choose("الأولوية", Object.values(SP_PRIO), (l) => setPrio(Object.entries(SP_PRIO).find(([, v]) => v === l)?.[0] ?? "normal"))} />
      {school && canAssign ? (
        <Button variant="secondary" title={who ? `إسناد إلى موظف: ${who.name}` : "إسناد إلى موظف: بدون إسناد"}
          onPress={() => choose("إسناد إلى موظف", ["بدون إسناد", ...(newAssignees.data ?? []).map((a) => `${a.name} · ${ROLE_LABELS[a.role as Role] ?? a.role}`)], (l) => {
            const a = (newAssignees.data ?? []).find((x) => `${x.name} · ${ROLE_LABELS[x.role as Role] ?? x.role}` === l);
            setWho(a ? { user_id: String(a.user_id), name: String(a.name), role: String(a.role) } : null);
          })} />
      ) : null}
      <AppText variant="label" color={T.ink}>المكالمة</AppText>
      <Button variant="secondary" title={call ? String((recent.data ?? []).find((c) => c.id === call)?.other_number ?? "—") : "لم تظهر بعد (بانتظار ربط المكالمة)"}
        onPress={() => choose("المكالمة", ["لم تظهر بعد (بانتظار ربط المكالمة)", ...(recent.data ?? []).map((c) => `${c.other_number} · ${dt(c.started_at as string)}${c.contact_label ? ` · ${c.contact_label}` : ""}`)], (l) => {
          const c = (recent.data ?? []).find((x) => l.startsWith(String(x.other_number)));
          setCall(l.startsWith("لم تظهر") ? "" : String(c?.id ?? ""));
        })} />
      {!call ? <TextField label="رقم المتصل (يساعد على الربط لاحقًا)" value={phone} onChangeText={setPhone} keyboardType="phone-pad" /> : null}
      <View style={st.row}>
        <Button title="حفظ التذكرة" disabled={busy || !school || title.trim().length < 3 || body.trim().length < 5} onPress={save} />
        <Button title="إلغاء" variant="secondary" onPress={onClose} />
      </View>
      {chooseNode}
    </OpPanel>
  );
}

function MqLiveLink({ orgId, onClose }: { orgId: string; onClose: () => void }) {
  const recent = useLoad(() => mqRecentCalls(orgId, 120), [orgId]);
  const [call, setCall] = useState("");
  const [s, setS] = useState("");
  const { busy, run, node } = useRunner();
  const [choose, chooseNode] = useChoose();
  const found = useLoad(() => (call ? mqTicketSearch(call, s) : Promise.resolve([] as Row[])), [call, s]);

  return (
    <OpPanel title="ربط المكالمة بتذكرة قائمة">
      {node}
      <Button variant="secondary" title={call ? String((recent.data ?? []).find((c) => c.id === call)?.other_number ?? "—") : "اختر المكالمة"}
        onPress={() => choose("المكالمة", (recent.data ?? []).map((c) => `${c.other_number} · ${dt(c.started_at as string)}`), (l) => {
          const c = (recent.data ?? []).find((x) => l.startsWith(String(x.other_number)));
          setCall(String(c?.id ?? ""));
        })} />
      {!call ? <AppText variant="micro" color={T.text2}>إذا لم تظهر المكالمة بعد، أنشئ التذكرة الآن واربطها لاحقًا من سجل المكالمات.</AppText> : null}
      {call ? (
        <>
          <TextField label="" placeholder="ابحث برقم التذكرة أو عنوانها" value={s} onChangeText={setS} />
          {(found.data ?? []).map((t) => (
            <View key={String(t.id)} style={st.rowBetween}>
              <AppText color={T.ink} style={{ flex: 1, fontSize: 12.5 }}>{ltr(t.ref)} — {t.title}</AppText>
              <Button title="ربط" variant="secondary" disabled={busy} onPress={() => void run(() => mqCallLinkTicket(call, String(t.id)).then(onClose), "تم الربط")} />
            </View>
          ))}
        </>
      ) : null}
      {chooseNode}
    </OpPanel>
  );
}

const st = StyleSheet.create({
  row: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  rowBetween: { flexDirection: "row", alignItems: "center", gap: 8, borderWidth: 1, borderColor: T.hairline, borderRadius: 10, padding: 8 },
});
