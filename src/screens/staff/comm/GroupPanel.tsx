/**
 * لوحة المجموعة (الإعدادات، الأعضاء، الأدوار، الإضافة، السجل).
 * مصدر الويب: src/components/comm/group-panel.tsx. الصلاحية الفعلية يحكم بها الخادم؛ الواجهة تخفي ما لا يملكه المستخدم.
 * مفاتيح: comm_manage للدخول؛ إضافة الأعضاء لمالك المؤسسة أو مدير هذه المدرسة (add_group_members) فقط.
 */
/**
 * لوحة المجموعة (الإعدادات، الأعضاء، الأدوار، الإضافة، السجل).
 * مصدر الويب: src/components/comm/group-panel.tsx. الصلاحية الفعلية يحكم بها الخادم؛ الواجهة تخفي ما لا يملكه المستخدم.
 * مفاتيح: comm_manage للدخول؛ إضافة الأعضاء لمالك المؤسسة أو مدير هذه المدرسة (add_group_members) فقط.
 */
import React, { useState } from "react";
import { View } from "react-native";
import { SCard } from "../../../components/student/SKit";
import { AppText, TextField } from "../../../components/ui";
import { DateField } from "../../../components/DateField";
import { SelectField } from "../../../components/SelectField";
import { StaffActions, StaffBtn, StaffRow, useStaffAsk } from "../../../components/staff/StaffKit";
import { UsersRound } from "../../../lib/icons";
import { DataState } from "../../../components/StudentKit";
import { useAuth } from "../../../hooks/useAuth";
import { lastSeenText, usePresenceConv } from "../../../hooks/usePresence";
import { useLoad } from "../../../hooks/useLoad";
import { useStaffCan } from "../../../hooks/useStaffCan";
import { T } from "../../../theme/teacher";
import { GROUP_TYPE_LABEL, addGroupMembers, fetchGroup, fetchGroupAudit, fetchGroupPeople, fetchPresenceConv, leaveGroup, myId, removeGroupMember, setGroupRole, setGroupStatus, transferGroupOwner, updateGroupSettings, type Row } from "../../../api/staff-comm";
import { canAddGroupMembers } from "./caps";
import { Block, Hint, PresenceChip, ToggleRow, dt, ltr, useRun } from "./common";
import { PeoplePick } from "./PeoplePick";
import { t as tt } from "../../../i18n";
import { lazy } from "../../../i18n/wp7.lazy";

import { useTheme, type Theme } from "../../../theme/ThemeProvider";
const ACTION: Record<string, string> = lazy(() => ({
  group_create: tt("gPanel.1"), member_add: tt("gPanel.2"), member_remove: tt("gPanel.3"), member_leave: tt("gPanel.4"), role_change: tt("gPanel.5"),
  owner_transfer: tt("gPanel.6"), group_archive: tt("gPanel.7"), group_reopen: tt("gPanel.8"), settings_update: tt("gPanel.9"), derived_add: tt("gPanel.10"),
  derived_remove: tt("gPanel.11"), moderate_delete: tt("gPanel.12"),
}));
const POST = lazy(() => ([{ value: "all", label: tt("gPanel.13") }, { value: "moderators", label: tt("gPanel.14") }]));
const HIST = lazy(() => ([{ value: "from_join", label: tt("gPanel.15") }, { value: "full", label: tt("gPanel.16") }]));

