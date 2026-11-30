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
import { reportMessage } from "../../api/family";
import { fetchPeerAvatarUrl } from "../../api/avatar";
import { classGroupSuccessor, coSenderLabels, deleteMessage, editMessage, pinMessage, setMemberPrefs, csCommMe, csStartConversation, startXbranchConversation, xbGet, peoplePick, peoplePickByIds, type Row } from "../../api/staff-comm";
import { AttachBar, MessageFiles, PendingList, VoiceRecorder, type PickedFile, type VoiceClip } from "./ChatMedia";
import { useAuth } from "../../hooks/useAuth";
import { errorText, useLoad } from "../../hooks/useLoad";
import { schoolClock, schoolTime } from "../../lib/studentData";
import { COLORS, FONTS, SPACING } from "../../theme/tokens";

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
  if (url && !broken) return <Image source={{ uri: url }} onError={() => setBroken(true)} style={{ width: size, height: size, borderRadius: size / 2 }} resizeMode="cover" accessibilityLabel="الصورة الشخصية" />;
  const t = String(title ?? "؟");
  const initial = (strip ? t.replace(/^أ\.\s*/, "") : t).trim().charAt(0) || "؟";
  return <View style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: tint.bg, alignItems: "center", justifyContent: "center" }}><AppText weight={weight ?? "bold"} color={tint.fg} style={textStyle}>{initial}</AppText></View>;
};

