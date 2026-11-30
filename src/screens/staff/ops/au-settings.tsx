// Ops (ws/14): automation settings — native mirror of web page.tsx (SettingsTab + SettingsForm). مدير النظام فقط.
// Permission: تبويب settings = owner في TAB_PERM؛ au_set_kill/au_settings_save يعيد الخادم فحصها.
import React, { useState } from "react";
import { StyleSheet, View } from "react-native";
import { AppText, Notice, TextField } from "../../../components/ui";
import { StaffBtn as Button, useRunner, useStaffAsk } from "../../../components/staff/StaffKit";
import { TimeField } from "../../../components/TimeField";
import { useLoad } from "../../../hooks/useLoad";
import { auMonitor, auSetKill, auSettingsSave, type Row } from "../../../api/staff-ops";
import { OpCheck, OpPanel, ShieldAlert } from "./shared";
import { DOW } from "./au-shared";
import { t as tr, useLang } from "../../../i18n";
import { useTheme, type Theme } from "../../../theme/ThemeProvider";
import { dk } from "../../../theme/dk";



export function AuSettingsPanel({ orgId }: { orgId: string }) {
  const th = useTheme();
  useLang();
  const styl = React.useMemo(() => mk_styl(th), [th]);

  const ask = useStaffAsk();
  const runner = useRunner();
  const m = useLoad(() => auMonitor(orgId), [orgId]);

  if (m.loading && !m.data) return <AppText color={th.s.text2} align="center" style={{ paddingVertical: 20 }}>{tr("wp2.wa.88")}</AppText>;
  if (m.error) return <Notice tone="error">{tr("wp2.auSet.21")}</Notice>;
  const st = m.data?.settings ?? {};

  const kill = async (on: boolean) => {
    const reason = on
      ? await ask.askText({ title: tr("wp2.auSet.1"), required: true, confirm: tr("wp2.auSet.2") })
      : (await ask.confirm(tr("wp2.auSet.3"), undefined, tr("wp2.auSet.4"))) ? "" : null;
    if (reason === null) return;
    await runner.run(() => auSetKill(orgId, on, on ? reason : null), on ? tr("wp2.auSet.5") : tr("wp2.auSet.6"), m.reload);
  };

  return (
    <View style={{ gap: 12 }}>
      <View style={[styl.kill, st.kill_switch ? styl.killOn : null]}>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
          <ShieldAlert size={16} color={st.kill_switch ? th.s.danger : th.s.ink} />
          <AppText weight="bold" color={th.s.ink} style={{ fontSize: 13.5 }}>{tr("wp2.auSet.22")}</AppText>
        </View>
        <AppText variant="micro" color={th.s.text2}>{st.kill_switch ? tr("wp2.auSet.7", { p0: st.reason ?? "—" }) : tr("wp2.auSet.8")}</AppText>
        <View style={{ marginTop: 8 }}>
          <Button title={st.kill_switch ? tr("wp2.auSet.9") : tr("wp2.auSet.10")} variant={st.kill_switch ? "secondary" : "primary"} disabled={runner.busy} onPress={() => void kill(!st.kill_switch)} />
        </View>
      </View>
      {runner.node}
      <SettingsForm orgId={orgId} s={st} onSaved={m.reload} />
      <OpPanel title={tr("wp2.auSet.11")}>
        <View style={{ gap: 4 }}>
          <AppText color={th.s.text2} style={{ fontSize: 12.5, lineHeight: 19 }}>{tr("wp2.auSet.23")}</AppText>
          <AppText color={th.s.text2} style={{ fontSize: 12.5, lineHeight: 19 }}>{tr("wp2.extra.22", { p0: st.per_org_batch ?? 100 })}</AppText>
          <AppText color={th.s.text2} style={{ fontSize: 12.5, lineHeight: 19 }}>{tr("wp2.auSet.24")}</AppText>
          <AppText color={th.s.text2} style={{ fontSize: 12.5, lineHeight: 19 }}>{tr("wp2.auSet.25")}</AppText>
          <AppText color={th.s.text2} style={{ fontSize: 12.5, lineHeight: 19 }}>{tr("wp2.auSet.26")}</AppText>
          <AppText color={th.s.text2} style={{ fontSize: 12.5, lineHeight: 19 }}>{tr("wp2.auSet.27")}</AppText>
        </View>
      </OpPanel>
      <OpPanel title={tr("wp2.auSet.12")}>
        <View style={{ gap: 4 }}>
          <AppText color={th.s.text2} style={{ fontSize: 12.5, lineHeight: 19 }}>{tr("wp2.auSet.28")}</AppText>
          <AppText color={th.s.text2} style={{ fontSize: 12.5, lineHeight: 19 }}>{tr("wp2.auSet.29")}</AppText>
          <AppText color={th.s.text2} style={{ fontSize: 12.5, lineHeight: 19 }}>{tr("wp2.auSet.30")}</AppText>
          <AppText color={th.s.text2} style={{ fontSize: 12.5, lineHeight: 19 }}>{tr("wp2.auSet.31")}</AppText>
        </View>
      </OpPanel>
      {ask.node}
    </View>
  );
}

