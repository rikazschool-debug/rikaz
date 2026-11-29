/** الفصول الرقمية (إدارة): قائمة الشعب + فصل الشعبة (المقررات والمنشورات، الطلاب، أولياء الأمور، مجموعة الفصل).
 *  مصدر الويب: routes/app/classrooms.index.tsx، classrooms.section.$id.tsx، components/classroom-posts.tsx، classroom-room-tabs.ts.
 *  الصلاحيات: bt_classroom.view (حجب/منح)؛ الدور الافتراضي مدير/وكيل/رئيس قسم/مشرف. النشر والتعديل على المنشورات فقط لمعلم المقرر (is_course_teacher) كما في الويب. */
import { ClassGroupRoom } from "../comm/ClassGroupRoom";
import React, { useState } from "react";
import { Linking, View } from "react-native";
import { BadgeCheck, BookOpen, ClipboardList, GraduationCap, MessageSquare, MessagesSquare, Paperclip, Pin, School, UserRound, Users } from "../../../lib/icons";
import { AppText, Notice, TextField } from "../../../components/ui";
import { SPillTabs, SSearch, SSection, SSubPage, SBadge, SCard } from "../../../components/student/SKit";
import { StaffActions, StaffBtn, StaffList, StaffRow, useRunner } from "../../../components/staff/StaffKit";
import { DataState } from "../../../components/StudentKit";
import { useAuth } from "../../../hooks/useAuth";
import { useStaffCan } from "../../../hooks/useStaffCan";
import { useLoad } from "../../../hooks/useLoad";
import { T } from "../../../theme/teacher";
import { canViewClassrooms, REL, POST_STATUS, ROOM_TABS, roomTabsFor, type RoomTab } from "../../../lib/staffCaps.learning";
import { addPostComment, createPostDraft, fetchClassroomPosts, fetchIsCourseTeacher, fetchPostComments, fetchSectionRoom, fetchSectionRooms, updatePost, type PostRow, type SectionRoomRow } from "../../../api/staff-learning";
import { fileUrl } from "../../../api/family";

const ltr = (v: unknown) => `\u2066${v ?? "—"}\u2069`;
const TAB_ICON = { subjects: BookOpen, students: Users, guardians: UserRound, group: MessagesSquare } as const;

export const StaffClassrooms: React.FC<{ onBack: () => void }> = ({ onBack }) => {
  const cap = useStaffCan();
  const [room, setRoom] = useState<string | null>(null);
  if (!canViewClassrooms(cap.role, cap.perms)) return <SSubPage title="الفصول الرقمية" onBack={onBack}><Notice tone="info">لا تملك صلاحية عرض الفصول الرقمية</Notice></SSubPage>;
  return room ? <Room id={room} onBack={() => setRoom(null)} /> : <Rooms onBack={onBack} onOpen={setRoom} />;
};

const Rooms: React.FC<{ onBack: () => void; onOpen: (id: string) => void }> = ({ onBack, onOpen }) => {
  const { active } = useAuth();
  const school = active?.schoolId ?? "";
  const q = useLoad(() => fetchSectionRooms(school), [school]);
  const [term, setTerm] = useState("");
  const rows = (q.data ?? []).filter((r) => !term.trim() || (r.title ?? "").includes(term.trim()));
  return (
    <SSubPage title="الفصول الرقمية" subtitle="فصل رقمي واحد لكل صف وشعبة، وداخله المقررات ومعلموها ومشاركاتها." onBack={onBack}>
      <SSearch value={term} onChange={setTerm} placeholder="ابحث باسم الصف أو الشعبة" label="بحث في الفصول" />
      {q.data?.length ? <AppText color={T.text2} style={{ fontSize: 12.5 }}>{`${rows.length} فصل`}</AppText> : null}
      <StaffList loading={q.loading} error={q.error} rows={q.data?.length && !rows.length ? [] : rows} emptyTitle={q.data?.length ? "لا نتائج مطابقة" : "لا توجد فصول رقمية"} onRetry={q.reload}
        render={(c: SectionRoomRow) => (
          <StaffRow key={c.id} icon={School} title={c.grade ?? c.title} onPress={() => onOpen(c.id)}
            lines={[c.stage, `شعبة ${c.section ?? "؟"}${c.year ? ` · ${c.year}` : ""}`, `${ltr(c.subjects ?? "—")} مقرر · ${ltr(c.teachers ?? "—")} معلم · ${ltr(c.students ?? "—")} طالب · ${ltr(c.posts ?? "—")} مشاركة`, Number(c.subjects) ? "دخول الفصل" : "فصل جديد — لم تُضف مقررات بعد"]}
            chips={c.mine ? [{ label: "فصلي", tone: "mint" }] : undefined} />
        )} />
    </SSubPage>
  );
};

