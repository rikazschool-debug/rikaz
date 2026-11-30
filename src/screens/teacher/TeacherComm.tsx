import React, { useState } from "react";
import { Pressable, View } from "react-native";
import { Archive } from "../../lib/icons";
import { AppText } from "../../components/ui";
import { DataState } from "../../components/StudentKit";
import { SChips, SSearch, SSection } from "../../components/student/SKit";
import { CommHeader, ConvRows } from "../../components/CommKit";
import { kindFilterItems, matchKind } from "../../lib/convKinds";
import { fetchConversations, inbox, type Conversation } from "../../api/family";
import { useAuth } from "../../hooks/useAuth";
import { useLoad } from "../../hooks/useLoad";
import { INBOX_SPECS, useRealtime } from "../../hooks/useRealtime";
import { NotificationsList } from "../shared/Notifications";
import { t as tr } from "../../i18n";
import { useTheme, type Theme } from "../../theme/ThemeProvider";
import { dk } from "../../theme/dk";

export type TeacherCommTab = "chats" | "notifications" | "archive";

/** تصنيفات أنواع المحادثات في مركز تواصل المعلم كما في التصميم. */
const TEACHER_KINDS_f = (): Record<string, string> => ({ family: tr("wp10.TeacherComm.1"), student: tr("wp10.TeacherComm.2"), group: tr("wp10.TeacherComm.3"), direct: tr("wp10.TeacherComm.3") });

/** مركز تواصل المعلم: صندوق المحادثات نفسه في المنصة (inbox) والإشعارات؛ الأرقام من البيانات الفعلية. */
export function TeacherComm({ tab, onTab, onOpen, onNew, previewRows }: { previewRows?: Conversation[]; tab: TeacherCommTab; onTab: (t: TeacherCommTab) => void; onOpen: (c: Conversation) => void; onNew: () => void }) {
  const th = useTheme();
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
  const kinds = kindFilterItems(inbox(all, "teacher", tab === "archive"), TEACHER_KINDS_f());
  const chats = tab !== "notifications";
  return (
    <>
      <CommHeader title={tr("wp10.TeacherComm.4")} unread={unread} onNew={onNew} />
      {chats ? <SSearch value={search} onChange={setSearch} placeholder={tr("wp10.TeacherComm.5")} label={tr("wp10.TeacherComm.6")} /> : null}
      {chats && kinds.length ? <SChips label={tr("wp10.TeacherComm.7")} value={kind} onChange={setKind} items={kinds} /> : null}
      {tab !== "chats" ? <SChips label={tr("wp10.TeacherComm.4")} value={tab} onChange={onTab} items={[{ key: "chats", label: tr("wp10.TeacherComm.8"), count: unread || undefined }, { key: "notifications", label: tr("wp10.TeacherComm.9") }, { key: "archive", label: tr("wp10.TeacherComm.10") }]} /> : null}
      {chats ? <SSection title={tr("wp10.TeacherComm.8")} /> : null}
      {chats ? (
        <DataState loading={!previewRows && q.loading && !q.data} error={!previewRows && q.error} empty={!rows.length} emptyTitle={term ? tr("wp10.TeacherComm.11") : tab === "archive" ? tr("wp10.TeacherComm.12") : tr("wp10.TeacherComm.13")} onRetry={q.reload}>
          <ConvRows rows={rows} onOpen={onOpen} />
        </DataState>
      ) : <NotificationsList />}
      {tab === "chats" && rows.length ? <Pressable onPress={() => onTab("archive")} accessibilityRole="button" style={{ flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, paddingVertical: 8 }}><Archive size={16} color={dk(th, "#6B7F79", "fg")} /><AppText variant="caption" color={dk(th, "#6B7F79", "fg")}>{tr("wp10.TeacherComm.14")}</AppText></Pressable> : null}
    </>
  );
}

