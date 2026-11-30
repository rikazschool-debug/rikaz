// Ops (ws/14): automation guides — native mirror of web page.tsx (Events/Conditions/Actions/Schedule).
import React, { useState } from "react";
import { View } from "react-native";
import { AppText } from "../../../components/ui";
import { SBadge } from "../../../components/student/SKit";
import { StaffBtn as Button } from "../../../components/staff/StaffKit";
import { useChoose } from "../../../components/ChoiceSheet";
import { useLoad } from "../../../hooks/useLoad";
import { auRegistry, type Row } from "../../../api/staff-ops";
import { useTheme } from "../../../theme/ThemeProvider";
import { useT } from "../../../i18n";
import { ltr, OpEmpty, OpPanel } from "./shared";
import { AC_ST, DELIV, EV_ST, SENS, TYPE } from "./au-shared";

export function AuGuidesPanel({ orgId, kind }: { orgId: string; kind: "events" | "conditions" | "actions" | "schedule" }) {
  const tr = useT();
  const th = useTheme();
  const q = useLoad(() => auRegistry(orgId), [orgId]);
  if (q.loading && !q.data) return <AppText color={th.s.text2} align="center" style={{ paddingVertical: 20 }}>{tr("common.loading")}</AppText>;
  if (q.error || !q.data) return <OpEmpty title={tr("au.g.err")} hint={tr("au.g.errHint")} />;
  const r = q.data;
  if (kind === "events") return <Events r={r} />;
  if (kind === "conditions") return <Conditions r={r} />;
  if (kind === "actions") return <Actions r={r} />;
  return <Schedule r={r} />;
}

function Events({ r }: { r: Row }) {
  const tr = useT();
  const th = useTheme();
  const [st, setSt] = useState(""); const [area, setArea] = useState("");
  const [choose, chooseNode] = useChoose();
  const secs = Object.fromEntries((r.sections as Row[]).map((s) => [s.key, s]));
  const rc: Record<string, string> = Object.fromEntries((r.recipients as Row[]).map((x) => [x.code, x.label]));
  const rows = (r.events as Row[]).filter((e) => (!st || e.status === st) && (!area || e.area === area));
  const areaNames: Record<string, string> = { "": tr("au.g.areaAll"), school: tr("au.g.areaSchool"), central: tr("au.g.areaCentral"), shared: tr("au.g.areaShared") };
  const areaName = areaNames[area] ?? tr("au.g.areaAll");
  return (
    <View style={{ gap: 10 }}>
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
        <Button title={`${tr("mq.fu.status")}: ${st ? EV_ST[st] : tr("au.ch.allSt")}`} variant="secondary" onPress={() =>
          choose(tr("mq.fu.status"), [tr("au.ch.allSt"), ...Object.values(EV_ST)], (l) => setSt(Object.keys(EV_ST).find((k) => EV_ST[k] === l) ?? ""), undefined, st ? EV_ST[st] : tr("au.ch.allSt"))} />
        <Button title={`${tr("au.g.area")}: ${areaName}`} variant="secondary" onPress={() =>
          choose(tr("au.g.area"), [areaNames[""], areaNames.school, areaNames.central, areaNames.shared], (l) => setArea(Object.keys(areaNames).find((k) => areaNames[k] === l) ?? ""), undefined, areaName)} />
      </View>
      <OpPanel title={tr("au.g.events")} count={rows.length}>
        {rows.length === 0 ? <AppText color={th.s.text2} style={{ fontSize: 12.5 }}>{tr("au.g.noEvents")}</AppText> : (
          <View style={{ gap: 10 }}>
            {rows.map((e) => (
              <View key={e.code} style={{ gap: 3, paddingBottom: 8, borderBottomWidth: 1, borderBottomColor: th.s.hairline }}>
                <View style={{ flexDirection: "row", alignItems: "center", gap: 6, flexWrap: "wrap" }}>
                  <AppText weight="bold" color={th.s.ink} style={{ fontSize: 13 }}>{e.label}</AppText>
                  <SBadge label={EV_ST[e.status] ?? e.status} tone={["wired", "tested"].includes(e.status) ? "mint" : e.status === "blocked" ? "danger" : "muted"} />
                </View>
                <AppText variant="micro" color={th.s.text2}>{ltr(e.code)} · {secs[e.section]?.label ?? e.section} · {ltr(e.source)}</AppText>
                <AppText variant="micro" color={th.s.text2}>{e.timing} · {DELIV[e.delivery] ?? "—"} · {tr("au.g.sensitivity", { v: SENS[e.sensitivity] })}</AppText>
                <AppText variant="micro" color={th.s.text2}>{tr("au.g.recipients", { list: (e.recipients ?? []).map((c: string) => rc[c] ?? c).join(tr("au.g.sep")) })}{(e.covered ?? []).length > 0 ? tr("au.g.covered", { list: (e.covered as string[]).map((c) => rc[c] ?? c).join(tr("au.g.sep")) }) : ""}</AppText>
                <AppText variant="micro" color={th.s.text2}>{tr("au.g.dedupe", { dedupe: e.dedupe, existing: e.existing ?? "—" })}{e.note ? ` — ${e.note}` : ""}</AppText>
              </View>
            ))}
          </View>
        )}
      </OpPanel>
      {chooseNode}
    </View>
  );
}

