// Ops (ws/14): support center screen — native mirror of web route _authenticated/app/support.tsx (tabs, HoursNote, NewTicket routing).
// Permission keys: support(view,create,assign,transfer,status,follow,followers,export,settings) + customer_service.handle (via support_caps RPC).
// تبويب واتساب يظهر بنفس بوابة الويب (wa_org_ok لغير platform_admin/student/guardian) ويُعرض عبر OpsWhatsApp (RPCs مباشرة).
import React, { useState } from "react";
import { ScrollView, View } from "react-native";
import { AppText, Notice } from "../../../components/ui";
import { StaffBtn as Button } from "../../../components/staff/StaffKit";
import { SPillTabs } from "../../../components/student/SKit";
import { useLoad } from "../../../hooks/useLoad";
import { useAuth } from "../../../hooks/useAuth";
import { supportCaps, supportSettingsRow, waOrgOk, NO_SUPPORT_CAPS, type SupportCaps } from "../../../api/staff-ops";
import { useTheme } from "../../../theme/ThemeProvider";
import { useT } from "../../../i18n";
import { Headset, OpEmpty } from "./shared";
import { SP_TAB_LABEL, supportTabs, type SupportTab } from "./sp-shared";
import { SpTicketList, boxOfTab } from "./sp-list";
import { SpOwnTicket, SpInternalTicket } from "./sp-form";
import { SpTicketDetail } from "./sp-detail";
import { SpInfoInbox } from "./sp-internal";
import { SpSupportSummary } from "./sp-summary";
import { SpSupportReports } from "./sp-reports";
import { SpSupportSettings } from "./sp-settings";
import { OpsWhatsApp } from "./OpsWhatsApp";

/** سطر ساعات العمل (HoursNote في الويب). */
function SpHoursNote({ orgId }: { orgId: string | null }) {
  const tr = useT();
  const th = useTheme();
  const s = useLoad(() => supportSettingsRow(orgId), [orgId]);
  if (!s.data) return null;
  return (
    <View style={{ gap: 4, backgroundColor: th.s.surface, borderRadius: 16, borderWidth: 1, borderColor: th.s.hairline, padding: 12 }}>
      <AppText color={th.s.ink} style={{ fontSize: 13 }}>{tr("ops.hoursLine")}<AppText color={th.s.text2} style={{ fontSize: 13 }}>{tr("ops.hoursWork", { h: s.data.work_hours })}</AppText></AppText>
      <AppText color={th.s.text2} style={{ fontSize: 13 }}>{s.data.response_note}{tr("ops.responseSuffix")}</AppText>
    </View>
  );
}

