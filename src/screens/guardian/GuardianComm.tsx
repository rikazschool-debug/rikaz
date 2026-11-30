import React, { useMemo, useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { Bell, CalendarCheck, Clock3, Home, Wallet, type LucideIcon } from "../../lib/icons";
import { AppText } from "../../components/ui";
import { CommHeader, ConvRows } from "../../components/CommKit";
import { DataState } from "../../components/StudentKit";
import { SSearch } from "../../components/student/SKit";
import { fetchCirculars, fetchConversations, inbox, type Conversation } from "../../api/family";
import { fetchNotifications, markNotificationsRead, type NotificationRow } from "../../api/notifications";
import { useAuth } from "../../hooks/useAuth";
import { useLoad } from "../../hooks/useLoad";
import { shortWhen } from "../../lib/studentDay";
import { CircularDetail, Circulars } from "./GuardianExtras";
import type { Circular } from "../../api/family";
import { G } from "../../theme/guardian";
import { SPACING } from "../../theme/tokens";
import { t as tt } from "../../i18n";

import { useTheme, type Theme } from "../../theme/ThemeProvider";
import { dk } from "../../theme/dk";
export type GuardianCommTab = "feed" | "circulars" | "archive";

/** ألوان حروف المعلمين بالتناوب كما في التصميم. */
/** ألوان حروف المعلمين بالتناوب كما في التصميم. */
const mk_LETTER_TINTS = (th: Theme) => { const G = th.s;  return [
  { bg: dk(th, "#FCEFDD", "bg"), fg: dk(th, "#C9640F", "fg") },
  { bg: dk(th, "#DFF0EE", "bg"), fg: dk(th, "#157069", "fg") },
  { bg: dk(th, "#E6EDFD", "bg"), fg: dk(th, "#2D50D2", "fg") },
  { bg: dk(th, "#FCE6E4", "bg"), fg: dk(th, "#C73A32", "fg") },
  { bg: dk(th, "#EEE8FB", "bg"), fg: dk(th, "#6A3DD0", "fg") },
  { bg: dk(th, "#FCEFDD", "bg"), fg: dk(th, "#C9630E", "fg") },
]; };

/** أيقونة ولون الإشعار في القائمة الموحدة، بحسب عنوانه. */
/** أيقونة ولون الإشعار في القائمة الموحدة، بحسب عنوانه. */
function notifStyle(title: string, th: Theme): { icon: LucideIcon; bg: string; fg: string } {
  if (/تأخر|تأخير/.test(title)) return { icon: Clock3, bg: dk(th, "#EEE8FB", "bg"), fg: dk(th, "#6A3DD0", "fg") };
  if (/رسوم|قسط|مالي|دفع/.test(title)) return { icon: Wallet, bg: dk(th, "#FCEFDD", "bg"), fg: dk(th, "#C9630E", "fg") };
  if (/حضور|غياب|انصراف/.test(title)) return { icon: CalendarCheck, bg: dk(th, "#DFF0EE", "bg"), fg: dk(th, "#157069", "fg") };
  return { icon: Bell, bg: dk(th, "#E3F1EB", "bg"), fg: (th.isDark ? th.x.link : "#0F5145") };
}

type FeedItem =
  | { key: string; at: string; unread: number; title: string; body: string; conv: Conversation; tint: { bg: string; fg: string }; icon?: LucideIcon; notif?: never }
  | { key: string; at: string; unread: number; title: string; body: string; notif: NotificationRow; tint: { bg: string; fg: string }; icon: LucideIcon; conv?: never };

/** تبويب التواصل لولي الأمر: الإشعارات والمحادثات في قائمة واحدة، ثم التعاميم والأرشيف. */
/** تبويب التواصل لولي الأمر: الإشعارات والمحادثات في قائمة واحدة، ثم التعاميم والأرشيف. */
export const GuardianComm: React.FC<{
  tab: GuardianCommTab;
  onTab: (t: GuardianCommTab) => void;
  onOpen: (c: Conversation) => void;
  onNew: () => void;
  previewConvs?: Conversation[];
  previewNotifs?: NotificationRow[];
  previewCirculars?: number;
  nowMs?: number;
}> = ({ tab, onTab, onOpen, onNew, previewConvs, previewNotifs, previewCirculars, nowMs }) => { const th = useTheme(); const G = th.s; const LETTER_TINTS = React.useMemo(() => mk_LETTER_TINTS(th), [th]); const st = React.useMemo(() => mk_st(th), [th]); 
  const { active } = useAuth();
  const [search, setSearch] = useState("");
  const [circ, setCirc] = useState<{ c: Circular; me: string | null } | null>(null);
  const convsLoad = useLoad(() => fetchConversations(active?.schoolId ?? ""), [active?.schoolId]);
  const notifsLoad = useLoad(() => fetchNotifications(), []);
  const circLoad = useLoad(() => fetchCirculars(active?.schoolId ?? ""), [active?.schoolId]);
  const convs = previewConvs ?? convsLoad.data ?? null;
  const [readLocal, setReadLocal] = useState<string[]>([]);
  const notifs = (previewNotifs ?? notifsLoad.data ?? null)?.map((n) => (readLocal.includes(n.id) && !n.read_at ? { ...n, read_at: new Date().toISOString() } : n)) ?? null;
  const circCount = previewCirculars ?? circLoad.data?.rows.length ?? 0;

  const live = inbox(convs ?? [], "guardian", false);
  const archived = inbox(convs ?? [], "guardian", true);
  const unread = live.reduce((n, c) => n + (c.unread ?? 0), 0);

  const term = search.trim();
  const feed = useMemo<FeedItem[]>(() => {
    const items: FeedItem[] = [];
    live.forEach((c, i) => {
      const school = c.kind !== "family";
      items.push({
        key: `c-${c.id}`, at: c.last_at ?? "", unread: c.unread ?? 0,
        title: c.title ?? tt("gComm.1"), body: c.last_body ?? tt("gComm.2"), conv: c,
        tint: school ? { bg: dk(th, "#E3F1EB", "bg"), fg: (th.isDark ? th.x.link : "#0F5145") } : LETTER_TINTS[i % LETTER_TINTS.length]!,
        icon: school ? Home : undefined,
      });
    });
    (notifs ?? []).forEach((n) => {
      const g = notifStyle(n.title, th);
      items.push({ key: `n-${n.id}`, at: n.created_at, unread: n.read_at ? 0 : 1, title: n.title, body: n.body ?? "", notif: n, tint: { bg: g.bg, fg: g.fg }, icon: g.icon });
    });
    items.sort((a, b) => b.at.localeCompare(a.at));
    return term ? items.filter((it) => it.title.includes(term) || it.body.includes(term)) : items;
  }, [convs, notifs, term]); // eslint-disable-line react-hooks/exhaustive-deps

  const openNotif = (n: NotificationRow) => {
    if (n.read_at) return;
    setReadLocal((x) => [...x, n.id]);
    void markNotificationsRead([n.id]).catch(() => undefined);
  };

  const chips: { key: GuardianCommTab; label: string; count?: number }[] = [
    { key: "feed", label: tt("gComm.3"), count: unread || undefined },
    { key: "circulars", label: tt("gComm.4"), count: circCount || undefined },
    { key: "archive", label: tt("gComm.5") },
  ];

  const loading = !previewConvs && (convsLoad.loading || notifsLoad.loading);
  const failed = !previewConvs && convsLoad.error && notifsLoad.error;

  return (
    <>
      <CommHeader title={tt("gComm.6")} unread={unread} onNew={onNew} western />
      {tab !== "circulars" ? <SSearch value={search} onChange={setSearch} placeholder={tt("gComm.7")} label={tt("gComm.8")} /> : null}
      <View style={st.chips} accessibilityRole="tablist" accessibilityLabel={tt("gComm.6")}>
        {chips.map((it) => {
          const on = it.key === tab;
          return (
            <Pressable key={it.key} onPress={() => { setCirc(null); onTab(it.key); }} accessibilityRole="tab" accessibilityState={{ selected: on }} style={[st.chip, on && st.chipOn]}>
              <AppText variant="label" weight={on ? "bold" : "semibold"} color={on ? G.primary : G.ink} numberOfLines={1}>{it.label}</AppText>
              {it.count ? <View style={st.chipCount}><AppText variant="micro" weight="bold" color={dk(th, "#FFFFFF", "fg")}>{String(it.count)}</AppText></View> : null}
            </Pressable>
          );
        })}
      </View>
      {tab === "feed" ? (
        <>
          <View style={st.secRow}><View style={st.secBar} /><AppText weight="extrabold" color={G.ink} style={st.secTitle}>{tt("gComm.9")}</AppText></View>
          <DataState loading={loading} error={failed} empty={!feed.length} emptyTitle={term ? tt("gComm.10") : tt("gComm.11")} onRetry={() => { convsLoad.reload(); notifsLoad.reload(); }}>
            <View style={st.card}>
              {feed.map((it, i) => {
                const Icon = it.icon;
                return (
                  <Pressable
                    key={it.key}
                    onPress={() => (it.conv ? onOpen(it.conv) : it.notif ? openNotif(it.notif) : undefined)}
                    accessibilityRole="button"
                    accessibilityLabel={`${it.unread ? tt("gComm.12") : ""}${it.title}`}
                    style={({ pressed }) => [st.row, i > 0 && st.sep, pressed && { backgroundColor: dk(th, "#F4FAF7", "bg") }]}
                  >
                    <View style={[st.avatar, { backgroundColor: it.tint.bg }]}>
                      {Icon ? <Icon size={22} color={it.tint.fg} strokeWidth={2} /> : <AppText weight="extrabold" color={it.tint.fg} style={st.initial}>{it.title.replace(/^أ\.\s*/, "").trim().charAt(0) || tt("gComm.13")}</AppText>}
                    </View>
                    <View style={st.flex}>
                      <AppText weight="extrabold" color={G.ink} numberOfLines={1} style={st.rowTitle}>{it.title}</AppText>
                      <AppText color={G.text2} numberOfLines={1} style={st.rowBody}>{it.body}</AppText>
                    </View>
                    <View style={st.meta}>
                      {it.at ? <AppText variant="micro" weight={it.unread ? "bold" : "regular"} color={it.unread ? G.primary : dk(th, "#8A9B95", "fg")}>{shortWhen(it.at, nowMs)}</AppText> : null}
                      {it.unread ? <View style={st.count}><AppText variant="micro" weight="bold" color={dk(th, "#FFFFFF", "fg")}>{String(it.unread)}</AppText></View> : null}
                    </View>
                  </Pressable>
                );
              })}
            </View>
          </DataState>
        </>
      ) : tab === "archive" ? (
        <DataState loading={!previewConvs && convsLoad.loading} error={!previewConvs && convsLoad.error} empty={!archived.filter((c) => !term || `${c.title ?? ""} ${c.last_body ?? ""}`.includes(term)).length} emptyTitle={term ? tt("gComm.10") : tt("gComm.14")} onRetry={convsLoad.reload}>
          <ConvRows rows={archived.filter((c) => !term || `${c.title ?? ""} ${c.last_body ?? ""}`.includes(term))} onOpen={onOpen} />
        </DataState>
      ) : (
        circ ? <CircularDetail c={circ.c} me={circ.me} onBack={() => setCirc(null)} onAcked={() => setCirc(null)} /> : <Circulars onOpen={(c, me) => setCirc({ c, me })} />
      )}
    </>
  );
};

const mk_st = (th: Theme) => { const G = th.s;  return StyleSheet.create({
  flex: { flex: 1 },
  chips: { flexDirection: "row", gap: SPACING.sm },
  chip: { flexDirection: "row", alignItems: "center", gap: 8, backgroundColor: (th.isDark ? th.s.surface : "#FFFFFF"), borderRadius: 26, paddingVertical: 13, paddingHorizontal: 18, borderWidth: 2, borderColor: "transparent" },
  chipOn: { borderColor: G.primary },
  chipCount: { minWidth: 24, height: 24, borderRadius: 12, paddingHorizontal: 6, backgroundColor: G.primary, alignItems: "center", justifyContent: "center" },
  secRow: { flexDirection: "row", alignItems: "center", gap: 10, marginTop: 28, marginBottom: 6 },
  secBar: { width: 4, height: 22, borderRadius: 3, backgroundColor: dk(th, "#176B5D", "bg") },
  secTitle: { fontSize: 18, lineHeight: 26 },
  card: { backgroundColor: (th.isDark ? th.s.surface : "#FFFFFF"), borderRadius: 28, paddingHorizontal: SPACING.lg, paddingTop: SPACING.xs, paddingBottom: 16, overflow: "hidden", shadowColor: dk(th, "#0F172A", "fg"), shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.06, shadowRadius: 14, elevation: 3 },
  row: { flexDirection: "row", alignItems: "center", gap: 10, paddingVertical: 15 },
  sep: { borderTopWidth: 1, borderTopColor: dk(th, "#EAF1EE", "line") },
  avatar: { width: 46, height: 46, borderRadius: 23, alignItems: "center", justifyContent: "center" },
  initial: { fontSize: 20, lineHeight: 28 },
  rowTitle: { fontSize: 15, lineHeight: 22 },
  rowBody: { fontSize: 12, lineHeight: 18 },
  meta: { alignItems: "center", gap: 6, minWidth: 44 },
  count: { minWidth: 24, height: 24, borderRadius: 12, backgroundColor: G.primary, alignItems: "center", justifyContent: "center", paddingHorizontal: 6 },
}); };
