import { useTheme, type Theme } from "../../theme/ThemeProvider";
import { ActivityIndicator } from "react-native";
import { INBOX_SPECS, useRealtime } from "../../hooks/useRealtime";
import { schoolDay } from "../../lib/chatDay";
import { ConvAttachments } from "./ConvAttachments";
import { lastSeenText, usePresenceMyConvs } from "../../hooks/usePresence";
import { ScaledTextInput } from "../../components/Scaled";
import { useStaffAsk } from "../../components/staff/StaffKit";
import React, { useEffect, useRef, useState } from "react";
import { Image, Pressable, StyleSheet, TextInput, View, type StyleProp, type TextStyle } from "react-native";
import { Briefcase, Check, Home, MessageCircle, MoreVertical, Pencil, Pin, Plus, Search, Send, Users, X } from "../../lib/icons"
import { AppText, Button, Notice, TextField } from "../../components/ui";
import { Chips, DataState, Panel, Pill, SubScreen } from "../../components/StudentKit";
import { SubScreen as TSubScreen } from "../../components/teacher/TInner";
import { GradButton } from "../../components/entry/EntryKit";
import { SSection, SSearch } from "../../components/student/SKit";
import {
  fetchConversations, fetchGuardianContacts, fetchGuardianLinks, fetchMessages, fetchStudentContacts, inbox, KIND_LABEL,
  markConversationRead, newKey, sendMessage, fetchChatLimits, uploadChatFile, uploadVoice, type ChatLimits, startFamilyConversation, startStudentConversation, fetchTeacherStudents, fetchFamilyContacts, fetchStaffDirectory, startDirectConversation, myUserId, type Contact, type Conversation, type Message,
} from "../../api/family";
import { reportMessage, fetchMyBlocks, blockUser, unblockUser, type BlockLists } from "../../api/family";
import { blockState } from "../../lib/blocks";
import { classGroupReadOnly } from "../../lib/classGroups";
import { fetchPeerAvatarUrl } from "../../api/avatar";
import { classGroupSuccessor, coSenderLabels, deleteMessage, editMessage, pinMessage, setMemberPrefs, csCommMe, csStartConversation, startXbranchConversation, xbGet, peoplePick, peoplePickByIds, type Row } from "../../api/staff-comm";
import { AttachBar, MessageFiles, PendingList, VoiceRecorder, type PickedFile, type VoiceClip } from "./ChatMedia";
import { useAuth } from "../../hooks/useAuth";
import { errorText, useLoad } from "../../hooks/useLoad";
import { schoolClock, schoolTime } from "../../lib/studentData";
import { FONTS, SPACING } from "../../theme/tokens";
import { tintPair } from "../../theme/palettes";
import { dk } from "../../theme/dk";
import { useT, t as tI18n } from "../../i18n";
import { translate } from "../../i18n/core";
import { lazyRecord } from "../../i18n/lazy";
import { useStartAlign } from "../../i18n/rtl";

// أدوار الموظفين وأنواع المحادثات: تسميات عرض من قاموس wpx2 (النص العربي نفسه) لأن ملفات api خارج نطاق هذه الحزمة.
const ROLE_L = lazyRecord("wpx2.conv", ["roleOrgOwner", "rolePrincipal", "roleVicePrincipal", "roleDeptHead", "roleSupervisor", "roleStudentAffairs", "roleTeacher", "roleStudent", "roleGuardian", "roleCounselor", "roleNurse", "roleSecurity"] as const);
const ROLE_LK: Record<string, keyof typeof ROLE_L> = { org_owner: "roleOrgOwner", principal: "rolePrincipal", vice_principal: "roleVicePrincipal", dept_head: "roleDeptHead", supervisor: "roleSupervisor", student_affairs: "roleStudentAffairs", teacher: "roleTeacher", student: "roleStudent", guardian: "roleGuardian", counselor: "roleCounselor", nurse: "roleNurse", security: "roleSecurity" };
const roleLabel = (r: string) => ROLE_L[ROLE_LK[r] ?? ""] ?? r;
const KIND_L = lazyRecord("wpx2.conv", ["kindFamily", "kindDirect", "kindGroup", "kindStudent"] as const);
const KIND_LK: Record<string, keyof typeof KIND_L> = { family: "kindFamily", direct: "kindDirect", group: "kindGroup", student: "kindStudent" };
const kindLabel = (k: string) => KIND_L[KIND_LK[k] ?? ""] ?? KIND_LABEL[k] ?? "";

type Role = "student" | "guardian";

/** ألوان هادئة متناوبة لأيقونات الأسماء في القائمة. */
const AVATAR_TINTS = [{ bg: "#E8F5F1", fg: "#0F5145" }, { bg: "#E0ECFF", fg: "#1E3A8A" }, { bg: "#FEF3C7", fg: "#B45309" }, { bg: "#EDE9FE", fg: "#5B21B6" }];

/** صورة الطرف الآخر: تظهر عندما يعيد الخادم avatar_path وينجح توقيعه، وإلا حرف الاسم (خادم قديم أو رفض التخزين). */
const PeerAvatar: React.FC<{ path: string | null | undefined; title: string | null | undefined; size: number; tint: { bg: string; fg: string }; strip?: boolean; weight?: "bold" | "extrabold"; textStyle?: StyleProp<TextStyle> }> = ({ path, title, size, tint, strip, weight, textStyle }) => {
  const [url, setUrl] = useState<string | null>(null);
  const [broken, setBroken] = useState(false);
  useEffect(() => {
    setUrl(null); setBroken(false);
    if (!path) return;
    let live = true;
    fetchPeerAvatarUrl(path).then((u) => { if (live && u) setUrl(u); }).catch(() => undefined);
    return () => { live = false; };
  }, [path]);
  if (url && !broken) return <Image source={{ uri: url }} onError={() => setBroken(true)} style={{ width: size, height: size, borderRadius: size / 2 }} resizeMode="cover" accessibilityLabel={tI18n("avatar.alt")} />;
  const t = String(title ?? tI18n("r1102.conv.fallbackInitial"));
  const initial = (strip ? t.replace(/^أ\.\s*/, "") : t).trim().charAt(0) || tI18n("r1102.conv.fallbackInitial");
  return <View style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: tint.bg, alignItems: "center", justifyContent: "center" }}><AppText weight={weight ?? "bold"} color={tint.fg} style={textStyle}>{initial}</AppText></View>;
};

