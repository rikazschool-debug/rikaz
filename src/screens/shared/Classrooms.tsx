import React, { useEffect, useState } from "react";
import { Linking, Pressable, ScrollView, StyleSheet, View } from "react-native";
import { Calculator, ChevronLeft, MessageCircle, Paperclip, Pin, School } from "lucide-react-native";
import { SCard, SSearch, SSection, SSubPage } from "../../components/student/SKit";
import type { SectionRoom } from "../../api/family";
import { subjectStyle } from "../../lib/subjectStyle";
import { AppText, Button, Notice, TextField } from "../../components/ui";
import { DataState, IconTileBox, ListRow, Panel, SubScreen } from "../../components/StudentKit";
import { addComment, createPost, fetchComments, fetchPosts, fetchRoom, fetchRooms, fileUrl, isCourseTeacher, myUserId, updatePost, uploadPostFile, type Post, type PostFile, type RoomDetail } from "../../api/family";
import { AttachBar } from "./ChatMedia";
import { useAuth } from "../../hooks/useAuth";
import { errorText, useLoad } from "../../hooks/useLoad";
import { schoolTime } from "../../lib/studentData";
import { COLORS, SPACING } from "../../theme/tokens";

type View_ = { room?: string; subject?: RoomDetail["subjects"][number] };

/** الفصول الرقمية: فصل الشعبة ← المقررات ← منشورات المعلم. التعليقات للطالب فقط كما في المنصة. */
export const Classrooms: React.FC<{ onBack: () => void; canComment: boolean; grid?: boolean }> = ({ onBack, canComment, grid }) => {
  const [v, setV] = useState<View_>({});
  if (v.room && v.subject) return <Subject subject={v.subject} canComment={canComment} onBack={() => setV({ room: v.room })} />;
  if (v.room) return <Room id={v.room} onBack={() => setV({})} onSubject={(s) => setV({ room: v.room, subject: s })} />;
  return <Rooms onBack={onBack} grid={grid} teacher={!canComment} onOpen={(room) => setV({ room })} />;
};

const TILE_TINTS = [["#E0F1EB", "#0F5145"], ["#E4ECFD", "#2F55C8"], ["#FFEBD3", "#B45309"], ["#EFE7FD", "#6D3FD1"]] as const;

/** اسم المادة والصف من عنوان الفصل («الرياضيات · الصف 3/أ»). */
const splitRoom = (title: string): { subject: string; section: string | null } => {
  const parts = title.split("·").map((x) => x.trim()).filter(Boolean);
  return parts.length > 1 ? { subject: parts[0]!, section: parts.slice(1).join(" · ") } : { subject: title, section: null };
};

/** شبكة المعلم (نموذج 20): عنوان كبير وبحث وبطاقات فصول بأيقونة المادة. */
const TeacherRooms: React.FC<{ rooms: SectionRoom[]; onOpen: (id: string) => void; term: string; onTerm: (v: string) => void }> = ({ rooms, onOpen, term, onTerm }) => (
  <>
    <View style={styles.tHead}>
      <View style={styles.flex}>
        <AppText weight="extrabold" color="#0F2A25" accessibilityRole="header" style={{ fontSize: 26, lineHeight: 34 }}>الفصول الرقمية</AppText>
        <AppText color="#6B7F79" style={{ fontSize: 13, lineHeight: 19 }}>شعب المواد والمنشورات</AppText>
      </View>
    </View>
    <SSearch value={term} onChange={onTerm} placeholder="ابحث في الفصول والمنشورات" label="بحث في الفصول" />
    <SSection title="فصولي" />
    <View style={styles.tGrid}>
      {rooms.map((r, i) => {
        const { subject: raw, section } = splitRoom(r.title);
        const subject = raw.replace(/^ال/, "");
        const sty = subjectStyle(subject, "homework");
        const Icon = sty.icon;
        const tint = TILE_TINTS[i % TILE_TINTS.length]!;
        return (
          <Pressable key={r.id} onPress={() => onOpen(r.id)} accessibilityRole="button" accessibilityLabel={r.title} style={({ pressed }) => [styles.tCard, pressed && { backgroundColor: "#F4FAF7" }]}>
            <View style={[styles.tChip, { backgroundColor: tint[0] }]}><Icon size={26} color={tint[1]} /></View>
            <AppText weight="extrabold" color="#0F2A25" numberOfLines={1} style={{ fontSize: 20, lineHeight: 27 }}>{subject}</AppText>
            {section ? <AppText weight="semibold" color="#34544C" style={{ fontSize: 15, lineHeight: 21 }}>{section}</AppText> : null}
            {r.posts != null ? <AppText color="#8A9C96" style={{ fontSize: 13, lineHeight: 18 }}>{`${r.posts} منشور`}</AppText> : null}
          </Pressable>
        );
      })}
    </View>
  </>
);