/** قائمة المحادثات (الوارد/الأرشيف) مع زر محادثة جديدة. */
export const ConversationList: React.FC<{ role: Role | "teacher"; onOpen: (c: Conversation) => void; onNew?: () => void }> = ({ role, onOpen, onNew }) => {
  const th = useTheme(); const styles = use_styles(th);
  const { active } = useAuth();
  const [box, setBox] = useState<"inbox" | "archive">("inbox");
  const q = useLoad(() => fetchConversations(active?.schoolId ?? ""), [active?.schoolId]);
  const pres = usePresenceMyConvs(active?.schoolId ?? "");
  useRealtime("inbox", INBOX_SPECS, q.reload);
  const [term, setTerm] = useState("");
  const all = inbox(q.data ?? [], role, box === "archive");
  const t = term.trim();
  const rows = t ? all.filter((c) => `${c.title ?? ""} ${c.student_name ?? ""} ${c.last_body ?? ""}`.includes(t)) : all;
  return (
    <View style={styles.gap}>
      <SSearch value={term} onChange={setTerm} placeholder="ابحث في المحادثات…" label="البحث في المحادثات" />
      <View style={styles.row}>
        <View style={styles.flex}><Chips label="الصندوق" value={box} onChange={setBox} items={[{ key: "inbox", label: role === "student" ? "رسائلي" : "الوارد" }, { key: "archive", label: "الأرشيف" }]} /></View>
        {onNew ? <Pressable onPress={onNew} accessibilityRole="button" accessibilityLabel="محادثة جديدة" style={styles.plus}><Plus size={20} color={th.c.primaryForeground} /></Pressable> : null}
      </View>
      <DataState loading={q.loading} error={q.error} empty={!rows.length} emptyTitle={t ? "لا نتائج مطابقة" : box === "archive" ? "الأرشيف فارغ" : "لا توجد محادثات"} emptyHint={box === "inbox" && onNew ? (role === "teacher" ? "ابدأ محادثة جديدة من زر +" : "ابدأ محادثة جديدة مع إدارة المدرسة من زر +") : undefined} onRetry={q.reload}>
        <Panel>
          {rows.map((c, i) => (
            <Pressable key={c.id} onPress={() => onOpen(c)} accessibilityRole="button" accessibilityLabel={`${c.title ?? ""}${c.unread ? `، ${c.unread} غير مقروءة` : ""}`} style={({ pressed }) => [styles.conv, i > 0 && styles.border, pressed && { backgroundColor: th.c.muted }]}>
              <View>
                <PeerAvatar path={c.avatar_path} title={c.title} size={42} tint={AVATAR_TINTS[i % AVATAR_TINTS.length]!} />
                {pres.get(c.id) ? <View accessibilityLabel={pres.get(c.id)!.online ? "متصل" : "غير متصل"} style={[styles.pdot, { backgroundColor: pres.get(c.id)!.online ? "#18A058" : "#B7C4BF" }]} /> : null}
              </View>
              <View style={styles.flex}>
                <View style={styles.row}>
                  <AppText variant="bodyStrong" weight={c.unread ? "extrabold" : "semibold"} style={styles.flex} numberOfLines={1}>{c.title ?? "محادثة"}</AppText>
                  {c.last_at ? <AppText variant="micro" color={th.c.mutedForeground}>{schoolTime(c.last_at)}</AppText> : null}
                </View>
                <AppText variant="micro" color={th.c.mutedForeground} numberOfLines={1}>{`${KIND_LABEL[c.kind] ?? ""}${c.student_name ? ` · ${c.student_name}` : ""}`}</AppText>
                <View style={styles.row}>
                  <AppText variant="caption" color={th.c.mutedForeground} style={styles.flex} numberOfLines={1}>{c.last_body ?? "لا رسائل بعد"}</AppText>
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
const REPORT_REASONS = ["محتوى مسيء", "تنمّر أو تحرش", "محتوى غير لائق", "سبب آخر"];

/** يسأل عن السبب (ورقة سفلية) ثم يرسل البلاغ إلى مراجعي المدرسة. */
type Asker = ReturnType<typeof useStaffAsk>;
async function askReport(ask: Asker, messageId: string) {
  const reason = await ask.choose("إبلاغ عن الرسالة", REPORT_REASONS, "اختر سبب البلاغ. سيصل البلاغ إلى مراجعي المدرسة.");
  if (!reason) return;
  try { await reportMessage(messageId, reason); await ask.info("تم إرسال البلاغ", "شكرًا لك. ستراجعه إدارة المدرسة."); }
  catch (e) { await ask.info("تعذّر إرسال البلاغ", errorText(e, "حاول مرة أخرى لاحقًا.")); }
}

const ROLE_LABEL: Record<string, string> = {
  org_owner: "مالك المؤسسة", principal: "مدير المدرسة", vice_principal: "الوكيل", dept_head: "رئيس قسم", supervisor: "مشرف تربوي", student_affairs: "شؤون الطلاب",
  teacher: "معلم", student: "طالب", guardian: "ولي أمر", counselor: "مرشد", nurse: "التوجيه الصحي", security: "الأمن",
};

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
  const th = useTheme(); const styles = use_styles(th);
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
  const [editing, setEditing] = useState<{ id: string } | null>(null);
  const [replyTo, setReplyTo] = useState<Message | null>(null);
  const [succ, setSucc] = useState<string | null>(null);
  const [succOpen, setSuccOpen] = useState(false);
  useEffect(() => { if (preview || conv.status !== "archived" || conv.group_type !== "course") return; void classGroupSuccessor(conv.id).then(setSucc).catch(() => setSucc(null)); }, [conv.id, conv.status, conv.group_type]); // eslint-disable-line react-hooks/exhaustive-deps
  const [labels, setLabels] = useState<Row[]>([]);
  const canAct = !conv.send_block;
  const isGroup = conv.kind === "group";
  const isMod = isGroup && !!conv.my_role && conv.my_role !== "member";
  useEffect(() => { if (preview || !conv.professional) return; void coSenderLabels(conv.id).then(setLabels).catch(() => setLabels([])); }, [conv.id, conv.professional, rows?.length]); // eslint-disable-line react-hooks/exhaustive-deps
  const nameOf = (m: Message) => {
    const l = labels.find((x) => x["message_id"] === m.id);
    return l?.["name"] ? [l["name"], ROLE_LABEL[l["role"]] ?? l["role"], l["branch"]].filter(Boolean).join(" · ") : `${m.sender_name ?? ""}${m.sender_label ? ` · ${m.sender_label}` : ""}`;
  };
  const failMsg = (e: unknown) => setSendErr(errorText(e, "تعذّر تنفيذ العملية. حاول مرة أخرى."));
  const canReply = conv.allow_replies !== false || isMod;
  const messageMenu = async (m: Message) => {
    const acts: { label: string; run: () => Promise<void> | void }[] = [];
    if (canReply && !readOnly) acts.push({ label: "رد", run: () => { setEditing(null); setReplyTo(m); } });
    if (isMod) acts.push({ label: m.pinned_at ? "إلغاء التثبيت" : "تثبيت", run: async () => { try { await pinMessage(m.id, !m.pinned_at); load(); } catch (e) { failMsg(e); } } });
    if (m.mine) acts.push({ label: "تعديل", run: () => { setReplyTo(null); setEditing({ id: m.id }); setBody(m.body ?? ""); } });
    if (m.mine || isGroup) acts.push({ label: "حذف", run: async () => { if (!(await ask.confirm("حذف الرسالة؟", "يبقى أثرها «حُذفت هذه الرسالة».", "حذف"))) return; try { await deleteMessage(m.id); load(); } catch (e) { failMsg(e); } } });
    if (!m.mine) acts.push({ label: "إبلاغ", run: () => askReport(ask, m.id) });
    if (!acts.length) return;
    const c = await ask.choose("خيارات الرسالة", acts.map((a) => a.label));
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
  const readOnly = conv.status === "archived" || !!conv.send_block || conv.allow_replies === false;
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
    } catch (e) { setSendErr(errorText(e, "تعذّر إرسال الرسالة. حاول مرة أخرى.")); } finally { setBusy(false); }
  };
  const sendVoice = async (c: VoiceClip) => {
    setSendErr(null);
    try { const id = await uploadVoice(conv.id, c); await sendMessage(conv.id, "", newKey(), [id]); setSentTick((n) => n + 1); load(); }
    catch (e) { setSendErr(errorText(e, "تعذّر إرسال التسجيل.")); throw e; }
  };
  const composerFooter = readOnly ? <Notice tone="info">هذه المحادثة للقراءة فقط.</Notice> : (
    <View style={styles.gap}>
    {replyTo && !editing ? (
      <View style={styles.editBar}>
        <AppText weight="bold" color={th.x.link} numberOfLines={1} style={{ flex: 1, fontSize: 12.5 }}>{`رد على ${replyTo.mine ? "رسالتك" : (replyTo.sender_label ? `${replyTo.sender_name} · ${replyTo.sender_label}` : replyTo.sender_name) ?? ""}: ${replyTo.body ?? "مرفق"}`}</AppText>
        <Pressable onPress={() => setReplyTo(null)} accessibilityRole="button" accessibilityLabel="إلغاء الرد" hitSlop={8}><X size={16} color={th.x.link} /></Pressable>
      </View>
    ) : null}
    {editing ? (
      <View style={styles.editBar}>
        <Pencil size={14} color={th.x.link} />
        <AppText weight="bold" color={th.x.link} style={{ flex: 1, fontSize: 13 }}>تعديل الرسالة</AppText>
        <Pressable onPress={() => { setEditing(null); setBody(""); }} accessibilityRole="button" accessibilityLabel="إلغاء التعديل" hitSlop={8}><X size={16} color={th.x.link} /></Pressable>
      </View>
    ) : null}
    {pending.length ? <PendingList items={pending} onRemove={(k) => setPending((x) => x.filter((p) => p.key !== k))} /> : null}
    <View style={styles.composerCard}>
    <View style={styles.composer}>
      <View style={[styles.tools, recording && { flex: 1, flexWrap: "nowrap" }]}>
        {allowFiles && !recording && !editing ? <AttachBar disabled={busy} onPick={(f) => setPending((x) => [...x, ...f])} onError={setSendErr} /> : null}
        {limits?.voice ? <VoiceRecorder limits={limits} disabled={busy} onSend={sendVoice} onError={setSendErr} onActive={setRecording} /> : null}
      </View>
      {recording ? null : <ScaledTextInput value={body} onChangeText={setBody} placeholder="اكتب رسالة…" placeholderTextColor="#8A9C96" multiline maxLength={4000} accessibilityLabel="نص الرسالة" style={styles.input} />}
      {recording ? null : <Pressable onPress={() => void send()} disabled={busy || (!body.trim() && !pending.length)} accessibilityRole="button" accessibilityLabel="إرسال" style={[styles.plus, busy && { opacity: 0.5 }]}><Send size={22} color={th.c.primaryForeground} /></Pressable>}
    </View>
    </View>
    </View>
  );

  if (succOpen && succ) return <SuccessorRoom id={succ} onBack={() => setSuccOpen(false)} />;
  if (showFiles) return <ConvAttachments convId={conv.id} title={conv.title ?? "محادثة"} onBack={() => setShowFiles(false)} />;
  return (
    <SubScreen title={conv.title ?? "محادثة"} eyebrow={<View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>{peerOnline || peer?.online ? <View style={{ width: 9, height: 9, borderRadius: 5, backgroundColor: "#18A058" }} /> : null}<AppText color={peer?.online ? "#18A058" : th.x.subtitle} numberOfLines={1} style={{ fontSize: 13, lineHeight: 19 }}>{peer ? (peer.online ? "متصل" : lastSeenText(peer.last_seen)) : eyebrow ?? `${KIND_LABEL[conv.kind] ?? "محادثة"}${conv.student_name ? ` · ${conv.student_name}` : ""}`}</AppText></View>} onBack={onBack} footer={composerFooter} stickBottom scrollToken={sentTick}
      action={<Pressable onPress={() => { (async () => {
        const last = [...(rows ?? [])].reverse().find((m) => !m.mine && !m.deleted_at);
        const opts: { label: string; run: () => Promise<void> | void }[] = [
          { label: "عرض المرفقات", run: () => setShowFiles(true) },
          { label: muted ? "إلغاء الكتم" : "كتم الإشعارات", run: async () => { try { await setMemberPrefs(conv.id, { muted: !muted }); setMuted(!muted); onChanged?.(); } catch (e) { failMsg(e); } } },
          { label: mineArchived ? "إخراج من الأرشيف" : "أرشفة لدي", run: async () => { try { await setMemberPrefs(conv.id, { archived: !mineArchived }); setMineArchived(!mineArchived); onChanged?.(); } catch (e) { failMsg(e); } } },
          ...(extraActions ?? []).map((x) => ({ label: x.label, run: x.run })),
          ...(last ? [{ label: "إبلاغ عن آخر رسالة", run: () => askReport(ask, last.id) }] : []),
        ];
        const c = await ask.choose("خيارات المحادثة", opts.map((o) => o.label));
        await opts.find((o) => o.label === c)?.run();
      })(); }} accessibilityRole="button" accessibilityLabel="خيارات المحادثة" hitSlop={10} style={{ width: 46, height: 46, borderRadius: 16, backgroundColor: th.s.mint, alignItems: "center", justifyContent: "center" }}><MoreVertical size={20} color={th.x.title} /></Pressable>}
      leading={<PeerAvatar path={conv.avatar_path} title={conv.title} size={46} tint={{ bg: th.s.mint, fg: th.x.link }} strip weight="extrabold" textStyle={styles.hInitial} />}>
      <DataState loading={!rows && !error} error={error} empty={!!rows && !rows.length} emptyTitle="لا رسائل بعد" emptyHint={readOnly ? undefined : "اكتب رسالتك الأولى بالأسفل."} onRetry={load}>
        <View style={styles.gap}>
          {topSlot}
          {succ ? <Pressable onPress={() => setSuccOpen(true)} accessibilityRole="link" style={styles.pinBox}><AppText weight="bold" color={th.x.link} style={{ fontSize: 13 }}>انتقلت المحادثة إلى مجموعة الشعبة — افتح مجموعة الشعبة النشطة</AppText></Pressable> : null}
          {conv.status === "archived" ? <Notice tone="info">🔒 هذه المجموعة مؤرشفة: الرسائل السابقة للقراءة فقط، ولا يمكن الإرسال.</Notice> : null}
          {mineArchived && conv.status !== "archived" ? <Notice tone="info">هذه المحادثة في أرشيفك أنت فقط؛ ما زالت نشطة للآخرين ويمكنك الإرسال فيها.</Notice> : null}
          {muted ? <Notice tone="info">الإشعارات مكتومة لهذه المحادثة.</Notice> : null}
          {(rows ?? []).some((m) => m.pinned_at && !m.deleted_at) ? (
            <View style={styles.pinBox}>
              {(rows ?? []).filter((m) => m.pinned_at && !m.deleted_at).map((m) => <View key={m.id} style={{ flexDirection: "row", alignItems: "center", gap: 6 }}><Pin size={13} color={th.x.link} /><AppText color={th.x.title} numberOfLines={1} style={{ flex: 1, fontSize: 12.5, lineHeight: 19 }}>{m.body || "مرفق"}</AppText></View>)}
            </View>
          ) : null}
          {more && rows?.length ? <Button title="عرض الرسائل الأقدم" variant="ghost" onPress={() => void older()} /> : null}
          {(rows ?? []).map((m, i, all) => {
            const day = m.created_at ? schoolDay(m.created_at) : "";
            const prev = i > 0 ? all[i - 1]!.created_at : null;
            const newDay = !!day && (!prev || schoolDay(prev) !== day);
            return (
            <React.Fragment key={m.id}>
            {newDay ? <View style={styles.dayChip}><AppText variant="micro" weight="bold" color={th.x.link}>{day}</AppText></View> : null}
            <Pressable onLongPress={canAct && !m.deleted_at ? () => void messageMenu(m) : undefined} accessibilityLabel={canAct && !m.deleted_at ? "خيارات الرسالة (ضغطة مطولة)" : undefined} style={[styles.bubble, m.mine ? styles.mine : styles.theirs]}>
              {!m.mine && (conv.kind === "group" || conv.kind === "family") ? <AppText variant="micro" weight="bold" color={th.x.link}>{nameOf(m)}</AppText> : null}
              {m.reply_to ? (() => { const par = all.find((x) => x.id === m.reply_to); return <View style={styles.quote}><AppText numberOfLines={1} color={m.mine ? "#BFD8CF" : th.x.subtitle} style={{ fontSize: 12, lineHeight: 18 }}>{par ? `رد على ${par.mine ? "أنت" : par.sender_name ?? ""}: ${par.deleted_at ? "رسالة محذوفة" : par.body || "مرفق"}` : "رد على رسالة أقدم"}</AppText></View>; })() : null}
              {m.files?.length && !m.deleted_at ? <MessageFiles files={m.files} mine={m.mine} /> : null}
              {m.body || m.deleted_at ? <AppText variant="body" style={{ fontSize: 16, lineHeight: 27 }} color={m.mine ? th.c.primaryForeground : th.c.foreground}>{m.deleted_at ? "حُذفت هذه الرسالة" : m.body ?? ""}</AppText> : null}
              <View style={styles.meta}>
                {m.edited_at && !m.deleted_at ? <AppText color={m.mine ? "#BFD8CF" : th.x.subtitle} style={styles.time}>• معدّلة</AppText> : null}
                {m.mine && !m.deleted_at ? <Check size={13} color="#BFD8CF" strokeWidth={3} /> : null}
                {m.created_at ? <AppText color={m.mine ? "#BFD8CF" : th.x.subtitle} style={styles.time}>{schoolClock(m.created_at)}</AppText> : null}

              </View>
            </Pressable>
            </React.Fragment>
            );
          })}
          {busy ? (
            <View style={[styles.bubble, styles.mine, { opacity: 0.75, flexDirection: "row", alignItems: "center", gap: 8 }]} accessibilityLiveRegion="polite">
              <ActivityIndicator size="small" color={th.c.primaryForeground} />
              <AppText color={th.c.primaryForeground} style={{ fontSize: 14 }}>{pending.length ? "جارٍ رفع المرفقات وإرسالها…" : "جارٍ الإرسال…"}</AppText>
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
  const th = useTheme(); const styles = use_styles(th);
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
  const kidFirst = (link?.name ?? "").split(/\s+/)[0] || "ابنك";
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
          <View style={[styles.cAvatar, { backgroundColor: tint!.bg }]}><AppText weight="extrabold" color={tint!.fg} style={styles.hInitial}>{c.full_name.replace(/^أ\.\s*/, "").trim().charAt(0)}</AppText></View>
        ) : (
          <View style={[styles.cAvatar, { backgroundColor: "#DDF1EB" }]}><Home size={24} color="#0F7A6A" /></View>
        )}
      </Pressable>
    );
  };
  return (
    <SubScreen title="محادثة جديدة" eyebrow={showPicker ? "اختر الابن ثم جهة التواصل" : "اختر جهة من الإدارة"} onBack={onBack}
      action={showPicker ? undefined : <Pressable onPress={() => { setShowQ((v) => !v); setTerm(""); }} accessibilityRole="button" accessibilityLabel="بحث في الجهات" hitSlop={6} style={({ pressed }) => [styles.searchBtn, pressed && { opacity: 0.7 }]}><Search size={22} color={th.x.link} /></Pressable>}>
      {role === "guardian" ? (
        <DataState loading={kids.loading} error={kids.error} empty={!kids.data?.length} emptyTitle="لا يوجد أبناء موثّقون في هذه المدرسة" onRetry={kids.reload}>
          {showPicker ? (<>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}><AppText weight="extrabold" color={th.x.title} style={{ fontSize: 20, lineHeight: 28, flex: 1 }}>اختر الابن</AppText><View style={styles.step}><AppText weight="extrabold" color="#fff" style={{ fontSize: 16 }}>1</AppText></View></View>
          <View style={{ flexDirection: "row", gap: 12 }}>{(kids.data ?? []).map((k, i) => { const on = kid === k.student_id; const tint = KID_TINTS[i % KID_TINTS.length]!; return (
            <Pressable key={k.student_id} onPress={() => { setKid(k.student_id); setTo(""); }} accessibilityRole="radio" accessibilityState={{ checked: on }} accessibilityLabel={k.name} style={[styles.kidCard, on && { borderColor: "#0F5145", backgroundColor: th.s.surface }]}>
              <View style={[styles.cAvatar, { width: 64, height: 64, borderRadius: 32, backgroundColor: tint.bg }]}><AppText weight="extrabold" color={tint.fg} style={{ fontSize: 24, lineHeight: 32 }}>{k.name.trim().charAt(0)}</AppText></View>
              <AppText weight="extrabold" color={th.x.title} style={{ fontSize: 16 }}>{k.name}</AppText>
              {[k.grade, k.section].filter(Boolean).length ? <AppText color={th.x.subtitle} style={{ fontSize: 13, lineHeight: 19 }}>{[k.grade, k.section].filter(Boolean).join(" · ")}</AppText> : null}
              <View style={[styles.radio, on && styles.radioOn, { position: "absolute", top: 12, end: 12 }]}>{on ? <Check size={14} color="#fff" strokeWidth={3} /> : null}</View>
            </Pressable>); })}</View>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}><AppText weight="extrabold" color={th.x.title} style={{ fontSize: 20, lineHeight: 28, flex: 1 }}>اختر جهة التواصل</AppText><View style={styles.step}><AppText weight="extrabold" color="#fff" style={{ fontSize: 16 }}>2</AppText></View></View>
          </>) : null}
        </DataState>
      ) : null}
      {role === "student" || kid ? (
        <DataState loading={contacts.loading} error={contacts.error} empty={!all.length} emptyTitle={q ? "لا نتائج مطابقة" : "لا توجد جهة إدارية متاحة حاليًا"} onRetry={contacts.reload}>
          {showPicker ? <SSearch value={term} onChange={setTerm} placeholder="ابحث عن معلم أو إداري" label="البحث عن جهة" /> : showQ ? <ScaledTextInput value={term} onChangeText={setTerm} placeholder="ابحث عن جهة…" placeholderTextColor="#8A9C96" accessibilityLabel="بحث في الجهات" style={styles.searchField} /> : null}
          {showPicker ? (
            <View style={{ gap: 10 }}>
              {admins.length ? <AppText weight="bold" color={th.x.subtitle} style={{ fontSize: 13, lineHeight: 19 }}>الإدارة</AppText> : null}
              {admins.map((c, i) => contactRow(c, i, false))}
              {teachers.length ? <AppText weight="bold" color={th.x.subtitle} style={{ fontSize: 13, lineHeight: 19 }}>{`معلمو ${kidFirst}`}</AppText> : null}
              {teachers.map((c, i) => contactRow(c, i, true))}
            </View>
          ) : (
            <>
              <SSection title="جهات الإدارة" end={<AppText weight="bold" color={th.x.subtitle} style={{ fontSize: 13 }}>{`${all.length} جهات`}</AppText>} />
              <Panel>
                {all.map((c, i) => (
                  <Pressable key={c.user_id} onPress={() => setTo(c.user_id)} accessibilityRole="radio" accessibilityState={{ checked: to === c.user_id }} style={[styles.conv, i > 0 && styles.border, to === c.user_id && styles.rowOn]}>
                    <View style={[styles.cAvatar, { backgroundColor: CT[i % CT.length]!.bg }]}><AppText weight="extrabold" color={CT[i % CT.length]!.fg} style={styles.hInitial}>{(c.label ?? c.full_name).replace(/^أ\.\s*/, "").replace(/^ال/, "").trim().charAt(0)}</AppText></View>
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
        <Pressable onPress={() => void start()} disabled={busy || !to || !link} accessibilityRole="button" accessibilityLabel="بدء المحادثة" style={[styles.startBtn, (busy || !to || !link) && { opacity: 0.6 }]}>
          <MessageCircle size={22} color="#FFFFFF" />
          <AppText weight="extrabold" color="#FFFFFF" style={{ fontSize: 17, lineHeight: 24 }}>بدء المحادثة</AppText>
        </Pressable>
      ) : (
        <>
          <SSection title="رسالتك" />
          <ScaledTextInput value={body} onChangeText={setBody} multiline maxLength={4000} placeholder={to ? `اكتب رسالتك ل${(contacts.data ?? []).find((c) => c.user_id === to)?.label ?? ""}…` : "اكتب رسالتك…"} placeholderTextColor="#8A9C96" accessibilityLabel="الرسالة الأولى (اختياري)" style={styles.area} />
          {err ? <Notice tone="error">{err}</Notice> : null}
          <GradButton title="بدء المحادثة" icon={Send} onPress={() => void start()} loading={busy} disabled={!to} />
        </>
      )}
      {showPicker && err ? <Notice tone="error">{err}</Notice> : null}
    </SubScreen>
  );
};

const ROLE_AR: Record<string, string> = {
  principal: "مدير المدرسة", vice_principal: "الوكيل", dept_head: "رئيس قسم", supervisor: "مشرف تربوي",
  student_affairs: "شؤون الطلاب", teacher: "معلم", counselor: "مرشد", nurse: "التوجيه الصحي", security: "الأمن",
};

/** محادثة المعلم الجديدة: مع ولي أمر طالب من تكليفه الساري، أو مع زميل في مدرسته — كما في المنصة. */
type GuardianRow = { guardian_id: string; full_name: string; relationship: string | null; student_id: string; student: string; section: string | null };
export const TeacherNewChat: React.FC<{ onBack: () => void; onCreated: (id: string) => void; previewPicked?: string[] }> = ({ onBack, onCreated, previewPicked }) => {
  const th = useTheme(); const styles = use_styles(th);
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
      <Pressable onPress={() => void start()} accessibilityRole="button" accessibilityLabel="بدء المحادثة" disabled={busy || (mode === "staff" ? !to : !picked.length)} style={({ pressed }) => [styles.newSend, (busy || (mode === "staff" ? !to : !picked.length)) && { opacity: 0.5 }, pressed && { opacity: 0.85 }]}>
        <View style={{ transform: [{ scaleX: -1 }] }}><Send size={22} color="#FFFFFF" /></View>
      </Pressable>
      <ScaledTextInput value={body} onChangeText={setBody} placeholder="اكتب رسالتك الأولى..." placeholderTextColor="#8A9B96" style={styles.newInput} multiline maxLength={4000} />
    </View>
  );
  return (
    <TSubScreen title="محادثة جديدة" eyebrow="اختر المستلم ثم اكتب رسالتك" onBack={onBack} footer={composer}>
      <View style={{ flexDirection: "row", gap: 12 }}>{([["family", "ولي أمر طالب", "تواصل مع أسرة الطالب", Users, "#FDEFD9", "#C46A0A"], ["staff", "زميل", "معلم أو إداري", Briefcase, "#E6EEFF", "#2F5BD3"]] as const).map(([k, l, h, I, bg, fg]) => { const on = mode === k; return (
        <Pressable key={k} accessibilityRole="radio" accessibilityState={{ checked: on }} accessibilityLabel={l} onPress={() => { setMode(k); setTo(""); setPicked([]); setSec(""); setSearch(""); }} style={[styles.kidCard, on && { borderColor: "#0F5145" }]}>
          <View style={{ width: 52, height: 52, borderRadius: 26, backgroundColor: bg, alignItems: "center", justifyContent: "center" }}><I size={24} color={fg} /></View>
          <AppText weight="extrabold" color={th.x.title} numberOfLines={1} style={{ fontSize: 15, lineHeight: 22 }}>{l}</AppText>
          <AppText variant="caption" color={th.x.subtitle} align="center" numberOfLines={1}>{h}</AppText>
          {on ? <View style={[styles.gCheck, styles.gCheckOn, { position: "absolute", top: 12, end: 12 }]}><Check size={16} color="#FFFFFF" strokeWidth={3} /></View> : null}
        </Pressable>); })}</View>
      <SSearch value={search} onChange={setSearch} placeholder="ابحث بالاسم أو اسم الطالب" label="بحث بالاسم" />
      {mode === "family" ? (
        <>
          {sections.length ? (
            <View style={styles.chipRow}>
              {["", ...sections].map((c) => { const on = sec === c; return (
                <Pressable key={c || "all"} onPress={() => setSec(c)} accessibilityRole="button" accessibilityState={{ selected: on }} style={[styles.chip, on && styles.chipOn]}>
                  <AppText weight="extrabold" color={on ? "#0F5145" : th.x.title} style={{ fontSize: 14, lineHeight: 20 }}>{c || "الكل"}</AppText>
                </Pressable>); })}
            </View>
          ) : null}
          <View style={styles.secHead}><View style={styles.secBar} /><AppText weight="extrabold" color={th.x.title} style={{ fontSize: 17, lineHeight: 24 }}>أولياء الأمور</AppText></View>
          <DataState loading={students.loading || guardians.loading} error={students.error || guardians.error} empty={!shownGuardians.length} emptyTitle="لا يوجد أولياء أمور موثّقون لطلابك" onRetry={guardians.reload}>
            <Panel>
              {shownGuardians.slice(0, 80).map((r, i) => {
                const on = picked.includes(r.guardian_id);
                const tint = GT[i % GT.length]!;
                return (
                  <Pressable key={`${r.guardian_id}:${r.student_id}`} onPress={() => setPicked(on ? picked.filter((y) => y !== r.guardian_id) : [...picked, r.guardian_id])} accessibilityRole="checkbox" accessibilityState={{ checked: on }} style={[styles.conv, i > 0 && styles.border]}>
                    <View style={[styles.gAvatar, { backgroundColor: tint.bg }]}><AppText weight="extrabold" color={tint.fg} style={{ fontSize: 18, lineHeight: 26 }}>{r.full_name.trim().charAt(0)}</AppText></View>
                    <View style={styles.flex}><AppText variant="bodyStrong">{r.full_name}</AppText><AppText variant="micro" color={th.c.mutedForeground} numberOfLines={1}>{[`${r.relationship === "أم" ? "ولية أمر" : "ولي أمر"} ${r.student}`, r.section].filter(Boolean).join(" · ")}</AppText></View>
                    {check(on)}
                  </Pressable>
                );
              })}
            </Panel>
          </DataState>
          {pickedRows.length ? (
            <View style={{ gap: 8 }}>
              <AppText variant="label" weight="bold">{`المستلمون (${pickedRows.length})`}</AppText>
              <View style={styles.chipRow}>
                {pickedRows.map((r) => (
                  <Pressable key={r.guardian_id} onPress={() => setPicked(picked.filter((y) => y !== r.guardian_id))} accessibilityRole="button" accessibilityLabel={`إزالة ${r.full_name}`} style={styles.pickChip}>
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
              {([["school", "زملاء هذه المدرسة"], ...(xb.data?.me ? [["xbranch", "زميل في فرع آخر"]] : []), ...(csMe.data ? [["cs", "خدمة العملاء — أي مدرسة وأي شخص"]] : [])] as [string, string][]).map(([k, l]) => { const on = subMode === k; return (
                <Pressable key={k} onPress={() => { setSub(k as "school" | "xbranch" | "cs"); setTo(""); }} accessibilityRole="button" accessibilityState={{ selected: on }} style={[styles.chip, on && styles.chipOn]}>
                  <AppText weight="extrabold" color={on ? "#0F5145" : th.x.title} style={{ fontSize: 13.5, lineHeight: 20 }}>{l}</AppText>
                </Pressable>); })}
            </View>
          ) : null}
          {subMode === "cs" ? <AppText color={th.x.subtitle} style={{ fontSize: 12.5, lineHeight: 19 }}>ابحث بالاسم واختر الفرع والدور؛ يشمل الموظفين وأولياء الأمور في المدارس المصرح لك بها.</AppText> : subMode === "xbranch" ? <AppText color={th.x.subtitle} style={{ fontSize: 12.5, lineHeight: 19 }}>ابحث بالاسم واختر الفرع؛ يظهر بجوار كل اسم الدور والفرع. المراسلة لا تمنح وصولًا لبيانات الفرع الآخر.</AppText> : null}
          {subMode === "school" ? (
            <DataState loading={staff.loading} error={staff.error} empty={!shownStaff.length} emptyTitle="لا يوجد زملاء" onRetry={staff.reload}>
              <Panel>
                {shownStaff.slice(0, 80).map((x, i) => (
                  <Pressable key={x.user_id} onPress={() => setTo(x.user_id)} accessibilityRole="radio" accessibilityState={{ checked: to === x.user_id }} style={[styles.conv, i > 0 && styles.border]}>
                    {check(to === x.user_id)}
                    <View style={styles.flex}><AppText variant="bodyStrong">{x.full_name}</AppText><AppText variant="micro" color={th.c.mutedForeground}>{[x.role && (ROLE_AR[x.role] ?? ""), x.department].filter(Boolean).join(" · ")}</AppText></View>
                  </Pressable>
                ))}
              </Panel>
            </DataState>
          ) : (
            <DataState loading={wide.loading && !wide.data} error={wide.error} empty={!(wide.data ?? []).length} emptyTitle="لا نتائج مطابقة" onRetry={wide.reload}>
              <Panel>
                {(wide.data ?? []).slice(0, 80).map((x, i) => (
                  <Pressable key={x.user_id} onPress={() => setTo(x.user_id)} accessibilityRole="radio" accessibilityState={{ checked: to === x.user_id }} style={[styles.conv, i > 0 && styles.border]}>
                    {check(to === x.user_id)}
                    <View style={styles.flex}><AppText variant="bodyStrong">{x.full_name}</AppText><AppText variant="micro" color={th.c.mutedForeground}>{[(x.roles ?? []).map((r) => ROLE_LABEL[r] ?? r).join("، "), x.school_name, x.dept_name].filter(Boolean).join(" · ")}</AppText></View>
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
  editBar: { flexDirection: "row", alignItems: "center", gap: 8, backgroundColor: "#E3F2EC", borderRadius: 14, paddingHorizontal: 12, paddingVertical: 8 },
  quote: { borderStartWidth: 2, borderStartColor: "#7FB5A5", paddingStart: 8 },
  pinBox: { backgroundColor: "#EAF4F0", borderRadius: 14, padding: 10, gap: 6 },
  step: { width: 36, height: 36, borderRadius: 18, backgroundColor: t.s.primary, alignItems: "center", justifyContent: "center" },
  gCheck: { width: 26, height: 26, borderRadius: 13, borderWidth: 2, borderColor: "#C9D6D1", alignItems: "center", justifyContent: "center" },
  gCheckOn: { backgroundColor: t.s.primary, borderColor: "#0F5145" },
  gAvatar: { width: 46, height: 46, borderRadius: 23, alignItems: "center", justifyContent: "center" },
  chipRow: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  chip: { height: 40, paddingHorizontal: 18, borderRadius: 20, backgroundColor: t.s.surface, borderWidth: 2, borderColor: "transparent", alignItems: "center", justifyContent: "center" },
  chipOn: { borderColor: "#0F5145" },
  secHead: { flexDirection: "row", alignItems: "center", gap: 10, marginTop: 4 },
  secBar: { width: 4, height: 20, borderRadius: 3, backgroundColor: "#176B5D" },
  pickChip: { flexDirection: "row", alignItems: "center", gap: 6, backgroundColor: "#DFF0E8", borderRadius: 18, paddingHorizontal: 12, paddingVertical: 8 },
  newComposer: { flexDirection: "row", alignItems: "center", gap: 10, paddingHorizontal: 16, paddingVertical: 10, backgroundColor: t.s.canvas },
  newInput: { flex: 1, minHeight: 48, maxHeight: 120, borderWidth: 1.5, borderColor: t.s.border, borderRadius: 26, backgroundColor: t.s.surface, paddingHorizontal: 18, paddingVertical: 10, fontFamily: FONTS.regular, fontSize: 15, textAlign: "right", color: t.c.foreground },
  newSend: { width: 52, height: 52, borderRadius: 26, backgroundColor: "#11524A", alignItems: "center", justifyContent: "center" },
  kidCard: { flex: 1, alignItems: "center", gap: 8, paddingVertical: 20, borderRadius: 28, backgroundColor: t.s.surface, borderWidth: 1.5, borderColor: "transparent" },
  meta: { flexDirection: "row", alignItems: "center", gap: 6 },
  time: { fontSize: 12, lineHeight: 18 },
  cAvatar: { width: 54, height: 54, borderRadius: 27, alignItems: "center", justifyContent: "center" },
  rowOn: { backgroundColor: "#E9F5F0", borderRadius: 18 },
  searchBtn: { width: 46, height: 46, borderRadius: 16, backgroundColor: t.s.mint, alignItems: "center", justifyContent: "center" },
  searchField: { borderWidth: 1.5, borderColor: t.s.border, borderRadius: 18, backgroundColor: t.s.surface, paddingHorizontal: 16, paddingVertical: 12, fontFamily: FONTS.regular, fontSize: 15, textAlign: "right", color: t.c.foreground },
  area: { minHeight: 90, borderWidth: 1.5, borderColor: t.s.border, borderRadius: 24, backgroundColor: t.s.surface, padding: 16, fontFamily: FONTS.regular, fontSize: 15, textAlign: "right", textAlignVertical: "top", color: t.c.foreground },
  hAvatar: { width: 46, height: 46, borderRadius: 23, alignItems: "center", justifyContent: "center" },
  hInitial: { fontSize: 20, lineHeight: 28 },
  tools: { flexDirection: "row", alignItems: "center", gap: SPACING.xs, flexWrap: "wrap" },
  flex: { flex: 1 },
  gap: { gap: SPACING.md },
  row: { flexDirection: "row", alignItems: "center", gap: SPACING.sm },
  plus: { width: 54, height: 54, borderRadius: 27, backgroundColor: "#11524A", alignItems: "center", justifyContent: "center" },
  conv: { flexDirection: "row", alignItems: "center", gap: SPACING.md, paddingVertical: SPACING.md, minHeight: 56 },
  border: { borderTopWidth: 1, borderTopColor: t.c.border },
  pdot: { position: "absolute", bottom: 0, end: 0, width: 13, height: 13, borderRadius: 7, borderWidth: 2, borderColor: t.s.surface },
  avatar: { width: 42, height: 42, borderRadius: 21, backgroundColor: t.c.primaryTint, alignItems: "center", justifyContent: "center" },
  badge: { minWidth: 20, height: 20, borderRadius: 10, backgroundColor: t.c.primary, alignItems: "center", justifyContent: "center", paddingHorizontal: 5 },
  bubble: { maxWidth: "82%", borderRadius: 26, paddingHorizontal: 16, paddingVertical: 10, gap: 4 },
  dayChip: { alignSelf: "center", backgroundColor: "#E3F2EC", borderRadius: 16, paddingHorizontal: SPACING.lg, paddingVertical: 6 },
  mine: { alignSelf: "flex-end", backgroundColor: "#11524A", borderBottomEndRadius: 24 },
  theirs: { alignSelf: "flex-start", backgroundColor: t.c.card, borderTopStartRadius: 24, shadowColor: "#0F172A", shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.05, shadowRadius: 8, elevation: 1 },
  composerCard: { backgroundColor: t.c.card, borderRadius: 40, padding: 8, gap: SPACING.xs, shadowColor: "#0F172A", shadowOffset: { width: 0, height: 6 }, shadowOpacity: 0.1, shadowRadius: 18, elevation: 8 },
  composer: { flexDirection: "row", alignItems: "center", gap: SPACING.sm },
  input: { flex: 1, minHeight: 46, maxHeight: 140, borderWidth: 0, borderRadius: 26, backgroundColor: "transparent", paddingHorizontal: SPACING.lg, paddingVertical: SPACING.sm, fontFamily: FONTS.regular, fontSize: 15, textAlign: "right", color: t.c.foreground },
  radio: { width: 30, height: 30, borderRadius: 15, borderWidth: 2, borderColor: "#D3E0DB", alignItems: "center", justifyContent: "center" },
  contactCard: { backgroundColor: t.s.surface, borderRadius: 24, paddingHorizontal: 14, paddingVertical: 12, borderWidth: 1.5, borderColor: "transparent" },
  contactOn: { borderColor: "#0F5145" },
  startBtn: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 10, minHeight: 64, borderRadius: 32, backgroundColor: t.s.primary },
  radioOn: { borderColor: "#11524A", backgroundColor: "#11524A" },
});
const use_styles = (t: Theme) => React.useMemo(() => mk_styles(t), [t]);
