import React, { useEffect, useRef, useState } from "react";
import { Alert, Pressable, StyleSheet, TextInput, View } from "react-native";
import { Briefcase, Check, Plus, Send, Users } from "lucide-react-native";
import { AppText, Button, Notice, TextField } from "../../components/ui";
import { Chips, DataState, Panel, Pill, SubScreen } from "../../components/StudentKit";
import { GradButton } from "../../components/entry/EntryKit";
import { SSection, SSearch } from "../../components/student/SKit";
import {
  fetchConversations, fetchGuardianContacts, fetchGuardianLinks, fetchMessages, fetchStudentContacts, inbox, KIND_LABEL,
  markConversationRead, newKey, sendMessage, fetchChatLimits, uploadChatFile, uploadVoice, type ChatLimits, startFamilyConversation, startStudentConversation, fetchTeacherStudents, fetchFamilyContacts, fetchStaffDirectory, startDirectConversation, myUserId, type Contact, type Conversation, type Message,
} from "../../api/family";
import { reportMessage } from "../../api/family";
import { AttachBar, MessageFiles, PendingList, VoiceRecorder, type PickedFile, type VoiceClip } from "./ChatMedia";
import { useAuth } from "../../hooks/useAuth";
import { errorText, useLoad } from "../../hooks/useLoad";
import { schoolClock, schoolTime } from "../../lib/studentData";
import { COLORS, FONTS, SPACING } from "../../theme/tokens";

type Role = "student" | "guardian";

/** ألوان هادئة متناوبة لأيقونات الأسماء في القائمة. */
/** عنوان اليوم في المحادثة: «اليوم» أو «أمس» أو التاريخ. */
function schoolDay(iso: string): string {
  const f = (d: Date) => d.toLocaleDateString("en-CA", { timeZone: "Asia/Riyadh" });
  const d = new Date(iso); const now = new Date();
  if (f(d) === f(now)) return "اليوم";
  if (f(d) === f(new Date(now.getTime() - 86400000))) return "أمس";
  return f(d).replace(/-/g, "/");
}

const AVATAR_TINTS = [{ bg: "#E8F5F1", fg: "#0F5145" }, { bg: "#E0ECFF", fg: "#1E3A8A" }, { bg: "#FEF3C7", fg: "#B45309" }, { bg: "#EDE9FE", fg: "#5B21B6" }];