/** بيانات إثراء الفصل: المعلم وآخر نشاط؛ تُجلب بعد عرض القائمة ولا تحجبها، وتُترك فارغة عند التعذر. */
type RoomMeta = { teacher: string | null; lastTitle: string | null; lastAt: string | null; lastBody: string | null };

const timeOf = (v: string) => { try { return new Intl.DateTimeFormat("ar-SA-u-ca-gregory-nu-latn", { timeZone: "Asia/Riyadh", hour: "numeric", minute: "2-digit", hour12: true }).format(new Date(v)); } catch { return ""; } };

const Rooms: React.FC<{ onBack: () => void; onOpen: (id: string) => void; grid?: boolean; teacher?: boolean }> = ({ onBack, onOpen, grid, teacher }) => {
  const { active } = useAuth();
  const q = useLoad(() => fetchRooms(active?.schoolId ?? ""), [active?.schoolId]);
  const [term, setTerm] = useState("");
  const [meta, setMeta] = useState<Record<string, RoomMeta>>({});
  useEffect(() => {
    const list = (q.data ?? []).slice(0, 8);
    if (!list.length) { setMeta({}); return; }
    let alive = true;
    void (async () => {
      const rs = await Promise.allSettled(list.map(async (r) => {
        const d = await fetchRoom(r.id);
        const subj = d.subjects[0];
        let lastTitle: string | null = null;
        let lastAt: string | null = null;
        let lastBody: string | null = null;
        if (subj) {
          const { posts } = await fetchPosts(subj.classroom_id);
          const latest = [...posts].sort((a, b) => (a.created_at < b.created_at ? 1 : -1))[0];
          if (latest) { lastTitle = latest.title; lastAt = latest.created_at; lastBody = latest.body ?? null; }
        }
        return { id: r.id, teacher: subj?.teachers[0] ?? null, lastTitle, lastAt, lastBody };
      }));
      if (!alive) return;
      const m: Record<string, RoomMeta> = {};
      for (const x of rs) if (x.status === "fulfilled") m[x.value.id] = x.value;
      setMeta(m);
    })();
    return () => { alive = false; };
  }, [q.data]);
  const rooms = (q.data ?? []).filter((r) => !term.trim() || r.title.includes(term.trim()));
  if (grid && teacher) {
    return (
      <ScrollView style={styles.flex} keyboardShouldPersistTaps="handled" contentContainerStyle={styles.tContent}>
        <DataState loading={q.loading} error={q.error} empty={!q.data?.length} emptyTitle="لا يوجد فصل رقمي لشعبتك بعد" onRetry={q.reload}>
          <TeacherRooms rooms={rooms} onOpen={onOpen} term={term} onTerm={setTerm} />
        </DataState>
      </ScrollView>
    );
  }
  const latest = grid ? Object.entries(meta).map(([roomId, m]) => ({ roomId, ...m })).filter((m) => m.lastAt != null).sort((a, b) => (a.lastAt! < b.lastAt! ? 1 : -1))[0] : undefined;
  const latestRoom = latest ? (q.data ?? []).find((r) => r.id === latest.roomId) : undefined;
  const latestStyle = latestRoom ? subjectStyle(latestRoom.title, "homework") : null;
  return (
    <SSubPage title="الفصول الرقمية" subtitle="شعب المواد والمنشورات" onBack={onBack}>
      <DataState loading={q.loading} error={q.error} empty={!q.data?.length} emptyTitle="لا يوجد فصل رقمي لشعبتك بعد" onRetry={q.reload}>
        {grid ? null : <SSearch value={term} onChange={setTerm} placeholder="ابحث في الفصول والمنشورات" label="بحث في الفصول" />}
        <SSection title="فصولي" />
        {grid ? rooms.map((r) => { const st = subjectStyle(r.title, "homework"); const Icon = st.icon; const m = meta[r.id]; return (
          <SCard key={r.id} onPress={() => onOpen(r.id)} label={r.title} style={styles.sRow}>
            <View style={[styles.sChip, { backgroundColor: st.bg }]}><Icon size={26} color={st.fg} /></View>
            <View style={styles.flex}>
              <AppText weight="extrabold" color="#0F2A25" numberOfLines={2} style={{ fontSize: 17, lineHeight: 24 }}>{r.title}</AppText>
              <AppText color="#6B7F79" numberOfLines={1} style={{ fontSize: 13, lineHeight: 20 }}>{m?.teacher ?? [r.subjects != null ? `${r.subjects} مقرر` : null, r.posts != null ? `${r.posts} منشور` : null].filter(Boolean).join(" · ")}</AppText>
              {m?.lastTitle ? <AppText weight="bold" color="#0F8B7A" numberOfLines={1} style={{ fontSize: 13, lineHeight: 20 }}>{m.lastTitle}</AppText> : null}
            </View>
            <ChevronLeft size={20} color="#8A9C96" />
          </SCard>
        ); }) : rooms.map((r) => (
          <SCard key={r.id} onPress={() => onOpen(r.id)} label={r.title} style={styles.sRow}>
            <View style={[styles.sChip, { backgroundColor: "#E0F1EB" }]}><School size={26} color="#0F5145" /></View>
            <View style={styles.flex}>
              <AppText weight="extrabold" color="#0F2A25" numberOfLines={2} style={{ fontSize: 17, lineHeight: 24 }}>{r.title}</AppText>
              <AppText color="#6B7F79" style={{ fontSize: 13, lineHeight: 20 }}>{[r.subjects != null ? `${r.subjects} مقرر` : null, r.posts != null ? `${r.posts} منشور` : null].filter(Boolean).join(" · ")}</AppText>
            </View>
            <ChevronLeft size={20} color="#8A9C96" />
          </SCard>
        ))}
        {latest && latestRoom && latestStyle ? (
          <>
            <SSection title="آخر المنشورات" end={<Pressable onPress={() => onOpen(latest.roomId)} accessibilityRole="button" accessibilityLabel="عرض كل المنشورات" hitSlop={8} style={{ flexDirection: "row", alignItems: "center", gap: 2 }}><AppText weight="bold" color="#0F8B7A" style={{ fontSize: 13, lineHeight: 20 }}>عرض الكل</AppText><ChevronLeft size={16} color="#0F8B7A" /></Pressable>} />
            <SCard onPress={() => onOpen(latest.roomId)} label={latest.lastTitle ?? "منشور"} style={styles.sPost}>
              <View style={styles.sPostHead}>
                <View style={[styles.sChipSm, { backgroundColor: latestStyle.bg }]}>{React.createElement(latestStyle.icon, { size: 18, color: latestStyle.fg })}</View>
                <View style={styles.flex}>
                  {latest.teacher ? <AppText weight="extrabold" color="#0F2A25" numberOfLines={1} style={{ fontSize: 15, lineHeight: 22 }}>{latest.teacher}</AppText> : null}
                  <AppText color="#6B7F79" numberOfLines={1} style={{ fontSize: 12.5, lineHeight: 18 }}>{[latestRoom.title.split("·")[0]!.trim(), latest.lastAt ? timeOf(latest.lastAt) : null].filter(Boolean).join(" · ")}</AppText>
                </View>
              </View>
              <AppText color="#1E3A33" numberOfLines={3} style={{ fontSize: 14, lineHeight: 24 }}>{latest.lastBody ?? latest.lastTitle}</AppText>
            </SCard>
          </>
        ) : null}
      </DataState>
    </SSubPage>
  );
};

