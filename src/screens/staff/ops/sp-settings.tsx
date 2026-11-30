// Ops (ws/14): support settings + branch/department hours + holidays — native mirror of web SupportSettings (support/support.tsx) + SupportHoursPanel (support/hours.tsx).
import React, { useEffect, useState } from "react";
import { StyleSheet, View } from "react-native";
import { AppText, Notice, TextField } from "../../../components/ui";
import { StaffBtn as Button, useRunner, useStaffAsk } from "../../../components/staff/StaffKit";
import { SChips } from "../../../components/student/SKit";
import { TimeField } from "../../../components/TimeField";
import { DateField } from "../../../components/DateField";
import { useChoose } from "../../../components/ChoiceSheet";
import { useLoad } from "../../../hooks/useLoad";
import {
  orgSchools, supportCategories, supportEscalateCandidates, supportHolidayDelete, supportHolidaySave, supportHoursDelete, supportHoursList,
  supportHoursSave, supportRouteDepartments, supportSaveCategory, supportSaveSettings, supportSettingsRow, type Row,
} from "../../../api/staff-ops";
import { OpCheck, OpPanel } from "./shared";
import { DEFAULT_SLA, spDays, SP_PRIO } from "./sp-shared";
import { t as tr, useLang } from "../../../i18n";
import { useTheme, type Theme } from "../../../theme/ThemeProvider";

const t5 = (v: unknown) => String(v ?? "").slice(0, 5);

