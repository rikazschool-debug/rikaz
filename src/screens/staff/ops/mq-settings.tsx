// Ops (ws/14): Maqsam settings — native mirror of web MqSettingsPanel + LinkCard + MqLinkedSettings (support/calls.tsx).
// ربط الحساب (اختبار/حفظ المفاتيح) والمزامنة اليدوية دوال خادم في الويب (server functions) — يعرض التطبيق الحالة والخرائط فقط.
import React, { useState } from "react";
import { StyleSheet, View } from "react-native";
import { SBadge } from "../../../components/student/SKit";
import { AppText, Notice, TextField } from "../../../components/ui";
import { StaffBtn as Button, useRunner } from "../../../components/staff/StaffKit";
import { useChoose } from "../../../components/ChoiceSheet";
import { useLoad } from "../../../hooks/useLoad";
import { mqAgentMap, mqLinkInfo, mqNumberMap, mqNumberRegister, mqSetDialer, mqSettings, type Row } from "../../../api/staff-ops";
import { OpPanel } from "./shared";
import { t as tr, useLang } from "../../../i18n";
import { useTheme, type Theme } from "../../../theme/ThemeProvider";
import { fmtDate, fmtNumber, isolate } from "../../../i18n/core";

const dt = (d?: string | null) => d ? fmtDate(d, { calendar: "gregory", dateStyle: "medium", timeStyle: "short" }) : "—";
const ltr = (v: unknown) => isolate(typeof v === "number" ? fmtNumber(v) : String(v ?? ""));

export function MqSettingsPanel({ orgId }: { orgId: string }) {
  const th = useTheme();
  useLang();
  const st = React.useMemo(() => mk_st(th), [th]);

  const info = useLoad(() => mqLinkInfo(orgId), [orgId]);
  if (info.loading && !info.data) return <AppText color={th.s.text2} align="center" style={{ paddingVertical: 24 }}>{tr("wp2.wa.88")}</AppText>;
  if (info.error || !info.data) return <Notice tone="error">{tr("wp2.mqSet.24")}</Notice>;
  return (
    <View style={{ gap: 12 }}>
      <MqLinkCard orgId={orgId} info={info.data} onChange={info.reload} />
      {info.data.linked ? <MqLinkedSettings orgId={orgId} /> : null}
    </View>
  );
}

function MqLinkCard({ orgId, info, onChange }: { orgId: string; info: Row; onChange: () => void }) {
  const th = useTheme();
  useLang();
  const st = React.useMemo(() => mk_st(th), [th]);

  const [dialer, setDialer] = useState<string>(info.dialer_url ?? "");
  const { run, node } = useRunner();
  return (
    <OpPanel title={tr("wp2.mqSet.1")}>
      {node}
      <AppText color={th.s.text2} style={{ fontSize: 13, lineHeight: 19 }}>
        {info.has_creds
          ? tr("wp2.mqSet.2", { p0: info.key_hint, p1: dt(info.creds_updated_at as string) })
          : info.linked
            ? tr("wp2.mqSet.3")
            : tr("wp2.mqSet.4")}
      </AppText>
      <AppText color={th.s.ink} style={{ fontSize: 13 }}>
        {tr("wp2.mqSet.25")} <AppText weight="bold" color={th.s.ink} style={{ fontSize: 13 }}>{info.last_ok_at ? dt(info.last_ok_at as string) : "—"}</AppText>
        {info.last_test_ok === false ? <AppText color={th.s.danger} style={{ fontSize: 13 }}> {tr("wp2.mqSet.26")}</AppText> : null}
      </AppText>
      {info.linked ? (
        <View style={{ gap: 8, borderTopWidth: 1, borderTopColor: th.s.hairline, paddingTop: 10 }}>
          <TextField label={tr("wp2.mqSet.5")} value={dialer} onChangeText={setDialer} />
          <Button title={tr("wp2.wa.55")} variant="secondary" onPress={() => void run(() => mqSetDialer(orgId, dialer.trim()).then(onChange), tr("wp2.mqSet.6"))} />
        </View>
      ) : null}
    </OpPanel>
  );
}