const Room: React.FC<{ id: string; onBack: () => void; onSubject: (s: RoomDetail["subjects"][number]) => void }> = ({ id, onBack, onSubject }) => {
  const q = useLoad(() => fetchRoom(id), [id]);
  return (
    <SSubPage title={q.data?.title ?? "الفصل الرقمي"} subtitle="المقررات والمعلمون" onBack={onBack}>
      <DataState loading={q.loading} error={q.error} empty={!q.data?.subjects?.length} emptyTitle="لا توجد مقررات في هذا الفصل بعد" onRetry={q.reload}>
        <SSection title="فصولي" />
        {(q.data?.subjects ?? []).map((sb) => {
          const sty = subjectStyle(sb.subject, "homework"); const Icon = sty.icon;
          return (
            <SCard key={sb.classroom_id} onPress={() => onSubject(sb)} label={sb.subject} style={styles.sRow}>
              <View style={[styles.sChip, { backgroundColor: sty.bg }]}><Icon size={26} color={sty.fg} /></View>
              <View style={styles.flex}>
                <AppText weight="extrabold" color="#0F2A25" numberOfLines={2} style={{ fontSize: 17, lineHeight: 24 }}>{sb.subject}</AppText>
                {sb.teachers?.length ? <AppText color="#6B7F79" numberOfLines={1} style={{ fontSize: 13, lineHeight: 20 }}>{sb.teachers.join("، ")}</AppText> : null}
              </View>
              <ChevronLeft size={20} color="#8A9C96" />
            </SCard>
          );
        })}
      </DataState>
    </SSubPage>
  );
};

