import { getLang, localeOf } from "@/i18n/core";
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
import { useTheme, useThemedStyles, type Theme } from "../../../theme/ThemeProvider";
import { canViewClassrooms, REL, POST_STATUS, ROOM_TABS, roomTabsFor, type RoomTab } from "../../../lib/staffCaps.learning";
import { addPostComment, createPostDraft, fetchClassroomPosts, fetchIsCourseTeacher, fetchPostComments, fetchSectionRoom, fetchSectionRooms, updatePost, type PostRow, type SectionRoomRow } from "../../../api/staff-learning";
import { fileUrl } from "../../../api/family";

import { tr } from "../../../i18n/tr";
const ltr = (v: unknown) => `\u2066${v ?? "—"}\u2069`;
const TAB_ICON = { subjects: BookOpen, students: Users, guardians: UserRound, group: MessagesSquare } as const;

export const StaffClassrooms: React.FC<{ onBack: () => void }> = ({ onBack }) => {
  const cap = useStaffCan();
  const [room, setRoom] = useState<string | null>(null);
  if (!canViewClassrooms(cap.role, cap.perms)) return <SSubPage title={tr("wp5.StaffClassrooms.2")} onBack={onBack}><Notice tone="info">{tr("wp5.StaffClassrooms.1")}</Notice></SSubPage>;
  return room ? <Room id={room} onBack={() => setRoom(null)} /> : <Rooms onBack={onBack} onOpen={setRoom} />;
};

const Rooms: React.FC<{ onBack: () => void; onOpen: (id: string) => void }> = ({ onBack, onOpen }) => { const th = useTheme(); 
  const { active } = useAuth();
  const school = active?.schoolId ?? "";
  const q = useLoad(() => fetchSectionRooms(school), [school]);
  const [term, setTerm] = useState("");
  const rows = (q.data ?? []).filter((r) => !term.trim() || (r.title ?? "").includes(term.trim()));
  return (
    <SSubPage title={tr("wp5.StaffClassrooms.2")} subtitle={tr("wp5.StaffClassrooms.13")} onBack={onBack}>
      <SSearch value={term} onChange={setTerm} placeholder={tr("wp5.StaffClassrooms.3")} label={tr("wp5.StaffClassrooms.4")} />
      {q.data?.length ? <AppText color={th.s.text2} style={{ fontSize: 12.5 }}>{tr("wp5.StaffClassrooms.5", { length: rows.length })}</AppText> : null}
      <StaffList loading={q.loading} error={q.error} rows={q.data?.length && !rows.length ? [] : rows} emptyTitle={q.data?.length ? tr("wp5.StaffClassrooms.6") : tr("wp5.StaffClassrooms.7")} onRetry={q.reload}
        render={(c: SectionRoomRow) => (
          <StaffRow key={c.id} icon={School} title={c.grade ?? c.title} onPress={() => onOpen(c.id)}
            lines={[c.stage, tr("wp5.StaffClassrooms.8", { v0: c.section ?? "?", v1: c.year ? ` · ${c.year}` : "" }), tr("wp5.StaffClassrooms.9", { v0: ltr(c.subjects ?? "—"), v1: ltr(c.teachers ?? "—"), v2: ltr(c.students ?? "—"), v3: ltr(c.posts ?? "—") }), Number(c.subjects) ? tr("wp5.StaffClassrooms.10") : tr("wp5.StaffClassrooms.11")]}
            chips={c.mine ? [{ label: tr("wp5.StaffClassrooms.12"), tone: "mint" }] : undefined} />
        )} />
    </SSubPage>
  );
};

