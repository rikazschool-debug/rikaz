import React, { useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { Archive, MessageSquarePlus, MessagesSquare } from "lucide-react-native";
import { AppText } from "../../components/ui";
import { DataState } from "../../components/StudentKit";
import { SBadge, SCard, SChips, SSearch } from "../../components/student/SKit";
import { tStyles, useCompact } from "../../components/teacher/TKit";
import { GRow } from "../../components/guardian/GKit";
import { kindFilterItems, matchKind } from "../../lib/convKinds";
import { fetchConversations, inbox, KIND_LABEL, type Conversation } from "../../api/family";
import { useAuth } from "../../hooks/useAuth";
import { useLoad } from "../../hooks/useLoad";
import { shortWhen } from "../../lib/studentDay";
import { NotificationsList } from "../shared/Notifications";
import { T, TR } from "../../theme/teacher";
import { SPACING } from "../../theme/tokens";

export type TeacherCommTab = "chats" | "notifications" | "archive";

/** مركز تواصل المعلم: صندوق المحادثات نفسه في المنصة (inbox) والإشعارات؛ الأرقام من البيانات الفعلية. */
export function TeacherComm({ tab, onTab, onOpen, onNew }: { tab: TeacherCommTab; onTab: (t: TeacherCommTab) => void; onOpen: (c: Conversation) => void; onNew: () => void }) {
  const { active } = useAuth();
  const [search, setSearch] = useState("");
  const [kind, setKind] = useState("all");
  const q = useLoad(() => fetchConversations(active?.schoolId ?? ""), [active?.schoolId]);
  const live = inbox(q.data ?? [], "teacher", false);
  const unread = live.reduce((n, c) => n + (c.unread ?? 0), 0);
  const unreadChats = live.filter((c) => c.unread).length;
  const term = search.trim();
  const rows = inbox(q.data ?? [], "teacher", tab === "archive").filter((c) => matchKind(c, kind) && (!term || [c.title, c.student_name, c.last_body].some((v) => (v ?? "").includes(term))));
  const kinds = kindFilterItems(inbox(q.data ?? [], "teacher", tab === "archive"));
  const chats = tab !== "notifications";
  const compact = useCompact();
  const newBtn = (
    <Pressable onPress={onNew} accessibilityRole="button" accessibilityLabel="رسالة جديدة" style={({ pressed }) => [st.new, compact && st.newFull, pressed && { opacity: 0.85 }]}>
      <MessageSquarePlus size={18} color={T.primary} /><AppText variant="label" weight="bold" color={T.primary}>رسالة جديدة</AppText>
    </Pressable>
  );
  return (
    <>
      <View style={tStyles.heroLight}>
        <View style={tStyles.row}>
          <View style={st.icon}><MessagesSquare size={24} color={T.onPrimary} /></View>
          <View style={tStyles.flex}>
            <AppText variant="headline" weight="bold" color={T.ink} numberOfLines={1}>{unread ? `مركز التواصل (${unread})` : "مركز التواصل"}</AppText>
            <AppText variant="caption" color={T.text2} numberOfLines={1}>{active?.schoolName || "مدرستك"}</AppText>
          </View>
          {compact ? null : newBtn}
        </View>
        {compact ? newBtn : null}
        <View style={tStyles.row}>
          <View style={st.stat}><AppText variant="headline" weight="bold" color={T.ink}>{q.loading ? "…" : String(unread)}</AppText><AppText variant="micro" color={T.text2}>{compact ? "غير مقروءة" : "رسائل غير مقروءة"}</AppText></View>
          <View style={st.stat}><AppText variant="headline" weight="bold" color={T.ink}>{q.loading ? "…" : String(unreadChats)}</AppText><AppText variant="micro" color={T.text2}>بانتظار الرد</AppText></View>
          <View style={st.stat}><AppText variant="headline" weight="bold" color={T.ink}>{q.loading ? "…" : String(live.length)}</AppText><AppText variant="micro" color={T.text2}>المحادثات</AppText></View>
        </View>
      </View>
      <SChips label="التواصل" value={tab} onChange={onTab} items={[{ key: "chats", label: "المحادثات", count: unread || undefined }, { key: "notifications", label: "الإشعارات" }, { key: "archive", label: "الأرشيف" }]} />
      {chats ? <SSearch value={search} onChange={setSearch} placeholder="ابحث بالاسم، الطالب، أو محتوى الرسالة…" label="البحث في المحادثات" /> : null}
      {chats && kinds.length ? <SChips label="تصفية حسب النوع" value={kind} onChange={setKind} items={kinds} /> : null}
      {chats ? (
        <DataState loading={q.loading && !q.data} error={q.error} empty={!rows.length} emptyTitle={term ? "لا توجد نتائج مطابقة" : tab === "archive" ? "الأرشيف فارغ" : "لا توجد محادثات"} onRetry={q.reload}>
          <View style={st.list}>{rows.map((c) => (
            <SCard key={c.id} onPress={() => onOpen(c)} label={c.title ?? "محادثة"} style={c.unread ? st.unread : undefined}>
              <View style={tStyles.row}>
                <View style={st.avatar}><AppText weight="bold" color={T.primary} style={st.initial}>{(c.title ?? "؟").replace(/^أ\.\s*/, "").charAt(0)}</AppText></View>
                <View style={tStyles.flex}>
                  <View style={[tStyles.row, tStyles.between]}>
                    <AppText variant="bodyStrong" weight="bold" color={T.ink} numberOfLines={1} style={tStyles.flex}>{c.title ?? "محادثة"}</AppText>
                    {c.last_at ? <AppText variant="micro" color={T.text2}>{shortWhen(c.last_at)}</AppText> : null}
                  </View>
                  <AppText variant="caption" color={T.text2} numberOfLines={2}>{c.last_body ?? "لا رسائل بعد"}</AppText>
                  <View style={[tStyles.row, tStyles.between, st.meta]}>
                    <View style={st.wrap}><SBadge label={KIND_LABEL[c.kind] ?? "محادثة"} tone="muted" />{c.student_name ? <SBadge label={c.student_name} /> : null}</View>
                    {c.unread ? <SBadge label={String(c.unread)} tone="primary" /> : null}
                  </View>
                </View>
              </View>
            </SCard>
          ))}</View>
        </DataState>
      ) : <NotificationsList />}
      {tab === "chats" ? <View style={tStyles.list}><GRow first icon={Archive} title="المحادثات المؤرشفة" onPress={() => onTab("archive")} /></View> : null}
    </>
  );
}

const st = StyleSheet.create({
  icon: { width: 48, height: 48, borderRadius: TR.tile, backgroundColor: T.primary, alignItems: "center", justifyContent: "center" },
  new: { flexDirection: "row", alignItems: "center", gap: SPACING.xs, backgroundColor: T.surface, borderWidth: 1, borderColor: T.mintStrong, borderRadius: TR.chip, paddingHorizontal: SPACING.md, minHeight: 44 },
  newFull: { justifyContent: "center", alignSelf: "stretch" },
  stat: { flex: 1, alignItems: "center", backgroundColor: T.surface, borderRadius: TR.tile, paddingVertical: SPACING.sm, minWidth: 0 },
  list: { gap: SPACING.md },
  avatar: { width: 52, height: 52, borderRadius: 26, backgroundColor: T.mintStrong, alignItems: "center", justifyContent: "center", alignSelf: "flex-start" },
  initial: { fontSize: 22, lineHeight: 32 },
  unread: { borderStartWidth: 5, borderStartColor: T.primary },
  meta: { marginTop: SPACING.xs },
  wrap: { flexDirection: "row", flexWrap: "wrap", gap: SPACING.xs, flex: 1 },
});