const Subject: React.FC<{ subject: RoomDetail["subjects"][number]; canComment: boolean; onBack: () => void }> = ({ subject, canComment, onBack }) => {
  const { active } = useAuth();
  const q = useLoad(async () => {
    const [teacher, me] = await Promise.all([isCourseTeacher(subject.course_id), myUserId()]);
    return { teacher, me, ...(await fetchPosts(subject.classroom_id, teacher)) };
  }, [subject.classroom_id]);
  const [fileErr, setFileErr] = useState(false);
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [busy, setBusy] = useState<string | null>(null);
  const [msg, setMsg] = useState<{ tone: "success" | "error"; text: string } | null>(null);
  const act = async (key: string, fn: () => Promise<unknown>, ok: string) => {
    setBusy(key); setMsg(null);
    try { await fn(); setMsg({ tone: "success", text: ok }); q.reload(); } catch (e) { setMsg({ tone: "error", text: errorText(e) }); } finally { setBusy(null); }
  };
  const teacher = !!q.data?.teacher;
  const open = async (f: PostFile) => {
    setFileErr(false);
    const url = await fileUrl(f).catch(() => null);
    if (url) void Linking.openURL(url); else setFileErr(true);
  };
  return (
    <SSubPage title={subject.subject} subtitle={subject.teachers?.join("، ") || "منشورات المقرر"} onBack={onBack} refreshing={q.loading} onRefresh={q.reload}>
      {teacher ? (
        <Panel style={styles.post}>
          <AppText variant="bodyStrong" weight="extrabold">منشور جديد</AppText>
          <TextField label="العنوان" value={title} onChangeText={setTitle} maxLength={200} />
          <TextField label="النص" value={body} onChangeText={setBody} multiline maxLength={8000} />
          <Button title="حفظ كمسودة" loading={busy === "new"} disabled={!title.trim() || !!busy}
            onPress={() => void act("new", async () => { await createPost(subject.classroom_id, active?.schoolId ?? "", title, body); setTitle(""); setBody(""); }, "حُفظت المسودة. انشرها حين تكون جاهزة.")} />
        </Panel>
      ) : null}
      {msg ? <Notice tone={msg.tone}>{msg.text}</Notice> : null}
      {fileErr ? <Notice tone="warning">لا تملك صلاحية فتح هذا الملف أو لم يعد متاحًا.</Notice> : null}
      <DataState loading={q.loading && !q.data} error={q.error} empty={!q.data?.posts.length} emptyTitle="لا توجد منشورات بعد" onRetry={q.reload}>
        <View style={styles.list}>
          {(q.data?.posts ?? []).map((p) => (
            <Panel key={p.id} style={styles.post}>
              <View style={[styles.row, { gap: 12 }]}>
                <View style={styles.avatar}><AppText weight="extrabold" color="#0F5145" style={{ fontSize: 18, lineHeight: 26 }}>{(p.title || "م").trim().charAt(0)}</AppText></View>
                <View style={styles.flex}>
                  <View style={styles.row}>{p.pinned ? <Pin size={15} color={COLORS.primary} accessibilityLabel="مثبت" /> : null}<AppText weight="extrabold" color="#0F2A25" numberOfLines={2} style={{ fontSize: 16, lineHeight: 23 }}>{p.title}</AppText></View>
                  <AppText color="#6B7F79" style={{ fontSize: 12.5, lineHeight: 18 }}>{schoolTime(p.created_at)}</AppText>
                </View>
              </View>
              {p.body ? <AppText variant="body">{p.body}</AppText> : null}
              {(q.data?.files ?? []).filter((f) => f.source_id === p.id).map((f) => (
                <Pressable key={f.id} onPress={() => void open(f)} accessibilityRole="link" accessibilityLabel={`فتح ${f.name}`} style={[styles.file, { backgroundColor: "#F1F6F4", borderWidth: 0, borderRadius: 18, alignSelf: "flex-start" }]}>
                  <Paperclip size={14} color={COLORS.primary} />
                  <AppText variant="caption" color={COLORS.primary} numberOfLines={1} style={styles.flex}>{f.name}</AppText>
                </Pressable>
              ))}
              {teacher ? <AppText variant="micro" color={COLORS.mutedForeground}>{`${STATUS[p.status] ?? p.status} · ${p.audience === "students_guardians" ? "للطلاب والأسر" : "للطلاب"}`}</AppText> : null}
              {teacher && p.author_user_id === q.data?.me ? (
                <View style={styles.tools}>
                  {p.status !== "published" ? <Button title="نشر" disabled={!!busy} onPress={() => void act("p", () => updatePost(p.id, { status: "published" }), "نُشر المنشور")} /> : (
                    <Button title="أرشفة" variant="secondary" disabled={!!busy} onPress={() => void act("a", () => updatePost(p.id, { status: "archived" }), "أُرشف")} />
                  )}
                  <Button title={p.pinned ? "إلغاء التثبيت" : "تثبيت"} variant="ghost" disabled={!!busy} onPress={() => void act("pin", () => updatePost(p.id, { pinned: !p.pinned }), p.pinned ? "أُلغي التثبيت" : "ثُبّت")} />
                  <Button title={p.comments_enabled ? "إغلاق التعليقات" : "فتح التعليقات"} variant="ghost" disabled={!!busy} onPress={() => void act("c", () => updatePost(p.id, { comments_enabled: !p.comments_enabled }), "تم")} />
                  <Button title={p.audience === "students_guardians" ? "للطلاب فقط" : "إظهار للأسر أيضًا"} variant="ghost" disabled={!!busy} onPress={() => void act("au", () => updatePost(p.id, { audience: p.audience === "students_guardians" ? "students" : "students_guardians" }), "تم تحديث الجمهور")} />
                  <AttachBar disabled={!!busy} onError={(t) => setMsg({ tone: "error", text: t })} onPick={(fs) => void act("f", async () => { for (const f of fs) await uploadPostFile(p.id, f); }, "رُفع الملف")} />
                  {busy === "f" ? <AppText variant="micro" color={COLORS.mutedForeground}>جارٍ الرفع…</AppText> : null}
                </View>
              ) : null}
              {canComment && p.status === "published" ? <Comments post={p} /> : null}
            </Panel>
          ))}
        </View>
      </DataState>
    </SSubPage>
  );
};