function MqLinkedSettings({ orgId }: { orgId: string }) {
  const th = useTheme();
  useLang();
  const st = React.useMemo(() => mk_st(th), [th]);

  const q = useLoad(() => mqSettings(orgId), [orgId]);
  const [number, setNumber] = useState("");
  const [numberSchool, setNumberSchool] = useState("");
  const { run, node } = useRunner();
  const [choose, chooseNode] = useChoose();
  if (q.loading && !q.data) return <AppText color={th.s.text2} align="center">{tr("wp2.wa.88")}</AppText>;
  if (q.error || !q.data) return <Notice tone="error">{tr("wp2.mqSet.27")}</Notice>;
  const s = q.data;

  return (
    <>
      {node}
      <OpPanel title={tr("wp2.mqSet.7")}>
        <AppText color={th.s.ink} style={{ fontSize: 13 }}>{tr("wp2.extra.27", { p0: s.last_sync_at ? tr("wp2.mqSet.8", { p0: dt(s.last_sync_at as string), p1: s.last_sync_count ?? 0 }) : tr("wp2.mqSet.9"), p1: s.last_sync_ok === false ? tr("wp2.mqSet.10", { p0: s.last_sync_error ?? "" }) : "" })}</AppText>
        <AppText color={th.s.ink} style={{ fontSize: 13 }}>{tr("wp2.mqSet.28")} <AppText weight="bold" color={th.s.ink} style={{ fontSize: 13 }}>{s.review}</AppText></AppText>
        <AppText variant="micro" color={th.s.text2}>{tr("wp2.mqSet.29")}</AppText>
      </OpPanel>

      <OpPanel title={tr("wp2.mqSet.11")}>
        {!(s.agents as Row[]).length ? <AppText variant="micro" color={th.s.text2}>{tr("wp2.mqSet.30")}</AppText> : null}
        {(s.agents as Row[]).map((a) => (
          <View key={String(a.identifier)} style={st.mapRow}>
            <View style={{ flex: 1, gap: 2 }}>
              <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
                <AppText color={th.s.ink} style={{ fontSize: 13 }}>{a.name}</AppText>
                {a.active === false ? <SBadge label={tr("wp2.mqSet.12")} tone="muted" /> : null}
              </View>
              <AppText variant="micro" color={th.s.text2}>{ltr(a.email)}</AppText>
            </View>
            <Button variant="secondary" title={a.user_id ? String((s.staff as Row[]).find((p) => p.id === a.user_id)?.name ?? tr("wp2.mqSet.13")) : tr("wp2.mqSet.14")}
              onPress={() => choose(tr("wp2.mqSet.15", { p0: a.name }), [tr("wp2.mqSet.14"), ...(s.staff as Row[]).map((p) => String(p.name))], (l) => {
                const p = (s.staff as Row[]).find((x) => x.name === l);
                void run(() => mqAgentMap(orgId, String(a.identifier), p ? String(p.id) : null).then(q.reload), tr("wp2.mqCd.40"));
              })} />
          </View>
        ))}
      </OpPanel>

      <OpPanel title={tr("wp2.mqSet.16")}>
        {!(s.numbers as Row[]).length ? <AppText variant="micro" color={th.s.text2}>{tr("wp2.mqSet.31")}</AppText> : null}
        {(s.numbers as Row[]).map((n) => (
          <View key={String(n.number)} style={st.mapRow}>
            <View style={{ flex: 1, gap: 2 }}>
              <AppText color={th.s.ink} style={{ fontSize: 13 }}>{ltr(n.number)}</AppText>
              <AppText variant="micro" color={th.s.text2}>{tr("wp2.extra.28", { p0: n.calls })}</AppText>
            </View>
            <Button variant="secondary" title={n.school_id ? String((s.schools as Row[]).find((x) => x.id === n.school_id)?.name ?? "—") : tr("wp2.mqSet.17")}
              onPress={() => choose(tr("wp2.mqSet.18", { p0: n.number }), [tr("wp2.mqSet.17"), ...(s.schools as Row[]).map((x) => String(x.name))], (l) => {
                const x = (s.schools as Row[]).find((y) => y.name === l);
                void run(() => mqNumberMap(orgId, String(n.number), x ? String(x.id) : null).then(q.reload), tr("wp2.mqSet.6"));
              })} />
          </View>
        ))}
        <View style={{ gap: 8, borderTopWidth: 1, borderTopColor: th.s.hairline, paddingTop: 10 }}>
          <TextField label={tr("wp2.mqSet.19")} placeholder={tr("wp2.mqSet.20")} value={number} maxLength={16} onChangeText={setNumber} keyboardType="phone-pad" />
          <Button variant="secondary" title={numberSchool ? String((s.schools as Row[]).find((x) => x.id === numberSchool)?.name ?? "—") : tr("wp2.mqSet.21")}
            onPress={() => choose(tr("wp2.mqSet.22"), [tr("wp2.mqSet.21"), ...(s.schools as Row[]).map((x) => String(x.name))], (l) => {
              const x = (s.schools as Row[]).find((y) => y.name === l);
              setNumberSchool(x ? String(x.id) : "");
            })} />
          <Button title={tr("wp2.mqSet.19")} disabled={!number.trim()}
            onPress={() => void run(async () => { await mqNumberRegister(orgId, number.trim(), numberSchool || null); setNumber(""); q.reload(); }, tr("wp2.mqSet.23"))} />
          <AppText variant="micro" color={th.s.text2}>{tr("wp2.mqSet.32")}</AppText>
        </View>
        <AppText variant="micro" color={th.s.text2}>{tr("wp2.mqSet.33")}</AppText>
      </OpPanel>
      {chooseNode}
    </>
  );
}

const mk_st = (th: Theme) => StyleSheet.create({
  mapRow: { flexDirection: "row", alignItems: "center", gap: 8, borderTopWidth: 1, borderTopColor: th.s.hairline, paddingTop: 8 },
});