export const Room: React.FC<{ id: string; onBack: () => void; initialTab?: RoomTab }> = ({ id, onBack, initialTab }) => { const th = useTheme(); 
  const q = useLoad(() => fetchSectionRoom(id), [id]);
  const [tab, setTab] = useState<RoomTab>(initialTab ?? "subjects");
  const [subj, setSubj] = useState<string | null>(null);
  const r = q.data;
  const tabs = r ? roomTabsFor(r.view) : [];
  const cur: RoomTab = tabs.includes(tab) ? tab : "subjects";
  const s = r?.subjects.find((x) => x.classroom_id === subj) ?? r?.subjects[0];
  if (cur === "group" && r?.class_group) return <ClassGroupRoom conv={r.class_group} title={r.title} school={r.school_id} onBack={() => setTab("subjects")} />;
  return (
    <SSubPage title={r?.title ?? tr("wp5.StaffClassrooms.41")} subtitle={r ? (r.view === "family" ? tr("wp5.StaffClassrooms.42") : tr("wp5.StaffClassrooms.43")) : undefined} onBack={onBack}>
      <DataState loading={q.loading && !r} error={q.error} onRetry={q.reload}>
        {r ? (
          <View style={{ gap: 12 }}>
            <View style={{ flexDirection: "row", gap: 8 }}>
              <SBadge label={tr("wp5.StaffClassrooms.14", { v0: ltr(r.subjects.length) })} tone="mint" icon={BookOpen} />
              <SBadge label={tr("wp5.StaffClassrooms.15", { v0: ltr(new Set(r.subjects.flatMap((x) => x.teachers)).size) })} tone="blue" icon={GraduationCap} />
              <SBadge label={tr("wp5.StaffClassrooms.16", { v0: ltr(r.students ? r.students.length : "—") })} tone="violet" icon={Users} />
            </View>
            {tabs.length > 1 ? <SPillTabs items={tabs.map((k) => ({ key: k, label: ROOM_TABS.find(([x]) => x === k)![1] }))} value={cur} onChange={setTab} label={tr("wp5.StaffClassrooms.17")} /> : null}
            {cur === "subjects" ? (
              !r.subjects.length ? <DataState empty emptyTitle={tr("wp5.StaffClassrooms.18")} emptyHint={tr("wp5.StaffClassrooms.19")} /> : (
                <View style={{ gap: 10 }}>
                  <SSection title={tr("wp5.StaffClassrooms.20")} icon={BookOpen} />
                  {r.subjects.map((x) => {
                    const on = s?.classroom_id === x.classroom_id;
                    return <StaffRow key={x.classroom_id} icon={BookOpen} tone={on ? "mint" : "muted"} title={x.subject} lines={[x.teachers.join(tr("wp5.StaffClassrooms.21")) || tr("wp5.StaffClassrooms.22")]} chips={[...(x.can_post ? [{ label: tr("wp5.StaffClassrooms.23"), tone: "mint" as const }] : []), ...(on ? [{ label: tr("wp5.StaffClassrooms.24"), tone: "blue" as const }] : [])]} onPress={() => setSubj(x.classroom_id)} />;
                  })}
                  {s ? <><SSection title={tr("wp5.StaffClassrooms.25", { subject: s.subject })} icon={ClipboardList} /><Posts key={s.classroom_id} classroom={s.classroom_id} course={s.course_id} school={r.school_id} /></> : null}
                </View>
              )
            ) : null}
            {cur === "students" ? (
              <View style={{ gap: 8 }}>
                <SSection title={tr("wp5.StaffClassrooms.26", { v0: ltr(r.students?.length ?? 0) })} icon={Users} />
                {r.students?.length ? r.students.map((n, i) => <SCard key={i}><AppText color={th.s.ink} style={{ fontSize: 13.5 }}>{`${ltr(i + 1)}. ${n}`}</AppText></SCard>) : <DataState empty emptyTitle={tr("wp5.StaffClassrooms.27")} />}
              </View>
            ) : null}
            {cur === "guardians" ? (
              <View style={{ gap: 8 }}>
                <SSection title={tr("wp5.StaffClassrooms.28", { v0: ltr(new Set(r.guardians?.map((g) => g.name)).size) })} icon={UserRound} />
                <AppText color={th.s.text2} style={{ fontSize: 12.5, lineHeight: 19 }}>{tr("wp5.StaffClassrooms.29")}</AppText>
                {r.guardians?.length ? r.guardians.map((g, i) => (
                  <StaffRow key={i} icon={UserRound} title={g.name} lines={[tr("wp5.StaffClassrooms.30", { child: g.child }), tr("wp5.StaffClassrooms.31", { v0: REL[g.relationship] ?? g.relationship })]}
                    chips={[g.verified ? { label: tr("wp5.StaffClassrooms.32"), tone: "mint" } : { label: tr("wp5.StaffClassrooms.33"), tone: "amber" }, g.account ? { label: tr("wp5.StaffClassrooms.34"), tone: "blue" } : { label: tr("wp5.StaffClassrooms.35"), tone: "muted" }]} />
                )) : <DataState empty emptyTitle={tr("wp5.StaffClassrooms.36")} />}
              </View>
            ) : null}
            {cur === "group" ? (
              <Notice tone="info" title={r.class_group ? tr("wp5.StaffClassrooms.39") : tr("wp5.StaffClassrooms.40")}>
                {r.class_group ? tr("wp5.StaffClassrooms.37") : tr("wp5.StaffClassrooms.38")}
              </Notice>
            ) : null}
          </View>
        ) : null}
      </DataState>
    </SSubPage>
  );
};

const Posts: React.FC<{ classroom: string; course: string; school: string }> = ({ classroom, course, school }) => { const th = useTheme(); 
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
            <AppText weight="extrabold" color={th.s.ink} style={{ fontSize: 14.5 }}>{tr("wp5.StaffClassrooms.44")}</AppText>
            <TextField label={tr("wp5.StaffClassrooms.45")} value={title} onChangeText={setTitle} />
            <TextField label={tr("wp5.StaffClassrooms.46")} value={body} onChangeText={setBody} multiline />
            <StaffActions><StaffBtn title={tr("wp5.StaffClassrooms.47")} disabled={busy || !title.trim()} onPress={() => void run(() => createPostDraft(classroom, school, title, body), tr("wp5.StaffClassrooms.48"), () => { setTitle(""); setBody(""); q.reload(); })} /></StaffActions>
          </View>
        </SCard>
      ) : null}
      <StaffList loading={q.loading} error={q.error} rows={visible} emptyTitle={tr("wp5.StaffClassrooms.49")} onRetry={q.reload}
        render={(p: PostRow) => <Post key={p.id} p={p} files={(q.data?.files ?? []).filter((f) => f.source_id === p.id)} canEdit={isT && p.author_user_id === uid} showComments={showComments} onChange={q.reload} />} />
    </View>
  );
};

