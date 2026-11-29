import React, { useState } from "react";
import { Linking, Pressable, StyleSheet, View } from "react-native";
import { ChevronLeft, MessageCircle, Paperclip, Pin, School } from "lucide-react-native";
import { SCard, SSearch, SSection, SSubPage } from "../../components/student/SKit";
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
  return <Rooms onBack={onBack} grid={grid} onOpen={(room) => setV({ room })} />;
};

const TILE_TINTS = [["#E0F1EB", "#0F5145"], ["#E4ECFD", "#2F55C8"], ["#FFEBD3", "#B45309"], ["#EFE7FD", "#6D3FD1"]] as const;
const Rooms: React.FC<{ onBack: () => void; onOpen: (id: string) => void; grid?: boolean }> = ({ onBack, onOpen, grid }) => {
  const { active } = useAuth();
  const q = useLoad(() => fetchRooms(active?.schoolId ?? ""), [active?.schoolId]);
  const [term, setTerm] = useState("");
  const rooms = (q.data ?? []).filter((r) => !term.trim() || r.title.includes(term.trim()));
  return (
    <SSubPage title="الفصول الرقمية" subtitle="شعب المواد والمنشورات" onBack={onBack}>
      <DataState loading={q.loading} error={q.error} empty={!q.data?.length} emptyTitle="لا يوجد فصل رقمي لشعبتك بعد" onRetry={q.reload}>
        <SSearch value={term} onChange={setTerm} placeholder="ابحث في الفصول والمنشورات" label="بحث في الفصول" />
        <SSection title="فصولي" />
        {grid ? (
          <View style={styles.tiles}>
            {rooms.map((r, i) => { const [bg, fg] = TILE_TINTS[i % TILE_TINTS.length]!; return (
              <SCard key={r.id} onPress={() => onOpen(r.id)} label={r.title} style={styles.tile}>
                <View style={[styles.sChip, { backgroundColor: bg, width: 56, height: 56 }]}><School size={26} color={fg} /></View>
                <AppText weight="extrabold" color="#0F2A25" numberOfLines={2} style={{ fontSize: 17, lineHeight: 24, marginTop: 6 }}>{r.title}</AppText>
                <AppText color="#6B7F79" style={{ fontSize: 12.5, lineHeight: 20 }}>{[r.subjects != null ? `${r.subjects} مقرر` : null, r.posts != null ? `${r.posts} منشور` : null].filter(Boolean).join(" · ")}</AppText>
              </SCard>
            ); })}
          </View>
        ) : null}
        {grid ? null : rooms.map((r) => (
          <SCard key={r.id} onPress={() => onOpen(r.id)} label={r.title} style={styles.sRow}>
            <View style={[styles.sChip, { backgroundColor: "#E0F1EB" }]}><School size={26} color="#0F5145" /></View>
            <View style={styles.flex}>
              <AppText weight="extrabold" color="#0F2A25" numberOfLines={2} style={{ fontSize: 17, lineHeight: 24 }}>{r.title}</AppText>
              <AppText color="#6B7F79" style={{ fontSize: 13, lineHeight: 20 }}>{[r.subjects != null ? `${r.subjects} مقرر` : null, r.posts != null ? `${r.posts} منشور` : null].filter(Boolean).join(" · ")}</AppText>
            </View>
            <ChevronLeft size={20} color="#8A9C96" />
          </SCard>
        ))}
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
          const sty = subjectStyle(sb.subject); const Icon = sty.icon;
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
});