export const Room: React.FC<{ id: string; onBack: () => void; initialTab?: RoomTab }> = ({ id, onBack, initialTab }) => {
  const q = useLoad(() => fetchSectionRoom(id), [id]);
  const [tab, setTab] = useState<RoomTab>(initialTab ?? "subjects");
  const [subj, setSubj] = useState<string | null>(null);
  const r = q.data;
  const tabs = r ? roomTabsFor(r.view) : [];
  const cur: RoomTab = tabs.includes(tab) ? tab : "subjects";
  const s = r?.subjects.find((x) => x.classroom_id === subj) ?? r?.subjects[0];
  if (cur === "group" && r?.class_group) return <ClassGroupRoom conv={r.class_group} title={r.title} school={r.school_id} onBack={() => setTab("subjects")} />;
  return (
    <SSubPage title={r?.title ?? "فصل الشعبة"} subtitle={r ? (r.view === "family" ? "مقررات الفصل ومعلموها ومشاركاتها ومجموعة الفصل." : "فصل الشعبة: كل مادة لها مشاركاتها، والمعلم ينشر في مواده فقط.") : undefined} onBack={onBack}>
      <DataState loading={q.loading && !r} error={q.error} onRetry={q.reload}>
        {r ? (
          <View style={{ gap: 12 }}>
            <View style={{ flexDirection: "row", gap: 8 }}>
              <SBadge label={`المقررات ${ltr(r.subjects.length)}`} tone="mint" icon={BookOpen} />
              <SBadge label={`المعلمون ${ltr(new Set(r.subjects.flatMap((x) => x.teachers)).size)}`} tone="blue" icon={GraduationCap} />
              <SBadge label={`الطلاب ${ltr(r.students ? r.students.length : "—")}`} tone="violet" icon={Users} />
            </View>
            {tabs.length > 1 ? <SPillTabs items={tabs.map((k) => ({ key: k, label: ROOM_TABS.find(([x]) => x === k)![1] }))} value={cur} onChange={setTab} label="أقسام الفصل" /> : null}
            {cur === "subjects" ? (
              !r.subjects.length ? <DataState empty emptyTitle="لا توجد مقررات في هذا الفصل بعد" emptyHint="تظهر المقررات هنا عند اعتماد تكليف معلم بمقرر في هذه الشعبة." /> : (
                <View style={{ gap: 10 }}>
                  <SSection title="المقررات والمعلمون" icon={BookOpen} />
                  {r.subjects.map((x) => {
                    const on = s?.classroom_id === x.classroom_id;
                    return <StaffRow key={x.classroom_id} icon={BookOpen} tone={on ? "mint" : "muted"} title={x.subject} lines={[x.teachers.join("، ") || "بلا معلم"]} chips={[...(x.can_post ? [{ label: "مقرراتي", tone: "mint" as const }] : []), ...(on ? [{ label: "المحدد", tone: "blue" as const }] : [])]} onPress={() => setSubj(x.classroom_id)} />;
                  })}
                  {s ? <><SSection title={`منشورات ${s.subject}`} icon={ClipboardList} /><Posts key={s.classroom_id} classroom={s.classroom_id} course={s.course_id} school={r.school_id} /></> : null}
                </View>
              )
            ) : null}
            {cur === "students" ? (
              <View style={{ gap: 8 }}>
                <SSection title={`الطلاب (${ltr(r.students?.length ?? 0)})`} icon={Users} />
                {r.students?.length ? r.students.map((n, i) => <SCard key={i}><AppText color={T.ink} style={{ fontSize: 13.5 }}>{`${ltr(i + 1)}. ${n}`}</AppText></SCard>) : <DataState empty emptyTitle="لا يوجد طلاب مسكّنون في الشعبة." />}
              </View>
            ) : null}
            {cur === "guardians" ? (
              <View style={{ gap: 8 }}>
                <SSection title={`أولياء الأمور (${ltr(new Set(r.guardians?.map((g) => g.name)).size)})`} icon={UserRound} />
                <AppText color={T.text2} style={{ fontSize: 12.5, lineHeight: 19 }}>يدخل ولي الأمر الفصل تلقائيًا ما دام ابنه مسكّنًا فيه وعلاقتهما موثّقة، ويخرج منه عند نقل الابن إلى فصل آخر.</AppText>
                {r.guardians?.length ? r.guardians.map((g, i) => (
                  <StaffRow key={i} icon={UserRound} title={g.name} lines={[`الابن: ${g.child}`, `الصلة: ${REL[g.relationship] ?? g.relationship}`]}
                    chips={[g.verified ? { label: "موثّقة", tone: "mint" } : { label: "بانتظار التوثيق (لا يدخل الفصل)", tone: "amber" }, g.account ? { label: "حساب مرتبط", tone: "blue" } : { label: "بلا حساب", tone: "muted" }]} />
                )) : <DataState empty emptyTitle="لا يوجد أولياء أمور مرتبطون بطلاب هذا الفصل." />}
              </View>
            ) : null}
            {cur === "group" ? (
              <Notice tone="info" title={r.class_group ? "مجموعة الفصل" : "مجموعة الفصل غير متاحة لك"}>
                {r.class_group ? "تُدار محادثة مجموعة الفصل من قسم المجموعات والتواصل." : "تُجهَّز مجموعة الفصل تلقائيًا للعام الدراسي الحالي، ويدخلها الطلاب المسكّنون وأولياء أمورهم الموثّقون والمعلمون المكلّفون."}
              </Notice>
            ) : null}
          </View>
        ) : null}
      </DataState>
    </SSubPage>
  );
};