const Post: React.FC<{ p: PostRow; files: { id: string; name: string; storage_path: string; size_bytes?: number | null }[]; canEdit: boolean; showComments: boolean; onChange: () => void }> = ({ p, files, canEdit, showComments, onChange }) => {
  const { busy, run, node } = useRunner();
  const upd = (v: Parameters<typeof updatePost>[1], ok: string) => void run(() => updatePost(p.id, v), ok, onChange);
  return (
    <StaffRow icon={p.pinned ? Pin : MessageSquare} title={p.title} lines={[p.body]} chips={[{ label: POST_STATUS[p.status] ?? p.status, tone: p.status === "published" ? "mint" : "muted" }, { label: p.audience === "students_guardians" ? tr("wp5.StaffClassrooms.65") : tr("wp5.StaffClassrooms.66"), tone: "blue" }, ...(p.pinned ? [{ label: tr("wp5.StaffClassrooms.67"), tone: "amber" as const }] : [])]}>
      <View style={{ gap: 8 }}>
        {node}
        {files.length ? <StaffActions>{files.map((f) => <StaffBtn key={f.id} variant="secondary" title={tr("wp5.StaffClassrooms.50", { name: f.name, v1: ltr(Math.ceil((f.size_bytes ?? 0) / 1024)) })} onPress={async () => { const u = await fileUrl(f); if (u) void Linking.openURL(u); }} />)}</StaffActions> : null}
        {canEdit ? (
          <StaffActions>
            {p.status !== "published" ? <StaffBtn title={tr("wp5.StaffClassrooms.51")} disabled={busy} onPress={() => upd({ status: "published" }, tr("wp5.StaffClassrooms.52"))} /> : <StaffBtn variant="secondary" title={tr("wp5.StaffClassrooms.53")} disabled={busy} onPress={() => upd({ status: "archived" }, tr("wp5.StaffClassrooms.54"))} />}
            <StaffBtn variant="ghost" title={p.pinned ? tr("wp5.StaffClassrooms.55") : tr("wp5.StaffClassrooms.56")} disabled={busy} onPress={() => upd({ pinned: !p.pinned }, p.pinned ? tr("wp5.StaffClassrooms.57") : tr("wp5.StaffClassrooms.58"))} />
            <StaffBtn variant="ghost" title={p.comments_enabled ? tr("wp5.StaffClassrooms.59") : tr("wp5.StaffClassrooms.60")} disabled={busy} onPress={() => upd({ comments_enabled: !p.comments_enabled }, tr("wp5.StaffClassrooms.61"))} />
            <StaffBtn variant="ghost" title={p.audience === "students" ? tr("wp5.StaffClassrooms.62") : tr("wp5.StaffClassrooms.63")} disabled={busy} onPress={() => upd({ audience: p.audience === "students" ? "students_guardians" : "students" }, tr("wp5.StaffClassrooms.64"))} />
          </StaffActions>
        ) : null}
        {showComments && p.status === "published" ? <Comments post={p} /> : null}
      </View>
    </StaffRow>
  );
};

const Comments: React.FC<{ post: PostRow }> = ({ post }) => { const th = useTheme(); 
  const q = useLoad(() => fetchPostComments(post.id), [post.id]);
  const [body, setBody] = useState("");
  const { busy, run, node } = useRunner();
  return (
    <View style={{ gap: 6 }}>
      {(q.data ?? []).map((c) => <AppText key={c.id} color={th.s.text2} style={{ fontSize: 12.5, lineHeight: 19 }}>{`${c.body} — ${new Date(c.created_at).toLocaleString(localeOf(getLang()), { timeZone: "Asia/Riyadh" })}`}</AppText>)}
      {post.comments_enabled ? (
        <View style={{ gap: 6 }}>
          {node}
          <TextField label={tr("wp5.StaffClassrooms.68")} value={body} onChangeText={setBody} />
          <StaffActions><StaffBtn title={tr("wp5.StaffClassrooms.69")} disabled={busy || !body.trim()} onPress={() => void run(() => addPostComment(post, body), tr("wp5.StaffClassrooms.70"), () => { setBody(""); q.reload(); })} /></StaffActions>
        </View>
      ) : <AppText color={th.s.text2} style={{ fontSize: 12 }}>{tr("wp5.StaffClassrooms.71")}</AppText>}
    </View>
  );
};