/** قائمة المحادثات (الوارد/الأرشيف) مع زر محادثة جديدة. */
export const ConversationList: React.FC<{ role: Role | "teacher"; onOpen: (c: Conversation) => void; onNew?: () => void }> = ({ role, onOpen, onNew }) => {
  const tr = useT();
  const th = useTheme(); const styles = use_styles(th);
  const { active } = useAuth();
  const [box, setBox] = useState<"inbox" | "archive">("inbox");
  const q = useLoad(() => fetchConversations(active?.schoolId ?? ""), [active?.schoolId]);
  const pres = usePresenceMyConvs(active?.schoolId ?? "");
  useRealtime("inbox", INBOX_SPECS, q.reload);
  const [blocks, setBlocks] = useState<BlockLists | null>(null);
  useEffect(() => { if (!active?.schoolId) return; void fetchMyBlocks(active.schoolId).then(setBlocks).catch(() => setBlocks(null)); }, [active?.schoolId]);
  const [term, setTerm] = useState("");
  const all = inbox(q.data ?? [], role, box === "archive");
  const t = term.trim();
  const rows = t ? all.filter((c) => `${c.title ?? ""} ${c.student_name ?? ""} ${c.last_body ?? ""}`.includes(t)) : all;
  return (
    <View style={styles.gap}>
      <SSearch value={term} onChange={setTerm} placeholder={tr("wpx2.conv.1")} label={tr("wpx2.conv.2")} />
      <View style={styles.row}>
        <View style={styles.flex}><Chips label={tr("wpx2.conv.6")} value={box} onChange={setBox} items={[{ key: "inbox", label: tr(role === "student" ? "wpx2.conv.3" : "wpx2.conv.4") }, { key: "archive", label: tr("wpx2.conv.5") }]} /></View>
        {onNew ? <Pressable onPress={onNew} accessibilityRole="button" accessibilityLabel={tr("wpx2.conv.7")} style={styles.plus}><Plus size={20} color={th.c.primaryForeground} /></Pressable> : null}
      </View>
      <DataState loading={q.loading} error={q.error} empty={!rows.length} emptyTitle={t ? tr("wpx2.conv.8") : box === "archive" ? tr("wpx2.conv.9") : tr("wpx2.conv.10")} emptyHint={box === "inbox" && onNew ? tr(role === "teacher" ? "wpx2.conv.11" : "wpx2.conv.12") : undefined} onRetry={q.reload}>
        <Panel>
          {rows.map((c, i) => (
            <Pressable key={c.id} onPress={() => onOpen(c)} accessibilityRole="button" accessibilityLabel={c.unread ? tr("wpx2.conv.13", { title: c.title ?? "", n: c.unread }) : (c.title ?? "")} style={({ pressed }) => [styles.conv, i > 0 && styles.border, pressed && { backgroundColor: th.c.muted }]}>
              <View>
                <PeerAvatar path={c.avatar_path} title={c.title} size={42} tint={tintPair(th.isDark, AVATAR_TINTS[i % AVATAR_TINTS.length]!.bg, AVATAR_TINTS[i % AVATAR_TINTS.length]!.fg)} />
                {pres.get(c.id) ? <View accessibilityLabel={pres.get(c.id)!.online ? tr("wpx2.conv.14") : tr("wpx2.conv.15")} style={[styles.pdot, { backgroundColor: pres.get(c.id)!.online ? dk(th, "#18A058", "bg") : th.s.muted }]} /> : null}
              </View>
              <View style={styles.flex}>
                <View style={styles.row}>
                  <AppText variant="bodyStrong" weight={c.unread ? "extrabold" : "semibold"} style={styles.flex} numberOfLines={1}>{c.title ?? tr("wpx2.conv.16")}</AppText>
                  {c.last_at ? <AppText variant="micro" color={th.c.mutedForeground}>{schoolTime(c.last_at)}</AppText> : null}
                </View>
                <AppText variant="micro" color={th.c.mutedForeground} numberOfLines={1}>{`${kindLabel(c.kind)}${c.student_name ? ` · ${c.student_name}` : ""}${blockState(blocks, c.counterpart, c.kind === "group") === "blocked" ? ` · ${tr("blk.tag")}` : ""}`}</AppText>
                <View style={styles.row}>
                  <AppText variant="caption" color={th.c.mutedForeground} style={styles.flex} numberOfLines={1}>{c.last_body ?? tr("wpx2.conv.17")}</AppText>
                  {c.unread ? <View style={styles.badge}><AppText variant="micro" weight="bold" color={th.c.primaryForeground}>{String(c.unread)}</AppText></View> : null}
                </View>
              </View>
            </Pressable>
          ))}
        </Panel>
      </DataState>
    </View>
  );
};

/** المحادثة نفسها: الرسائل الأحدث، تحميل الأقدم، الرد، والتعليم كمقروء. */
const REPORT_REASON_KEYS = ["wpx2.conv.18", "wpx2.conv.19", "wpx2.conv.20", "wpx2.conv.21"] as const;

/** يسأل عن السبب (ورقة سفلية) ثم يرسل البلاغ إلى مراجعي المدرسة. */
type Asker = ReturnType<typeof useStaffAsk>;
async function askReport(ask: Asker, messageId: string) {
  const reason = await ask.choose(tI18n("wpx2.conv.22"), REPORT_REASON_KEYS.map((k) => tI18n(k)), tI18n("wpx2.conv.23"));
  if (!reason) return;
  try { await reportMessage(messageId, reason); await ask.info(tI18n("wpx2.conv.24"), tI18n("wpx2.conv.25")); }
  catch (e) { await ask.info(tI18n("wpx2.conv.26"), errorText(e, tI18n("wpx2.conv.27"))); }
}

/** مجموعة مادة مؤرشفة: فتح فصل الشعبة النشط على تبويب مجموعة الفصل (الويب: /app/classrooms/section/:id?tab=group). */
const SuccessorRoom: React.FC<{ id: string; onBack: () => void }> = ({ id, onBack }) => {
  const { active } = useAuth();
  const role = active?.role ?? "";
  // استيراد متأخر لتفادي دورة استيراد مع شاشات الفصول
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  if (role === "teacher" || role === "student" || role === "guardian") { const { Room } = require("./Classrooms") as typeof import("./Classrooms"); return <Room id={id} canComment={role !== "guardian"} initialTab="group" onBack={onBack} />; }
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const { Room } = require("../staff/learning/StaffClassrooms") as typeof import("../staff/learning/StaffClassrooms");
  return <Room id={id} initialTab="group" onBack={onBack} />;
};