const STATUS: Record<string, string> = { draft: "مسودة", published: "منشور", archived: "مؤرشف" };

const Comments: React.FC<{ post: Post }> = ({ post }) => {
  const [open, setOpen] = useState(false);
  const q = useLoad(() => (open ? fetchComments(post.id) : Promise.resolve([])), [open, post.id]);
  const [body, setBody] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  if (!open) return <Button title="التعليقات" variant="ghost" icon={MessageCircle} onPress={() => setOpen(true)} />;
  const send = async () => {
    setBusy(true); setErr(null);
    try { await addComment(post, body); setBody(""); q.reload(); } catch (e) { setErr(errorText(e)); } finally { setBusy(false); }
  };
  return (
    <View style={styles.comments}>
      {(q.data ?? []).map((c) => (
        <View key={c.id} style={styles.comment}><AppText variant="caption">{c.body}</AppText><AppText variant="micro" color={COLORS.mutedForeground}>{schoolTime(c.created_at)}</AppText></View>
      ))}
      {!q.loading && !q.data?.length ? <AppText variant="micro" color={COLORS.mutedForeground}>لا توجد تعليقات بعد</AppText> : null}
      {post.comments_enabled ? (
        <>
          <TextField label="تعليقك" value={body} onChangeText={setBody} maxLength={2000} />
          {err ? <Notice tone="error">{err}</Notice> : null}
          <Button title="إرسال التعليق" variant="secondary" onPress={() => void send()} loading={busy} disabled={!body.trim()} />
        </>
      ) : <AppText variant="micro" color={COLORS.mutedForeground}>التعليقات مغلقة على هذا المنشور</AppText>}
    </View>
  );
};

