import React, { useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { Check, FlaskConical, Globe, Music, Plus, Trophy, type LucideIcon } from "../../lib/icons";
import { AppText } from "../../components/ui";
import { FadeIn } from "../../components/FadeIn";
import { ConvRows } from "../../components/CommKit";
import { DataState } from "../../components/StudentKit";
import { SChips, SScreen, SSearch, STopBar } from "../../components/student/SKit";
import { matchKind } from "../../lib/convKinds";
import { fetchConversations, fetchEvents, inbox, type Conversation, type FamilyEvent, type FamilyEvents } from "../../api/family";
import { useAuth } from "../../hooks/useAuth";
import { useLoad } from "../../hooks/useLoad";
import { S, SHADOW } from "../../theme/student";
import { SPACING } from "../../theme/tokens";
import { localeOf, useT } from "../../i18n";

type Tab = "chats" | "events";

/** يطابق البحث العنوان وآخر رسالة واسم الطالب. */
export function matchConversation(c: Conversation, q: string): boolean {
  const t = q.trim();
  if (!t) return true;
  return [c.title, c.last_body, c.student_name].some((v) => (v ?? "").includes(t));
}

/** تصفية التواصل كما في التصميم: المعلمون = المحادثات المباشرة، الإدارة = المجموعات. */
const KINDS = [
  { key: "all", labelKey: "common.all" },
  { key: "student", labelKey: "comm.teachers" },
  { key: "group", labelKey: "comm.admin" },
];

const rf = (o: Intl.DateTimeFormatOptions, v: string) => { try { return new Intl.DateTimeFormat(localeOf(undefined, true), { timeZone: "Asia/Riyadh", ...o }).format(new Date(v)); } catch { return ""; } };

/** أيقونة النشاط ولونها حسب النوع؛ الأنواع غير المعروفة تدور على نفس اللوحة. */
const ACT_STYLE: { icon: LucideIcon; bg: string; fg: string }[] = [
  { icon: Trophy, bg: "#FBF3D5", fg: "#A07A06" },
  { icon: Globe, bg: "#DDF1EE", fg: "#0E766E" },
  { icon: FlaskConical, bg: "#E6EEFD", fg: "#2B50D6" },
  { icon: Music, bg: "#EEE7FC", fg: "#7B3FE0" },
];
const ACT_BY_KIND: Record<string, number> = { competition: 0, sport: 1, club: 2, celebration: 3 };
const REG_KINDS = new Set(["competition", "course", "sport", "club"]);

const actMeta = (e: FamilyEvent): string => {
  const first = e.sessions?.[0];
  const parts: string[] = [];
  if (e.description) parts.push(e.description);
  if (first) parts.push(e.description ? rf({ hour: "numeric", minute: "2-digit" }, first.starts_at) : `${rf({ weekday: "long", day: "numeric", month: "long" }, first.starts_at)} · ${rf({ hour: "numeric", minute: "2-digit" }, first.starts_at)}`);
  if (e.location) parts.push(e.location);
  return parts.join(" · ");
};

const ActivityCard: React.FC<{ e: FamilyEvent; idx: number; registered: boolean }> = ({ e, idx, registered }) => {
  const t = useT();
  const a = ACT_STYLE[ACT_BY_KIND[e.kind] ?? idx % ACT_STYLE.length]!;
  const Icon = a.icon;
  const canReg = !registered && REG_KINDS.has(e.kind);
  return (
    <View style={st.actCard}>
      <View style={st.actRow}>
        <View style={[st.actTile, { backgroundColor: a.bg }]}><Icon size={28} color={a.fg} strokeWidth={2.2} /></View>
        <View style={st.flex}>
          <AppText weight="extrabold" color="#0B3B33" numberOfLines={1} style={st.actTitle}>{e.title}</AppText>
          <AppText variant="caption" color="#7A8B85" numberOfLines={1} style={st.actMeta}>{actMeta(e)}</AppText>
        </View>
      </View>
      {registered ? (
        <View style={[st.actBtn, st.actBtnLight]}>
          <Check size={18} color={S.primary} strokeWidth={2.6} />
          <AppText weight="bold" color={S.primary} style={st.actBtnText}>{t("comm.registered")}</AppText>
        </View>
      ) : (
        <Pressable accessibilityRole="button" accessibilityLabel={canReg ? t("comm.registerIn", { title: e.title }) : t("comm.detailsOf", { title: e.title })}
          style={({ pressed }) => [st.actBtn, canReg ? st.actBtnDark : st.actBtnLight, pressed && { opacity: 0.85 }]}>
          <AppText weight="bold" color={canReg ? "#FFFFFF" : S.primary} style={st.actBtnText}>{canReg ? t("comm.register") : t("comm.details")}</AppText>
        </Pressable>
      )}
    </View>
  );
};

/** تبويب الأنشطة داخل التواصل كما في التصميم: بطاقات بأيقونة ملونة وزر إجراء. */
const ActivityList: React.FC<{ data?: FamilyEvents; loading: boolean; error: boolean; onRetry: () => void; q: string }> = ({ data, loading, error, onRetry, q }) => {
  const t = useT();
  const apps = data?.apps ?? [];
  const events = (data?.events ?? []).filter((e) => !q.trim() || e.title.includes(q.trim()) || actMeta(e).includes(q.trim()));
  return (
    <>
      <View style={st.secRow}><View style={st.secBar} /><AppText weight="extrabold" color="#0F2A25" style={st.secTitle}>{t("comm.schoolActs")}</AppText></View>
      <DataState loading={loading} error={error} empty={!events.length} onRetry={onRetry}
        emptyTitle={q ? t("comm.noMatch") : t("comm.noActs")}>
        <View style={st.actList}>
          {events.map((e, i) => <ActivityCard key={`${e.id}-${e.student_id ?? ""}`} e={e} idx={i} registered={apps.some((a) => a.item === e.title)} />)}
        </View>
      </DataState>
    </>
  );
};

/** التواصل: الرسائل والأنشطة كما في تصميم الطالب. */
export const StudentComm: React.FC<{ onOpen: (c: Conversation) => void; onNew: () => void; onAccount: () => void; initial?: Tab; previewRows?: Conversation[]; previewEvents?: FamilyEvents }> = ({ onOpen, onNew, onAccount, initial = "chats", previewRows, previewEvents }) => {
  const t = useT();
  const { active } = useAuth();
  const [tab, setTab] = useState<Tab>(initial);
  const [q, setQ] = useState("");
  const [kind, setKind] = useState("all");
  const conv = useLoad(() => fetchConversations(active?.schoolId ?? ""), [active?.schoolId]);
  const ev = useLoad(fetchEvents, []);
  const all = previewRows ?? conv.data ?? [];
  const unread = inbox(all, "student", false).filter((c) => (c.unread ?? 0) > 0).length;
  const rows = tab === "chats" ? inbox(all, "student", false).filter((c) => matchKind(c, kind) && matchConversation(c, q)) : [];
  const evCount = (previewEvents ?? ev.data)?.events.length ?? 0;
  const subtitle = tab === "events"
    ? (evCount ? t("comm.actsCount", { n: evCount }) : t("comm.actsNone"))
    : unread ? t("comm.unread", { n: unread }) : t("comm.unreadNone");
  return (
    <View style={st.flex}>
      <STopBar title={t("title.comm")} subtitle={subtitle} onBell={() => undefined} onAccount={onAccount}
        action={<Pressable onPress={onNew} accessibilityRole="button" accessibilityLabel={t("comm.newChat")} style={({ pressed }) => [st.plus, pressed && { opacity: 0.85 }]}><Plus size={26} color="#FFFFFF" strokeWidth={2.4} /></Pressable>} />
      <SScreen>
        <SSearch value={q} onChange={setQ} placeholder={tab === "events" ? t("comm.searchActs") : t("comm.searchChats")} label={tab === "events" ? t("comm.searchActsLabel") : t("comm.searchChatsLabel")} />
        <View style={st.seg} accessibilityRole="tablist" accessibilityLabel={t("title.comm")}>
          {([["chats", t("comm.chats")], ["events", t("comm.activities")]] as const).map(([key, label]) => {
            const on = tab === key;
            return (
              <Pressable key={key} onPress={() => { setTab(key); setQ(""); }} accessibilityRole="tab" accessibilityState={{ selected: on }} style={[st.segItem, on && st.segOn]}>
                <AppText weight="extrabold" color={on ? "#FFFFFF" : "#6B7F79"} style={st.segText}>{label}</AppText>
              </Pressable>
            );
          })}
        </View>
        {tab === "chats" ? <SChips label={t("comm.filterByType")} value={kind} onChange={setKind} items={KINDS.map((x) => ({ key: x.key, label: t(x.labelKey) }))} /> : null}
        <FadeIn key={tab}>
          {tab === "chats" ? (
            <>
              <View style={st.secRow}><View style={st.secBar} /><AppText weight="extrabold" color="#0F2A25" style={st.secTitle}>{t("comm.conversations")}</AppText></View>
              <DataState loading={!previewRows && conv.loading} error={!previewRows && conv.error} empty={!rows.length} onRetry={conv.reload}
                emptyTitle={q ? t("comm.noMatch") : t("comm.noChats")}
                emptyHint={!q ? t("comm.noChatsHint") : undefined}>
                <ConvRows rows={rows} onOpen={onOpen} />
              </DataState>
            </>
          ) : (
            <ActivityList data={previewEvents ?? ev.data ?? undefined} loading={!previewEvents && ev.loading} error={!previewEvents && ev.error} onRetry={ev.reload} q={q} />
          )}
        </FadeIn>
      </SScreen>
    </View>
  );
};

const st = StyleSheet.create({
  flex: { flex: 1 },
  plus: { width: 54, height: 54, borderRadius: 20, backgroundColor: "#0F5145", alignItems: "center", justifyContent: "center", shadowColor: "#0F5145", shadowOffset: { width: 0, height: 8 }, shadowOpacity: 0.3, shadowRadius: 14, elevation: 8 },
  seg: { flexDirection: "row", backgroundColor: "#FFFFFF", borderRadius: 28, padding: 6, shadowColor: "#0F5145", shadowOpacity: 0.07, shadowRadius: 12, shadowOffset: { width: 0, height: 4 }, elevation: 2 },
  segItem: { flex: 1, height: 48, borderRadius: 23, alignItems: "center", justifyContent: "center" },
  segOn: { backgroundColor: "#0F5145" },
  segText: { fontSize: 15, lineHeight: 22 },
  secRow: { flexDirection: "row", alignItems: "center", gap: 10, marginBottom: 12 },
  secBar: { width: 4, height: 20, borderRadius: 3, backgroundColor: "#176B5D" },
  secTitle: { fontSize: 17, lineHeight: 24 },
  actList: { gap: SPACING.md },
  actCard: { backgroundColor: S.surface, borderRadius: 24, padding: 14, ...SHADOW.l1 },
  actRow: { flexDirection: "row", alignItems: "center", gap: SPACING.md },
  actTile: { width: 56, height: 56, borderRadius: 16, alignItems: "center", justifyContent: "center" },
  actTitle: { fontSize: 17, lineHeight: 25 },
  actMeta: { marginTop: 2 },
  actBtn: { marginTop: 10, alignSelf: "flex-end", flexDirection: "row", alignItems: "center", gap: 8, height: 38, paddingHorizontal: 20, borderRadius: 14 },
  actBtnDark: { backgroundColor: S.primary },
  actBtnLight: { backgroundColor: "#E3F1EB" },
  actBtnText: { fontSize: 14, lineHeight: 20 },
});