function Conditions({ r }: { r: Row }) {
  const tr = useT();
  const th = useTheme();
  const ev = Object.fromEntries((r.events as Row[]).map((e) => [e.code, e.label]));
  return (
    <View style={{ gap: 12 }}>
      <OpPanel title={tr("au.g.vars")}>
        <View style={{ gap: 8 }}>
          {(r.variables as Row[]).map((v) => (
            <View key={v.event_code + v.key} style={{ gap: 2, paddingBottom: 6, borderBottomWidth: 1, borderBottomColor: th.s.hairline }}>
              <AppText weight="bold" color={th.s.ink} style={{ fontSize: 12.5 }}>{v.label} <AppText variant="micro" color={th.s.text2}>{TYPE[v.type]}</AppText></AppText>
              <AppText variant="micro" color={th.s.text2}>{ev[v.event_code]}{(v.options ?? []).length ? ` · ${ltr((v.options as string[]).join(" · "))}` : ""}</AppText>
            </View>
          ))}
        </View>
      </OpPanel>
      <OpPanel title={tr("au.g.operators")}>
        <View style={{ gap: 8 }}>
          {(r.operators as Row[]).map((o) => (
            <View key={o.code} style={{ gap: 2, paddingBottom: 6, borderBottomWidth: 1, borderBottomColor: th.s.hairline }}>
              <AppText weight="bold" color={th.s.ink} style={{ fontSize: 12.5 }}>{o.label}</AppText>
              <AppText variant="micro" color={th.s.text2}>{(o.types as string[]).map((ty) => TYPE[ty]).join(tr("au.g.sep"))}</AppText>
            </View>
          ))}
        </View>
        <AppText variant="micro" color={th.s.text2} style={{ marginTop: 8 }}>{tr("au.g.logicNote")}</AppText>
      </OpPanel>
    </View>
  );
}

function Actions({ r }: { r: Row }) {
  const tr = useT();
  const th = useTheme();
  return (
    <View style={{ gap: 12 }}>
      <OpPanel title={tr("au.g.actions")}>
        <View style={{ gap: 10 }}>
          {(r.actions as Row[]).map((a) => (
            <View key={a.code} style={{ gap: 3, paddingBottom: 8, borderBottomWidth: 1, borderBottomColor: th.s.hairline }}>
              <View style={{ flexDirection: "row", alignItems: "center", gap: 6, flexWrap: "wrap" }}>
                <AppText weight="bold" color={th.s.ink} style={{ fontSize: 13 }}>{a.label}</AppText>
                <SBadge label={AC_ST[a.readiness] ?? a.readiness} tone={a.readiness === "ready" ? "mint" : a.readiness === "forbidden" ? "danger" : "muted"} />
              </View>
              {a.note ? <AppText variant="micro" color={th.s.text2}>{a.note}</AppText> : null}
              <AppText variant="micro" color={th.s.text2}>{tr("au.g.service", { service: a.service, fields: (a.required ?? []).join(tr("au.g.sep")) || "—" })}</AppText>
              <AppText variant="micro" color={th.s.text2}>{tr("au.g.risk", { risk: a.risk, human: a.needs_human ? tr("au.g.yes") : tr("au.g.no"), retry: a.retry ?? "—" })}</AppText>
            </View>
          ))}
        </View>
      </OpPanel>
      <OpPanel title={tr("au.g.recipPanel")}>
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
          {(r.recipients as Row[]).map((x) => (
            <SBadge key={x.code} label={`${x.label}${x.available ? ` · ${tr("au.g.avail")}` : ""}`} tone={x.available ? "mint" : "muted"} />
          ))}
        </View>
        <View style={{ gap: 4, marginTop: 8 }}>
          {(r.recipients as Row[]).filter((x) => ["teacher", "supervisor", "manager", "guardian"].includes(x.code) || !x.available).map((x) => (
            <AppText key={x.code} variant="micro" color={th.s.text2}><AppText weight="bold" color={th.s.ink} variant="micro">{x.label}: </AppText>{x.resolver}</AppText>
          ))}
        </View>
        <AppText variant="micro" color={th.s.text2} style={{ marginTop: 8 }}>{tr("au.g.recipNote")}</AppText>
      </OpPanel>
    </View>
  );
}

function Schedule({ r }: { r: Row }) {
  const tr = useT();
  const th = useTheme();
  return (
    <OpPanel title={tr("au.g.triggers")}>
      <View style={{ gap: 8 }}>
        {(r.triggers as Row[]).map((t) => (
          <View key={t.code} style={{ flexDirection: "row", justifyContent: "space-between", gap: 8, paddingBottom: 6, borderBottomWidth: 1, borderBottomColor: th.s.hairline }}>
            <View style={{ flex: 1, gap: 2 }}>
              <AppText weight="bold" color={th.s.ink} style={{ fontSize: 12.5 }}>{t.label}</AppText>
              {t.note ? <AppText variant="micro" color={th.s.text2}>{t.note}</AppText> : null}
            </View>
            <SBadge label={t.available ? tr("au.g.avail") : tr("au.g.unavail")} tone={t.available ? "mint" : "muted"} />
          </View>
        ))}
      </View>
      <AppText variant="micro" color={th.s.text2} style={{ marginTop: 8 }}>{tr("au.g.scheduleNote")}</AppText>
    </OpPanel>
  );
}
