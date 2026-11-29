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
  if (current) return <Thread conv={current as unknown as Conversation} onBack={() => { setOpen(null); convs.reload(); }} eyebrow={GROUP_TYPE_LABEL[current["group_type"]] ?? "مجموعة"} />;
  return (
    <SSubPage title="المجموعات" subtitle="المجموعات الإدارية المصرّح لك بها. مجموعات الفصول داخل الفصول الافتراضية." onBack={onBack} refreshing={convs.loading} onRefresh={convs.reload}>
      <SSearch value={q} onChange={setQ} placeholder="بحث في المجموعات والرسائل" label="بحث في المجموعات" />
      <SChips label="الصندوق" value={box} onChange={(v) => setBox(v as "active" | "archive")} items={[{ key: "active", label: "المجموعات" }, { key: "archive", label: "الأرشيف" }]} />
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
        <SChips label="غير المقروء" value={unread ? "1" : ""} onChange={(v) => setUnread(v === "1")} items={[{ key: "", label: "كل الرسائل" }, { key: "1", label: "غير المقروء" }]} />
        <SChips label="المدارس" value={all ? "1" : ""} onChange={(v) => setAll(v === "1")} items={[{ key: "", label: "هذه المدرسة" }, { key: "1", label: "كل مدارسي" }]} />
      </View>
      {rows.length > 0 ? <Hint>{`${ltr(rows.length)} مجموعة`}</Hint> : null}
      <StaffList loading={convs.loading} error={convs.error} rows={rows} emptyTitle={box === "archive" ? "الأرشيف فارغ" : "لا توجد مجموعات"} onRetry={convs.reload} render={(c: Row) => {
        const archived = c["archived"] || c["status"] === "archived";
        const chips: { label: string; tone?: StaffTone }[] = [];
        if (c["unread"] > 0) chips.push({ label: `${c["unread"]} غير مقروءة`, tone: "mint" });
        if (c["muted"]) chips.push({ label: "مكتومة", tone: "muted" });
        if (archived) chips.push({ label: "مؤرشفة", tone: "muted" });
        return <StaffRow key={c["id"]} icon={archived ? Archive : c["muted"] ? BellOff : UsersRound} title={c["title"] ?? "مجموعة"} chips={chips} onPress={() => setOpen(c["id"])}
          lines={[`${GROUP_TYPE_LABEL[c["group_type"]] ?? "مجموعة"}${all && c["school_name"] ? ` • ${c["school_name"]}` : ""}${c["last_at"] ? ` • ${schoolTime(c["last_at"])}` : ""}`, c["last_body"] ?? "لا رسائل بعد"]} />;
      }} />
      {(hits.data ?? []).length > 0 && term.length >= 2 ? <Hint>{`رسائل مطابقة: ${ltr(hits.data!.length)}`}</Hint> : null}
    </SSubPage>
  );
};