/** قائمة المحادثات (الوارد/الأرشيف) مع زر محادثة جديدة. */
export const ConversationList: React.FC<{ role: Role | "teacher"; onOpen: (c: Conversation) => void; onNew?: () => void }> = ({ role, onOpen, onNew }) => {
  const { active } = useAuth();
  const [box, setBox] = useState<"inbox" | "archive">("inbox");
  const q = useLoad(() => fetchConversations(active?.schoolId ?? ""), [active?.schoolId]);
  const [term, setTerm] = useState("");
  const all = inbox(q.data ?? [], role, box === "archive");
  const t = term.trim();
  const rows = t ? all.filter((c) => `${c.title ?? ""} ${c.student_name ?? ""} ${c.last_body ?? ""}`.includes(t)) : all;
  return (
    <View style={styles.gap}>
      <SSearch value={term} onChange={setTerm} placeholder="ابحث في المحادثات…" label="البحث في المحادثات" />
      <View style={styles.row}>
        <View style={styles.flex}><Chips label="الصندوق" value={box} onChange={setBox} items={[{ key: "inbox", label: role === "student" ? "رسائلي" : "الوارد" }, { key: "archive", label: "الأرشيف" }]} /></View>
        {onNew ? <Pressable onPress={onNew} accessibilityRole="button" accessibilityLabel="محادثة جديدة" style={styles.plus}><Plus size={20} color={COLORS.primaryForeground} /></Pressable> : null}
      </View>
      <DataState loading={q.loading} error={q.error} empty={!rows.length} emptyTitle={t ? "لا نتائج مطابقة" : box === "archive" ? "الأرشيف فارغ" : "لا توجد محادثات"} emptyHint={box === "inbox" && onNew ? (role === "teacher" ? "ابدأ محادثة جديدة من زر +" : "ابدأ محادثة جديدة مع إدارة المدرسة من زر +") : undefined} onRetry={q.reload}>
        <Panel>
          {rows.map((c, i) => (
            <Pressable key={c.id} onPress={() => onOpen(c)} accessibilityRole="button" accessibilityLabel={`${c.title ?? ""}${c.unread ? `، ${c.unread} غير مقروءة` : ""}`} style={({ pressed }) => [styles.conv, i > 0 && styles.border, pressed && { backgroundColor: COLORS.muted }]}>
              <View style={[styles.avatar, { backgroundColor: AVATAR_TINTS[i % AVATAR_TINTS.length]!.bg }]}><AppText weight="bold" color={AVATAR_TINTS[i % AVATAR_TINTS.length]!.fg}>{String(c.title ?? "؟").trim().charAt(0)}</AppText></View>
              <View style={styles.flex}>
                <View style={styles.row}>
                  <AppText variant="bodyStrong" weight={c.unread ? "extrabold" : "semibold"} style={styles.flex} numberOfLines={1}>{c.title ?? "محادثة"}</AppText>
                  {c.last_at ? <AppText variant="micro" color={COLORS.mutedForeground}>{schoolTime(c.last_at)}</AppText> : null}
                </View>
                <AppText variant="micro" color={COLORS.mutedForeground} numberOfLines={1}>{`${KIND_LABEL[c.kind] ?? ""}${c.student_name ? ` · ${c.student_name}` : ""}`}</AppText>
                <View style={styles.row}>
                  <AppText variant="caption" color={COLORS.mutedForeground} style={styles.flex} numberOfLines={1}>{c.last_body ?? "لا رسائل بعد"}</AppText>
                  {c.unread ? <View style={styles.badge}><AppText variant="micro" weight="bold" color={COLORS.primaryForeground}>{String(c.unread)}</AppText></View> : null}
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

/** يسأل عن السبب ثم يرسل البلاغ إلى مراجعي المدرسة. */
function askReport(messageId: string) {
  Alert.alert("إبلاغ عن الرسالة", "اختر سبب البلاغ. سيصل البلاغ إلى مراجعي المدرسة.", [
    ...REPORT_REASONS.map((reason) => ({
      text: reason,
      onPress: () => {
        reportMessage(messageId, reason).then(
          () => Alert.alert("تم إرسال البلاغ", "شكرًا لك. ستراجعه إدارة المدرسة."),
          (e) => Alert.alert("تعذّر إرسال البلاغ", errorText(e, "حاول مرة أخرى لاحقًا.")),
        );
      },
    })),
    { text: "إلغاء", style: "cancel" as const },
  ]);
}

export const Thread: React.FC<{ conv: Conversation; onBack: () => void; preview?: Message[] }> = ({ conv, onBack, preview }) => {
  const [rows, setRows] = useState<Message[] | null>(preview ?? null);
  const [error, setError] = useState(false);
  const [more, setMore] = useState(!preview);
  const [body, setBody] = useState("");
  const [busy, setBusy] = useState(false);
  const [sendErr, setSendErr] = useState<string | null>(null);
  const key = useRef(newKey());
  const [limits, setLimits] = useState<ChatLimits | null>(null);
  const [pending, setPending] = useState<PickedFile[]>([]);
  useEffect(() => { if (preview) return; void fetchChatLimits(conv.id).then(setLimits).catch(() => setLimits(null)); }, [conv.id]);
  const load = () => {
    setError(false);
    fetchMessages(conv.id).then((r) => { setRows(r); setMore(r.length >= 30); const last = r[r.length - 1]; if (last) void markConversationRead(conv.id, last.seq).catch(() => undefined); }).catch(() => setError(true));
  };
  useEffect(() => { if (!preview) load(); }, [conv.id]); // eslint-disable-line react-hooks/exhaustive-deps
  const older = async () => {
    const first = rows?.[0];
    if (!first) return;
    try { const r = await fetchMessages(conv.id, first.seq); setMore(r.length >= 30); setRows((x) => [...r, ...(x ?? [])]); } catch { setError(true); }
  };
  const readOnly = conv.status === "archived" || !!conv.send_block || conv.allow_replies === false;
  const allowFiles = limits?.attachments !== false && (conv as { allow_attachments?: boolean }).allow_attachments !== false;
  const send = async () => {
    if ((!body.trim() && !pending.length) || busy) return;
    setBusy(true); setSendErr(null);
    try {
      const ids: string[] = [];
      for (const f of pending) ids.push(await uploadChatFile(conv.id, f));
      await sendMessage(conv.id, body.trim(), key.current, ids); key.current = newKey(); setBody(""); setPending([]); load();
    } catch (e) { setSendErr(errorText(e, "تعذّر إرسال الرسالة. حاول مرة أخرى.")); } finally { setBusy(false); }
  };
  const sendVoice = async (c: VoiceClip) => {
    setSendErr(null);
    try { const id = await uploadVoice(conv.id, c); await sendMessage(conv.id, "", newKey(), [id]); load(); }
    catch (e) { setSendErr(errorText(e, "تعذّر إرسال التسجيل.")); throw e; }
  };
  return (
    <SubScreen title={conv.title ?? "محادثة"} eyebrow={`${KIND_LABEL[conv.kind] ?? "محادثة"}${conv.student_name ? ` · ${conv.student_name}` : ""}`} onBack={onBack}
      leading={<View style={[styles.hAvatar, { backgroundColor: "#DDF1EB" }]}><AppText weight="extrabold" color="#0F5145" style={styles.hInitial}>{String(conv.title ?? "؟").replace(/^أ\.\s*/, "").trim().charAt(0)}</AppText></View>}>
      <DataState loading={!rows && !error} error={error} empty={!!rows && !rows.length} emptyTitle="لا رسائل بعد" emptyHint={readOnly ? undefined : "اكتب رسالتك الأولى بالأسفل."} onRetry={load}>
        <View style={styles.gap}>
          {more && rows?.length ? <Button title="عرض الرسائل الأقدم" variant="ghost" onPress={() => void older()} /> : null}
          {(rows ?? []).map((m, i, all) => {
            const day = m.created_at ? schoolDay(m.created_at) : "";
            const prev = i > 0 ? all[i - 1]!.created_at : null;
            const newDay = !!day && (!prev || schoolDay(prev) !== day);
            return (
            <React.Fragment key={m.id}>
            {newDay ? <View style={styles.dayChip}><AppText variant="micro" weight="bold" color={COLORS.primary}>{day}</AppText></View> : null}
            <View style={[styles.bubble, m.mine ? styles.mine : styles.theirs]}>
              {!m.mine && (conv.kind === "group" || conv.kind === "family") ? <AppText variant="micro" weight="bold" color={COLORS.primary}>{`${m.sender_name ?? ""}${m.sender_label ? ` · ${m.sender_label}` : ""}`}</AppText> : null}
              <AppText variant="body" style={{ fontSize: 15, lineHeight: 24 }} color={m.mine ? COLORS.primaryForeground : COLORS.foreground}>{m.deleted_at ? "حُذفت هذه الرسالة" : m.body ?? ""}</AppText>
              {m.files?.length && !m.deleted_at ? <MessageFiles files={m.files} mine={m.mine} /> : null}
              <View style={styles.meta}>
                {m.created_at ? <AppText color={m.mine ? "#BFD8CF" : "#6B7F79"} style={styles.time}>{schoolClock(m.created_at)}</AppText> : null}
                {!m.mine && !m.deleted_at ? <Pressable onPress={() => askReport(m.id)} accessibilityRole="button" accessibilityLabel="إبلاغ عن الرسالة" hitSlop={8}><AppText weight="bold" color="#6B7F79" style={styles.time}>· إبلاغ</AppText></Pressable> : null}
              </View>
            </View>
            </React.Fragment>
            );
          })}
        </View>
      </DataState>
      {readOnly ? <Notice tone="info">هذه المحادثة للقراءة فقط.</Notice> : (
        <View style={styles.gap}>
        {pending.length ? <PendingList items={pending} onRemove={(k) => setPending((x) => x.filter((p) => p.key !== k))} /> : null}
        <View style={styles.composerCard}>
        <View style={styles.composer}>
          <Pressable onPress={() => void send()} disabled={busy || (!body.trim() && !pending.length)} accessibilityRole="button" accessibilityLabel="إرسال" style={[styles.plus, (busy || (!body.trim() && !pending.length)) && { opacity: 0.5 }]}><Send size={22} color={COLORS.primaryForeground} /></Pressable>
          <TextInput value={body} onChangeText={setBody} placeholder="اكتب رسالة…" placeholderTextColor="#8A9C96" multiline maxLength={4000} accessibilityLabel="نص الرسالة" style={styles.input} />
          <View style={styles.tools}>
            {allowFiles ? <AttachBar disabled={busy} onPick={(f) => setPending((x) => [...x, ...f])} onError={setSendErr} /> : null}
            {limits?.voice ? <VoiceRecorder limits={limits} disabled={busy} onSend={sendVoice} onError={setSendErr} /> : null}
          </View>
        </View>
        </View>
        </View>
      )}
      {sendErr ? <Notice tone="error">{sendErr}</Notice> : null}
    </SubScreen>
  );
};

/** محادثة جديدة مع إدارة المدرسة؛ ولي الأمر يختار الابن أولًا. الجهات المسموحة يحددها الخادم. */
export const NewChat: React.FC<{ role: Role; onBack: () => void; onCreated: (id: string) => void; previewContacts?: Contact[] }> = ({ role, onBack, onCreated, previewContacts }) => {
  const { active } = useAuth();
  const kids = useLoad(() => (role === "guardian" ? fetchGuardianLinks(active?.schoolId ?? "") : Promise.resolve([])), [role, active?.schoolId]);
  const [kid, setKid] = useState("");
  useEffect(() => { if (!kid && kids.data?.length) setKid(kids.data[0]!.student_id); }, [kids.data, kid]);
  const loaded = useLoad<Contact[]>(() => (role === "student" ? fetchStudentContacts() : kid ? fetchGuardianContacts(kid) : Promise.resolve([])), [role, kid]);
  const contacts = previewContacts ? { data: previewContacts, loading: false, error: false, reload: () => undefined } : loaded;
  const [to, setTo] = useState("");
  const [body, setBody] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const key = useRef(newKey());
  const link = kids.data?.find((k) => k.student_id === kid);
  const start = async () => {
    setBusy(true); setErr(null);
    try {
      const id = role === "student" ? await startStudentConversation(to) : await startFamilyConversation(kid, link!.guardian_id, to);
      if (body.trim()) await sendMessage(id, body.trim(), key.current).catch(() => undefined);
      onCreated(id);
    } catch (e) { setErr(errorText(e)); } finally { setBusy(false); }
  };
  return (
    <SubScreen title="محادثة جديدة" eyebrow="اختر جهة من الإدارة" onBack={onBack}>
      {role === "guardian" ? (
        <DataState loading={kids.loading} error={kids.error} empty={!kids.data?.length} emptyTitle="لا يوجد أبناء موثّقون في هذه المدرسة" onRetry={kids.reload}>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}><View style={styles.step}><AppText weight="extrabold" color="#fff" style={{ fontSize: 16 }}>1</AppText></View><AppText weight="extrabold" color="#0F2A25" style={{ fontSize: 20, lineHeight: 28 }}>اختر الابن</AppText></View>
          <View style={{ flexDirection: "row", gap: 12 }}>{(kids.data ?? []).map((k, i) => { const on = kid === k.student_id; return (
            <Pressable key={k.student_id} onPress={() => { setKid(k.student_id); setTo(""); }} accessibilityRole="radio" accessibilityState={{ checked: on }} accessibilityLabel={k.name} style={[styles.kidCard, on && { borderColor: "#0F5145", backgroundColor: "#EAF6F0" }]}>
              <View style={[styles.cAvatar, { width: 64, height: 64, borderRadius: 32, backgroundColor: CT[i % CT.length]!.bg }]}><AppText weight="extrabold" color={CT[i % CT.length]!.fg} style={{ fontSize: 24, lineHeight: 32 }}>{k.name.trim().charAt(0)}</AppText></View>
              <AppText weight="extrabold" color="#0F2A25" style={{ fontSize: 16 }}>{k.name}</AppText>
              <View style={[styles.radio, on && styles.radioOn, { position: "absolute", top: 12, end: 12 }]}>{on ? <Check size={14} color="#fff" strokeWidth={3} /> : null}</View>
            </Pressable>); })}</View>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}><View style={styles.step}><AppText weight="extrabold" color="#fff" style={{ fontSize: 16 }}>2</AppText></View><AppText weight="extrabold" color="#0F2A25" style={{ fontSize: 20, lineHeight: 28 }}>اختر جهة التواصل</AppText></View>
        </DataState>
      ) : null}
      {role === "student" || kid ? (
        <DataState loading={contacts.loading} error={contacts.error} empty={!contacts.data?.length} emptyTitle="لا توجد جهة إدارية متاحة حاليًا" onRetry={contacts.reload}>
          {role === "guardian" ? null : <SSection title="جهات الإدارة" end={<AppText weight="bold" color="#6B7F79" style={{ fontSize: 13 }}>{`${(contacts.data ?? []).length} جهات`}</AppText>} />}
          <Panel>
            {(contacts.data ?? []).map((c, i) => (
              <Pressable key={c.user_id} onPress={() => setTo(c.user_id)} accessibilityRole="radio" accessibilityState={{ checked: to === c.user_id }} style={[styles.conv, i > 0 && styles.border, to === c.user_id && styles.rowOn]}>
                <View style={[styles.cAvatar, { backgroundColor: CT[i % CT.length]!.bg }]}><AppText weight="extrabold" color={CT[i % CT.length]!.fg} style={styles.hInitial}>{(c.label ?? c.full_name).replace(/^أ\.\s*/, "").replace(/^ال/, "").trim().charAt(0)}</AppText></View>
                <View style={styles.flex}><AppText weight="extrabold" color="#0F2A25" style={{ fontSize: 16 }}>{c.label ?? c.full_name}</AppText>{c.label ? <AppText color="#6B7F79" style={{ fontSize: 14 }}>{c.full_name}</AppText> : null}</View>
                <View style={[styles.radio, to === c.user_id && styles.radioOn]}>{to === c.user_id ? <Check size={14} color="#fff" strokeWidth={3} /> : null}</View>
              </Pressable>
            ))}
          </Panel>
        </DataState>
      ) : null}
      <SSection title="رسالتك" />
      <TextInput value={body} onChangeText={setBody} multiline maxLength={4000} placeholder="اكتب رسالتك…" placeholderTextColor="#8A9C96" accessibilityLabel="الرسالة الأولى (اختياري)" style={styles.area} />
      {err ? <Notice tone="error">{err}</Notice> : null}
      <GradButton title="بدء المحادثة" icon={Send} onPress={() => void start()} loading={busy} disabled={!to || (role === "guardian" && !link)} />
    </SubScreen>
  );
};

const ROLE_AR: Record<string, string> = {
  principal: "مدير المدرسة", vice_principal: "الوكيل", dept_head: "رئيس قسم", supervisor: "مشرف تربوي",
  student_affairs: "شؤون الطلاب", teacher: "معلم", counselor: "مرشد", nurse: "التوجيه الصحي", security: "الأمن",
};

/** محادثة المعلم الجديدة: مع ولي أمر طالب من تكليفه الساري، أو مع زميل في مدرسته — كما في المنصة. */
export const TeacherNewChat: React.FC<{ onBack: () => void; onCreated: (id: string) => void }> = ({ onBack, onCreated }) => {
  const { active } = useAuth();
  const school = active?.schoolId ?? "";
  const [mode, setMode] = useState<"family" | "staff">("family");
  const [student, setStudent] = useState("");
  const [picked, setPicked] = useState<string[]>([]);
  const [to, setTo] = useState("");
  const [search, setSearch] = useState("");
  const [body, setBody] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const students = useLoad(() => (mode === "family" ? fetchTeacherStudents(school) : Promise.resolve([])), [mode, school]);
  const guardians = useLoad(() => (student ? fetchFamilyContacts(student) : Promise.resolve([])), [student]);
  const staff = useLoad(() => (mode === "staff" ? fetchStaffDirectory(school) : Promise.resolve([])), [mode, school]);
  const uniq = [...new Map((students.data ?? []).map((x) => [x.student_id, x])).values()];
  const term = search.trim();
  const shownStudents = uniq.filter((x) => !term || x.full_name.includes(term));
  const shownStaff = (staff.data ?? []).filter((x) => !term || x.full_name.includes(term));
  const start = async () => {
    setBusy(true); setErr(null);
    try {
      const me = (await myUserId()) ?? "";
      let last = "";
      if (mode === "staff") last = await startDirectConversation(school, to);
      else for (const g of picked) {
        const id = await startFamilyConversation(student, g, me);
        last = id;
        if (body.trim()) await sendMessage(id, body.trim(), newKey()).catch(() => undefined);
      }
      if (mode === "staff" && body.trim()) await sendMessage(last, body.trim(), newKey()).catch(() => undefined);
      if (last) onCreated(last);
    } catch (e) { setErr(errorText(e)); } finally { setBusy(false); }
  };
  const radio = (on: boolean) => <View style={[styles.radio, on && styles.radioOn]} />;
  return (
    <SubScreen title="محادثة جديدة" eyebrow={mode === "family" ? "ولي أمر طالب" : "زميل في المدرسة"} onBack={onBack}>
      <View style={{ flexDirection: "row", gap: 12 }}>{([["family", "ولي أمر طالب", "تواصل مع أسرة الطالب", Users, "#FDEFD9", "#C46A0A"], ["staff", "زميل", "معلم أو إداري", Briefcase, "#E6EEFF", "#2F5BD3"]] as const).map(([k, l, h, I, bg, fg]) => { const on = mode === k; return (
        <Pressable key={k} accessibilityRole="radio" accessibilityState={{ checked: on }} accessibilityLabel={l} onPress={() => { setMode(k); setTo(""); setPicked([]); setStudent(""); setSearch(""); }} style={[styles.kidCard, { alignItems: "flex-start", paddingHorizontal: 16 }, on && { borderColor: "#0F5145", backgroundColor: "#EAF6F0" }]}>
          <View style={{ width: 52, height: 52, borderRadius: 16, backgroundColor: bg, alignItems: "center", justifyContent: "center" }}><I size={24} color={fg} /></View>
          <AppText weight="extrabold" color="#0F2A25" style={{ fontSize: 17, lineHeight: 24 }}>{l}</AppText>
          <AppText variant="caption" color="#6B7F79">{h}</AppText>
          {on ? <View style={[styles.radio, styles.radioOn, { position: "absolute", top: 12, start: 12 }]}><Check size={14} color="#fff" strokeWidth={3} /></View> : null}
        </Pressable>); })}</View>
      <SSearch value={search} onChange={setSearch} placeholder="ابحث بالاسم أو اسم الطالب" label="بحث بالاسم" />
      {mode === "family" ? (
        <>
          <AppText variant="label" weight="bold">الطالب (من طلاب تكليفك الساري)</AppText>
          <DataState loading={students.loading} error={students.error} empty={!shownStudents.length} emptyTitle="لا يوجد طلاب ضمن تكليفك الساري" onRetry={students.reload}>
            <Panel>
              {shownStudents.slice(0, 60).map((x, i) => (
                <Pressable key={x.student_id} onPress={() => { setStudent(x.student_id); setPicked([]); }} accessibilityRole="radio" accessibilityState={{ checked: student === x.student_id }} style={[styles.conv, i > 0 && styles.border]}>
                  {radio(student === x.student_id)}
                  <View style={styles.flex}><AppText variant="bodyStrong">{x.full_name}</AppText><AppText variant="micro" color={COLORS.mutedForeground}>{[x.section && `شعبة ${x.section}`, x.subject].filter(Boolean).join(" · ")}</AppText></View>
                </Pressable>
              ))}
            </Panel>
          </DataState>
          {student ? (
            <DataState loading={guardians.loading} error={guardians.error} empty={!guardians.data?.length} emptyTitle="لا يوجد ولي أمر موثّق ومخوّل بالمتابعة ولديه حساب" onRetry={guardians.reload}>
              <AppText variant="label" weight="bold">المستلمون</AppText>
              <Panel>
                {(guardians.data ?? []).map((g, i) => {
                  const on = picked.includes(g.guardian_id);
                  return (
                    <Pressable key={g.guardian_id} onPress={() => setPicked(on ? picked.filter((y) => y !== g.guardian_id) : [...picked, g.guardian_id])} accessibilityRole="checkbox" accessibilityState={{ checked: on }} style={[styles.conv, i > 0 && styles.border]}>
                      {radio(on)}
                      <View style={styles.flex}><AppText variant="bodyStrong">{g.full_name}</AppText>{g.relationship ? <AppText variant="micro" color={COLORS.mutedForeground}>{g.relationship}</AppText> : null}</View>
                    </Pressable>
                  );
                })}
              </Panel>
            </DataState>
          ) : null}
        </>
      ) : (
        <DataState loading={staff.loading} error={staff.error} empty={!shownStaff.length} emptyTitle="لا يوجد زملاء" onRetry={staff.reload}>
          <Panel>
            {shownStaff.slice(0, 80).map((x, i) => (
              <Pressable key={x.user_id} onPress={() => setTo(x.user_id)} accessibilityRole="radio" accessibilityState={{ checked: to === x.user_id }} style={[styles.conv, i > 0 && styles.border]}>
                {radio(to === x.user_id)}
                <View style={styles.flex}><AppText variant="bodyStrong">{x.full_name}</AppText><AppText variant="micro" color={COLORS.mutedForeground}>{[x.role && (ROLE_AR[x.role] ?? ""), x.department].filter(Boolean).join(" · ")}</AppText></View>
              </Pressable>
            ))}
          </Panel>
        </DataState>
      )}
      <TextField label="الرسالة الأولى (اختياري)" value={body} onChangeText={setBody} multiline maxLength={4000} />
      {err ? <Notice tone="error">{err}</Notice> : null}
      <Button title="بدء المحادثة" onPress={() => void start()} loading={busy} disabled={mode === "staff" ? !to : !picked.length} />
    </SubScreen>
  );
};

export const unreadTotal = (rows: Conversation[]) => rows.reduce((s, c) => s + (c.unread ?? 0), 0);
export { Pill };

const CT = [{ bg: "#EDE4FB", fg: "#7A3FD6" }, { bg: "#E6EEFF", fg: "#2F5BD3" }, { bg: "#FDEFD9", fg: "#C46A0A" }, { bg: "#FCE4EE", fg: "#C0306C" }, { bg: "#DDF1EB", fg: "#0F7A6A" }, { bg: "#FAF1D2", fg: "#A67C00" }];
const styles = StyleSheet.create({
  step: { width: 36, height: 36, borderRadius: 18, backgroundColor: "#0F5145", alignItems: "center", justifyContent: "center" },
  kidCard: { flex: 1, alignItems: "center", gap: 8, paddingVertical: 20, borderRadius: 28, backgroundColor: "#fff", borderWidth: 1.5, borderColor: "transparent" },
  meta: { flexDirection: "row", alignItems: "center", gap: 6 },
  time: { fontSize: 12, lineHeight: 18 },
  cAvatar: { width: 54, height: 54, borderRadius: 27, alignItems: "center", justifyContent: "center" },
  rowOn: { backgroundColor: "#E9F5F0", borderRadius: 18 },
  area: { minHeight: 90, borderWidth: 1.5, borderColor: "#DCE8E3", borderRadius: 24, backgroundColor: "#fff", padding: 16, fontFamily: FONTS.regular, fontSize: 15, textAlign: "right", textAlignVertical: "top", color: COLORS.foreground },
  hAvatar: { width: 46, height: 46, borderRadius: 23, alignItems: "center", justifyContent: "center" },
  hInitial: { fontSize: 20, lineHeight: 28 },
  tools: { flexDirection: "row", alignItems: "center", gap: SPACING.xs, flexWrap: "wrap" },
  flex: { flex: 1 },
  gap: { gap: SPACING.md },
  row: { flexDirection: "row", alignItems: "center", gap: SPACING.sm },
  plus: { width: 54, height: 54, borderRadius: 27, backgroundColor: "#11524A", alignItems: "center", justifyContent: "center" },
  conv: { flexDirection: "row", alignItems: "center", gap: SPACING.md, paddingVertical: SPACING.md, minHeight: 56 },
  border: { borderTopWidth: 1, borderTopColor: COLORS.border },
  avatar: { width: 42, height: 42, borderRadius: 21, backgroundColor: COLORS.primaryTint, alignItems: "center", justifyContent: "center" },
  badge: { minWidth: 20, height: 20, borderRadius: 10, backgroundColor: COLORS.primary, alignItems: "center", justifyContent: "center", paddingHorizontal: 5 },
  bubble: { maxWidth: "80%", borderRadius: 24, paddingHorizontal: 16, paddingVertical: 10, gap: 4 },
  dayChip: { alignSelf: "center", backgroundColor: "#E3F2EC", borderRadius: 16, paddingHorizontal: SPACING.lg, paddingVertical: 6 },
  mine: { alignSelf: "flex-end", backgroundColor: "#11524A", borderBottomEndRadius: 24 },
  theirs: { alignSelf: "flex-start", backgroundColor: COLORS.card, borderTopStartRadius: 24, shadowColor: "#0F172A", shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.05, shadowRadius: 8, elevation: 1 },
  composerCard: { backgroundColor: COLORS.card, borderRadius: 40, padding: 8, gap: SPACING.xs, shadowColor: "#0F172A", shadowOffset: { width: 0, height: 6 }, shadowOpacity: 0.1, shadowRadius: 18, elevation: 8 },
  composer: { flexDirection: "row", alignItems: "center", gap: SPACING.sm },
  input: { flex: 1, minHeight: 46, maxHeight: 140, borderWidth: 0, borderRadius: 26, backgroundColor: "transparent", paddingHorizontal: SPACING.lg, paddingVertical: SPACING.sm, fontFamily: FONTS.regular, fontSize: 15, textAlign: "right", color: COLORS.foreground },
  radio: { width: 30, height: 30, borderRadius: 15, borderWidth: 2, borderColor: "#D3E0DB", alignItems: "center", justifyContent: "center" },
  radioOn: { borderColor: "#11524A", backgroundColor: "#11524A" },
});