export function SpSupportSettings({ role, orgId }: { role: string; orgId: string | null }) {
  const th = useTheme();
  useLang();
  const st = React.useMemo(() => mk_st(th), [th]);

  const platform = role === "platform_admin";
  const settingsOrg = platform ? null : orgId;
  const s = useLoad(() => supportSettingsRow(settingsOrg), [settingsOrg]);
  const cats = useLoad(() => supportCategories(settingsOrg ? "school" : "platform", settingsOrg), [settingsOrg]);
  const staff = useLoad(() => (settingsOrg ? supportEscalateCandidates(settingsOrg) : Promise.resolve([] as Row[])), [settingsOrg]);
  const [form, setForm] = useState<Row | null>(null);
  const [name, setName] = useState("");
  const { run, node } = useRunner();
  const ask = useStaffAsk();
  const [choose, chooseNode] = useChoose();

  useEffect(() => {
    if (s.data && !form) setForm({ ...s.data, sla: { ...DEFAULT_SLA, ...((s.data.sla as Row) ?? {}) }, work_start: t5(s.data.work_start), work_end: t5(s.data.work_end) });
  }, [s.data, form]);

  if (s.error) return <Notice tone="error">{tr("wp2.auSet.21")}</Notice>;
  if (!form) return <AppText color={th.s.text2} align="center" style={{ paddingVertical: 24 }}>{tr("wp2.wa.88")}</AppText>;
  const workDays = (form.work_days as number[]) ?? [];
  const sla = form.sla as Record<string, { response: number | string; resolve: number | string }>;
  const setSla = (k: string, f: "response" | "resolve", v: string) => setForm({ ...form, sla: { ...sla, [k]: { ...sla[k], [f]: v } } });
  const toggleDay = (d: number) => setForm({ ...form, work_days: workDays.includes(d) ? workDays.filter((x) => x !== d) : [...workDays, d].sort() });

  const save = () =>
    run(async () => {
      await supportSaveSettings(settingsOrg, {
        note: String(form.response_note ?? ""), reopen: Number(form.reopen_days), days: workDays, start: String(form.work_start), end: String(form.work_end),
        sla: Object.fromEntries(Object.entries(sla).map(([k, v]) => [k, { response: Number(v.response), resolve: Number(v.resolve) }])),
        escalate: (form.escalate_to as string) || null,
      });
      setForm(null); s.reload();
    }, tr("wp2.auSet.13"));
  const saveCat = (id: string | null, n: string, active: boolean) =>
    void run(async () => { await supportSaveCategory(settingsOrg, id, n, active); setName(""); cats.reload(); }, id ? tr("wp2.spSet.1") : tr("wp2.spSet.2"));

  return (
    <View style={{ gap: 12 }}>
      {node}
      <OpPanel title={tr("wp2.spSet.3")}>
        <AppText variant="label" color={th.s.ink}>{tr("wp2.spSet.29")}</AppText>
        <View style={st.days}>
          {spDays().map((d, i) => <OpCheck key={d} label={d} checked={workDays.includes(i)} onChange={() => toggleDay(i)} />)}
        </View>
        <View style={st.two}>
          <View style={{ flex: 1 }}><TimeField showLabel label={tr("wp2.spSet.4")} value={String(form.work_start)} onChange={(v) => setForm({ ...form, work_start: v })} /></View>
          <View style={{ flex: 1 }}><TimeField showLabel label={tr("wp2.spSet.5")} value={String(form.work_end)} onChange={(v) => setForm({ ...form, work_end: v })} /></View>
        </View>
        <TextField label={tr("wp2.spSet.6")} value={String(form.response_note ?? "")} onChangeText={(v) => setForm({ ...form, response_note: v })} />
        <TextField label={tr("wp2.spSet.7")} value={String(form.reopen_days ?? "")} onChangeText={(v) => setForm({ ...form, reopen_days: v })} keyboardType="numeric" />
        <AppText variant="label" color={th.s.ink}>{tr("wp2.spSet.30")}</AppText>
        {(["urgent", "high", "normal", "low"] as const).map((k) => (
          <View key={k} style={st.slaRow}>
            <AppText color={th.s.ink} style={{ flex: 1, fontSize: 13 }}>{SP_PRIO[k]}</AppText>
            <View style={{ flex: 1 }}><TextField label={tr("wp2.spSet.8")} value={String(sla[k]?.response ?? "")} onChangeText={(v) => setSla(k, "response", v)} keyboardType="numeric" /></View>
            <View style={{ flex: 1 }}><TextField label={tr("wp2.spDet.23")} value={String(sla[k]?.resolve ?? "")} onChangeText={(v) => setSla(k, "resolve", v)} keyboardType="numeric" /></View>
          </View>
        ))}
        <AppText variant="micro" color={th.s.text2}>{tr("wp2.spSet.31")}</AppText>
        {settingsOrg ? (
          <View style={{ gap: 4 }}>
            <AppText variant="label" color={th.s.ink}>{tr("wp2.spSet.10")}</AppText>
            <Button variant="secondary"
              title={form.escalate_to ? String((staff.data ?? []).find((p) => p.user_id === form.escalate_to)?.full_name ?? "—") : tr("wp2.spSet.9")}
              onPress={() => choose(tr("wp2.spSet.10"), [tr("wp2.spSet.9"), ...(staff.data ?? []).map((p) => `${p.full_name} — ${p.school_name}`)], (l) => {
                const p = (staff.data ?? []).find((x) => `${x.full_name} — ${x.school_name}` === l);
                setForm({ ...form, escalate_to: p ? String(p.user_id) : "" });
              })} />
          </View>
        ) : null}
        <Button title={tr("wp2.wa.55")} onPress={() => void save()} />
      </OpPanel>

      <OpPanel title={tr("wp2.spSet.11")}>
        {(cats.data ?? []).map((c) => (
          <View key={String(c.id)} style={st.catRow}>
            <AppText color={c.is_active ? th.s.ink : th.s.text2} style={[{ flex: 1, fontSize: 13 }, !c.is_active && { textDecorationLine: "line-through" }]}>{c.name}</AppText>
            <Button title={tr("wp2.wa.79")} variant="secondary" onPress={() => void (async () => { const n = await ask.askText({ title: tr("wp2.spSet.12"), required: true }); if (n) saveCat(String(c.id), n, !!c.is_active); })()} />
            <Button title={c.is_active ? tr("wp2.auSh.45") : tr("wp2.auRul.19")} variant="secondary" onPress={() => saveCat(String(c.id), String(c.name), !c.is_active)} />
          </View>
        ))}
        <View style={st.catRow}>
          <View style={{ flex: 1 }}><TextField label="" placeholder={tr("wp2.spSet.13")} value={name} onChangeText={setName} /></View>
          <Button title={tr("wp2.mtBus.15")} variant="secondary" disabled={name.trim().length < 2} onPress={() => saveCat(null, name, true)} />
        </View>
      </OpPanel>
      {settingsOrg ? <SpSupportHoursPanel orgId={settingsOrg} /> : null}
      {ask.node}
      {chooseNode}
    </View>
  );
}

