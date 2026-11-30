// Ops (ws/14): calls section screen — native mirror of web route _authenticated/app/calls.tsx (tabs من mqSections).
// Permission keys: calls(view,own,link,listen,download,export) عبر mq_caps RPC.
import React, { useState } from "react";
import { ScrollView, View } from "react-native";
import { AppText, Notice } from "../../../components/ui";
import { SPillTabs } from "../../../components/student/SKit";
import { useLoad } from "../../../hooks/useLoad";
import { useAuth } from "../../../hooks/useAuth";
import { mqCaps, mqSections, MQ_LABEL, type MqCaps, type MqSection } from "../../../api/staff-ops";
import { supportCaps, NO_SUPPORT_CAPS } from "../../../api/staff-ops";
import { useTheme } from "../../../theme/ThemeProvider";
import { useT } from "../../../i18n";
import { Headset, OpEmpty } from "./shared";
import type { MqFilters } from "./mq-shared";
import { MqCallsPanel } from "./mq-calls";
import { MqCallDetail } from "./mq-call-detail";
import { MqFollowupsPanel } from "./mq-followups";
import { MqReportsPanel } from "./mq-reports";
import { MqLivePanel } from "./mq-live";
import { MqSettingsPanel } from "./mq-settings";

export function OpsCalls({ initial }: { initial?: MqSection } = {}) {
  const tr = useT();
  const th = useTheme();
  const { active } = useAuth();
  const orgId = active?.orgId ?? null;
  const capsQ = useLoad(() => (orgId ? mqCaps(orgId) : Promise.resolve({ enabled: false } as MqCaps)), [orgId]);
  // assignable (support.assign_new) لنموذج التذكرة من المكالمة — نفس مصدر الويب.
  const spQ = useLoad(() => (orgId ? supportCaps(orgId) : Promise.resolve(NO_SUPPORT_CAPS)), [orgId]);
  const [sec, setSec] = useState<MqSection | null>(initial ?? null);
  const [callId, setCallId] = useState<string | null>(null);
  const [callsPreset, setCallsPreset] = useState<Partial<MqFilters> | undefined>(undefined);

  if (!active || !orgId) return <OpEmpty title={tr("ops.noAccess")} hint={tr("ops.staffOnly")} />;
  if (capsQ.loading && !capsQ.data) return <AppText color={th.s.text2} align="center" style={{ paddingVertical: 24 }}>{tr("ops.loading")}</AppText>;
  const c = capsQ.data ?? { enabled: false };
  const sections = mqSections(c);
  if (!sections.length) {
    return (
      <View style={{ flex: 1, backgroundColor: th.s.canvas, padding: 16 }}>
        <OpEmpty title={tr("ops.callsDisabled")} hint={tr("ops.callsDisabledHint")} />
      </View>
    );
  }
  const cur: MqSection = sec && sections.includes(sec) ? sec : sections[0]!;

  return (
    <ScrollView style={{ flex: 1, backgroundColor: th.s.canvas }} contentContainerStyle={{ padding: 16, gap: 12 }} keyboardShouldPersistTaps="handled">
      <View style={{ flexDirection: "row", alignItems: "flex-start", gap: 10, backgroundColor: th.s.surface, borderRadius: 20, borderWidth: 1, borderColor: th.s.hairline, padding: 14 }}>
        <Headset size={22} color={th.s.primary} />
        <View style={{ flex: 1, gap: 2 }}>
          <AppText weight="bold" color={th.s.ink} style={{ fontSize: 17 }}>{tr("ops.callsTitle")}</AppText>
          <AppText color={th.s.text2} style={{ fontSize: 12.5, lineHeight: 18 }}>{tr("ops.callsSub")}</AppText>
        </View>
      </View>
      {capsQ.error ? <Notice tone="error">{tr("ops.callsCapsError")}</Notice> : null}
      {callId ? (
        <MqCallDetail id={callId} caps={c} onBack={() => setCallId(null)} />
      ) : (
        <>
          {sections.length > 1 ? (
            <SPillTabs label={tr("ops.callSections")} items={sections.map((k) => ({ key: k, label: MQ_LABEL[k] }))} value={cur} onChange={(k) => setSec(k as MqSection)} />
          ) : null}
          {cur === "live" ? (
            <MqLivePanel orgId={orgId} caps={c} assignable={spQ.data?.assign_new ?? []} />
          ) : cur === "calls" ? (
            <MqCallsPanel key={JSON.stringify(callsPreset ?? {})} orgId={orgId} caps={c} initial={callsPreset} onOpen={setCallId} />
          ) : cur === "followups" ? (
            <MqFollowupsPanel orgId={orgId} onOpenCalls={() => setSec("calls")} />
          ) : cur === "reports" ? (
            <MqReportsPanel orgId={orgId} caps={c} onDrill={(initial) => { setCallsPreset(initial); setSec("calls"); }} />
          ) : (
            <MqSettingsPanel orgId={orgId} />
          )}
        </>
      )}
    </ScrollView>
  );
}