export function OpsSupport({ initial }: { initial?: SupportTab } = {}) {
  const tr = useT();
  const th = useTheme();
  const { active, session } = useAuth();
  const role = active?.role ?? "";
  const orgId = active?.orgId ?? null;
  const platform = role === "platform_admin";
  const capsQ = useLoad(() => (platform || !orgId ? Promise.resolve(NO_SUPPORT_CAPS) : supportCaps(orgId)), [platform, orgId]);
  // بوابة واتساب كما في الويب: wa_org_ok للموظفين فقط (ليس platform_admin/student/guardian).
  const waRole = !["platform_admin", "student", "guardian"].includes(role);
  const waQ = useLoad(() => waOrgOk(waRole ? orgId : null), [waRole, orgId]);
  const [creating, setCreating] = useState(false);
  const [creatingInternal, setCreatingInternal] = useState(false);
  const [ticketId, setTicketId] = useState<string | null>(null);
  const [tab, setTab] = useState<SupportTab | "settings" | null>(initial ?? null);
  const [presetStatus, setPresetStatus] = useState<string | undefined>(undefined);

  if (!active || !session?.user) return <OpEmpty title={tr("ops.noAccess")} hint={tr("ops.staffOnly")} />;
  const user = session.user;
  if (!platform && capsQ.loading && !capsQ.data) return <AppText color={th.s.text2} align="center" style={{ paddingVertical: 24 }}>{tr("ops.loading")}</AppText>;
  const c: SupportCaps = capsQ.data ?? NO_SUPPORT_CAPS;
  const tabs: SupportTab[] = [...supportTabs(role as never, c.view.length > 0), ...(waQ.data === true ? ["whatsapp" as const] : [])];
  const settings = platform || c.settings;
  const cur: SupportTab | "settings" = tab && (tab === "settings" ? settings : tabs.includes(tab as SupportTab)) ? tab : tabs[0]!;
  const canCreate = tabs.includes("mine");
  const internal = c.create.length > 0;
  const desc = platform ? tr("ops.descPlatform") : tr("ops.descUser");

  const openTicket = (id: string) => setTicketId(id);
  const back = () => setTicketId(null);
  const pick = (t: SupportTab, st2?: string) => { setPresetStatus(st2); setTab(t); };

  return (
    <ScrollView style={{ flex: 1, backgroundColor: th.s.canvas }} contentContainerStyle={{ padding: 16, gap: 12 }} keyboardShouldPersistTaps="handled">
      <View style={{ flexDirection: "row", alignItems: "flex-start", gap: 10, backgroundColor: th.s.surface, borderRadius: 20, borderWidth: 1, borderColor: th.s.hairline, padding: 14 }}>
        <Headset size={22} color={th.s.primary} />
        <View style={{ flex: 1, gap: 2 }}>
          <AppText weight="bold" color={th.s.ink} style={{ fontSize: 17 }}>{tr("ops.supportTitle")}</AppText>
          <AppText color={th.s.text2} style={{ fontSize: 12.5, lineHeight: 18 }}>{desc}</AppText>
        </View>
        {canCreate && !ticketId && !creating ? <Button title={tr("ops.newTicket")} onPress={() => { setCreating(true); setCreatingInternal(false); }} /> : null}
      </View>
      <SpHoursNote orgId={platform ? null : orgId} />
      {capsQ.error ? <Notice tone="error">{tr("ops.supportCapsError")}</Notice> : null}
      {ticketId ? (
        <SpTicketDetail id={ticketId} orgId={orgId} userId={user.id} onBack={back} />
      ) : creating ? (
        creatingInternal ? (
          <SpInternalTicket orgId={orgId} role={role} branches={c.create} assignable={c.assign_new}
            onDone={(id) => { setCreating(false); openTicket(id); }} onCancel={() => setCreating(false)} onOwn={() => setCreatingInternal(false)} />
        ) : (
          <SpOwnTicket orgId={orgId} schoolId={active.schoolId ?? null} role={role}
            onDone={(id) => { setCreating(false); openTicket(id); }} onCancel={() => setCreating(false)}
            onInternal={internal ? () => setCreatingInternal(true) : undefined} />
        )
      ) : (
        <>
          {tabs.length > 1 || settings ? (
            <SPillTabs
              label={tr("ops.supportSections")}
              items={[...tabs.map((k) => ({ key: k, label: SP_TAB_LABEL[k] })), ...(settings ? [{ key: "settings", label: tr("ops.settingsTab") }] : [])]}
              value={cur}
              onChange={(k) => { setPresetStatus(undefined); setTab(k as SupportTab | "settings"); }}
            />
          ) : null}
          {cur === "settings" ? (
            <SpSupportSettings role={role} orgId={orgId} />
          ) : cur === "whatsapp" ? (
            <OpsWhatsApp orgId={orgId} />
          ) : cur === "summary" ? (
            <SpSupportSummary role={role} orgId={orgId} schoolId={active.schoolId ?? null} onPick={pick} />
          ) : cur === "info" ? (
            <SpInfoInbox />
          ) : cur === "reports" ? (
            <SpSupportReports role={role} orgId={orgId} schoolId={active.schoolId ?? null} />
          ) : (
            <SpTicketList key={cur + (presetStatus ?? "")} box={boxOfTab(cur)} orgId={orgId} orgName={active.orgName ?? ""} role={role}
              schoolId={active.schoolId ?? null} caps={c} platform={platform} open={openTicket} initialStatus={presetStatus} />
          )}
        </>
      )}
    </ScrollView>
  );
}

