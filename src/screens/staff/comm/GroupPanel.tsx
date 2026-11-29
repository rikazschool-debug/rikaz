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

const ACTION: Record<string, string> = {
  group_create: "إنشاء المجموعة", member_add: "إضافة عضو", member_remove: "إزالة عضو", member_leave: "مغادرة عضو", role_change: "تغيير دور",
  owner_transfer: "نقل الملكية", group_archive: "أرشفة", group_reopen: "إعادة فتح", settings_update: "تعديل الإعدادات", derived_add: "إضافة تلقائية من القسم",
  derived_remove: "إزالة تلقائية (خرج من القسم)", moderate_delete: "حذف رسالة بالإشراف",
};
const POST = [{ value: "all", label: "كل الأعضاء" }, { value: "moderators", label: "المشرفون فقط" }];
const HIST = [{ value: "from_join", label: "من تاريخ الانضمام" }, { value: "full", label: "التاريخ كاملًا (اختيار صريح)" }];

export const GroupPanel: React.FC<{ convId: string; myRole: string | null; onChanged: () => void }> = ({ convId, myRole, onChanged }) => {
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
    <DataState loading={conv.loading || people.loading} error={conv.error} empty={!c} emptyTitle="المجموعة غير متاحة" onRetry={refresh}>
      {c ? (
        <View style={{ gap: 12 }}>
          {ask.node}{node}
          <SCard>
            <View style={{ gap: 6 }}>
              <AppText weight="bold" color={T.ink} style={{ fontSize: 15 }}>{c["title"]}</AppText>
              {c["description"] ? <AppText color={T.text2} style={{ fontSize: 13, lineHeight: 20 }}>{c["description"]}</AppText> : null}
              <Hint>{`النوع: ${GROUP_TYPE_LABEL[c["group_type"]] ?? "—"}`}</Hint>
              <Hint>{`العضوية: ${c["membership_mode"] === "derived" ? `مشتقة تلقائيًا من قسم ${c["departments"]?.name ?? ""}` : "يدوية (لا تتغير بتغير القسم)"}`}</Hint>
              <Hint>{`النشر: ${c["post_policy"] === "all" ? "كل الأعضاء" : "المشرفون فقط"}`}</Hint>
              <Hint>{`العضو الجديد يرى: ${c["history_policy"] === "full" ? "التاريخ كاملًا" : "الرسائل من تاريخ انضمامه فقط"}`}</Hint>
              <Hint>{`المرفقات: ${c["allow_attachments"] ? "مسموحة (حسب سياسة الملفات)" : "غير مسموحة"}`}</Hint>
              <Hint>{`الحالة: ${c["status"] === "archived" ? "مؤرشفة" : "نشطة"}${c["expires_at"] ? ` • تنتهي ${ltr(c["expires_at"])}` : ""}`}</Hint>
              <StaffActions>
                {myRole && myRole !== "owner" && c["membership_mode"] === "manual" ? <StaffBtn title="مغادرة" variant="secondary" disabled={busy} onPress={async () => { if (await ask.confirm("مغادرة المجموعة؟", undefined, "مغادرة")) void call(() => leaveGroup(convId), "غادرت المجموعة"); }} /> : null}
                {isOwner ? <StaffBtn title={c["status"] === "archived" ? "إعادة فتح" : "أرشفة المجموعة"} variant="secondary" disabled={busy} onPress={() => void call(() => setGroupStatus(convId, c["status"] === "archived" ? "active" : "archived"), c["status"] === "archived" ? "أُعيد فتح المجموعة" : "أُرشفت المجموعة")} /> : null}
                {isAdmin && !edit ? <StaffBtn title="تعديل الإعدادات" variant="secondary" onPress={() => setEdit({ title: c["title"], description: c["description"] ?? "", post_policy: c["post_policy"], allow_attachments: !!c["allow_attachments"], history_policy: c["history_policy"], expires_at: c["expires_at"] ?? "" })} /> : null}
              </StaffActions>
            </View>
          </SCard>
          {isAdmin && edit ? (
            <Block title="تعديل الإعدادات">
              <TextField label="الاسم" value={edit["title"]} onChangeText={(v) => setEdit({ ...edit, title: v })} />
              <TextField label="الوصف" value={edit["description"]} onChangeText={(v) => setEdit({ ...edit, description: v })} />
              <DateField label="تاريخ الانتهاء (اختياري)" value={edit["expires_at"]} onChange={(v) => setEdit({ ...edit, expires_at: v })} placeholder="اختر التاريخ" />
              <SelectField label="من ينشر" value={edit["post_policy"]} onChange={(v) => setEdit({ ...edit, post_policy: v })} options={POST} />
              <SelectField label="تاريخ العضو الجديد" value={edit["history_policy"]} onChange={(v) => setEdit({ ...edit, history_policy: v })} options={HIST} />
              <ToggleRow label="السماح بالمرفقات" on={edit["allow_attachments"]} onChange={(v) => setEdit({ ...edit, allow_attachments: v })} />
              <Hint>تغيير «التاريخ كاملًا» ينطبق على من يُضاف بعد الحفظ. إذا عدّل مسؤول آخر الإعدادات في الوقت نفسه سيُرفض الحفظ لتعيد المحاولة على أحدث نسخة.</Hint>
              <StaffActions>
                <StaffBtn title="حفظ" disabled={busy || edit["title"].trim().length < 2} onPress={() => void run(() => updateGroupSettings(c, { title: edit["title"], description: edit["description"], post_policy: edit["post_policy"], allow_attachments: edit["allow_attachments"], history_policy: edit["history_policy"], expires_at: edit["expires_at"] || null }), "حُفظت الإعدادات", () => { setEdit(null); refresh(); })} />
                <StaffBtn title="إلغاء" variant="ghost" onPress={() => setEdit(null)} />
              </StaffActions>
            </Block>
          ) : null}
          <Block title={`الأعضاء (${ltr((people.data ?? []).length)})`}>
            {(people.data ?? []).map((p) => (
              <StaffRow key={p["user_id"]} icon={UsersRound} lines={[]} title={`${p["full_name"]}${p["user_id"] === me.data ? " (أنت)" : ""}`} chips={[{ label: p["role"] === "owner" ? "المالك" : p["role"] === "moderator" ? "مشرف" : "عضو", tone: p["role"] === "owner" ? "violet" : p["role"] === "moderator" ? "blue" : "muted" }, ...(p["source"] === "derived" ? [{ label: "تلقائي", tone: "amber" as const }] : [])]}>
                {presence.get(p["user_id"]) ? <PresenceChip p={presence.get(p["user_id"])} text={(x) => (x.online ? "متصل" : lastSeenText(x.last_seen))} /> : null}
                {isAdmin && p["role"] !== "owner" ? (
                  <StaffActions>
                    {isOwner ? <StaffBtn title={p["role"] === "moderator" ? "إلغاء الإشراف" : "تعيين مشرفًا"} variant="secondary" disabled={busy} onPress={() => void call(() => setGroupRole(convId, p["user_id"], p["role"] === "moderator" ? "member" : "moderator"), "تم تحديث الدور")} /> : null}
                    {isOwner ? <StaffBtn title="نقل الملكية" variant="secondary" disabled={busy} onPress={async () => { if (await ask.confirm(`نقل ملكية المجموعة إلى ${p["full_name"]}؟`, undefined, "نقل")) void call(() => transferGroupOwner(convId, p["user_id"]), "نُقلت الملكية"); }} /> : null}
                    {p["source"] !== "derived" && p["user_id"] !== me.data ? <StaffBtn title="إزالة" variant="ghost" disabled={busy} onPress={async () => { if (await ask.confirm(`إزالة ${p["full_name"]}؟`, "يتوقف وصوله فورًا للرسائل والبحث وطلبات التنزيل الجديدة.", "إزالة")) void call(() => removeGroupMember(convId, p["user_id"]), "أُزيل العضو"); }} /> : null}
                  </StaffActions>
                ) : null}
              </StaffRow>
            ))}
          </Block>
          {canAdd && c["membership_mode"] === "manual" && c["status"] === "active" ? (
            <Block title="إضافة أعضاء" hint={`تظهر فقط الحسابات السارية ضمن نطاق المجموعة. ${c["history_policy"] === "full" ? "سيرى المضافون التاريخ كاملًا." : "سيرى المضافون الرسائل من لحظة إضافتهم فقط."}`}>
              <PeoplePick label="إضافة أعضاء" scope={{ purpose: "group", school: c["school_id"] ?? null, org: c["org_id"] ?? null }} exclude={(people.data ?? []).map((p) => p["user_id"])} value={adding} onChange={setAdding} />
              <StaffActions><StaffBtn title={`إضافة ${adding.length ? ltr(adding.length) : ""}`} disabled={busy || !adding.length} onPress={() => void run(() => addGroupMembers(convId, adding), `أُضيف ${adding.length}`, () => { setAdding([]); refresh(); })} /></StaffActions>
            </Block>
          ) : null}
          {isAdmin ? (
            <Block title="سجل العضوية والإعدادات">
              {!(audit.data ?? []).length ? <Hint>لا توجد سجلات.</Hint> : (audit.data ?? []).map((a) => <Hint key={a["id"]}>{`${dt(a["created_at"])} — ${ACTION[a["action"]] ?? a["action"]}${a["details"]?.user ? `: ${names[a["details"].user] ?? "مستخدم"}` : ""}`}</Hint>)}
            </Block>
          ) : null}
        </View>
      ) : null}
    </DataState>
  );
};