const Posts: React.FC<{ classroom: string; course: string; school: string }> = ({ classroom, course, school }) => {
  const { session, active } = useAuth();
  const uid = session?.user.id;
  const teacher = useLoad(() => fetchIsCourseTeacher(course), [course]);
  const q = useLoad(() => fetchClassroomPosts(classroom), [classroom]);
  const [title, setTitle] = useState(""); const [body, setBody] = useState("");
  const { busy, run, node } = useRunner();
  const isT = !!teacher.data;
  const visible = (q.data?.posts ?? []).filter((p) => isT || p.author_user_id === uid || p.status === "published");
  const showComments = active?.role !== "guardian";
  return (
    <View style={{ gap: 10 }}>
      {node}
      {isT ? (
        <SCard>
          <View style={{ gap: 8 }}>
            <AppText weight="extrabold" color={T.ink} style={{ fontSize: 14.5 }}>منشور جديد</AppText>
            <TextField label="العنوان" value={title} onChangeText={setTitle} />
            <TextField label="النص" value={body} onChangeText={setBody} multiline />
            <StaffActions><StaffBtn title="حفظ كمسودة" disabled={busy || !title.trim()} onPress={() => void run(() => createPostDraft(classroom, school, title, body), "حُفظت المسودة. انشرها حين تكون جاهزة.", () => { setTitle(""); setBody(""); q.reload(); })} /></StaffActions>
          </View>
        </SCard>
      ) : null}
      <StaffList loading={q.loading} error={q.error} rows={visible} emptyTitle="لا توجد منشورات بعد" onRetry={q.reload}
        render={(p: PostRow) => <Post key={p.id} p={p} files={(q.data?.files ?? []).filter((f) => f.source_id === p.id)} canEdit={isT && p.author_user_id === uid} showComments={showComments} onChange={q.reload} />} />
    </View>
  );
};