export const Thread: React.FC<{ conv: Conversation; onBack: () => void; preview?: Message[]; eyebrow?: string; peerOnline?: boolean; topSlot?: React.ReactNode; extraActions?: { label: string; run: () => void }[]; onChanged?: () => void }> = ({ conv, onBack, preview, eyebrow, peerOnline, topSlot, extraActions, onChanged }) => {
  const tr = useT();
  const th = useTheme(); const styles = use_styles(th);
  const align = useStartAlign();
  const ask = useStaffAsk();
  const [rows, setRows] = useState<Message[] | null>(preview ?? null);
  const [error, setError] = useState(false);
  const [more, setMore] = useState(!preview);
  const [body, setBody] = useState("");
  const [busy, setBusy] = useState(false);
  const [sendErr, setSendErr] = useState<string | null>(null);
  const { active: authActive } = useAuth();
  const presMap = usePresenceMyConvs(authActive?.schoolId ?? "", !preview && conv.kind !== "group");
  const peer = presMap.get(conv.id);
  const [showFiles, setShowFiles] = useState(false);
  const [recording, setRecording] = useState(false);
  const [sentTick, setSentTick] = useState(0);
  const key = useRef(newKey());
  const [limits, setLimits] = useState<ChatLimits | null>(null);
  const [pending, setPending] = useState<PickedFile[]>([]);
  const [muted, setMuted] = useState(!!conv.muted);
  const [mineArchived, setMineArchived] = useState(!!conv.archived);
  const [blocks, setBlocks] = useState<BlockLists | null>(null);
  const isGroupConv = conv.kind === "group";
  const peerId = conv.counterpart ?? null;
  const blockRel = blockState(blocks, peerId, isGroupConv);
  useEffect(() => { if (preview || isGroupConv || !authActive?.schoolId) return; void fetchMyBlocks(authActive.schoolId).then(setBlocks).catch(() => setBlocks(null)); }, [preview, isGroupConv, authActive?.schoolId]); // eslint-disable-line react-hooks/exhaustive-deps
  const toggleBlock = async () => {
    if (!peerId || !authActive?.schoolId) return;
    if (blockRel === "blocked") {
      try { await unblockUser(peerId); setBlocks((b) => b ? { ...b, i_blocked: b.i_blocked.filter((x) => x !== peerId) } : b); } catch (e) { setSendErr(errorText(e, tr("blk.err"))); }
      return;
    }
    if (!(await ask.confirm(tr("blk.confirmT"), tr("blk.confirmB"), tr("blk.block")))) return;
    try { await blockUser(peerId, authActive.schoolId); setBlocks((b) => ({ i_blocked: [...(b?.i_blocked ?? []), peerId], blocked_me: b?.blocked_me ?? [] })); } catch (e) { setSendErr(errorText(e, tr("blk.err"))); }
  };
  const [editing, setEditing] = useState<{ id: string } | null>(null);
  const [replyTo, setReplyTo] = useState<Message | null>(null);
  const [succ, setSucc] = useState<string | null>(null);
  const [succOpen, setSuccOpen] = useState(false);
  useEffect(() => { if (preview || conv.status !== "archived" || conv.group_type !== "course") return; void classGroupSuccessor(conv.id).then(setSucc).catch(() => setSucc(null)); }, [conv.id, conv.status, conv.group_type]); // eslint-disable-line react-hooks/exhaustive-deps
  const [labels, setLabels] = useState<Row[]>([]);
  const canAct = !conv.send_block;
  const isGroup = conv.kind === "group";
  // مجموعة الفصل: الطالب قراءة فقط، والإرسال لولي الأمر والمعلمين والإدارة (قاعدة المالك).
  const studentReadOnly = classGroupReadOnly(authActive?.role, conv.kind, conv.group_type);
  const isMod = isGroup && !!conv.my_role && conv.my_role !== "member";
  useEffect(() => { if (preview || !conv.professional) return; void coSenderLabels(conv.id).then(setLabels).catch(() => setLabels([])); }, [conv.id, conv.professional, rows?.length]); // eslint-disable-line react-hooks/exhaustive-deps
  const nameOf = (m: Message) => {
    const l = labels.find((x) => x["message_id"] === m.id);
    return l?.["name"] ? [l["name"], l["role"] ? roleLabel(l["role"]) : "", l["branch"]].filter(Boolean).join(" · ") : `${m.sender_name ?? ""}${m.sender_label ? ` · ${m.sender_label}` : ""}`;
  };
  const failMsg = (e: unknown) => setSendErr(errorText(e, tr("wpx2.conv.28")));
  const canReply = conv.allow_replies !== false || isMod;
  const messageMenu = async (m: Message) => {
    const acts: { label: string; run: () => Promise<void> | void }[] = [];
    if (canReply && !readOnly) acts.push({ label: tr("wpx2.conv.29"), run: () => { setEditing(null); setReplyTo(m); } });
    if (isMod) acts.push({ label: tr(m.pinned_at ? "wpx2.conv.30" : "wpx2.conv.31"), run: async () => { try { await pinMessage(m.id, !m.pinned_at); load(); } catch (e) { failMsg(e); } } });
    if (m.mine) acts.push({ label: tr("wpx2.conv.32"), run: () => { setReplyTo(null); setEditing({ id: m.id }); setBody(m.body ?? ""); } });
    if (m.mine || isGroup) acts.push({ label: tr("wpx2.conv.33"), run: async () => { if (!(await ask.confirm(tr("wpx2.conv.34"), tr("wpx2.conv.35"), tr("wpx2.conv.33")))) return; try { await deleteMessage(m.id); load(); } catch (e) { failMsg(e); } } });
    if (!m.mine) acts.push({ label: tr("wpx2.conv.36"), run: () => askReport(ask, m.id) });
    if (!acts.length) return;
    const c = await ask.choose(tr("wpx2.conv.37"), acts.map((a) => a.label));
    await acts.find((a) => a.label === c)?.run();
  };
  useEffect(() => { if (preview) return; void fetchChatLimits(conv.id).then(setLimits).catch(() => setLimits(null)); }, [conv.id]);
  const load = () => {
    setError(false);
    fetchMessages(conv.id).then((r) => { setRows(r); setMore(r.length >= 30); const last = r[r.length - 1]; if (last) void markConversationRead(conv.id, last.seq).catch(() => undefined); }).catch(() => setError(true));
  };
  useEffect(() => { if (!preview) load(); }, [conv.id]); // eslint-disable-line react-hooks/exhaustive-deps
  // مباشر: رسائل هذه المحادثة (RLS تحجب غير الأعضاء) مع السحب للتحديث كاحتياط
  useRealtime(`conv-${conv.id}`, [{ event: "*", table: "messages", filter: `conversation_id=eq.${conv.id}` }], load, !preview, true);
  const older = async () => {
    const first = rows?.[0];
    if (!first) return;
    try { const r = await fetchMessages(conv.id, first.seq); setMore(r.length >= 30); setRows((x) => [...r, ...(x ?? [])]); } catch { setError(true); }
  };
  const readOnly = conv.status === "archived" || !!conv.send_block || conv.allow_replies === false || blockRel !== "none" || studentReadOnly;
  const allowFiles = limits?.attachments !== false && (conv as { allow_attachments?: boolean }).allow_attachments !== false;
  const send = async () => {
    if (editing) {
      if (!body.trim() || busy) return;
      setBusy(true); setSendErr(null);
      try { await editMessage(editing.id, body.trim()); setEditing(null); setBody(""); load(); } catch (e) { failMsg(e); } finally { setBusy(false); }
      return;
    }
    if ((!body.trim() && !pending.length) || busy) return;
    setBusy(true); setSendErr(null); setSentTick((n) => n + 1);
    try {
      const ids: string[] = [];
      for (const f of pending) ids.push(await uploadChatFile(conv.id, f));
      await sendMessage(conv.id, body.trim(), key.current, ids, replyTo?.id ?? null); key.current = newKey(); setBody(""); setPending([]); setReplyTo(null); setSentTick((n) => n + 1); load();
    } catch (e) { setSendErr(errorText(e, tr("wpx2.conv.48"))); } finally { setBusy(false); }
  };
  const sendVoice = async (c: VoiceClip) => {
    setSendErr(null);
    try { const id = await uploadVoice(conv.id, c); await sendMessage(conv.id, "", newKey(), [id]); setSentTick((n) => n + 1); load(); }
    catch (e) { setSendErr(errorText(e, tr("wpx2.conv.49"))); throw e; }
  };
  const composerFooter = readOnly ? <Notice tone="info">{tr(blockRel === "blocked" ? "blk.noticeBlocked" : blockRel === "blockedBy" ? "blk.noticeBlockedBy" : studentReadOnly ? "cls.ro.student" : "wpx2.conv.38")}</Notice> : (
    <View style={styles.gap}>
    {replyTo && !editing ? (
      <View style={styles.editBar}>
        <AppText weight="bold" color={th.x.link} numberOfLines={1} style={{ flex: 1, fontSize: 12.5 }}>{tr("wpx2.conv.39", { who: replyTo.mine ? tr("wpx2.conv.40") : (replyTo.sender_label ? `${replyTo.sender_name} · ${replyTo.sender_label}` : replyTo.sender_name) ?? "", body: replyTo.body ?? tr("wpx2.conv.41") })}</AppText>
        <Pressable onPress={() => setReplyTo(null)} accessibilityRole="button" accessibilityLabel={tr("wpx2.conv.42")} hitSlop={8}><X size={16} color={th.x.link} /></Pressable>
      </View>
    ) : null}
    {editing ? (
      <View style={styles.editBar}>
        <Pencil size={14} color={th.x.link} />
        <AppText weight="bold" color={th.x.link} style={{ flex: 1, fontSize: 13 }}>{tr("wpx2.conv.43")}</AppText>
        <Pressable onPress={() => { setEditing(null); setBody(""); }} accessibilityRole="button" accessibilityLabel={tr("wpx2.conv.44")} hitSlop={8}><X size={16} color={th.x.link} /></Pressable>
      </View>
    ) : null}
    {pending.length ? <PendingList items={pending} onRemove={(pk) => setPending((x) => x.filter((p) => p.key !== pk))} /> : null}
    <View style={styles.composerCard}>
    <View style={styles.composer}>
      <View style={[styles.tools, recording && { flex: 1, flexWrap: "nowrap" }]}>
        {allowFiles && !recording && !editing ? <AttachBar disabled={busy} onPick={(f) => setPending((x) => [...x, ...f])} onError={setSendErr} /> : null}
        {limits?.voice ? <VoiceRecorder limits={limits} disabled={busy} onSend={sendVoice} onError={setSendErr} onActive={setRecording} /> : null}
      </View>
      {recording ? null : <ScaledTextInput value={body} onChangeText={setBody} placeholder={tr("wpx2.conv.45")} placeholderTextColor={th.s.muted} multiline maxLength={4000} accessibilityLabel={tr("wpx2.conv.46")} style={[styles.input, { textAlign: align }]} />}
      {recording ? null : <Pressable onPress={() => void send()} disabled={busy || (!body.trim() && !pending.length)} accessibilityRole="button" accessibilityLabel={tr("wpx2.conv.47")} style={[styles.plus, busy && { opacity: 0.5 }]}><Send size={22} color={th.c.primaryForeground} /></Pressable>}
    </View>
    </View>
    </View>
  );

  if (succOpen && succ) return <SuccessorRoom id={succ} onBack={() => setSuccOpen(false)} />;
  if (showFiles) return <ConvAttachments convId={conv.id} title={conv.title ?? tr("wpx2.conv.16")} onBack={() => setShowFiles(false)} />;
  return (
    <SubScreen title={conv.title ?? tr("wpx2.conv.16")} eyebrow={<View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>{peerOnline || peer?.online ? <View style={{ width: 9, height: 9, borderRadius: 5, backgroundColor: dk(th, "#18A058", "bg") }} /> : null}<AppText color={peer?.online ? dk(th, "#18A058", "fg") : th.x.subtitle} numberOfLines={1} style={{ fontSize: 13, lineHeight: 19 }}>{peer ? (peer.online ? tr("wpx2.conv.14") : lastSeenText(peer.last_seen)) : eyebrow ?? `${kindLabel(conv.kind) || tr("wpx2.conv.16")}${conv.student_name ? ` · ${conv.student_name}` : ""}`}</AppText></View>} onBack={onBack} footer={composerFooter} stickBottom scrollToken={sentTick}
      action={<Pressable onPress={() => { (async () => {
        const last = [...(rows ?? [])].reverse().find((m) => !m.mine && !m.deleted_at);
        const opts: { label: string; run: () => Promise<void> | void }[] = [
          { label: tr("wpx2.conv.52"), run: () => setShowFiles(true) },
          { label: tr(muted ? "wpx2.conv.53" : "wpx2.conv.54"), run: async () => { try { await setMemberPrefs(conv.id, { muted: !muted }); setMuted(!muted); onChanged?.(); } catch (e) { failMsg(e); } } },
          { label: tr(mineArchived ? "wpx2.conv.55" : "wpx2.conv.56"), run: async () => { try { await setMemberPrefs(conv.id, { archived: !mineArchived }); setMineArchived(!mineArchived); onChanged?.(); } catch (e) { failMsg(e); } } },
          ...(!isGroupConv && peerId ? [{ label: tr(blockRel === "blocked" ? "blk.unblock" : "blk.block"), run: toggleBlock }] : []),
          ...(extraActions ?? []).map((x) => ({ label: x.label, run: x.run })),
          ...(last ? [{ label: tr("wpx2.conv.57"), run: () => askReport(ask, last.id) }] : []),
        ];
        const c = await ask.choose(tr("wpx2.conv.51"), opts.map((o) => o.label));
        await opts.find((o) => o.label === c)?.run();
      })(); }} accessibilityRole="button" accessibilityLabel={tr("wpx2.conv.51")} hitSlop={10} style={{ width: 46, height: 46, borderRadius: 16, backgroundColor: th.s.mint, alignItems: "center", justifyContent: "center" }}><MoreVertical size={20} color={th.x.title} /></Pressable>}
      leading={<PeerAvatar path={conv.avatar_path} title={conv.title} size={46} tint={{ bg: th.s.mint, fg: th.x.link }} strip weight="extrabold" textStyle={styles.hInitial} />}>
      <DataState loading={!rows && !error} error={error} empty={!!rows && !rows.length} emptyTitle={tr("wpx2.conv.17")} emptyHint={readOnly ? undefined : tr("wpx2.conv.69")} onRetry={load}>
        <View style={styles.gap}>
          {topSlot}
          {succ ? <Pressable onPress={() => setSuccOpen(true)} accessibilityRole="link" style={styles.pinBox}><AppText weight="bold" color={th.x.link} style={{ fontSize: 13 }}>{tr("wpx2.conv.58")}</AppText></Pressable> : null}
          {conv.status === "archived" ? <Notice tone="info">{tr("wpx2.conv.59")}</Notice> : null}
          {mineArchived && conv.status !== "archived" ? <Notice tone="info">{tr("wpx2.conv.60")}</Notice> : null}
          {muted ? <Notice tone="info">{tr("wpx2.conv.61")}</Notice> : null}
          {(rows ?? []).some((m) => m.pinned_at && !m.deleted_at) ? (
            <View style={styles.pinBox}>
              {(rows ?? []).filter((m) => m.pinned_at && !m.deleted_at).map((m) => <View key={m.id} style={{ flexDirection: "row", alignItems: "center", gap: 6 }}><Pin size={13} color={th.x.link} /><AppText color={th.x.title} numberOfLines={1} style={{ flex: 1, fontSize: 12.5, lineHeight: 19 }}>{m.body || tr("wpx2.conv.41")}</AppText></View>)}
            </View>
          ) : null}
          {more && rows?.length ? <Button title={tr("wpx2.conv.62")} variant="ghost" onPress={() => void older()} /> : null}
          {(rows ?? []).map((m, i, all) => {
            const day = m.created_at ? schoolDay(m.created_at) : "";
            const prev = i > 0 ? all[i - 1]!.created_at : null;
            const newDay = !!day && (!prev || schoolDay(prev) !== day);
            return (
            <React.Fragment key={m.id}>
            {newDay ? <View style={styles.dayChip}><AppText variant="micro" weight="bold" color={th.x.link}>{day}</AppText></View> : null}
            <Pressable onLongPress={canAct && !m.deleted_at ? () => void messageMenu(m) : undefined} accessibilityLabel={canAct && !m.deleted_at ? tr("wpx2.conv.70") : undefined} style={[styles.bubble, m.mine ? styles.mine : styles.theirs]}>
              {!m.mine && (conv.kind === "group" || conv.kind === "family") ? <AppText variant="micro" weight="bold" color={th.x.link}>{nameOf(m)}</AppText> : null}
              {m.reply_to ? (() => { const par = all.find((x) => x.id === m.reply_to); return <View style={styles.quote}><AppText numberOfLines={1} color={m.mine ? th.s.onPrimaryMuted : th.x.subtitle} style={{ fontSize: 12, lineHeight: 18 }}>{par ? tr("wpx2.conv.39", { who: par.mine ? tr("wpx2.conv.63") : par.sender_name ?? "", body: par.deleted_at ? tr("wpx2.conv.64") : par.body || tr("wpx2.conv.41") }) : tr("wpx2.conv.65")}</AppText></View>; })() : null}
              {m.files?.length && !m.deleted_at ? <MessageFiles files={m.files} mine={m.mine} /> : null}
              {m.body || m.deleted_at ? <AppText variant="body" style={{ fontSize: 16, lineHeight: 27 }} color={m.mine ? th.c.primaryForeground : th.c.foreground}>{m.deleted_at ? tr("wpx2.conv.50") : m.body ?? ""}</AppText> : null}
              <View style={styles.meta}>
                {m.edited_at && !m.deleted_at ? <AppText color={m.mine ? th.s.onPrimaryMuted : th.x.subtitle} style={styles.time}>{tr("wpx2.conv.66")}</AppText> : null}
                {m.mine && !m.deleted_at ? <Check size={13} color={th.s.onPrimaryMuted} strokeWidth={3} /> : null}
                {m.created_at ? <AppText color={m.mine ? th.s.onPrimaryMuted : th.x.subtitle} style={styles.time}>{schoolClock(m.created_at)}</AppText> : null}

              </View>
            </Pressable>
            </React.Fragment>
            );
          })}
          {busy ? (
            <View style={[styles.bubble, styles.mine, { opacity: 0.75, flexDirection: "row", alignItems: "center", gap: 8 }]} accessibilityLiveRegion="polite">
              <ActivityIndicator size="small" color={th.c.primaryForeground} />
              <AppText color={th.c.primaryForeground} style={{ fontSize: 14 }}>{tr(pending.length ? "wpx2.conv.67" : "wpx2.conv.68")}</AppText>
            </View>
          ) : null}
        </View>
      </DataState>
      {sendErr ? <Notice tone="error">{sendErr}</Notice> : null}
    {ask.node}
    </SubScreen>
  );
};

