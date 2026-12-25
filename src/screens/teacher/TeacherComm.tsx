import React, { useMemo, useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { Archive, Plus } from "../../lib/icons";
import { AppText } from "../../components/ui";
import { DataState } from "../../components/StudentKit";
import { Chip, CircleBtn, Head, OutlineBtn, Page, RowGroup, SearchBar, Section, SegBar, v5 } from "../../components/teacher/V5";
import { kindFilterItems, matchKind } from "../../lib/convKinds";
import { fetchConversations, inbox, type Conversation } from "../../api/family";
import { useAuth } from "../../hooks/useAuth";
import { useLoad } from "../../hooks/useLoad";
import { INBOX_SPECS, useRealtime } from "../../hooks/useRealtime";
import { NotificationsList } from "../shared/Notifications";
import { TSPACE, useTeacherTokens, type TeacherPalette } from "../../theme/teacher";
import { t as tr, fmtDate } from "../../i18n";

export type TeacherCommTab = "chats" | "notifications" | "archive";

/** تصنيفات أنواع المحادثات في مركز تواصل المعلم. */
const TEACHER_KINDS = (): Record<string, string> => ({ family: tr("wp10.TeacherComm.1"), student: tr("wp10.TeacherComm.2"), group: tr("wp10.TeacherComm.3"), direct: tr("wp10.TeacherComm.3") });
const AVATAR_TONES: ("mint" | "amber" | "violet" | "blue")[] = ["mint", "amber", "violet", "blue"];

/** التواصل المعتمد: ترويسة بعدد غير المقروء وزر محادثة جديدة، بحث، شريط تصفية واحد، ثم المحادثات في بطاقة واحدة. */
export function TeacherComm({ tab, onTab, onOpen, onNew, previewRows }: { previewRows?: Conversation[]; tab: TeacherCommTab; onTab: (t: TeacherCommTab) => void; onOpen: (c: Conversation) => void; onNew: () => void }) {
  const p = useTeacherTokens();
  const st = useMemo(() => mk(p), [p]);
  const { active } = useAuth();
  const [search, setSearch] = useState("");
  const [kind, setKind] = useState("all");
  const q = useLoad(() => fetchConversations(active?.schoolId ?? ""), [active?.schoolId]);
  useRealtime("inbox", INBOX_SPECS, q.reload, !previewRows);
  const all = previewRows ?? q.data ?? [];
  const live = inbox(all, "teacher", false);
  const unread = live.reduce((n, c) => n + (c.unread ?? 0), 0);
  const term = search.trim();
  const rows = inbox(all, "teacher", tab === "archive").filter((c) => matchKind(c, kind) && (!term || [c.title, c.student_name, c.last_body].some((v) => (v ?? "").includes(term))));
  const kinds = kindFilterItems(inbox(all, "teacher", tab === "archive"), TEACHER_KINDS());
  const segs = kinds.length ? kinds : [{ key: "all", label: tr("common.all") }];
  const chats = tab !== "notifications";

  return (
    <Page>
      <Head title={tr("wp10.TeacherComm.4")} subtitle={unread ? tr("t5.unreadCount", { p0: unread }) : tr("t5.allRead")}
        actions={<CircleBtn icon={Plus} tone="primary" size={46} label={tr("t5.newChat")} onPress={onNew} />} />

      {chats ? <SearchBar value={search} onChange={setSearch} placeholder={tr("wp10.TeacherComm.5")} label={tr("wp10.TeacherComm.6")} /> : null}
      {chats ? <SegBar items={segs} value={kind} onChange={setKind} label={tr("wp10.TeacherComm.7")} /> : null}
      {tab !== "chats" ? <SegBar items={[{ key: "chats", label: tr("wp10.TeacherComm.8") }, { key: "notifications", label: tr("wp10.TeacherComm.9") }, { key: "archive", label: tr("wp10.TeacherComm.10") }]} value={tab} onChange={onTab} label={tr("wp10.TeacherComm.4")} /> : null}

      {chats ? (
        <>
          <Section title={tr("wp10.TeacherComm.8")} end={<AppText {...v5("caption")} color={p.muted}>{rows.length ? String(rows.length) : ""}</AppText>} />
          <DataState loading={!previewRows && q.loading && !q.data} error={!previewRows && q.error} empty={!rows.length}
            emptyTitle={term ? tr("wp10.TeacherComm.11") : tab === "archive" ? tr("wp10.TeacherComm.12") : tr("wp10.TeacherComm.13")} onRetry={q.reload}>
            <RowGroup>
              {rows.map((c, i) => <ConvRow key={c.id} c={c} first={i === 0} p={p} onPress={() => onOpen(c)} />)}
            </RowGroup>
          </DataState>
          {tab === "chats" && rows.length ? <OutlineBtn label={tr("wp10.TeacherComm.14")} icon={Archive} onPress={() => onTab("archive")} /> : null}
        </>
      ) : (
        <>
          <NotificationsList />
          <OutlineBtn label={tr("wp10.TeacherComm.8")} onPress={() => onTab("chats")} />
        </>
      )}
    </Page>
  );
}

const ConvRow: React.FC<{ c: Conversation; first: boolean; p: TeacherPalette; onPress: () => void }> = ({ c, first, p, onPress }) => {
  const st = useMemo(() => mk(p), [p]);
  const tone = AVATAR_TONES[(c.title ?? "?").length % AVATAR_TONES.length]!;
  const bg = tone === "amber" ? p.amberWash : tone === "violet" ? p.violetWash : tone === "blue" ? p.blueWash : p.mint;
  const fg = tone === "amber" ? p.amberInk : tone === "violet" ? p.violet : tone === "blue" ? p.blue : p.primary;
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={c.title ?? ""} style={({ pressed }) => [st.conv, !first && st.convDiv, pressed && st.pressed]}>
      <View style={[st.avatar, { backgroundColor: bg }]}><AppText {...v5("h2")} color={fg}>{(c.title ?? "?").trim().charAt(0)}</AppText></View>
      <View style={st.flex}>
        <View style={st.titleRow}>
          <AppText {...v5("label")} color={p.ink} numberOfLines={1} style={st.shrink}>{c.title ?? ""}</AppText>
          {c.student_name ? <Chip label={c.student_name} tone="muted" /> : null}
        </View>
        <AppText {...v5("caption")} color={p.text2} numberOfLines={1}>{c.last_body ?? ""}</AppText>
      </View>
      <View style={st.end}>
        <AppText {...v5("micro")} color={p.muted} numberOfLines={1}>{c.last_at ? fmtDate(c.last_at, { hour: "numeric", minute: "2-digit" }) : ""}</AppText>
        {c.unread ? <View style={[st.unread, { backgroundColor: p.primary }]}><AppText {...v5("micro")} color={p.onPrimary}>{String(c.unread)}</AppText></View> : null}
      </View>
    </Pressable>
  );
};

const mk = (p: TeacherPalette) => StyleSheet.create({
  flex: { flex: 1, minWidth: 0 },
  shrink: { flexShrink: 1 },
  pressed: { opacity: 0.86 },
  conv: { flexDirection: "row", alignItems: "center", gap: TSPACE.md, paddingHorizontal: TSPACE.md, paddingVertical: TSPACE.md, minHeight: 76 },
  convDiv: { borderTopWidth: 1, borderTopColor: p.hairline },
  avatar: { width: 48, height: 48, borderRadius: 24, alignItems: "center", justifyContent: "center" },
  titleRow: { flexDirection: "row", alignItems: "center", gap: 6, minWidth: 0 },
  end: { alignItems: "flex-end", gap: 4 },
  unread: { minWidth: 22, height: 22, borderRadius: 11, alignItems: "center", justifyContent: "center", paddingHorizontal: 5 },
});