const styles = StyleSheet.create({
  tiles: { flexDirection: "row", flexWrap: "wrap", gap: 12 },
  tile: { flexBasis: "47%", flexGrow: 1, borderRadius: 28, padding: 16, gap: 6, minHeight: 168 },
  sRow: { flexDirection: "row", alignItems: "center", gap: 14, borderRadius: 28, padding: 14 },
  sPost: { borderRadius: 28, padding: 16, gap: 10 },
  sPostHead: { flexDirection: "row", alignItems: "center", gap: 12 },
  sChipSm: { width: 44, height: 44, borderRadius: 15, alignItems: "center", justifyContent: "center" },
  sChip: { width: 58, height: 58, borderRadius: 20, alignItems: "center", justifyContent: "center" },
  flex: { flex: 1 },
  row: { flexDirection: "row", alignItems: "center", gap: SPACING.xs },
  grid: { flexDirection: "row", flexWrap: "wrap", gap: SPACING.md },
  card: { flexBasis: "46%", flexGrow: 1, backgroundColor: COLORS.card, borderWidth: 1, borderColor: COLORS.border, borderRadius: 18, padding: SPACING.md, gap: 4 },
  pressed: { backgroundColor: COLORS.primaryTint, borderColor: COLORS.primary },
  list: { gap: SPACING.md },
  tools: { gap: SPACING.sm, borderTopWidth: 1, borderTopColor: COLORS.border, paddingTop: SPACING.sm },
  post: { paddingVertical: SPACING.lg, gap: SPACING.sm, borderRadius: 28 },
  avatar: { width: 48, height: 48, borderRadius: 24, backgroundColor: "#E0F1EB", alignItems: "center", justifyContent: "center" },
  file: { flexDirection: "row", alignItems: "center", gap: SPACING.xs, minHeight: 40, borderWidth: 1, borderColor: COLORS.border, borderRadius: 999, paddingHorizontal: SPACING.md },
  comments: { gap: SPACING.sm, borderTopWidth: 1, borderTopColor: COLORS.border, paddingTop: SPACING.sm },
  comment: { backgroundColor: COLORS.muted, borderRadius: 10, padding: SPACING.sm },
  tContent: { paddingHorizontal: 16, paddingTop: 18, paddingBottom: 40, gap: 16, width: "100%", maxWidth: 600, alignSelf: "center" },
  tHead: { flexDirection: "row", alignItems: "center", gap: 12, paddingHorizontal: 4, paddingTop: 10 },
  tGrid: { flexDirection: "row", flexWrap: "wrap", gap: 12 },
  tCard: { flexBasis: "47%", flexGrow: 1, backgroundColor: "#FFFFFF", borderRadius: 24, padding: 16, paddingTop: 78, gap: 6, minHeight: 170, shadowColor: "#0F5145", shadowOpacity: 0.06, shadowRadius: 10, shadowOffset: { width: 0, height: 3 }, elevation: 2 },
  tChip: { position: "absolute", top: 14, right: 14, width: 54, height: 54, borderRadius: 18, alignItems: "center", justifyContent: "center" },
});