function SettingsForm({ orgId, s, onSaved }: { orgId: string; s: Row; onSaved: () => void }) {
  const th = useTheme();
  useLang();
  const styl = React.useMemo(() => mk_styl(th), [th]);

  const runner = useRunner();
  const [qs, setQs] = useState<string>(s.quiet_start?.slice(0, 5) ?? ""); const [qe, setQe] = useState<string>(s.quiet_end?.slice(0, 5) ?? "");
  const [wd, setWd] = useState<number[]>(s.workdays ?? [0, 1, 2, 3, 4]); const [mx, setMx] = useState<string>(String(s.max_per_user_day ?? 20));
  const [fm, setFm] = useState<string>(String(s.family_max_day ?? 3)); const [dd, setDd] = useState<string>(String(s.cap_defer_days ?? 3));
  const [mr, setMr] = useState<boolean>(s.merge_rules ?? true);

  const save = () => void runner.run(() => auSettingsSave(orgId, {
    quiet_start: qs || null, quiet_end: qe || null, workdays: wd,
    max: Number(mx) || 20, family_max: Number(fm) || 3, cap_defer_days: Number(dd) || 0, merge_rules: mr,
  }), tr("wp2.auSet.13"), onSaved);

  return (
    <OpPanel title={tr("wp2.auSet.14")}>
      <View style={{ gap: 10 }}>
        <View style={{ flexDirection: "row", gap: 8 }}>
          <View style={{ flex: 1 }}><TimeField showLabel label={tr("wp2.auSet.15")} value={qs} onChange={setQs} /></View>
          <View style={{ flex: 1 }}><TimeField showLabel label={tr("wp2.auSet.16")} value={qe} onChange={setQe} /></View>
        </View>
        <TextField label={tr("wp2.auSet.17")} value={mx} onChangeText={setMx} keyboardType="number-pad" ltr />
        <TextField label={tr("wp2.auSet.18")} value={fm} onChangeText={setFm} keyboardType="number-pad" ltr />
        <TextField label={tr("wp2.auSet.19")} value={dd} onChangeText={setDd} keyboardType="number-pad" ltr />
        <OpCheck label={tr("wp2.auSet.20")} checked={mr} onChange={setMr} />
        <AppText variant="micro" color={th.s.text2}>{tr("wp2.auSet.32")}</AppText>
        <View style={{ gap: 6 }}>
          <AppText weight="bold" color={th.s.ink} style={{ fontSize: 12.5 }}>{tr("wp2.auSet.33")}</AppText>
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
            {DOW.map((l, i) => {
              const on = wd.includes(i);
              return <Button key={l} title={l} variant={on ? "primary" : "secondary"} onPress={() => setWd(on ? wd.filter((x) => x !== i) : [...wd, i].sort())} />;
            })}
          </View>
          <AppText variant="micro" color={th.s.text2}>{tr("wp2.auSet.34")}</AppText>
        </View>
        {runner.node}
        <Button title={tr("wp2.wa.55")} disabled={runner.busy} onPress={save} />
      </View>
    </OpPanel>
  );
}

const mk_styl = (th: Theme) => StyleSheet.create({
  kill: { backgroundColor: th.s.surface, borderRadius: 16, borderWidth: 1, borderColor: th.s.hairline, padding: 12, gap: 6 },
  killOn: { borderColor: th.s.danger, backgroundColor: dk(th, "#FDF1EF", "bg") },
});
