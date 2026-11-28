import React, { useState } from "react";
import { StyleSheet, View } from "react-native";
import { Archive } from "lucide-react-native";
import { DataState } from "../../components/StudentKit";
import { SChips, SSearch, SSection } from "../../components/student/SKit";
import { CommHeader, ConvRows } from "../../components/CommKit";
import { tStyles } from "../../components/teacher/TKit";
import { GRow } from "../../components/guardian/GKit";
import { kindFilterItems, matchKind } from "../../lib/convKinds";
import { fetchConversations, inbox, type Conversation } from "../../api/family";
import { useAuth } from "../../hooks/useAuth";
import { useLoad } from "../../hooks/useLoad";
import { NotificationsList } from "../shared/Notifications";

export type TeacherCommTab = "chats" | "notifications" | "archive";

/** مركز تواصل المعلم: صندوق المحادثات نفسه في المنصة (inbox) والإشعارات؛ الأرقام من البيانات الفعلية. */
export function TeacherComm({ tab, onTab, onOpen, onNew }: { tab: TeacherCommTab; onTab: (t: TeacherCommTab) => void; onOpen: (c: Conversation) => void; onNew: () => void }) {
  const { active } = useAuth();
  const [search, setSearch] = useState("");
  const [kind, setKind] = useState("all");
  const q = useLoad(() => fetchConversations(active?.schoolId ?? ""), [active?.schoolId]);
  const live = inbox(q.data ?? [], "teacher", false);
  const unread = live.reduce((n, c) => n + (c.unread ?? 0), 0);
  const term = search.trim();
  const rows = inbox(q.data ?? [], "teacher", tab === "archive").filter((c) => matchKind(c, kind) && (!term || [c.title, c.student_name, c.last_body].some((v) => (v ?? "").includes(term))));
  const kinds = kindFilterItems(inbox(q.data ?? [], "teacher", tab === "archive"));
  const chats = tab !== "notifications";
  return (
    <>
      <CommHeader title="التواصل" unread={unread} onNew={onNew} />
      {chats ? <SSearch value={search} onChange={setSearch} placeholder="ابحث في المحادثات" label="البحث في المحادثات" /> : null}
      {chats && kinds.length ? <SChips label="تصفية حسب النوع" value={kind} onChange={setKind} items={kinds} /> : null}
      <SChips label="التواصل" value={tab} onChange={onTab} items={[{ key: "chats", label: "المحادثات", count: unread || undefined }, { key: "notifications", label: "الإشعارات" }, { key: "archive", label: "الأرشيف" }]} />
      {chats ? <SSection title="المحادثات" /> : null}
      {chats ? (
        <DataState loading={q.loading && !q.data} error={q.error} empty={!rows.length} emptyTitle={term ? "لا توجد نتائج مطابقة" : tab === "archive" ? "الأرشيف فارغ" : "لا توجد محادثات"} onRetry={q.reload}>
          <ConvRows rows={rows} onOpen={onOpen} />
        </DataState>
      ) : <NotificationsList />}
      {tab === "chats" ? <View style={tStyles.list}><GRow first icon={Archive} title="المحادثات المؤرشفة" onPress={() => onTab("archive")} /></View> : null}
    </>
  );
}

