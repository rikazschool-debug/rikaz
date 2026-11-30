/**
 * المجموعات الإدارية (تبويب «المجموعات» في صفحة التواصل بالويب).
 * مصدر الويب: communication.tsx (Conversations مع tab="groups").
 * المفتاح: comm_groups (عرض فقط للقراءة والمراسلة؛ الإنشاء والإدارة في «إدارة المجموعات»).
 * الفرق: لا حضور لحظي ولا اشتراك realtime؛ التحديث بالسحب.
 */
/**
 * المجموعات الإدارية (تبويب «المجموعات» في صفحة التواصل بالويب).
 * مصدر الويب: communication.tsx (Conversations مع tab="groups").
 * المفتاح: comm_groups (عرض فقط للقراءة والمراسلة؛ الإنشاء والإدارة في «إدارة المجموعات»).
 * الفرق: لا حضور لحظي ولا اشتراك realtime؛ التحديث بالسحب.
 */
import React, { useMemo, useState } from "react";
import { View } from "react-native";
import { Archive, BellOff, UsersRound } from "../../../lib/icons";
import { SChips, SSearch, SSubPage } from "../../../components/student/SKit";
import { StaffRow, type StaffTone } from "../../../components/staff/StaffKit";
import { StaffList } from "../../../components/staff/StaffKit";
import { Thread } from "../../shared/Conversations";
import { useAuth } from "../../../hooks/useAuth";
import { useLoad } from "../../../hooks/useLoad";
import { INBOX_SPECS, useRealtime } from "../../../hooks/useRealtime";
import { GROUP_TYPE_LABEL, fetchMyConvs, searchMessages, type Row } from "../../../api/staff-comm";
import { isAdminGroup } from "./caps";
import { Hint, ltr } from "./common";
import { schoolTime } from "../../../lib/studentData";
import type { Conversation } from "../../../api/family";
import { t as tt } from "../../../i18n";

export const StaffGroups: React.FC<{ onBack: () => void }> = ({ onBack }) => {
  const { active } = useAuth();
  const [all, setAll] = useState(false);
  const [box, setBox] = useState<"active" | "archive">("active");
  const [unread, setUnread] = useState(false);
  const [q, setQ] = useState("");
  const [open, setOpen] = useState<string | null>(null);
  const school = all ? null : active?.schoolId ?? null;
  const convs = useLoad(() => fetchMyConvs(school), [school]);
  useRealtime("groups-inbox", INBOX_SPECS, convs.reload);
  const term = q.trim();
  const hits = useLoad(() => (term.length >= 2 ? searchMessages(term, school) : Promise.resolve([] as Row[])), [term, school]);
  const rows = useMemo(() => (convs.data ?? []).filter((c) => {
    if (c["kind"] !== "group" || !isAdminGroup(c)) return false;
    const archived = c["archived"] || c["status"] === "archived";
    if (box === "archive" ? !archived : archived) return false;
    if (unread && !c["unread"]) return false;
    if (term && !`${c["title"]}`.includes(term) && !(hits.data ?? []).some((h) => h["conversation_id"] === c["id"])) return false;
    return true;
  }), [convs.data, box, unread, term, hits.data]);
  const current = open ? (convs.data ?? []).find((c) => c["id"] === open) : undefined;
  if (current) return <Thread conv={current as unknown as Conversation} onBack={() => { setOpen(null); convs.reload(); }} eyebrow={GROUP_TYPE_LABEL[current["group_type"]] ?? tt("groups.1")} />;
  return (
    <SSubPage title={tt("groups.2")} subtitle={tt("groups.3")} onBack={onBack} refreshing={convs.loading} onRefresh={convs.reload}>
      <SSearch value={q} onChange={setQ} placeholder={tt("groups.4")} label={tt("groups.5")} />
      <SChips label={tt("groups.6")} value={box} onChange={(v) => setBox(v as "active" | "archive")} items={[{ key: "active", label: tt("groups.2") }, { key: "archive", label: tt("groups.7") }]} />
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
        <SChips label={tt("groups.8")} value={unread ? "1" : ""} onChange={(v) => setUnread(v === "1")} items={[{ key: "", label: tt("groups.9") }, { key: "1", label: tt("groups.8") }]} />
        <SChips label={tt("groups.10")} value={all ? "1" : ""} onChange={(v) => setAll(v === "1")} items={[{ key: "", label: tt("groups.11") }, { key: "1", label: tt("groups.12") }]} />
      </View>
      {rows.length > 0 ? <Hint>{tt("groups.13", { v0: ltr(rows.length) })}</Hint> : null}
      <StaffList loading={convs.loading} error={convs.error} rows={rows} emptyTitle={box === "archive" ? tt("groups.14") : tt("groups.15")} onRetry={convs.reload} render={(c: Row) => {
        const archived = c["archived"] || c["status"] === "archived";
        const chips: { label: string; tone?: StaffTone }[] = [];
        if (c["unread"] > 0) chips.push({ label: tt("groups.16", { v0: c["unread"] }), tone: "mint" });
        if (c["muted"]) chips.push({ label: tt("groups.17"), tone: "muted" });
        if (archived) chips.push({ label: tt("groups.18"), tone: "muted" });
        return <StaffRow key={c["id"]} icon={archived ? Archive : c["muted"] ? BellOff : UsersRound} title={c["title"] ?? tt("groups.1")} chips={chips} onPress={() => setOpen(c["id"])}
          lines={[`${GROUP_TYPE_LABEL[c["group_type"]] ?? tt("groups.1")}${all && c["school_name"] ? ` • ${c["school_name"]}` : ""}${c["last_at"] ? ` • ${schoolTime(c["last_at"])}` : ""}`, c["last_body"] ?? tt("groups.19")]} />;
      }} />
      {(hits.data ?? []).length > 0 && term.length >= 2 ? <Hint>{tt("groups.20", { v0: ltr(hits.data!.length) })}</Hint> : null}
    </SSubPage>
  );
};