/** ساعات خاصة بفرع أو قسم + الإجازات (SupportHoursPanel في الويب). */
function SpSupportHoursPanel({ orgId }: { orgId: string }) {
  const th = useTheme();
  useLang();
  const st = React.useMemo(() => mk_st(th), [th]);

  const list = useLoad(() => supportHoursList(orgId), [orgId]);
  const branches = useLoad(() => orgSchools(orgId, true), [orgId]);
  const [h, setH] = useState({ school: "", dept: "", days: [0, 1, 2, 3, 4] as number[], start: "07:00", end: "14:00" });
  const [hol, setHol] = useState({ school: "", from: "", to: "", name: "" });
  const depts = useLoad(() => (h.school ? supportRouteDepartments(h.school, null) : Promise.resolve([] as Row[])), [h.school]);
  const { run, node } = useRunner();
  const ask = useStaffAsk();
  const [choose, chooseNode] = useChoose();
  const d = list.data ?? { hours: [], holidays: [] };
  const toggle = (i: number) => setH({ ...h, days: h.days.includes(i) ? h.days.filter((x) => x !== i) : [...h.days, i].sort() });

  const pickBranch = (cur: string, allLabel: string | null, set: (v: string) => void) =>
    choose(tr("wp2.wa.66"), [...(allLabel ? [allLabel] : []), ...(branches.data ?? []).map((b) => String(b.name))], (l) => {
      const b = (branches.data ?? []).find((x) => x.name === l);
      set(b ? String(b.id) : "");
    }, undefined, cur ? String((branches.data ?? []).find((b) => b.id === cur)?.name ?? "") : allLabel ?? undefined);

  return (
    <>
      {node}
      <OpPanel title={tr("wp2.spSet.14")}>
        <AppText variant="micro" color={th.s.text2}>{tr("wp2.spSet.32")}</AppText>
        {d.hours.length ? d.hours.map((r) => (
          <View key={String(r.id)} style={st.catRow} accessibilityLabel="hours-row">
            <AppText color={th.s.ink} style={{ flex: 1, fontSize: 12.5 }}>{r.school}{r.department ? ` — ${r.department}` : tr("wp2.spSet.15")}: {(r.work_days as number[]).map((i) => spDays()[i]).join(tr("wp2.wa.67"))} · {t5(r.work_start)}–{t5(r.work_end)}</AppText>
            <Button title={tr("wp2.wa.81")} variant="secondary" onPress={() => void (async () => {
              if (await ask.confirm(tr("wp2.spSet.16"))) await run(() => supportHoursDelete(String(r.id)).then(() => list.reload()), tr("wp2.spSet.17"));
            })()} />
          </View>
        )) : <AppText variant="micro" color={th.s.text2}>{tr("wp2.spSet.33")}</AppText>}
        <Button variant="secondary" title={h.school ? String((branches.data ?? []).find((b) => b.id === h.school)?.name ?? "—") : tr("wp2.spSet.18")} onPress={() => pickBranch(h.school, null, (v) => setH({ ...h, school: v, dept: "" }))} />
        {h.school ? (
          <Button variant="secondary" title={h.dept ? String((depts.data ?? []).find((x) => x.id === h.dept)?.name ?? "—") : tr("wp2.spSet.19")}
            onPress={() => choose(tr("wp2.auOv.10"), [tr("wp2.spSet.19"), ...(depts.data ?? []).map((x) => String(x.name))], (l) => {
              const x = (depts.data ?? []).find((d2) => d2.name === l);
              setH({ ...h, dept: x ? String(x.id) : "" });
            })} />
        ) : null}
        <View style={st.days}>
          {spDays().map((n, i) => <OpCheck key={n} label={n} checked={h.days.includes(i)} onChange={() => toggle(i)} />)}
        </View>
        <View style={st.two}>
          <View style={{ flex: 1 }}><TimeField showLabel label={tr("wp2.spSet.4")} value={h.start} onChange={(v) => setH({ ...h, start: v })} /></View>
          <View style={{ flex: 1 }}><TimeField showLabel label={tr("wp2.spSet.5")} value={h.end} onChange={(v) => setH({ ...h, end: v })} /></View>
        </View>
        <Button title={tr("wp2.spSet.20")} variant="secondary" disabled={!h.school}
          onPress={() => void run(() => supportHoursSave(orgId, h.school, h.dept || null, h.days, h.start, h.end).then(() => list.reload()), tr("wp2.spSet.21"))} />
      </OpPanel>

      <OpPanel title={tr("wp2.spSet.22")}>
        <AppText variant="micro" color={th.s.text2}>{tr("wp2.spSet.34")}</AppText>
        {d.holidays.length ? d.holidays.map((r) => (
          <View key={String(r.id)} style={st.catRow} accessibilityLabel="holiday-row">
            <AppText color={th.s.ink} style={{ flex: 1, fontSize: 12.5 }}>{r.name} · {r.date_from}{r.date_to !== r.date_from ? ` ← ${r.date_to}` : ""} · {r.school ?? tr("wp2.mqRep.10")}</AppText>
            <Button title={tr("wp2.wa.81")} variant="secondary" onPress={() => void (async () => {
              if (await ask.confirm(tr("wp2.spSet.23", { p0: r.name }))) await run(() => supportHolidayDelete(String(r.id)).then(() => list.reload()), tr("wp2.spSet.17"));
            })()} />
          </View>
        )) : <AppText variant="micro" color={th.s.text2}>{tr("wp2.spSet.35")}</AppText>}
        <TextField label={tr("wp2.spSet.24")} placeholder={tr("wp2.spSet.25")} value={hol.name} onChangeText={(v) => setHol({ ...hol, name: v })} />
        <View style={st.two}>
          <View style={{ flex: 1 }}><DateField label={tr("wp2.auOv.13")} value={hol.from} onChange={(v) => setHol({ ...hol, from: v, to: hol.to || v })} /></View>
          <View style={{ flex: 1 }}><DateField label={tr("wp2.auOv.14")} value={hol.to} onChange={(v) => setHol({ ...hol, to: v })} /></View>
        </View>
        <Button variant="secondary" title={hol.school ? String((branches.data ?? []).find((b) => b.id === hol.school)?.name ?? "—") : tr("wp2.spSet.26")} onPress={() => pickBranch(hol.school, tr("wp2.mqRep.10"), (v) => setHol({ ...hol, school: v }))} />
        <Button title={tr("wp2.spSet.27")} variant="secondary" disabled={!hol.from || hol.name.trim().length < 2}
          onPress={() => void run(async () => {
            await supportHolidaySave(orgId, hol.school || null, hol.from, hol.to || hol.from, hol.name);
            setHol({ school: "", from: "", to: "", name: "" }); list.reload();
          }, tr("wp2.spSet.28"))} />
      </OpPanel>
      {ask.node}
      {chooseNode}
    </>
  );
}

const mk_st = (th: Theme) => StyleSheet.create({
  days: { flexDirection: "row", flexWrap: "wrap", gap: 6 },
  two: { flexDirection: "row", gap: 8 },
  slaRow: { flexDirection: "row", alignItems: "flex-end", gap: 8 },
  catRow: { flexDirection: "row", alignItems: "center", gap: 8 },
});