/** محادثة جديدة مع إدارة المدرسة؛ ولي الأمر يختار الابن أولًا. الجهات المسموحة يحددها الخادم. */
type GuardianKid = { student_id: string; guardian_id: string; name: string; grade?: string | null; section?: string | null };
const KID_TINTS = [{ bg: "#DDF1EB", fg: "#0F7A6A" }, { bg: "#FDEFD9", fg: "#C46A0A" }, { bg: "#E6EEFF", fg: "#2F5BD3" }, { bg: "#FCE4EE", fg: "#C0306C" }];
const TEACHER_TINTS = [{ bg: "#FDEFD9", fg: "#C46A0A" }, { bg: "#FCE4EE", fg: "#C0306C" }, { bg: "#E6EEFF", fg: "#2F5BD3" }, { bg: "#EDE4FB", fg: "#7A3FD6" }, { bg: "#DDF1EB", fg: "#0F7A6A" }];

export const NewChat: React.FC<{ role: Role; onBack: () => void; onCreated: (id: string) => void; previewContacts?: Contact[]; previewKids?: GuardianKid[]; previewTo?: string }> = ({ role, onBack, onCreated, previewContacts, previewKids, previewTo }) => {
  const tr = useT();
  const th = useTheme(); const styles = use_styles(th);
  const align = useStartAlign();
  const { active } = useAuth();
  const loadedKids = useLoad(() => (role === "guardian" ? fetchGuardianLinks(active?.schoolId ?? "") : Promise.resolve([])), [role, active?.schoolId]);
  const kids: { data: GuardianKid[] | null | undefined; loading: boolean; error: boolean; reload: () => void } = previewKids ? { data: previewKids, loading: false, error: false, reload: () => undefined } : loadedKids;
  const [kid, setKid] = useState("");
  useEffect(() => { if (!kid && kids.data?.length) setKid(kids.data[0]!.student_id); }, [kids.data, kid]);
  const loaded = useLoad<Contact[]>(() => (role === "student" ? fetchStudentContacts() : kid ? fetchGuardianContacts(kid) : Promise.resolve([])), [role, kid]);
  const contacts = previewContacts ? { data: previewContacts, loading: false, error: false, reload: () => undefined } : loaded;
  const [to, setTo] = useState(previewTo ?? "");
  const [body, setBody] = useState("");
  const [term, setTerm] = useState("");
  const [showQ, setShowQ] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const key = useRef(newKey());
  const showPicker = role === "guardian" && (kids.data?.length ?? 0) > 1;
  const link = kids.data?.find((k) => k.student_id === kid);
  const start = async () => {
    setBusy(true); setErr(null);
    try {
      const id = role === "student" ? await startStudentConversation(to) : await startFamilyConversation(kid, link!.guardian_id, to);
      if (body.trim()) await sendMessage(id, body.trim(), key.current).catch(() => undefined);
      onCreated(id);
    } catch (e) { setErr(errorText(e)); } finally { setBusy(false); }
  };
  const q = term.trim();
  const all = (contacts.data ?? []).filter((c) => !q || c.full_name.includes(q) || (c.label ?? "").includes(q));
  const admins = all.filter((c) => c.kind !== "teacher");
  const teachers = all.filter((c) => c.kind === "teacher");
  const kidFirst = (link?.name ?? "").split(/\s+/)[0] || tr("wpx2.conv.83");
  const contactRow = (c: Contact, i: number, teacher: boolean) => {
    const on = to === c.user_id;
    const tint = teacher ? TEACHER_TINTS[i % TEACHER_TINTS.length]! : null;
    return (
      <Pressable key={c.user_id} onPress={() => setTo(c.user_id)} accessibilityRole="radio" accessibilityState={{ checked: on }} style={[styles.conv, styles.contactCard, on && styles.contactOn]}>
        <View style={[styles.radio, on && styles.radioOn]}>{on ? <Check size={14} color="#fff" strokeWidth={3} /> : null}</View>
        <View style={styles.flex}>
          <AppText weight="extrabold" color={th.x.title} style={{ fontSize: 16, lineHeight: 24 }}>{teacher ? c.full_name : c.label ?? c.full_name}</AppText>
          <AppText color={th.x.subtitle} style={{ fontSize: 13, lineHeight: 19 }}>{teacher ? c.label ?? "" : c.label ? c.full_name : ""}</AppText>
        </View>
        {teacher ? (
          <View style={[styles.cAvatar, { backgroundColor: tintPair(th.isDark, tint!.bg, tint!.fg).bg }]}><AppText weight="extrabold" color={tintPair(th.isDark, tint!.bg, tint!.fg).fg} style={styles.hInitial}>{c.full_name.replace(/^أ\.\s*/, "").trim().charAt(0)}</AppText></View>
        ) : (
          <View style={[styles.cAvatar, { backgroundColor: tintPair(th.isDark, "#DDF1EB", "#0F7A6A").bg }]}><Home size={24} color={tintPair(th.isDark, "#DDF1EB", "#0F7A6A").fg} /></View>
        )}
      </Pressable>
    );
  };
  return (
    <SubScreen title={tr("wpx2.conv.7")} eyebrow={tr(showPicker ? "wpx2.conv.71" : "wpx2.conv.72")} onBack={onBack}
      action={showPicker ? undefined : <Pressable onPress={() => { setShowQ((v) => !v); setTerm(""); }} accessibilityRole="button" accessibilityLabel={tr("wpx2.conv.73")} hitSlop={6} style={({ pressed }) => [styles.searchBtn, pressed && { opacity: 0.7 }]}><Search size={22} color={th.x.link} /></Pressable>}>
      {role === "guardian" ? (
        <DataState loading={kids.loading} error={kids.error} empty={!kids.data?.length} emptyTitle={tr("wpx2.conv.74")} onRetry={kids.reload}>
          {showPicker ? (<>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}><AppText weight="extrabold" color={th.x.title} style={{ fontSize: 20, lineHeight: 28, flex: 1 }}>{tr("wpx2.conv.75")}</AppText><View style={styles.step}><AppText weight="extrabold" color="#fff" style={{ fontSize: 16 }}>1</AppText></View></View>
          <View style={{ flexDirection: "row", gap: 12 }}>{(kids.data ?? []).map((k, i) => { const on = kid === k.student_id; const tint = tintPair(th.isDark, KID_TINTS[i % KID_TINTS.length]!.bg, KID_TINTS[i % KID_TINTS.length]!.fg); return (
            <Pressable key={k.student_id} onPress={() => { setKid(k.student_id); setTo(""); }} accessibilityRole="radio" accessibilityState={{ checked: on }} accessibilityLabel={k.name} style={[styles.kidCard, on && { borderColor: th.s.primary, backgroundColor: th.s.surface }]}>
              <View style={[styles.cAvatar, { width: 64, height: 64, borderRadius: 32, backgroundColor: tint.bg }]}><AppText weight="extrabold" color={tint.fg} style={{ fontSize: 24, lineHeight: 32 }}>{k.name.trim().charAt(0)}</AppText></View>
              <AppText weight="extrabold" color={th.x.title} style={{ fontSize: 16 }}>{k.name}</AppText>
              {[k.grade, k.section].filter(Boolean).length ? <AppText color={th.x.subtitle} style={{ fontSize: 13, lineHeight: 19 }}>{[k.grade, k.section].filter(Boolean).join(" · ")}</AppText> : null}
              <View style={[styles.radio, on && styles.radioOn, { position: "absolute", top: 12, end: 12 }]}>{on ? <Check size={14} color="#fff" strokeWidth={3} /> : null}</View>
            </Pressable>); })}</View>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}><AppText weight="extrabold" color={th.x.title} style={{ fontSize: 20, lineHeight: 28, flex: 1 }}>{tr("wpx2.conv.76")}</AppText><View style={styles.step}><AppText weight="extrabold" color="#fff" style={{ fontSize: 16 }}>2</AppText></View></View>
          </>) : null}
        </DataState>
      ) : null}
      {role === "student" || kid ? (
        <DataState loading={contacts.loading} error={contacts.error} empty={!all.length} emptyTitle={tr(q ? "wpx2.conv.8" : "wpx2.conv.77")} onRetry={contacts.reload}>
          {showPicker ? <SSearch value={term} onChange={setTerm} placeholder={tr("wpx2.conv.78")} label={tr("wpx2.conv.79")} /> : showQ ? <ScaledTextInput value={term} onChangeText={setTerm} placeholder={tr("wpx2.conv.80")} placeholderTextColor={th.s.muted} accessibilityLabel={tr("wpx2.conv.73")} style={[styles.searchField, { textAlign: align }]} /> : null}
          {showPicker ? (
            <View style={{ gap: 10 }}>
              {admins.length ? <AppText weight="bold" color={th.x.subtitle} style={{ fontSize: 13, lineHeight: 19 }}>{tr("wpx2.conv.81")}</AppText> : null}
              {admins.map((c, i) => contactRow(c, i, false))}
              {teachers.length ? <AppText weight="bold" color={th.x.subtitle} style={{ fontSize: 13, lineHeight: 19 }}>{tr("wpx2.conv.82", { name: kidFirst })}</AppText> : null}
              {teachers.map((c, i) => contactRow(c, i, true))}
            </View>
          ) : (
            <>
              <SSection title={tr("wpx2.conv.84")} end={<AppText weight="bold" color={th.x.subtitle} style={{ fontSize: 13 }}>{tr("wpx2.conv.85", { n: all.length })}</AppText>} />
              <Panel>
                {all.map((c, i) => (
                  <Pressable key={c.user_id} onPress={() => setTo(c.user_id)} accessibilityRole="radio" accessibilityState={{ checked: to === c.user_id }} style={[styles.conv, i > 0 && styles.border, to === c.user_id && styles.rowOn]}>
                    <View style={[styles.cAvatar, { backgroundColor: tintPair(th.isDark, CT[i % CT.length]!.bg, CT[i % CT.length]!.fg).bg }]}><AppText weight="extrabold" color={tintPair(th.isDark, CT[i % CT.length]!.bg, CT[i % CT.length]!.fg).fg} style={styles.hInitial}>{(c.label ?? c.full_name).replace(/^أ\.\s*/, "").replace(/^ال/, "").trim().charAt(0)}</AppText></View>
                    <View style={styles.flex}><AppText weight="extrabold" color={th.x.title} style={{ fontSize: 16 }}>{c.label ?? c.full_name}</AppText>{c.label ? <AppText color={th.x.subtitle} style={{ fontSize: 14 }}>{c.full_name}</AppText> : null}</View>
                    <View style={[styles.radio, to === c.user_id && styles.radioOn]}>{to === c.user_id ? <Check size={14} color="#fff" strokeWidth={3} /> : null}</View>
                  </Pressable>
                ))}
              </Panel>
            </>
          )}
        </DataState>
      ) : null}
      {showPicker ? (
        <Pressable onPress={() => void start()} disabled={busy || !to || !link} accessibilityRole="button" accessibilityLabel={tr("wpx2.conv.89")} style={[styles.startBtn, (busy || !to || !link) && { opacity: 0.6 }]}>
          <MessageCircle size={22} color="#FFFFFF" />
          <AppText weight="extrabold" color="#FFFFFF" style={{ fontSize: 17, lineHeight: 24 }}>{tr("wpx2.conv.89")}</AppText>
        </Pressable>
      ) : (
        <>
          <SSection title={tr("wpx2.conv.90")} />
          <ScaledTextInput value={body} onChangeText={setBody} multiline maxLength={4000} placeholder={to ? tr("wpx2.conv.86", { label: (contacts.data ?? []).find((c) => c.user_id === to)?.label ?? "" }) : tr("wpx2.conv.87")} placeholderTextColor={th.s.muted} accessibilityLabel={tr("wpx2.conv.88")} style={[styles.area, { textAlign: align }]} />
          {err ? <Notice tone="error">{err}</Notice> : null}
          <GradButton title={tr("wpx2.conv.89")} icon={Send} onPress={() => void start()} loading={busy} disabled={!to} />
        </>
      )}
      {showPicker && err ? <Notice tone="error">{err}</Notice> : null}
    </SubScreen>
  );
};

