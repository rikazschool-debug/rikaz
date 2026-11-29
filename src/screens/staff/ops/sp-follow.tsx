// Ops (ws/14): ticket followers panel — native mirror of web FollowersPanel (support/followers.tsx).
import React, { useState } from "react";
import { StyleSheet, View } from "react-native";
import { AppText } from "../../../components/ui";
import { StaffBtn as Button, useRunner, useStaffAsk } from "../../../components/staff/StaffKit";
import { SSearch } from "../../../components/student/SKit";
import { useLoad } from "../../../hooks/useLoad";
import { supportFollowerCandidates, supportSetFollower, type Row } from "../../../api/staff-ops";
import { T } from "../../../theme/teacher";
import { OpPanel } from "./shared";
import { spRoleLabel } from "./sp-shared";

export function SpFollowersPanel({ d, userId, onChange }: { d: Row; userId: string; onChange: () => void }) {
  const t = d.ticket as Row;
  const can = d.can as Row;
  const list = (d.follower_list ?? []) as Row[];
  const open = !["closed", "cancelled"].includes(t.status);
  const [q, setQ] = useState("");
  const { busy, run, node } = useRunner();
  const ask = useStaffAsk();
  const cands = useLoad(
    () => (can.followers && open && q.trim().length >= 2 ? supportFollowerCandidates(String(t.id), q.trim()) : Promise.resolve([] as Row[])),
    [can.followers, open, q, t.id],
  );

  const set = (user: string, on: boolean, name?: string) =>
    void (async () => {
      if (!on && !(await ask.confirm(user === userId ? "إلغاء متابعتك لهذه التذكرة؟" : `إزالة ${name ?? "المتابع"} من المتابعين؟ يتوقف اطلاعه وتنبيهاته فورًا.`))) return;
      await run(async () => {
        await supportSetFollower(String(t.id), user, on);
        setQ("");
        onChange();
      }, on ? "أُضيف المتابع" : "أُزيل المتابع");
    })();

  if (t.scope !== "school" || (!list.length && !can.followers && !can.follow)) return null;
  const meFollowing = list.some((f) => f.user_id === userId);

  return (
    <OpPanel title="المتابعون">
      {node}
      <AppText variant="micro" color={T.text2}>يطّلعون على التذكرة وردودها العلنية ومرفقاتها وتصلهم التنبيهات، دون رد أو معالجة.</AppText>
      {can.follow && !meFollowing && open && t.assignee !== userId && t.requester !== userId ? (
        <Button title="متابعة التذكرة" variant="secondary" disabled={busy} onPress={() => set(userId, true)} />
      ) : null}
      {list.length ? (
        <View style={st.followers}>
          {list.map((f) => (
            <View key={String(f.user_id)} style={st.follower}>
              <AppText color={T.ink} style={{ fontSize: 12.5 }}>{f.name}{f.role ? ` · ${spRoleLabel(String(f.role))}` : ""}</AppText>
              {can.followers || f.user_id === userId ? (
                <Button title="إزالة" variant="secondary" disabled={busy} onPress={() => set(String(f.user_id), false, String(f.name))} />
              ) : null}
            </View>
          ))}
        </View>
      ) : (
        <AppText variant="micro" color={T.text2}>لا يوجد متابعون.</AppText>
      )}
      {can.followers && open ? (
        <View style={{ gap: 6 }}>
          <AppText variant="label" color={T.ink}>إضافة متابع من موظفي الفرع</AppText>
          <SSearch value={q} onChange={setQ} placeholder="ابحث بالاسم أو جزء منه (حرفان على الأقل)" label="إضافة متابع" />
          {(cands.data ?? []).map((c) => (
            <Button key={String(c.user_id)} variant="secondary" disabled={busy}
              title={`${c.name} · ${spRoleLabel(String(c.role))} · ${c.dept_name ?? "بلا قسم"} · ${c.school_name}`}
              onPress={() => set(String(c.user_id), true)} />
          ))}
          {q.trim().length >= 2 && !cands.loading && !(cands.data ?? []).length ? (
            <AppText variant="micro" color={T.text2}>لا يوجد مؤهلون بهذا الاسم في فرع التذكرة.</AppText>
          ) : null}
        </View>
      ) : null}
      {ask.node}
    </OpPanel>
  );
}

const st = StyleSheet.create({
  followers: { flexDirection: "row", flexWrap: "wrap", gap: 6 },
  follower: { flexDirection: "row", alignItems: "center", gap: 8, backgroundColor: T.well, borderRadius: 999, paddingHorizontal: 12, paddingVertical: 6 },
});
