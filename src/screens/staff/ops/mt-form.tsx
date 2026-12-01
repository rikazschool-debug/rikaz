// Ops (ws/14): maintenance request form — native mirror of web RequestForm (maintenance/requests.tsx).
import React, { useState } from "react";
import { StyleSheet, View } from "react-native";
import { AlertTriangle } from "../../../lib/icons";
import { AppText, Notice, TextField } from "../../../components/ui";
import { StaffBtn as Button, useRunner } from "../../../components/staff/StaffKit";
import { useChoose } from "../../../components/ChoiceSheet";
import { useLoad, errorText } from "../../../hooks/useLoad";
import { mtBuses, mtCategories, mtCreate, type MtKind, type MtMe, type Row } from "../../../api/staff-ops";
import { useTheme } from "../../../theme/ThemeProvider";
import { useT } from "../../../i18n";
import { OpCheck, OpEmpty, OpPanel, newKey } from "./shared";
import { BUS_STATUS, KIND_LABEL, PLACE_TYPES, PRIORITY, placeLabel } from "./mt-shared";

export function MtRequestForm({ orgId, kind, me, onDone, onCancel }: { orgId: string; kind: MtKind; me: MtMe; onDone: (id: string) => void; onCancel: () => void }) {
  const tr = useT();
  const th = useTheme();
  const schools = me.caps?.[kind].request ?? [];
  const [d, setD] = useState<Record<string, string | boolean>>({ school: schools[0]?.id ?? "", priority: "normal", place_type: "فصل" });
  const [key] = useState(newKey);
  const { busy, run, node } = useRunner();
  const [choose, chooseNode] = useChoose();
  const cats = useLoad(() => mtCategories(orgId, kind), [orgId, kind]);
  const buses = useLoad(() => (kind === "bus" ? mtBuses(orgId) : Promise.resolve([] as Row[])), [orgId, kind]);
  const set = (k: string, v: string | boolean) => setD((x) => ({ ...x, [k]: v }));
  const cat = cats.data?.find((c) => c.id === d["category_id"]);
  const myBuses = (buses.data ?? []).filter((b) => b.school_id === d["school"] && b.active);

  if (!schools.length) return <OpEmpty title={tr("mt.fm.noCap")} hint={tr("mt.fm.noCapHint")} />;

  const save = () =>
    run(async () => {
      const { school, ...data } = d;
      const id = await mtCreate(String(school), kind, data, key);
      onDone(id);
      return id;
    }, tr("mt.fm.sent"));

  const pick = (title: string, opts: [string, string][], cur: string, set2: (v: string) => void) =>
    choose(title, opts.map((o) => o[0]), (l) => set2(opts.find((o) => o[0] === l)?.[1] ?? ""), undefined, opts.find((o) => o[1] === cur)?.[0]);

  const sel = (label: string, title: string, opts: [string, string][], cur: string, set2: (v: string) => void) => (
    <View style={{ gap: 4 }}>
      <AppText variant="label" color={th.s.ink}>{label}</AppText>
      <Button title={opts.find((o) => o[1] === cur)?.[0] ?? tr("mt.fm.choose")} variant="secondary" onPress={() => pick(title, opts, cur, set2)} />
    </View>
  );

  return (
    <OpPanel title={tr("mt.fm.title", { kind: KIND_LABEL[kind] })}>
      {node}
      <AppText variant="micro" color={th.s.text2}>{tr("mt.fm.meta")}</AppText>
      {cats.error || buses.error ? <Notice tone="error">{errorText(null, tr("mt.fm.loadErr"))}</Notice> : null}
      {schools.length > 1 ? sel(tr("sp.rp.branch"), tr("sp.rp.branch"), schools.map((s): [string, string] => [s.name, s.id]), String(d["school"]), (v) => set("school", v)) : null}
      <TextField label={tr("mt.li.hTitle")} value={(d["title"] as string) ?? ""} onChangeText={(v) => set("title", v)} maxLength={150} />
      {sel(tr("sp.li.hTopic"), tr("sp.li.hTopic"), [[tr("mt.fm.choose"), ""], ...(cats.data ?? []).map((c): [string, string] => [c.name, c.id])], (d["category_id"] as string) ?? "", (v) => { set("category_id", v); set("subcategory_id", ""); })}
      {(cat?.subs?.length ?? 0) > 0 ? sel(tr("sp.li.hSubtopic"), tr("sp.li.hSubtopic"), [["—", ""], ...(cat!.subs as Row[]).map((s): [string, string] => [s.name, s.id])], (d["subcategory_id"] as string) ?? "", (v) => set("subcategory_id", v)) : null}
      {cat?.is_other ? <TextField label={tr("mt.fm.otherText")} value={(d["other_text"] as string) ?? ""} onChangeText={(v) => set("other_text", v)} /> : null}
      {sel(tr("mt.li.priority"), tr("mt.li.priority"), Object.entries(PRIORITY).map(([k, v]): [string, string] => [v, k]), String(d["priority"]), (v) => set("priority", v))}
      {d["priority"] === "urgent" ? (
        <View style={st(th).urgent} accessibilityRole="alert">
          <AlertTriangle size={16} color={th.s.danger} />
          <AppText color={th.s.danger} style={{ fontSize: 12.5, lineHeight: 18, flex: 1 }}>{tr("mt.fm.urgentWarn")}</AppText>
        </View>
      ) : null}
      {kind === "school" ? (
        <>
          <TextField label={tr("mt.fm.building")} value={(d["building"] as string) ?? ""} onChangeText={(v) => set("building", v)} />
          <TextField label={tr("mt.fm.floor")} value={(d["floor"] as string) ?? ""} onChangeText={(v) => set("floor", v)} />
          {sel(tr("mt.fm.placeType"), tr("mt.fm.placeType"), PLACE_TYPES.map((p): [string, string] => [placeLabel(p), p]), String(d["place_type"]), (v) => set("place_type", v))}
          <TextField label={tr("mt.fm.place")} placeholder={tr("mt.fm.placePh")} value={(d["place"] as string) ?? ""} onChangeText={(v) => set("place", v)} />
          <TextField label={tr("mt.fm.asset")} value={(d["asset"] as string) ?? ""} onChangeText={(v) => set("asset", v)} />
        </>
      ) : (
        <>
          {sel(tr("mt.fm.bus"), tr("mt.fm.bus"), [[myBuses.length ? tr("mt.fm.choose") : tr("mt.fm.noBuses"), ""], ...myBuses.map((b): [string, string] => [`${b.code}${b.plate ? ` — ${b.plate}` : ""} (${BUS_STATUS[b.op_status]})`, b.id])], (d["bus_id"] as string) ?? "", (v) => set("bus_id", v))}
          <TextField label={tr("mt.fm.odometer")} value={(d["odometer"] as string) ?? ""} onChangeText={(v) => set("odometer", v)} keyboardType="numeric" />
          <TextField label={tr("mt.fm.busLoc")} value={(d["bus_location"] as string) ?? ""} onChangeText={(v) => set("bus_location", v)} />
          <OpCheck label={tr("mt.fm.stopBus")} checked={!!d["stop_bus"]} onChange={(v) => set("stop_bus", v)} />
        </>
      )}
      <TextField label={tr("mt.fm.desc")} value={(d["description"] as string) ?? ""} onChangeText={(v) => set("description", v)} multiline />
      <TextField label={tr("mt.fm.impact")} value={(d["impact"] as string) ?? ""} onChangeText={(v) => set("impact", v)} />
      <TextField label={tr(kind === "bus" ? "mt.fm.visitBus" : "mt.fm.visitSchool")} placeholder={tr("mt.fm.visitPh")} value={(d["visit_window"] as string) ?? ""} onChangeText={(v) => set("visit_window", v)} />
      <TextField label={tr("mt.fm.contact")} placeholder={tr("mt.fm.contactPh")} value={(d["contact"] as string) ?? ""} onChangeText={(v) => set("contact", v)} />
      <AppText variant="micro" color={th.s.text2}>{tr("mt.fm.attachNote")}</AppText>
      <View style={st(th).actions}>
        <Button title={tr("mt.fm.submit")} disabled={busy} onPress={() => void save()} />
        <Button title={tr("common.cancel")} variant="ghost" onPress={onCancel} />
      </View>
      {chooseNode}
    </OpPanel>
  );
}

const st = (th: ReturnType<typeof useTheme>) => StyleSheet.create({
  urgent: { flexDirection: "row", gap: 8, alignItems: "flex-start", backgroundColor: th.s.dangerWash, borderRadius: 14, borderWidth: 1, borderColor: th.s.dangerBorder, padding: 12 },
  actions: { flexDirection: "row", gap: 8, marginTop: 4 },
});