export const GroupPanel: React.FC<{ convId: string; myRole: string | null; onChanged: () => void }> = ({ convId, myRole, onChanged }) => { const th = useTheme(); const T = th.s; 
  const { active } = useAuth();
  const cap = useStaffCan();
  const ask = useStaffAsk();
  const { busy, run, node } = useRun();
  const conv = useLoad(() => fetchGroup(convId), [convId]);
  const people = useLoad(() => fetchGroupPeople(convId), [convId]);
  const presence = usePresenceConv(convId, fetchPresenceConv);
  const audit = useLoad(() => fetchGroupAudit(convId), [convId]);
  const me = useLoad(() => myId(), []);
  const [adding, setAdding] = useState<string[]>([]);
  const [edit, setEdit] = useState<Row | null>(null);
  const refresh = () => { conv.reload(); people.reload(); audit.reload(); onChanged(); };
  const call = (fn: () => Promise<unknown>, ok: string) => run(fn, ok, refresh);
  const c = conv.data;
  const isAdmin = myRole === "owner" || myRole === "moderator" || myRole === null;
  const isOwner = myRole === "owner" || myRole === null;
  const canAdd = !!c && !!active && canAddGroupMembers(cap.role, { orgId: active.orgId ?? null, schoolId: active.schoolId ?? null }, c);
  const names: Record<string, string> = Object.fromEntries((people.data ?? []).map((p) => [p["user_id"], p["full_name"]]));
  return (
    <DataState loading={conv.loading || people.loading} error={conv.error} empty={!c} emptyTitle={tt("gPanel.17")} onRetry={refresh}>
      {c ? (
        <View style={{ gap: 12 }}>
          {ask.node}{node}
          <SCard>
            <View style={{ gap: 6 }}>
              <AppText weight="bold" color={T.ink} style={{ fontSize: 15 }}>{c["title"]}</AppText>
              {c["description"] ? <AppText color={T.text2} style={{ fontSize: 13, lineHeight: 20 }}>{c["description"]}</AppText> : null}
              <Hint>{tt("gPanel.18", { v0: GROUP_TYPE_LABEL[c["group_type"]] ?? "—" })}</Hint>
              <Hint>{tt("gPanel.21", { v0: c["membership_mode"] === "derived" ? tt("gPanel.19", { v0: c["departments"]?.name ?? "" }) : tt("gPanel.20") })}</Hint>
              <Hint>{tt("gPanel.22", { v0: c["post_policy"] === "all" ? tt("gPanel.13") : tt("gPanel.14") })}</Hint>
              <Hint>{tt("gPanel.25", { v0: c["history_policy"] === "full" ? tt("gPanel.23") : tt("gPanel.24") })}</Hint>
              <Hint>{tt("gPanel.28", { v0: c["allow_attachments"] ? tt("gPanel.26") : tt("gPanel.27") })}</Hint>
              <Hint>{tt("gPanel.32", { v0: c["status"] === "archived" ? tt("gPanel.29") : tt("gPanel.30"), v1: c["expires_at"] ? tt("gPanel.31", { v0: ltr(c["expires_at"]) }) : "" })}</Hint>
              <StaffActions>
                {myRole && myRole !== "owner" && c["membership_mode"] === "manual" ? <StaffBtn title={tt("gPanel.33")} variant="secondary" disabled={busy} onPress={async () => { if (await ask.confirm(tt("gPanel.34"), undefined, tt("gPanel.33"))) void call(() => leaveGroup(convId), tt("gPanel.35")); }} /> : null}
                {isOwner ? <StaffBtn title={c["status"] === "archived" ? tt("gPanel.8") : tt("gPanel.36")} variant="secondary" disabled={busy} onPress={() => void call(() => setGroupStatus(convId, c["status"] === "archived" ? "active" : "archived"), c["status"] === "archived" ? tt("gPanel.37") : tt("gPanel.38"))} /> : null}
                {isAdmin && !edit ? <StaffBtn title={tt("gPanel.9")} variant="secondary" onPress={() => setEdit({ title: c["title"], description: c["description"] ?? "", post_policy: c["post_policy"], allow_attachments: !!c["allow_attachments"], history_policy: c["history_policy"], expires_at: c["expires_at"] ?? "" })} /> : null}
              </StaffActions>
            </View>
          </SCard>
          {isAdmin && edit ? (
            <Block title={tt("gPanel.9")}>
              <TextField label={tt("gPanel.39")} value={edit["title"]} onChangeText={(v) => setEdit({ ...edit, title: v })} />
              <TextField label={tt("gPanel.40")} value={edit["description"]} onChangeText={(v) => setEdit({ ...edit, description: v })} />
              <DateField label={tt("gPanel.41")} value={edit["expires_at"]} onChange={(v) => setEdit({ ...edit, expires_at: v })} placeholder={tt("gPanel.42")} />
              <SelectField label={tt("gPanel.43")} value={edit["post_policy"]} onChange={(v) => setEdit({ ...edit, post_policy: v })} options={POST} />
              <SelectField label={tt("gPanel.44")} value={edit["history_policy"]} onChange={(v) => setEdit({ ...edit, history_policy: v })} options={HIST} />
              <ToggleRow label={tt("gPanel.45")} on={edit["allow_attachments"]} onChange={(v) => setEdit({ ...edit, allow_attachments: v })} />
              <Hint>{tt("gPanel.46")}</Hint>
              <StaffActions>
                <StaffBtn title={tt("gPanel.47")} disabled={busy || edit["title"].trim().length < 2} onPress={() => void run(() => updateGroupSettings(c, { title: edit["title"], description: edit["description"], post_policy: edit["post_policy"], allow_attachments: edit["allow_attachments"], history_policy: edit["history_policy"], expires_at: edit["expires_at"] || null }), tt("gPanel.48"), () => { setEdit(null); refresh(); })} />
                <StaffBtn title={tt("gPanel.49")} variant="ghost" onPress={() => setEdit(null)} />
              </StaffActions>
            </Block>
          ) : null}
          <Block title={tt("gPanel.50", { v0: ltr((people.data ?? []).length) })}>
            {(people.data ?? []).map((p) => (
              <StaffRow key={p["user_id"]} icon={UsersRound} lines={[]} title={`${p["full_name"]}${p["user_id"] === me.data ? tt("gPanel.51") : ""}`} chips={[{ label: p["role"] === "owner" ? tt("gPanel.52") : p["role"] === "moderator" ? tt("gPanel.53") : tt("gPanel.54"), tone: p["role"] === "owner" ? "violet" : p["role"] === "moderator" ? "blue" : "muted" }, ...(p["source"] === "derived" ? [{ label: tt("gPanel.55"), tone: "amber" as const }] : [])]}>
                {presence.get(p["user_id"]) ? <PresenceChip p={presence.get(p["user_id"])} text={(x) => (x.online ? tt("gPanel.56") : lastSeenText(x.last_seen))} /> : null}
                {isAdmin && p["role"] !== "owner" ? (
                  <StaffActions>
                    {isOwner ? <StaffBtn title={p["role"] === "moderator" ? tt("gPanel.57") : tt("gPanel.58")} variant="secondary" disabled={busy} onPress={() => void call(() => setGroupRole(convId, p["user_id"], p["role"] === "moderator" ? "member" : "moderator"), tt("gPanel.59"))} /> : null}
                    {isOwner ? <StaffBtn title={tt("gPanel.6")} variant="secondary" disabled={busy} onPress={async () => { if (await ask.confirm(tt("gPanel.60", { v0: p["full_name"] }), undefined, tt("gPanel.61"))) void call(() => transferGroupOwner(convId, p["user_id"]), tt("gPanel.62")); }} /> : null}
                    {p["source"] !== "derived" && p["user_id"] !== me.data ? <StaffBtn title={tt("gPanel.63")} variant="ghost" disabled={busy} onPress={async () => { if (await ask.confirm(tt("gPanel.64", { v0: p["full_name"] }), tt("gPanel.65"), tt("gPanel.63"))) void call(() => removeGroupMember(convId, p["user_id"]), tt("gPanel.66")); }} /> : null}
                  </StaffActions>
                ) : null}
              </StaffRow>
            ))}
          </Block>
          {canAdd && c["membership_mode"] === "manual" && c["status"] === "active" ? (
            <Block title={tt("gPanel.67")} hint={tt("gPanel.70", { v0: c["history_policy"] === "full" ? tt("gPanel.68") : tt("gPanel.69") })}>
              <PeoplePick label={tt("gPanel.67")} scope={{ purpose: "group", school: c["school_id"] ?? null, org: c["org_id"] ?? null }} exclude={(people.data ?? []).map((p) => p["user_id"])} value={adding} onChange={setAdding} />
              <StaffActions><StaffBtn title={tt("gPanel.71", { v0: adding.length ? ltr(adding.length) : "" })} disabled={busy || !adding.length} onPress={() => void run(() => addGroupMembers(convId, adding), tt("gPanel.72", { length: adding.length }), () => { setAdding([]); refresh(); })} /></StaffActions>
            </Block>
          ) : null}
          {isAdmin ? (
            <Block title={tt("gPanel.73")}>
              {!(audit.data ?? []).length ? <Hint>{tt("gPanel.74")}</Hint> : (audit.data ?? []).map((a) => <Hint key={a["id"]}>{`${dt(a["created_at"])} — ${ACTION[a["action"]] ?? a["action"]}${a["details"]?.user ? `: ${names[a["details"].user] ?? tt("gPanel.75")}` : ""}`}</Hint>)}
            </Block>
          ) : null}
        </View>
      ) : null}
    </DataState>
  );
};