/** محادثة المعلم الجديدة: مع ولي أمر طالب من تكليفه الساري، أو مع زميل في مدرسته — كما في المنصة. */
type GuardianRow = { guardian_id: string; full_name: string; relationship: string | null; student_id: string; student: string; section: string | null };
export const TeacherNewChat: React.FC<{ onBack: () => void; onCreated: (id: string) => void; previewPicked?: string[] }> = ({ onBack, onCreated, previewPicked }) => {
  const tr = useT();
  const th = useTheme(); const styles = use_styles(th);
  const align = useStartAlign();
  const { active } = useAuth();
  const school = active?.schoolId ?? "";
  const [mode, setMode] = useState<"family" | "staff">("family");
  const [picked, setPicked] = useState<string[]>(previewPicked ?? []);
  const [to, setTo] = useState("");
  const [search, setSearch] = useState("");
  const [sec, setSec] = useState("");
  const [body, setBody] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const students = useLoad(() => (mode === "family" ? fetchTeacherStudents(school) : Promise.resolve([])), [mode, school]);
  const staff = useLoad(() => (mode === "staff" ? fetchStaffDirectory(school) : Promise.resolve([])), [mode, school]);
  // مراسلة الفروع الأخرى وخدمة العملاء: كما في new-chat.tsx (xb_get / cs_comm_me، والدليل عبر people_pick بغرض xbranch / cs_contact)
  const org = active?.orgId ?? "";
  const xb = useLoad(() => (org ? xbGet(org).catch(() => null) : Promise.resolve(null)), [org]);
  const csMe = useLoad(() => (org ? csCommMe(org) : Promise.resolve(false)), [org]);
  const [sub, setSub] = useState<"school" | "xbranch" | "cs">("school");
  const subMode = sub === "cs" && csMe.data ? "cs" : sub === "xbranch" && xb.data?.me ? "xbranch" : "school";
  const [dq, setDq] = useState("");
  useEffect(() => { const t = setTimeout(() => setDq(search.trim()), 250); return () => clearTimeout(t); }, [search]);
  const wide = useLoad(() => (mode === "staff" && subMode !== "school" ? peoplePick({ purpose: subMode === "cs" ? "cs_contact" : "xbranch", school: null, org }, dq, "", "", "") : Promise.resolve([])), [mode, subMode, dq, org]);
  const uniq = [...new Map((students.data ?? []).map((x) => [x.student_id, x])).values()];
  // أولياء أمور كل طلاب التكليف قائمة واحدة مسطحة كما في التصميم، مع شعبة كل طالب.
  const guardians = useLoad(async (): Promise<GuardianRow[]> => {
    if (mode !== "family" || !uniq.length) return [];
    const rows = await Promise.all(uniq.map(async (x) => {
      const gs = await fetchFamilyContacts(x.student_id).catch(() => [] as { guardian_id: string; full_name: string; relationship: string | null }[]);
      return gs.map((g) => ({ guardian_id: g.guardian_id, full_name: g.full_name, relationship: g.relationship, student_id: x.student_id, student: x.full_name, section: x.section }));
    }));
    const flat = rows.flat();
    return [...new Map(flat.map((r) => [`${r.guardian_id}:${r.student_id}`, r])).values()];
  }, [mode, students.data]);
  const sections = [...new Set(uniq.map((x) => x.section).filter((x): x is string => !!x))];
  const term = search.trim();
  const shownGuardians = (guardians.data ?? []).filter((r) => (!sec || r.section === sec) && (!term || r.full_name.includes(term) || r.student.includes(term)));
  const shownStaff = (staff.data ?? []).filter((x) => !term || x.full_name.includes(term));
  const pickedRows = (guardians.data ?? []).filter((r) => picked.includes(r.guardian_id));
  const start = async () => {
    setBusy(true); setErr(null);
    try {
      const me = (await myUserId()) ?? "";
      let last = "";
      if (mode === "staff") last = subMode === "cs" ? await csStartConversation(org, to) : subMode === "xbranch" ? await startXbranchConversation(org, to) : await startDirectConversation(school, to);
      else for (const r of pickedRows) {
        const id = await startFamilyConversation(r.student_id, r.guardian_id, me);
        last = id;
        if (body.trim()) await sendMessage(id, body.trim(), newKey()).catch(() => undefined);
      }
      if (mode === "staff" && body.trim()) await sendMessage(last, body.trim(), newKey()).catch(() => undefined);
      if (last) onCreated(last);
    } catch (e) { setErr(errorText(e)); } finally { setBusy(false); }
  };
  const check = (on: boolean) => <View style={[styles.gCheck, on && styles.gCheckOn]}>{on ? <Check size={16} color="#FFFFFF" strokeWidth={3} /> : null}</View>;
  const composer = (
    <View style={styles.newComposer}>
      <Pressable onPress={() => void start()} accessibilityRole="button" accessibilityLabel={tr("wpx2.conv.89")} disabled={busy || (mode === "staff" ? !to : !picked.length)} style={({ pressed }) => [styles.newSend, (busy || (mode === "staff" ? !to : !picked.length)) && { opacity: 0.5 }, pressed && { opacity: 0.85 }]}>
        <View style={{ transform: [{ scaleX: -1 }] }}><Send size={22} color="#FFFFFF" /></View>
      </Pressable>
      <ScaledTextInput value={body} onChangeText={setBody} placeholder={tr("wpx2.conv.111")} placeholderTextColor={th.s.muted} style={[styles.newInput, { textAlign: align }]} multiline maxLength={4000} />
    </View>
  );
  return (
    <TSubScreen title={tr("wpx2.conv.7")} eyebrow={tr("wpx2.conv.91")} onBack={onBack} footer={composer}>
      <View style={{ flexDirection: "row", gap: 12 }}>{([["family", tr("wpx2.conv.92"), tr("wpx2.conv.93"), Users, "#FDEFD9", "#C46A0A"], ["staff", tr("wpx2.conv.94"), tr("wpx2.conv.95"), Briefcase, "#E6EEFF", "#2F5BD3"]] as const).map(([k, l, h, I, bg, fg]) => { const on = mode === k; return (
        <Pressable key={k} accessibilityRole="radio" accessibilityState={{ checked: on }} accessibilityLabel={l} onPress={() => { setMode(k); setTo(""); setPicked([]); setSec(""); setSearch(""); }} style={[styles.kidCard, on && { borderColor: th.s.primary }]}>
          <View style={{ width: 52, height: 52, borderRadius: 26, backgroundColor: tintPair(th.isDark, bg, fg).bg, alignItems: "center", justifyContent: "center" }}><I size={24} color={tintPair(th.isDark, bg, fg).fg} /></View>
          <AppText weight="extrabold" color={th.x.title} numberOfLines={1} style={{ fontSize: 15, lineHeight: 22 }}>{l}</AppText>
          <AppText variant="caption" color={th.x.subtitle} align="center" numberOfLines={1}>{h}</AppText>
          {on ? <View style={[styles.gCheck, styles.gCheckOn, { position: "absolute", top: 12, end: 12 }]}><Check size={16} color="#FFFFFF" strokeWidth={3} /></View> : null}
        </Pressable>); })}</View>
      <SSearch value={search} onChange={setSearch} placeholder={tr("wpx2.conv.96")} label={tr("wpx2.conv.97")} />
      {mode === "family" ? (
        <>
          {sections.length ? (
            <View style={styles.chipRow}>
              {["", ...sections].map((c) => { const on = sec === c; return (
                <Pressable key={c || "all"} onPress={() => setSec(c)} accessibilityRole="button" accessibilityState={{ selected: on }} style={[styles.chip, on && styles.chipOn]}>
                  <AppText weight="extrabold" color={on ? th.s.primary : th.x.title} style={{ fontSize: 14, lineHeight: 20 }}>{c || tr("wpx2.conv.98")}</AppText>
                </Pressable>); })}
            </View>
          ) : null}
          <View style={styles.secHead}><View style={styles.secBar} /><AppText weight="extrabold" color={th.x.title} style={{ fontSize: 17, lineHeight: 24 }}>{tr("wpx2.conv.99")}</AppText></View>
          <DataState loading={students.loading || guardians.loading} error={students.error || guardians.error} empty={!shownGuardians.length} emptyTitle={tr("wpx2.conv.100")} onRetry={guardians.reload}>
            <Panel>
              {shownGuardians.slice(0, 80).map((r, i) => {
                const on = picked.includes(r.guardian_id);
                const tint = tintPair(th.isDark, GT[i % GT.length]!.bg, GT[i % GT.length]!.fg);
                return (
                  <Pressable key={`${r.guardian_id}:${r.student_id}`} onPress={() => setPicked(on ? picked.filter((y) => y !== r.guardian_id) : [...picked, r.guardian_id])} accessibilityRole="checkbox" accessibilityState={{ checked: on }} style={[styles.conv, i > 0 && styles.border]}>
                    <View style={[styles.gAvatar, { backgroundColor: tint.bg }]}><AppText weight="extrabold" color={tint.fg} style={{ fontSize: 18, lineHeight: 26 }}>{r.full_name.trim().charAt(0)}</AppText></View>
                    <View style={styles.flex}><AppText variant="bodyStrong">{r.full_name}</AppText><AppText variant="micro" color={th.c.mutedForeground} numberOfLines={1}>{[`${tr(r.relationship === "أم" ? "wpx2.conv.102" : "wpx2.conv.101")} ${r.student}`, r.section].filter(Boolean).join(" · ")}</AppText></View>
                    {check(on)}
                  </Pressable>
                );
              })}
            </Panel>
          </DataState>
          {pickedRows.length ? (
            <View style={{ gap: 8 }}>
              <AppText variant="label" weight="bold">{tr("wpx2.conv.103", { n: pickedRows.length })}</AppText>
              <View style={styles.chipRow}>
                {pickedRows.map((r) => (
                  <Pressable key={r.guardian_id} onPress={() => setPicked(picked.filter((y) => y !== r.guardian_id))} accessibilityRole="button" accessibilityLabel={tr("wpx2.conv.104", { name: r.full_name })} style={styles.pickChip}>
                    <AppText weight="bold" color={th.x.link} style={{ fontSize: 13, lineHeight: 19 }}>{r.full_name}</AppText>
                    <X size={14} color={th.x.link} />
                  </Pressable>
                ))}
              </View>
            </View>
          ) : null}
        </>
      ) : (
        <>
          {csMe.data || xb.data?.me ? (
            <View style={styles.chipRow}>
              {([["school", tr("wpx2.conv.105")], ...(xb.data?.me ? [["xbranch", tr("wpx2.conv.106")]] : []), ...(csMe.data ? [["cs", tr("wpx2.conv.107")]] : [])] as [string, string][]).map(([k, l]) => { const on = subMode === k; return (
                <Pressable key={k} onPress={() => { setSub(k as "school" | "xbranch" | "cs"); setTo(""); }} accessibilityRole="button" accessibilityState={{ selected: on }} style={[styles.chip, on && styles.chipOn]}>
                  <AppText weight="extrabold" color={on ? th.s.primary : th.x.title} style={{ fontSize: 13.5, lineHeight: 20 }}>{l}</AppText>
                </Pressable>); })}
            </View>
          ) : null}
          {subMode === "cs" ? <AppText color={th.x.subtitle} style={{ fontSize: 12.5, lineHeight: 19 }}>{tr("wpx2.conv.108")}</AppText> : subMode === "xbranch" ? <AppText color={th.x.subtitle} style={{ fontSize: 12.5, lineHeight: 19 }}>{tr("wpx2.conv.109")}</AppText> : null}
          {subMode === "school" ? (
            <DataState loading={staff.loading} error={staff.error} empty={!shownStaff.length} emptyTitle={tr("wpx2.conv.110")} onRetry={staff.reload}>
              <Panel>
                {shownStaff.slice(0, 80).map((x, i) => (
                  <Pressable key={x.user_id} onPress={() => setTo(x.user_id)} accessibilityRole="radio" accessibilityState={{ checked: to === x.user_id }} style={[styles.conv, i > 0 && styles.border]}>
                    {check(to === x.user_id)}
                    <View style={styles.flex}><AppText variant="bodyStrong">{x.full_name}</AppText><AppText variant="micro" color={th.c.mutedForeground}>{[x.role && roleLabel(x.role), x.department].filter(Boolean).join(" · ")}</AppText></View>
                  </Pressable>
                ))}
              </Panel>
            </DataState>
          ) : (
            <DataState loading={wide.loading && !wide.data} error={wide.error} empty={!(wide.data ?? []).length} emptyTitle={tr("wpx2.conv.8")} onRetry={wide.reload}>
              <Panel>
                {(wide.data ?? []).slice(0, 80).map((x, i) => (
                  <Pressable key={x.user_id} onPress={() => setTo(x.user_id)} accessibilityRole="radio" accessibilityState={{ checked: to === x.user_id }} style={[styles.conv, i > 0 && styles.border]}>
                    {check(to === x.user_id)}
                    <View style={styles.flex}><AppText variant="bodyStrong">{x.full_name}</AppText><AppText variant="micro" color={th.c.mutedForeground}>{[(x.roles ?? []).map((r) => roleLabel(r)).join(tr("wpx2.conv.112")), x.school_name, x.dept_name].filter(Boolean).join(" · ")}</AppText></View>
                  </Pressable>
                ))}
              </Panel>
            </DataState>
          )}
        </>
      )}
      {err ? <Notice tone="error">{err}</Notice> : null}
    </TSubScreen>
  );
};

