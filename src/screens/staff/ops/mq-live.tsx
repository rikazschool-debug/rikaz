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
import { newKey, OpPanel, Ticket } from "./shared";
import { SP_PRIO } from "./sp-shared";
import { t as tr, useLang } from "../../../i18n";
import { useTheme, type Theme } from "../../../theme/ThemeProvider";
import { fmtDate, fmtNumber, isolate } from "../../../i18n/core";

const dt = (d?: string | null) => d ? fmtDate(d, { calendar: "gregory", dateStyle: "medium", timeStyle: "short" }) : "—";
const ltr = (v: unknown) => isolate(typeof v === "number" ? fmtNumber(v) : String(v ?? ""));

const DIALER = "https://portal.mq.maqsam.com/phone/dialer";

export function MqLivePanel({ orgId, caps, assignable }: { orgId: string; caps: MqCaps; assignable: { id: string; name: string }[] }) {
  const th = useTheme();
  useLang();
  const st = React.useMemo(() => mk_st(th), [th]);

  const [side, setSide] = useState<"" | "new" | "link">("");
  return (
    <View style={{ gap: 12 }}>
      <OpPanel title={tr("wp2.mqLive.1")}>
        <AppText variant="micro" color={th.s.text2}>{tr("wp2.mqLive.23")}</AppText>
        <Button title={tr("wp2.mqLive.2")} onPress={() => void Linking.openURL(caps.dialer_url || DIALER).catch(() => undefined)} />
        {caps.link ? (
          <View style={st.row}>
            <Button title={tr("wp2.mqLive.3")} variant={side === "new" ? "primary" : "secondary"} onPress={() => setSide(side === "new" ? "" : "new")} />
            <Button title={tr("wp2.mqCd.31")} variant={side === "link" ? "primary" : "secondary"} onPress={() => setSide(side === "link" ? "" : "link")} />
          </View>
        ) : null}
      </OpPanel>
      {side === "new" ? <MqLiveNew orgId={orgId} caps={caps} assignable={assignable} onClose={() => setSide("")} /> : null}
      {side === "link" ? <MqLiveLink orgId={orgId} onClose={() => setSide("")} /> : null}
    </View>
  );
}

function MqLiveNew({ orgId, caps, assignable, onClose }: { orgId: string; caps: MqCaps; assignable: { id: string; name: string }[]; onClose: () => void }) {
  const th = useTheme();
  useLang();
  const st = React.useMemo(() => mk_st(th), [th]);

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
    if (!school) return setErr(tr("wp2.mqLive.4"));
    setErr(null);
    void run(async () => {
      const r = await mqLiveTicket(orgId, { school, title: title.trim(), body: body.trim(), priority: prio, category: cat || null, assignee: who?.user_id ?? null, call: call || null, phone: phone || null, client_key: key });
      setDone(r);
    }, tr("wp2.mqLive.5"));
  };

  if (done) return (
    <OpPanel title={tr("wp2.mqLive.5")}>
      <SBadge label={done.pending ? tr("wp2.mqLive.6") : tr("wp2.mqLive.7")} tone={done.pending ? "amber" : "mint"} />
      {done.pending ? <AppText variant="micro" color={th.s.text2}>{tr("wp2.mqLive.24")}</AppText> : null}
      <Button title={tr("wp2.wa.52")} variant="secondary" onPress={onClose} />
    </OpPanel>
  );

  return (
    <OpPanel title={tr("wp2.mqLive.8")}>
      {node}
      {err ? <AppText color={th.s.danger} style={{ fontSize: 12.5 }}>{err}</AppText> : null}
      <AppText variant="label" color={th.s.ink}>{tr("wp2.mqLive.25")}</AppText>
      <Button variant="secondary" title={school ? String(schools.find((s) => s.id === school)?.name ?? "—") : tr("wp2.mqLive.9")}
        onPress={() => choose(tr("wp2.wa.66"), schools.map((s) => s.name), (l) => { const s = schools.find((x) => x.name === l); setSchool(s?.id ?? ""); setWho(null); })} />
      <TextField label={tr("wp2.wa.53")} value={title} onChangeText={setTitle} maxLength={200} />
      <TextField label={tr("wp2.mqLive.10")} value={body} onChangeText={setBody} multiline />
      <Button variant="secondary" title={tr("wp2.auTpl.23", { p0: (cats.data ?? []).find((c) => c.id === cat)?.name ?? tr("wp2.mqLive.11") })}
        onPress={() => choose(tr("wp2.auTpl.24"), [tr("wp2.mqLive.11"), ...(cats.data ?? []).filter((c) => c.is_active).map((c) => String(c.name))], (l) => setCat(String((cats.data ?? []).find((c) => c.name === l)?.id ?? "")))} />
      <Button variant="secondary" title={tr("wp2.mqCd.34", { p0: SP_PRIO[prio] })}
        onPress={() => choose(tr("wp2.auRul.4"), Object.values(SP_PRIO), (l) => setPrio(Object.entries(SP_PRIO).find(([, v]) => v === l)?.[0] ?? "normal"))} />
      {school && canAssign ? (
        <Button variant="secondary" title={who ? tr("wp2.mqLive.12", { p0: who.name }) : tr("wp2.mqLive.13")}
          onPress={() => choose(tr("wp2.mqLive.14"), [tr("wp2.mqLive.15"), ...(newAssignees.data ?? []).map((a) => `${a.name} · ${ROLE_LABELS[a.role as Role] ?? a.role}`)], (l) => {
            const a = (newAssignees.data ?? []).find((x) => `${x.name} · ${ROLE_LABELS[x.role as Role] ?? x.role}` === l);
            setWho(a ? { user_id: String(a.user_id), name: String(a.name), role: String(a.role) } : null);
          })} />
      ) : null}
      <AppText variant="label" color={th.s.ink}>{tr("wp2.mqLive.17")}</AppText>
      <Button variant="secondary" title={call ? String((recent.data ?? []).find((c) => c.id === call)?.other_number ?? "—") : tr("wp2.mqLive.16")}
        onPress={() => choose(tr("wp2.mqLive.17"), [tr("wp2.mqLive.16"), ...(recent.data ?? []).map((c) => `${c.other_number} · ${dt(c.started_at as string)}${c.contact_label ? ` · ${c.contact_label}` : ""}`)], (l) => {
          const c = (recent.data ?? []).find((x) => l.startsWith(String(x.other_number)));
          setCall(l.startsWith(tr("wp2.mqLive.18")) ? "" : String(c?.id ?? ""));
        })} />
      {!call ? <TextField label={tr("wp2.mqLive.19")} value={phone} onChangeText={setPhone} keyboardType="phone-pad" /> : null}
      <View style={st.row}>
        <Button title={tr("wp2.mqLive.20")} disabled={busy || !school || title.trim().length < 3 || body.trim().length < 5} onPress={save} />
        <Button title={tr("wp2.wa.56")} variant="secondary" onPress={onClose} />
      </View>
      {chooseNode}
    </OpPanel>
  );
}

