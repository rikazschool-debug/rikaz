// Ops (ws/14): ticket followers panel — native mirror of web FollowersPanel (support/followers.tsx).
import React, { useState } from "react";
import { StyleSheet, View } from "react-native";
import { AppText } from "../../../components/ui";
import { StaffBtn as Button, useRunner, useStaffAsk } from "../../../components/staff/StaffKit";
import { SSearch } from "../../../components/student/SKit";
import { useLoad } from "../../../hooks/useLoad";
import { supportFollowerCandidates, supportSetFollower, type Row } from "../../../api/staff-ops";
import { useTheme } from "../../../theme/ThemeProvider";
import { useT } from "../../../i18n";
import { OpPanel } from "./shared";
import { spRoleLabel } from "./sp-shared";

export function SpFollowersPanel({ d, userId, onChange }: { d: Row; userId: string; onChange: () => void }) {
  const tr = useT();
  const th = useTheme();
  const tk = d.ticket as Row;
  const can = d.can as Row;
  const list = (d.follower_list ?? []) as Row[];
  const open = !["closed", "cancelled"].includes(tk.status);
  const [q, setQ] = useState("");
  const { busy, run, node } = useRunner();
  const ask = useStaffAsk();
  const cands = useLoad(
    () => (can.followers && open && q.trim().length >= 2 ? supportFollowerCandidates(String(tk.id), q.trim()) : Promise.resolve([] as Row[])),
    [can.followers, open, q, tk.id],
  );

  const set = (user: string, on: boolean, name?: string) =>
    void (async () => {
      if (!on && !(await ask.confirm(user === userId ? tr("sp.fo.confirmSelf") : tr("sp.fo.confirmOther", { name: name ?? tr("sp.fo.theFollower") })))) return;
      await run(async () => {
        await supportSetFollower(String(tk.id), user, on);
        setQ("");
        onChange();
      }, on ? tr("sp.fo.added") : tr("sp.fo.removed"));
    })();

  if (tk.scope !== "school" || (!list.length && !can.followers && !can.follow)) return null;
  const meFollowing = list.some((f) => f.user_id === userId);

  return (
    <OpPanel title={tr("sp.fo.title")}>
      {node}
      <AppText variant="micro" color={th.s.text2}>{tr("sp.fo.note")}</AppText>
      {can.follow && !meFollowing && open && tk.assignee !== userId && tk.requester !== userId ? (
        <Button title={tr("sp.fo.follow")} variant="secondary" disabled={busy} onPress={() => set(userId, true)} />
      ) : null}
      {list.length ? (
        <View style={st(th).followers}>
          {list.map((f) => (
            <View key={String(f.user_id)} style={st(th).follower}>
              <AppText color={th.s.ink} style={{ fontSize: 12.5 }}>{f.name}{f.role ? ` · ${spRoleLabel(String(f.role))}` : ""}</AppText>
              {can.followers || f.user_id === userId ? (
                <Button title={tr("sp.fo.remove")} variant="secondary" disabled={busy} onPress={() => set(String(f.user_id), false, String(f.name))} />
              ) : null}
            </View>
          ))}
        </View>
      ) : (
        <AppText variant="micro" color={th.s.text2}>{tr("sp.fo.none")}</AppText>
      )}
      {can.followers && open ? (
        <View style={{ gap: 6 }}>
          <AppText variant="label" color={th.s.ink}>{tr("sp.fo.addLabel")}</AppText>
          <SSearch value={q} onChange={setQ} placeholder={tr("sp.fo.searchPh")} label={tr("sp.fo.addLbl2")} />
          {(cands.data ?? []).map((c) => (
            <Button key={String(c.user_id)} variant="secondary" disabled={busy}
              title={`${c.name} · ${spRoleLabel(String(c.role))} · ${c.dept_name ?? tr("sp.ro.noDeptShort")} · ${c.school_name}`}
              onPress={() => set(String(c.user_id), true)} />
          ))}
          {q.trim().length >= 2 && !cands.loading && !(cands.data ?? []).length ? (
            <AppText variant="micro" color={th.s.text2}>{tr("sp.fo.noCands")}</AppText>
          ) : null}
        </View>
      ) : null}
      {ask.node}
    </OpPanel>
  );
}

const st = (th: ReturnType<typeof useTheme>) => StyleSheet.create({
  followers: { flexDirection: "row", flexWrap: "wrap", gap: 6 },
  follower: { flexDirection: "row", alignItems: "center", gap: 8, backgroundColor: th.s.well, borderRadius: 999, paddingHorizontal: 12, paddingVertical: 6 },
});