const Post: React.FC<{ p: PostRow; files: { id: string; name: string; storage_path: string; size_bytes?: number | null }[]; canEdit: boolean; showComments: boolean; onChange: () => void }> = ({ p, files, canEdit, showComments, onChange }) => {
  const { busy, run, node } = useRunner();
  const upd = (v: Parameters<typeof updatePost>[1], ok: string) => void run(() => updatePost(p.id, v), ok, onChange);
  return (
    <StaffRow icon={p.pinned ? Pin : MessageSquare} title={p.title} lines={[p.body]} chips={[{ label: POST_STATUS[p.status] ?? p.status, tone: p.status === "published" ? "mint" : "muted" }, { label: p.audience === "students_guardians" ? "للطلاب والأسر" : "للطلاب", tone: "blue" }, ...(p.pinned ? [{ label: "مثبت", tone: "amber" as const }] : [])]}>
      <View style={{ gap: 8 }}>
        {node}
        {files.length ? <StaffActions>{files.map((f) => <StaffBtn key={f.id} variant="secondary" title={`${f.name} (${ltr(Math.ceil((f.size_bytes ?? 0) / 1024))} ك.ب)`} onPress={async () => { const u = await fileUrl(f); if (u) void Linking.openURL(u); }} />)}</StaffActions> : null}
        {canEdit ? (
          <StaffActions>
            {p.status !== "published" ? <StaffBtn title="نشر" disabled={busy} onPress={() => upd({ status: "published" }, "نُشر المنشور")} /> : <StaffBtn variant="secondary" title="أرشفة" disabled={busy} onPress={() => upd({ status: "archived" }, "أُرشف")} />}
            <StaffBtn variant="ghost" title={p.pinned ? "إلغاء التثبيت" : "تثبيت"} disabled={busy} onPress={() => upd({ pinned: !p.pinned }, p.pinned ? "أُلغي التثبيت" : "ثُبّت")} />
            <StaffBtn variant="ghost" title={p.comments_enabled ? "إغلاق التعليقات" : "فتح التعليقات"} disabled={busy} onPress={() => upd({ comments_enabled: !p.comments_enabled }, "تم")} />
            <StaffBtn variant="ghost" title={p.audience === "students" ? "إظهار للأسر أيضًا" : "للطلاب فقط"} disabled={busy} onPress={() => upd({ audience: p.audience === "students" ? "students_guardians" : "students" }, "تم تحديث الجمهور")} />
          </StaffActions>
        ) : null}
        {showComments && p.status === "published" ? <Comments post={p} /> : null}
      </View>
    </StaffRow>
  );
};

const Comments: React.FC<{ post: PostRow }> = ({ post }) => {
  const q = useLoad(() => fetchPostComments(post.id), [post.id]);
  const [body, setBody] = useState("");
  const { busy, run, node } = useRunner();
  return (
    <View style={{ gap: 6 }}>
      {(q.data ?? []).map((c) => <AppText key={c.id} color={T.text2} style={{ fontSize: 12.5, lineHeight: 19 }}>{`${c.body} — ${new Date(c.created_at).toLocaleString("ar-SA-u-nu-latn", { timeZone: "Asia/Riyadh" })}`}</AppText>)}
      {post.comments_enabled ? (
        <View style={{ gap: 6 }}>
          {node}
          <TextField label="اكتب تعليقًا" value={body} onChangeText={setBody} />
          <StaffActions><StaffBtn title="إرسال" disabled={busy || !body.trim()} onPress={() => void run(() => addPostComment(post, body), "أُرسل التعليق", () => { setBody(""); q.reload(); })} /></StaffActions>
        </View>
      ) : <AppText color={T.text2} style={{ fontSize: 12 }}>التعليقات مغلقة.</AppText>}
    </View>
  );
};
