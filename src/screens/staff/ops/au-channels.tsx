// Ops (ws/14): automation channels & messages — native mirror of web channels-tab.tsx (ChannelsTab).
// زر «تحديث من WATI» في الويب يستدعي auWaSync (TanStack server function، ويب فقط)؛ في التطبيق تُعرض القوالب والحالة قراءة فقط مع تنبيه.
// Permission key: au_view.runs (التبويب) عبر au_me.
// MSG_ST وREADY (au-shared) خارج حزمة WP3: تبقى عربية حتى تُحوَّل حزمتهما.
import React, { useState } from "react";
import { View } from "react-native";
import { AppText, Notice } from "../../../components/ui";
import { SBadge } from "../../../components/student/SKit";
import { StaffBtn as Button } from "../../../components/staff/StaffKit";
import { useChoose } from "../../../components/ChoiceSheet";
import { useLoad } from "../../../hooks/useLoad";
import { auChannelsInfo, auMsgsList, auWaTemplatesList, type Row } from "../../../api/staff-ops";
import { useTheme } from "../../../theme/ThemeProvider";
import { useT } from "../../../i18n";
import { dt, ltr, OpEmpty, OpPanel } from "./shared";
import { MSG_ST, READY } from "./au-shared";

export function AuChannelsPanel({ orgId, canSync }: { orgId: string; canSync: boolean }) {
  const tr = useT();
  const th = useTheme();
  const [status, setStatus] = useState("");
  const [choose, chooseNode] = useChoose();
  const infoQ = useLoad(() => auChannelsInfo(orgId), [orgId]);
  const tplsQ = useLoad(() => auWaTemplatesList(orgId), [orgId]);
  const msgsQ = useLoad(() => auMsgsList(orgId, status || null), [orgId, status]);

  if (infoQ.loading && !infoQ.data) return <AppText color={th.s.text2} align="center" style={{ paddingVertical: 20 }}>{tr("common.loading")}</AppText>;
  if (infoQ.error) return <Notice tone="error">{tr("au.ch.err")}</Notice>;
  const i = infoQ.data ?? {};

  return (
    <View style={{ gap: 12 }}>
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
        {((i.channels ?? []) as Row[]).map((c) => (
          <View key={c.code} style={{ flexGrow: 1, flexBasis: "28%", backgroundColor: th.s.surface, borderRadius: 14, borderWidth: 1, borderColor: th.s.hairline, padding: 10, gap: 4 }}>
            <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: 4 }}>
              <AppText weight="bold" color={th.s.ink} style={{ fontSize: 12.5 }}>{c.label}</AppText>
              <SBadge label={READY[c.readiness] ?? c.readiness} tone={c.readiness === "ready" ? "mint" : "muted"} />
            </View>
            {c.note ? <AppText variant="micro" color={th.s.text2}>{c.note}</AppText> : null}
          </View>
        ))}
      </View>
      <AppText variant="micro" color={th.s.text2}>
        {tr("au.ch.info", { live: i.wa_live ? tr("au.ch.live") : tr("au.ch.off"), consent: i.consent_mode === "explicit" ? tr("au.ch.consentExplicit") : tr("au.ch.consentImplicit"), days: i.claim_gap_days ?? 3 })}
      </AppText>
      {canSync ? <AppText variant="micro" color={th.s.text2}>{tr("au.ch.syncNote")}</AppText> : null}
      <OpPanel title={tr("au.ch.templates")} end={i.synced_at ? <AppText variant="micro" color={th.s.text2}>{tr("au.ch.lastSync", { at: dt(i.synced_at) })}</AppText> : undefined}>
        {tplsQ.loading && !tplsQ.data ? <AppText color={th.s.text2} style={{ fontSize: 12.5 }}>{tr("common.loading")}</AppText>
          : !((tplsQ.data?.items ?? []) as Row[]).length ? <OpEmpty title={tr("au.ch.noTpls")} hint={tr("au.ch.noTplsHint")} /> : (
          <View style={{ gap: 8 }}>
            {((tplsQ.data?.items ?? []) as Row[]).map((tp) => (
              <View key={tp.name} style={{ gap: 2, paddingBottom: 8, borderBottomWidth: 1, borderBottomColor: th.s.hairline }}>
                <AppText weight="bold" color={th.s.ink} style={{ fontSize: 12.5 }}>{ltr(tp.name)}</AppText>
                <AppText variant="micro" color={th.s.text2} numberOfLines={2}>{tp.body}</AppText>
                <AppText variant="micro" color={th.s.text2}>{ltr(((tp.params ?? []) as string[]).map((p) => `{{${p}}}`).join(" ") || "—")}</AppText>
                <AppText variant="micro" color={tp.usable ? th.s.primary : th.s.text2}>{tp.usable ? tr("au.ch.usable") : tp.reason}</AppText>
              </View>
            ))}
          </View>
        )}
      </OpPanel>
      <OpPanel title={tr("au.ch.msgLog")} end={
        <Button title={`${tr("mq.fu.status")}: ${status ? (MSG_ST[status] ?? status) : tr("au.ch.allSt")}`} variant="secondary" onPress={() =>
          choose(tr("au.ch.filterSt"), [tr("au.ch.allSt"), ...Object.values(MSG_ST)], (l) => setStatus(Object.keys(MSG_ST).find((k) => MSG_ST[k] === l) ?? ""), undefined, status ? MSG_ST[status] : tr("au.ch.allSt"))} />
      }>
        {msgsQ.loading && !msgsQ.data ? <AppText color={th.s.text2} style={{ fontSize: 12.5 }}>{tr("common.loading")}</AppText>
          : msgsQ.error ? <Notice tone="error">{tr("au.ch.msgsErr")}</Notice>
          : !(msgsQ.data ?? []).length ? <OpEmpty title={tr("au.ch.noMsgs")} hint={tr("au.ch.noMsgsHint")} /> : (
          <View style={{ gap: 8 }}>
            {(msgsQ.data ?? []).map((m) => (
              <View key={m.id} style={{ gap: 3, paddingBottom: 8, borderBottomWidth: 1, borderBottomColor: th.s.hairline }}>
                <View style={{ flexDirection: "row", alignItems: "center", gap: 6, flexWrap: "wrap" }}>
                  <AppText weight="bold" color={th.s.ink} style={{ fontSize: 12.5 }}>{m.recipient}</AppText>
                  <SBadge label={MSG_ST[m.status] ?? m.status} tone={["accepted", "delivered", "read"].includes(m.status) ? "mint" : m.status === "failed" ? "danger" : m.status === "unknown" ? "amber" : "muted"} />
                </View>
                <AppText variant="micro" color={th.s.text2}>{m.school} · {dt(m.at)}</AppText>
                <AppText variant="micro" color={th.s.text2}>{tr("au.ch.rule", { rule: m.rule, tpl: ltr(m.template) })}</AppText>
                {m.preview ? <AppText variant="micro" color={th.s.text2}>{tr("au.ch.preview", { text: m.preview })}</AppText> : null}
              </View>
            ))}
          </View>
        )}
      </OpPanel>
      {chooseNode}
    </View>
  );
}
