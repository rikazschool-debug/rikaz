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

export type TeacherCommTab = "chats" | "notifications" | "archive";

/** تصنيفات أنواع المحادثات في مركز تواصل المعلم كما في التصميم. */
const TEACHER_KINDS: Record<string, string> = { family: "أولياء الأمور", student: "الطلاب", group: "الإدارة", direct: "الإدارة" };

/** مركز تواصل المعلم: صندوق المحادثات نفسه في المنصة (inbox) والإشعارات؛ الأرقام من البيانات الفعلية. */
export function TeacherComm({ tab, onTab, onOpen, onNew, previewRows }: { previewRows?: Conversation[]; tab: TeacherCommTab; onTab: (t: TeacherCommTab) => void; onOpen: (c: Conversation) => void; onNew: () => void }) {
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
  const kinds = kindFilterItems(inbox(all, "teacher", tab === "archive"), TEACHER_KINDS);
  const chats = tab !== "notifications";
  return (
    <>
      <CommHeader title="التواصل" unread={unread} onNew={onNew} />
      {chats ? <SSearch value={search} onChange={setSearch} placeholder="ابحث في المحادثات" label="البحث في المحادثات" /> : null}
      {chats && kinds.length ? <SChips label="تصفية حسب النوع" value={kind} onChange={setKind} items={kinds} /> : null}
      {tab !== "chats" ? <SChips label="التواصل" value={tab} onChange={onTab} items={[{ key: "chats", label: "المحادثات", count: unread || undefined }, { key: "notifications", label: "الإشعارات" }, { key: "archive", label: "الأرشيف" }]} /> : null}
      {chats ? <SSection title="المحادثات" /> : null}
      {chats ? (
        <DataState loading={!previewRows && q.loading && !q.data} error={!previewRows && q.error} empty={!rows.length} emptyTitle={term ? "لا توجد نتائج مطابقة" : tab === "archive" ? "الأرشيف فارغ" : "لا توجد محادثات"} onRetry={q.reload}>
          <ConvRows rows={rows} onOpen={onOpen} />
        </DataState>
      ) : <NotificationsList />}
      {tab === "chats" && rows.length ? <Pressable onPress={() => onTab("archive")} accessibilityRole="button" style={{ flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, paddingVertical: 8 }}><Archive size={16} color="#6B7F79" /><AppText variant="caption" color="#6B7F79">المحادثات المؤرشفة</AppText></Pressable> : null}
    </>
  );
}