function MqLiveLink({ orgId, onClose }: { orgId: string; onClose: () => void }) {
  const th = useTheme();
  useLang();
  const st = React.useMemo(() => mk_st(th), [th]);

  const recent = useLoad(() => mqRecentCalls(orgId, 120), [orgId]);
  const [call, setCall] = useState("");
  const [s, setS] = useState("");
  const { busy, run, node } = useRunner();
  const [choose, chooseNode] = useChoose();
  const found = useLoad(() => (call ? mqTicketSearch(call, s) : Promise.resolve([] as Row[])), [call, s]);

  return (
    <OpPanel title={tr("wp2.mqLive.21")}>
      {node}
      <Button variant="secondary" title={call ? String((recent.data ?? []).find((c) => c.id === call)?.other_number ?? "—") : tr("wp2.mqLive.22")}
        onPress={() => choose(tr("wp2.mqLive.17"), (recent.data ?? []).map((c) => `${c.other_number} · ${dt(c.started_at as string)}`), (l) => {
          const c = (recent.data ?? []).find((x) => l.startsWith(String(x.other_number)));
          setCall(String(c?.id ?? ""));
        })} />
      {!call ? <AppText variant="micro" color={th.s.text2}>{tr("wp2.mqLive.26")}</AppText> : null}
      {call ? (
        <>
          <TextField label="" placeholder={tr("wp2.mqCd.37")} value={s} onChangeText={setS} />
          {(found.data ?? []).map((t) => (
            <View key={String(t.id)} style={st.rowBetween}>
              <AppText color={th.s.ink} style={{ flex: 1, fontSize: 12.5 }}>{ltr(t.ref)} — {t.title}</AppText>
              <Button title={tr("wp2.mqCd.39")} variant="secondary" disabled={busy} onPress={() => void run(() => mqCallLinkTicket(call, String(t.id)).then(onClose), tr("wp2.mqCd.40"))} />
            </View>
          ))}
        </>
      ) : null}
      {chooseNode}
    </OpPanel>
  );
}

const mk_st = (th: Theme) => StyleSheet.create({
  row: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  rowBetween: { flexDirection: "row", alignItems: "center", gap: 8, borderWidth: 1, borderColor: th.s.hairline, borderRadius: 10, padding: 8 },
});