export const unreadTotal = (rows: Conversation[]) => rows.reduce((s, c) => s + (c.unread ?? 0), 0);
export { Pill };

const GT = [{ bg: "#DDF1EB", fg: "#0F7A6A" }, { bg: "#EDE4FB", fg: "#7A3FD6" }, { bg: "#FDEFD9", fg: "#C46A0A" }, { bg: "#EDE4FB", fg: "#7A3FD6" }, { bg: "#FCE4EE", fg: "#C0306C" }];
const CT = [{ bg: "#EDE4FB", fg: "#7A3FD6" }, { bg: "#E6EEFF", fg: "#2F5BD3" }, { bg: "#FDEFD9", fg: "#C46A0A" }, { bg: "#FCE4EE", fg: "#C0306C" }, { bg: "#DDF1EB", fg: "#0F7A6A" }, { bg: "#FAF1D2", fg: "#A67C00" }];
const mk_styles = (t: Theme) => StyleSheet.create({
  editBar: { flexDirection: "row", alignItems: "center", gap: 8, backgroundColor: t.s.mint, borderRadius: 14, paddingHorizontal: 12, paddingVertical: 8 },
  quote: { borderStartWidth: 2, borderStartColor: t.s.secondary, paddingStart: 8 },
  pinBox: { backgroundColor: t.s.mint, borderRadius: 14, padding: 10, gap: 6 },
  step: { width: 36, height: 36, borderRadius: 18, backgroundColor: t.s.primary, alignItems: "center", justifyContent: "center" },
  gCheck: { width: 26, height: 26, borderRadius: 13, borderWidth: 2, borderColor: t.s.border, alignItems: "center", justifyContent: "center" },
  gCheckOn: { backgroundColor: t.s.primary, borderColor: t.s.primary },
  gAvatar: { width: 46, height: 46, borderRadius: 23, alignItems: "center", justifyContent: "center" },
  chipRow: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  chip: { height: 40, paddingHorizontal: 18, borderRadius: 20, backgroundColor: t.s.surface, borderWidth: 2, borderColor: "transparent", alignItems: "center", justifyContent: "center" },
  chipOn: { borderColor: t.s.primary },
  secHead: { flexDirection: "row", alignItems: "center", gap: 10, marginTop: 4 },
  secBar: { width: 4, height: 20, borderRadius: 3, backgroundColor: t.s.primary },
  pickChip: { flexDirection: "row", alignItems: "center", gap: 6, backgroundColor: t.s.mint, borderRadius: 18, paddingHorizontal: 12, paddingVertical: 8 },
  newComposer: { flexDirection: "row", alignItems: "center", gap: 10, paddingHorizontal: 16, paddingVertical: 10, backgroundColor: t.s.canvas },
  newInput: { flex: 1, minHeight: 48, maxHeight: 120, borderWidth: 1.5, borderColor: t.s.border, borderRadius: 26, backgroundColor: t.s.surface, paddingHorizontal: 18, paddingVertical: 10, fontFamily: FONTS.regular, fontSize: 15, color: t.c.foreground },
  newSend: { width: 52, height: 52, borderRadius: 26, backgroundColor: t.x.bubbleMine, alignItems: "center", justifyContent: "center" },
  kidCard: { flex: 1, alignItems: "center", gap: 8, paddingVertical: 20, borderRadius: 28, backgroundColor: t.s.surface, borderWidth: 1.5, borderColor: "transparent" },
  meta: { flexDirection: "row", alignItems: "center", gap: 6 },
  time: { fontSize: 12, lineHeight: 18 },
  cAvatar: { width: 54, height: 54, borderRadius: 27, alignItems: "center", justifyContent: "center" },
  rowOn: { backgroundColor: t.s.mint, borderRadius: 18 },
  searchBtn: { width: 46, height: 46, borderRadius: 16, backgroundColor: t.s.mint, alignItems: "center", justifyContent: "center" },
  searchField: { borderWidth: 1.5, borderColor: t.s.border, borderRadius: 18, backgroundColor: t.s.surface, paddingHorizontal: 16, paddingVertical: 12, fontFamily: FONTS.regular, fontSize: 15, color: t.c.foreground },
  area: { minHeight: 90, borderWidth: 1.5, borderColor: t.s.border, borderRadius: 24, backgroundColor: t.s.surface, padding: 16, fontFamily: FONTS.regular, fontSize: 15, textAlignVertical: "top", color: t.c.foreground },
  hAvatar: { width: 46, height: 46, borderRadius: 23, alignItems: "center", justifyContent: "center" },
  hInitial: { fontSize: 20, lineHeight: 28 },
  tools: { flexDirection: "row", alignItems: "center", gap: SPACING.xs, flexWrap: "wrap" },
  flex: { flex: 1 },
  gap: { gap: SPACING.md },
  row: { flexDirection: "row", alignItems: "center", gap: SPACING.sm },
  plus: { width: 54, height: 54, borderRadius: 27, backgroundColor: t.x.bubbleMine, alignItems: "center", justifyContent: "center" },
  conv: { flexDirection: "row", alignItems: "center", gap: SPACING.md, paddingVertical: SPACING.md, minHeight: 56 },
  border: { borderTopWidth: 1, borderTopColor: t.c.border },
  pdot: { position: "absolute", bottom: 0, end: 0, width: 13, height: 13, borderRadius: 7, borderWidth: 2, borderColor: t.s.surface },
  avatar: { width: 42, height: 42, borderRadius: 21, backgroundColor: t.c.primaryTint, alignItems: "center", justifyContent: "center" },
  badge: { minWidth: 20, height: 20, borderRadius: 10, backgroundColor: t.c.primary, alignItems: "center", justifyContent: "center", paddingHorizontal: 5 },
  bubble: { maxWidth: "82%", borderRadius: 26, paddingHorizontal: 16, paddingVertical: 10, gap: 4 },
  dayChip: { alignSelf: "center", backgroundColor: t.s.mint, borderRadius: 16, paddingHorizontal: SPACING.lg, paddingVertical: 6 },
  mine: { alignSelf: "flex-end", backgroundColor: t.x.bubbleMine, borderBottomEndRadius: 24 },
  theirs: { alignSelf: "flex-start", backgroundColor: t.c.card, borderTopStartRadius: 24, shadowColor: "#0F172A", shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.05, shadowRadius: 8, elevation: 1 },
  composerCard: { backgroundColor: t.c.card, borderRadius: 40, padding: 8, gap: SPACING.xs, shadowColor: "#0F172A", shadowOffset: { width: 0, height: 6 }, shadowOpacity: 0.1, shadowRadius: 18, elevation: 8 },
  composer: { flexDirection: "row", alignItems: "center", gap: SPACING.sm },
  input: { flex: 1, minHeight: 46, maxHeight: 140, borderWidth: 0, borderRadius: 26, backgroundColor: "transparent", paddingHorizontal: SPACING.lg, paddingVertical: SPACING.sm, fontFamily: FONTS.regular, fontSize: 15, color: t.c.foreground },
  radio: { width: 30, height: 30, borderRadius: 15, borderWidth: 2, borderColor: t.s.border, alignItems: "center", justifyContent: "center" },
  contactCard: { backgroundColor: t.s.surface, borderRadius: 24, paddingHorizontal: 14, paddingVertical: 12, borderWidth: 1.5, borderColor: "transparent" },
  contactOn: { borderColor: t.s.primary },
  startBtn: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 10, minHeight: 64, borderRadius: 32, backgroundColor: t.s.primary },
  radioOn: { borderColor: t.s.primary, backgroundColor: t.s.primary },
});
const use_styles = (t: Theme) => React.useMemo(() => mk_styles(t), [t]);
