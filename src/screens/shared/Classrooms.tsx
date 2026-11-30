import React, { useEffect, useState } from "react";
import { ClassGroupRoom } from "../staff/comm/ClassGroupRoom";
import { Linking, Pressable, ScrollView, StyleSheet, View } from "react-native";
import { Calculator, MessageCircle, Paperclip, Pencil, Pin, School, Users } from "../../lib/icons";
import { SCard, SSearch, SSection, SSubPage } from "../../components/student/SKit";
import type { SectionRoom } from "../../api/family";
import { subjectStyle } from "../../lib/subjectStyle";
import { AppText, Button, Notice, TextField } from "../../components/ui";
import { DataState, IconTileBox, ListRow, SubScreen } from "../../components/StudentKit";
import { addComment, createPost, fetchComments, fetchPosts, fetchRoom, fetchRooms, fileUrl, isCourseTeacher, myUserId, updatePost, uploadPostFile, type Post, type PostFile, type RoomDetail } from "../../api/family";
import { AttachBar, PendingList, type PickedFile } from "./ChatMedia";
import { useAuth } from "../../hooks/useAuth";
import { errorText, useLoad } from "../../hooks/useLoad";
import { schoolDay } from "../../lib/chatDay";
import { schoolTime as schoolTimeAr } from "../../lib/studentData";
import { SPACING } from "../../theme/tokens";
import { fmtTime, getLang, useT } from "../../i18n";
import { ChevronNext } from "../../i18n/rtl";
import { tintPair } from "../../theme/palettes";
import { useTheme, type Theme } from "../../theme/ThemeProvider";

/** وقت المنشور: العربية كما كانت، والإنجليزية بتنسيق i18n. */
const schoolTime = (v: string | null | undefined): string => (getLang() === "ar" ? schoolTimeAr(v) : v ? `${new Date(v).toLocaleDateString("en-GB", { timeZone: "Asia/Riyadh", day: "numeric", month: "short", year: "numeric" })}, ${fmtTime(v)}` : "—");

type View_ = { room?: string; subject?: RoomDetail["subjects"][number] };

/** الفصول الرقمية: فصل الشعبة ← المقررات ← منشورات المعلم. التعليقات للطالب فقط كما في المنصة. */
export const Classrooms: React.FC<{ onBack: () => void; canComment: boolean; grid?: boolean; onHomework?: () => void }> = ({ onBack, canComment, grid, onHomework }) => {
  const [v, setV] = useState<View_>({});
  if (v.room) return <Room id={v.room} canComment={canComment} onHomework={onHomework} onBack={() => setV({})} />;
  return <Rooms onBack={onBack} grid={grid} teacher={!canComment} onOpen={(room) => setV({ room })} />;
};

const TILE_TINTS = [["#E0F1EB", "#0F5145"], ["#E4ECFD", "#2F55C8"], ["#FFEBD3", "#B45309"], ["#EFE7FD", "#6D3FD1"]] as const;
/** أنماط تتبع الثيم (تُبنى مرة لكل لوحة). */
const Panel: React.FC<{ children: React.ReactNode; style?: any }> = ({ children, style }) => { const th = useTheme(); return <View style={[{ backgroundColor: th.s.surface, borderRadius: 22, padding: 16, gap: 8, shadowColor: "#0F3B2E", shadowOpacity: 0.06, shadowRadius: 12, shadowOffset: { width: 0, height: 4 }, elevation: 2 }, style]}>{children}</View>; };
const useStyles = () => { const th = useTheme(); return React.useMemo(() => mk_styles(th), [th]); };

/** اسم المادة والصف من عنوان الفصل («الرياضيات · الصف 3/أ»). */
const splitRoom = (title: string): { subject: string; section: string | null } => {
  const parts = title.split("·").map((x) => x.trim()).filter(Boolean);
  return parts.length > 1 ? { subject: parts[0]!, section: parts.slice(1).join(" · ") } : { subject: title, section: null };
};

/** عنوان الفصل «الصف – الشعبة – العام» إلى أجزاء. */
const titleParts = (title: string) => title.split(/\s*[–—·]\s*/).map((x) => x.trim()).filter(Boolean);

/** قائمة فصول المعلم: بطاقة لكل فصل بلون مميز، عدد المقررات والطلاب والمنشورات وآخر نشاط (من بيانات الدوال الحالية فقط). */
const TeacherRooms: React.FC<{ rooms: SectionRoom[]; onOpen: (id: string) => void; term: string; onTerm: (v: string) => void; meta: Record<string, RoomMeta> }> = ({ rooms, onOpen, term, onTerm, meta }) => {
  const tr = useT(); const th = useTheme(); const styles = useStyles();
  return (
  <>
    <View style={styles.tHead}>
      <View style={styles.flex}>
        <AppText weight="extrabold" color={th.x.title} accessibilityRole="header" style={{ fontSize: 22, lineHeight: 30 }}>{tr("wpx3.cls.title")}</AppText>
        <AppText color={th.x.subtitle} style={{ fontSize: 12.5, lineHeight: 18 }}>{rooms.length === 1 ? tr("wpx3.cls.countOne", { n: rooms.length }) : tr("wpx3.cls.countMany", { n: rooms.length })}</AppText>
      </View>
    </View>
    <SSearch value={term} onChange={onTerm} placeholder={tr("wpx3.cls.search")} label={tr("wpx3.cls.searchLabel")} />
    {rooms.length ? (
      <View style={styles.tList}>
        {rooms.map((r, i) => {
          const parts = titleParts(r.title);
          const head = parts.length > 1 ? parts.slice(0, 2).join(" · ") : r.title;
          const year = parts.length > 2 ? parts[parts.length - 1] : null;
          const tp = TILE_TINTS[i % TILE_TINTS.length]!; const tt = [tintPair(th.isDark, tp[0], tp[1]).bg, tintPair(th.isDark, tp[0], tp[1]).fg] as const; const tint = th.isDark ? tt : tp;
          const m = meta[r.id];
          const subjects = r.subjects ?? m?.subjects ?? null;
          const posts = r.posts ?? 0;
          return (
            <Pressable key={r.id} onPress={() => onOpen(r.id)} accessibilityRole="button" accessibilityLabel={r.title} style={({ pressed }) => [styles.rCard, pressed && { backgroundColor: th.s.well }]}>
              <View style={[styles.rAccent, { backgroundColor: tint[1] }]} />
              <View style={styles.rBody}>
                <View style={styles.rTop}>
                  <View style={[styles.rIcon, { backgroundColor: tint[0] }]}><School size={20} color={tint[1]} /></View>
                  <View style={styles.flex}>
                    <AppText weight="extrabold" color={th.x.title} numberOfLines={1} style={{ fontSize: 16, lineHeight: 23 }}>{head}</AppText>
                    {m?.teacher ? <AppText color={th.x.subtitle} numberOfLines={1} style={{ fontSize: 12.5, lineHeight: 18 }}>{m.teacher}</AppText> : null}
                  </View>
                  {year ? <View style={[styles.rYear, { backgroundColor: tint[0] }]}><AppText weight="bold" color={tint[1]} style={{ fontSize: 11.5, lineHeight: 16 }}>{year}</AppText></View> : null}
                  <ChevronNext size={18} color={th.s.muted} />
                </View>
                <View style={styles.rStats}>
                  {subjects != null ? <View style={styles.rStat}><Calculator size={13} color={th.x.subtitle} /><AppText color={th.s.text2} style={{ fontSize: 12, lineHeight: 17 }}>{subjects === 1 ? tr("wpx3.cls.subjOne", { n: subjects }) : tr("wpx3.cls.subjMany", { n: subjects })}</AppText></View> : null}
                  {m?.students != null ? <View style={styles.rStat}><Users size={13} color={th.x.subtitle} /><AppText color={th.s.text2} style={{ fontSize: 12, lineHeight: 17 }}>{tr("wpx3.cls.studentsN", { n: m.students })}</AppText></View> : null}
                  <View style={[styles.rStat, posts ? { backgroundColor: tint[0] } : null]}><Pin size={13} color={posts ? tint[1] : th.s.muted} /><AppText weight={posts ? "bold" : "regular"} color={posts ? tint[1] : th.s.muted} style={{ fontSize: 12, lineHeight: 17 }}>{posts ? tr("wpx3.cls.postsN", { n: posts }) : tr("wpx3.cls.noPosts")}</AppText></View>
                </View>
                {m?.lastTitle ? <AppText color={th.x.subtitle} numberOfLines={1} style={{ fontSize: 12, lineHeight: 18 }}>{tr("wpx3.cls.lastPost", { title: `${m.lastTitle}${m.lastAt ? ` · ${schoolDay(m.lastAt)}` : ""}` })}</AppText> : null}
              </View>
            </Pressable>
          );
        })}
      </View>
    ) : <AppText color={th.x.subtitle} style={{ textAlign: "center", paddingVertical: 24 }}>{tr("wpx3.cls.noMatch")}</AppText>}
  </>
  );
};

/** بيانات إثراء الفصل: المعلم وآخر نشاط؛ تُجلب بعد عرض القائمة ولا تحجبها، وتُترك فارغة عند التعذر. */
type RoomMeta = { students: number | null; subjects: number | null; teacher: string | null; lastTitle: string | null; lastAt: string | null; lastBody: string | null };

const timeOf = (v: string) => { if (getLang() !== "ar") return fmtTime(v); try { return new Intl.DateTimeFormat("ar-SA-u-ca-gregory-nu-latn", { timeZone: "Asia/Riyadh", hour: "numeric", minute: "2-digit", hour12: true }).format(new Date(v)); } catch { return ""; } };

const Rooms: React.FC<{ onBack: () => void; onOpen: (id: string) => void; grid?: boolean; teacher?: boolean }> = ({ onBack, onOpen, grid, teacher }) => {
  const tr = useT(); const th = useTheme(); const styles = useStyles();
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
        return { id: r.id, students: d.students ? d.students.length : null, subjects: d.subjects.length, teacher: [...new Set(d.subjects.flatMap((x) => x.teachers))].slice(0, 2).join("، ") || null, lastTitle, lastAt, lastBody };
      }));
      if (!alive) return;
      const m: Record<string, RoomMeta> = {};
      for (const x of rs) if (x.status === "fulfilled") m[x.value.id] = x.value;
      setMeta(m);
    })();
    return () => { alive = false; };
  }, [q.data]);
  const rooms = (q.data ?? []).filter((r) => !term.trim() || r.title.includes(term.trim()));
  const subjPlain = (n: number) => (n === 1 ? tr("wpx3.cls.subjPlain1", { n }) : tr("wpx3.cls.subjPlain", { n }));
  if (grid && teacher) {
    return (
      <ScrollView style={styles.flex} keyboardShouldPersistTaps="handled" contentContainerStyle={styles.tContent}>
        <DataState loading={q.loading} error={q.error} empty={!q.data?.length} emptyTitle={tr("wpx3.cls.emptyTitle")} emptyHint={tr("wpx3.cls.emptyHint")} onRetry={q.reload}>
          <TeacherRooms rooms={rooms} onOpen={onOpen} term={term} onTerm={setTerm} meta={meta} />
        </DataState>
      </ScrollView>
    );
  }
  const latest = grid ? Object.entries(meta).map(([roomId, m]) => ({ roomId, ...m })).filter((m) => m.lastAt != null).sort((a, b) => (a.lastAt! < b.lastAt! ? 1 : -1))[0] : undefined;
  const latestRoom = latest ? (q.data ?? []).find((r) => r.id === latest.roomId) : undefined;
  const ls0 = latestRoom ? subjectStyle(latestRoom.title, "homework") : null;
  const lp = ls0 ? tintPair(th.isDark, ls0.bg, ls0.fg) : null;
  const latestStyle = ls0 && lp ? { ...ls0, bg: lp.bg, fg: lp.fg } : null;
  return (
    <SSubPage title={tr("wpx3.cls.title")} subtitle={tr("wpx3.cls.subtitle")} onBack={onBack}>
      <DataState loading={q.loading} error={q.error} empty={!q.data?.length} emptyTitle={tr("wpx3.cls.emptyTitle")} onRetry={q.reload}>
        {grid ? null : <SSearch value={term} onChange={setTerm} placeholder={tr("wpx3.cls.searchPosts")} label={tr("wpx3.cls.searchLabel")} />}
        <SSection title={tr("wpx3.cls.mine")} />
        {grid ? rooms.map((r) => { const st0 = subjectStyle(r.title, "homework"); const sp = tintPair(th.isDark, st0.bg, st0.fg); const st = { ...st0, bg: sp.bg, fg: sp.fg }; const Icon = st.icon; const m = meta[r.id]; return (
          <SCard key={r.id} onPress={() => onOpen(r.id)} label={r.title} style={styles.sRow}>
            <View style={[styles.sChip, { backgroundColor: st.bg }]}><Icon size={26} color={st.fg} /></View>
            <View style={styles.flex}>
              <AppText weight="extrabold" color={th.x.title} numberOfLines={2} style={{ fontSize: 17, lineHeight: 24 }}>{r.title}</AppText>
              <AppText color={th.x.subtitle} numberOfLines={1} style={{ fontSize: 13, lineHeight: 20 }}>{m?.teacher ?? [r.subjects != null ? subjPlain(r.subjects) : null, r.posts != null ? tr("wpx3.cls.postsN", { n: r.posts }) : null].filter(Boolean).join(" · ")}</AppText>
              {m?.lastTitle ? <AppText weight="bold" color={th.x.link} numberOfLines={1} style={{ fontSize: 13, lineHeight: 20 }}>{m.lastTitle}</AppText> : null}
            </View>
            <ChevronNext size={20} color={th.s.muted} />
          </SCard>
        ); }) : rooms.map((r) => (
          <SCard key={r.id} onPress={() => onOpen(r.id)} label={r.title} style={styles.sRow}>
            <View style={[styles.sChip, { backgroundColor: th.s.mint }]}><School size={26} color={th.x.link} /></View>
            <View style={styles.flex}>
              <AppText weight="extrabold" color={th.x.title} numberOfLines={2} style={{ fontSize: 17, lineHeight: 24 }}>{r.title}</AppText>
              <AppText color={th.x.subtitle} style={{ fontSize: 13, lineHeight: 20 }}>{[r.subjects != null ? subjPlain(r.subjects) : null, r.posts != null ? tr("wpx3.cls.postsN", { n: r.posts }) : null].filter(Boolean).join(" · ")}</AppText>
            </View>
            <ChevronNext size={20} color={th.s.muted} />
          </SCard>
        ))}
        {latest && latestRoom && latestStyle ? (
          <>
            <SSection title={tr("wpx3.cls.latest")} end={<Pressable onPress={() => onOpen(latest.roomId)} accessibilityRole="button" accessibilityLabel={tr("wpx3.cls.viewAllPosts")} hitSlop={8} style={{ flexDirection: "row", alignItems: "center", gap: 2 }}><AppText weight="bold" color={th.x.link} style={{ fontSize: 13, lineHeight: 20 }}>{tr("wpx3.cls.viewAll")}</AppText><ChevronNext size={16} color={th.x.link} /></Pressable>} />
            <SCard onPress={() => onOpen(latest.roomId)} label={latest.lastTitle ?? tr("wpx3.cls.post")} style={styles.sPost}>
              <View style={styles.sPostHead}>
                <View style={[styles.sChipSm, { backgroundColor: latestStyle.bg }]}>{React.createElement(latestStyle.icon, { size: 18, color: latestStyle.fg })}</View>
                <View style={styles.flex}>
                  {latest.teacher ? <AppText weight="extrabold" color={th.x.title} numberOfLines={1} style={{ fontSize: 15, lineHeight: 22 }}>{latest.teacher}</AppText> : null}
                  <AppText color={th.x.subtitle} numberOfLines={1} style={{ fontSize: 12.5, lineHeight: 18 }}>{[latestRoom.title.split("·")[0]!.trim(), latest.lastAt ? timeOf(latest.lastAt) : null].filter(Boolean).join(" · ")}</AppText>
                </View>
              </View>
              <AppText color={th.s.ink} numberOfLines={3} style={{ fontSize: 14, lineHeight: 24 }}>{latest.lastBody ?? latest.lastTitle}</AppText>
            </SCard>
          </>
        ) : null}
      </DataState>
    </SSubPage>
  );
};

export type RoomTab = "subjects" | "students" | "group";
const ROOM_TAB_KEY: Record<RoomTab, string> = { subjects: "wpx3.cls.tabSubjects", students: "wpx3.cls.tabStudents", group: "wpx3.cls.tabGroup" };
/** نفس ترتيب أقسام المنصة: المقررات والمعلمون، الطلاب (إن أعادها الخادم)، مجموعة الفصل (إن وُجدت). */
export const Room: React.FC<{ id: string; canComment: boolean; onHomework?: () => void; onBack: () => void; initialTab?: RoomTab }> = ({ id, canComment, onHomework, onBack, initialTab }) => {
  const tr = useT(); const th = useTheme(); const styles = useStyles();
  const q = useLoad(() => fetchRoom(id), [id]);
  const [tab, setTab] = useState<RoomTab>(initialTab ?? "subjects");
  const [cls, setCls] = useState<string | null>(null);
  const [group, setGroup] = useState(false);
  const r = q.data;
  const subjects = r?.subjects ?? [];
  const cur = subjects.find((x) => x.classroom_id === cls) ?? subjects[0];
  const tabs: RoomTab[] = ["subjects", ...(r?.students ? ["students" as const] : []), ...(r?.class_group ? ["group" as const] : [])];
  const teachersN = new Set(subjects.flatMap((x) => x.teachers)).size;
  if (group && r?.class_group) return <ClassGroupRoom conv={r.class_group} title={r.title} school={r.school_id} onBack={() => setGroup(false)} />;
  return (
    <SSubPage title={r?.title ?? tr("wpx3.cls.roomTitle")} subtitle={tr("wpx3.cls.roomSub")} onBack={onBack}>
      <DataState loading={q.loading} error={q.error} empty={!r} emptyTitle={tr("wpx3.cls.roomMissing")} onRetry={q.reload}>
        <View style={styles.statsRow}>
          {([[tr("wpx3.cls.statSubjects"), String(subjects.length)], [tr("wpx3.cls.statTeachers"), String(teachersN)], [tr("wpx3.cls.tabStudents"), r?.students ? String(r.students.length) : "—"]] as const).map(([k, v]) => (
            <View key={k} style={styles.statBox}><AppText weight="extrabold" color={th.x.link} style={{ fontSize: 18, lineHeight: 24 }}>{v}</AppText><AppText color={th.x.subtitle} style={{ fontSize: 11.5, lineHeight: 16 }}>{k}</AppText></View>
          ))}
        </View>
        {tabs.length > 1 ? (
          <View style={styles.tabsRow} accessibilityRole="tablist">
            {tabs.map((k) => (
              <Pressable key={k} accessibilityRole="tab" accessibilityState={{ selected: tab === k }} onPress={() => setTab(k)} style={[styles.tabBtn, tab === k && styles.tabOn]}>
                <AppText weight="bold" color={tab === k ? th.x.fillText : th.s.text2} style={{ fontSize: 12.5 }}>{tr(ROOM_TAB_KEY[k])}</AppText>
              </Pressable>
            ))}
          </View>
        ) : null}
        {tab === "subjects" ? (
          !subjects.length ? <Panel><AppText color={th.x.subtitle} style={{ textAlign: "center" }}>{tr("wpx3.cls.noSubjects")}</AppText></Panel> : (
            <>
              <AppText weight="bold" color={th.x.subtitle} style={{ fontSize: 12.5 }}>{tr("wpx3.cls.tabSubjects")}</AppText>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.pick}>
                {subjects.map((sb) => {
                  const on = cur?.classroom_id === sb.classroom_id;
                  return (
                    <Pressable key={sb.classroom_id} accessibilityRole="tab" accessibilityState={{ selected: on }} onPress={() => setCls(sb.classroom_id)} style={[styles.pickItem, on && styles.pickOn]}>
                      <AppText weight="extrabold" color={on ? th.x.link : th.x.title} numberOfLines={1} style={{ fontSize: 14, lineHeight: 20 }}>{sb.subject}{sb.can_post ? ` · ${tr("wpx3.cls.myCourse")}` : ""}</AppText>
                      <AppText color={th.x.subtitle} numberOfLines={1} style={{ fontSize: 11.5, lineHeight: 16 }}>{sb.teachers.join("، ") || tr("wpx3.cls.noTeacher")}</AppText>
                    </Pressable>
                  );
                })}
              </ScrollView>
              {cur ? (
                <>
                  <View style={styles.subHead}>
                    <View style={styles.flex}>
                      <AppText weight="extrabold" color={th.x.title} numberOfLines={1} style={{ fontSize: 15, lineHeight: 22 }}>{cur.subject}</AppText>
                      <AppText color={th.x.subtitle} numberOfLines={1} style={{ fontSize: 12, lineHeight: 17 }}>{cur.teachers.join("، ") || tr("wpx3.cls.noTeacher")}</AppText>
                    </View>
                    {onHomework ? <Pressable accessibilityRole="button" onPress={onHomework} style={styles.hwBtn}><AppText weight="bold" color={th.x.link} style={{ fontSize: 12.5 }}>{tr("wpx3.cls.hw")}</AppText></Pressable> : null}
                  </View>
                  <Subject key={cur.classroom_id} embedded subject={cur} canComment={canComment} onBack={onBack} />
                </>
              ) : null}
            </>
          )
        ) : null}
        {tab === "students" ? (
          <Panel style={{ gap: 6 }}>
            <AppText weight="extrabold" color={th.x.title} style={{ fontSize: 15 }}>{tr("wpx3.cls.studentsTitle", { n: r?.students?.length ?? 0 })}</AppText>
            {r?.students?.length ? r.students.map((n, i) => (
              <View key={`${n}${i}`} style={styles.stuRow}><View style={styles.stuNo}><AppText weight="bold" color={th.x.link} style={{ fontSize: 11 }}>{String(i + 1)}</AppText></View><AppText color={th.x.title} numberOfLines={1} style={[styles.flex, { fontSize: 14 }]}>{n}</AppText></View>
            )) : <AppText color={th.x.subtitle}>{tr("wpx3.cls.noStudents")}</AppText>}
          </Panel>
        ) : null}
        {tab === "group" ? (
          <Panel style={{ gap: 10 }}>
            <AppText weight="extrabold" color={th.x.title} style={{ fontSize: 15 }}>{tr("wpx3.cls.tabGroup")}</AppText>
            <AppText color={th.x.subtitle} style={{ fontSize: 13, lineHeight: 20 }}>{tr("wpx3.cls.groupInfo")}</AppText>
            <Button title={tr("wpx3.cls.openGroup")} onPress={() => setGroup(true)} />
          </Panel>
        ) : null}
      </DataState>
    </SSubPage>
  );
};

const Subject: React.FC<{ subject: RoomDetail["subjects"][number]; canComment: boolean; onBack: () => void; embedded?: boolean }> = ({ subject, canComment, onBack, embedded }) => {
  const tr = useT(); const th = useTheme(); const styles = useStyles();
  const { active } = useAuth();
  const q = useLoad(async () => {
    const [teacher, me] = await Promise.all([isCourseTeacher(subject.course_id), myUserId()]);
    return { teacher, me, ...(await fetchPosts(subject.classroom_id, teacher)) };
  }, [subject.classroom_id]);
  const [fileErr, setFileErr] = useState(false);
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [busy, setBusy] = useState<string | null>(null);
  const [pending, setPending] = useState<PickedFile[]>([]);
  const [toGuardians, setToGuardians] = useState(false);
  const [msg, setMsg] = useState<{ tone: "success" | "error"; text: string } | null>(null);
  const submitPost = async (publish: boolean) => {
    setBusy(publish ? "pub" : "new"); setMsg(null);
    try {
      const id = await createPost(subject.classroom_id, active?.schoolId ?? "", title, body);
      for (const f of pending) await uploadPostFile(id, f);
      const upd: Parameters<typeof updatePost>[1] = {};
      if (toGuardians) upd.audience = "students_guardians";
      if (publish) upd.status = "published";
      if (Object.keys(upd).length) await updatePost(id, upd);
      setTitle(""); setBody(""); setPending([]); setToGuardians(false);
      setMsg({ tone: "success", text: publish ? tr("wpx3.cls.posted") : tr("wpx3.cls.draftSaved") });
      q.reload();
    } catch (e) { setMsg({ tone: "error", text: errorText(e) }); } finally { setBusy(null); }
  };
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
  const content = (
    <>
      {teacher ? (
        <Panel style={styles.composer}>
          <View style={styles.row}><View style={styles.cIcon}><Pencil size={16} color={th.x.link} /></View><AppText weight="extrabold" color={th.x.title} style={{ fontSize: 16, lineHeight: 23 }}>{tr("wpx3.cls.newPost")}</AppText></View>
          <TextField label={tr("wpx3.cls.fTitle")} value={title} onChangeText={setTitle} maxLength={200} />
          <TextField label={tr("wpx3.cls.fBody")} value={body} onChangeText={setBody} multiline maxLength={8000} />
          {pending.length ? <PendingList items={pending} onRemove={(k) => setPending((x) => x.filter((f) => f.key !== k))} /> : null}
          <View style={styles.cOpts}>
            <AttachBar disabled={!!busy} onError={(t) => setMsg({ tone: "error", text: t })} onPick={(fs) => setPending((x) => [...x, ...fs])} />
            <Pressable accessibilityRole="switch" accessibilityState={{ checked: toGuardians }} onPress={() => setToGuardians((v) => !v)} style={[styles.chip, toGuardians && styles.chipOn]}>
              <Users size={14} color={toGuardians ? th.x.fillText : th.x.link} />
              <AppText weight="bold" color={toGuardians ? th.x.fillText : th.x.link} style={{ fontSize: 12.5 }}>{toGuardians ? tr("wpx3.cls.audBoth") : tr("wpx3.cls.audStudents")}</AppText>
            </Pressable>
          </View>
          <View style={styles.cBtns}>
            <View style={styles.flex}><Button title={tr("wpx3.cls.publishNow")} loading={busy === "pub"} disabled={!title.trim() || !!busy} onPress={() => void submitPost(true)} /></View>
            <Button title={tr("wpx3.cls.saveDraft")} variant="secondary" loading={busy === "new"} disabled={!title.trim() || !!busy} onPress={() => void submitPost(false)} />
          </View>
        </Panel>
      ) : null}
      {msg ? <Notice tone={msg.tone}>{msg.text}</Notice> : null}
      {fileErr ? <Notice tone="warning">{tr("wpx3.cls.fileErr")}</Notice> : null}
      <DataState loading={q.loading && !q.data} error={q.error} empty={!q.data?.posts.length} emptyTitle={tr("wpx3.cls.noPostsYet")} onRetry={q.reload}>
        <View style={styles.list}>
          {(q.data?.posts ?? []).map((p) => (
            <Panel key={p.id} style={styles.post}>
              <View style={[styles.row, { gap: 12 }]}>
                <View style={styles.avatar}><AppText weight="extrabold" color={th.x.link} style={{ fontSize: 18, lineHeight: 26 }}>{(p.title || tr("wpx3.cls.avatarFb")).trim().charAt(0)}</AppText></View>
                <View style={styles.flex}>
                  <View style={styles.row}>{p.pinned ? <Pin size={15} color={th.x.link} accessibilityLabel={tr("wpx3.cls.pinned")} /> : null}<AppText weight="extrabold" color={th.x.title} numberOfLines={2} style={{ fontSize: 16, lineHeight: 23 }}>{p.title}</AppText></View>
                  <AppText color={th.x.subtitle} style={{ fontSize: 12.5, lineHeight: 18 }}>{schoolTime(p.created_at)}</AppText>
                </View>
              </View>
              {p.body ? <AppText variant="body">{p.body}</AppText> : null}
              {(q.data?.files ?? []).filter((f) => f.source_id === p.id).map((f) => (
                <Pressable key={f.id} onPress={() => void open(f)} accessibilityRole="link" accessibilityLabel={tr("wpx3.cls.openFile", { name: f.name })} style={[styles.file, { backgroundColor: th.s.well, borderWidth: 0, borderRadius: 18, alignSelf: "flex-start" }]}>
                  <Paperclip size={14} color={th.x.link} />
                  <AppText variant="caption" color={th.x.link} numberOfLines={1} style={styles.flex}>{f.name}</AppText>
                </Pressable>
              ))}
              {teacher ? (
                <View style={styles.cOpts}>
                  <View style={[styles.stChip, p.status === "published" ? { backgroundColor: th.s.mint } : p.status === "archived" ? { backgroundColor: th.s.well } : { backgroundColor: th.s.amberWash }]}>
                    <AppText weight="bold" color={p.status === "published" ? th.x.link : p.status === "archived" ? th.s.text2 : th.s.amberText} style={{ fontSize: 11.5, lineHeight: 16 }}>{STATUS_KEY[p.status] ? tr(STATUS_KEY[p.status]!) : p.status}</AppText>
                  </View>
                  <AppText variant="micro" color={th.c.mutedForeground}>{p.audience === "students_guardians" ? tr("wpx3.cls.audBoth") : tr("wpx3.cls.audStudents")}</AppText>
                </View>
              ) : null}
              {teacher && p.author_user_id === q.data?.me ? (
                <View style={styles.tools}>
                  {p.status !== "published" ? <Button title={tr("wpx3.cls.publish")} disabled={!!busy} onPress={() => void act("p", () => updatePost(p.id, { status: "published" }), tr("wpx3.cls.posted"))} /> : (
                    <Button title={tr("wpx3.cls.archive")} variant="secondary" disabled={!!busy} onPress={() => void act("a", () => updatePost(p.id, { status: "archived" }), tr("wpx3.cls.archived"))} />
                  )}
                  <Button title={p.pinned ? tr("wpx3.cls.unpin") : tr("wpx3.cls.pin")} variant="ghost" disabled={!!busy} onPress={() => void act("pin", () => updatePost(p.id, { pinned: !p.pinned }), p.pinned ? tr("wpx3.cls.unpinned") : tr("wpx3.cls.pinnedDone"))} />
                  <Button title={p.comments_enabled ? tr("wpx3.cls.closeComments") : tr("wpx3.cls.openComments")} variant="ghost" disabled={!!busy} onPress={() => void act("c", () => updatePost(p.id, { comments_enabled: !p.comments_enabled }), tr("wpx3.cls.done"))} />
                  <Button title={p.audience === "students_guardians" ? tr("wpx3.cls.audStudents") : tr("wpx3.cls.showFamilies")} variant="ghost" disabled={!!busy} onPress={() => void act("au", () => updatePost(p.id, { audience: p.audience === "students_guardians" ? "students" : "students_guardians" }), tr("wpx3.cls.audUpdated"))} />
                  <AttachBar disabled={!!busy} onError={(t) => setMsg({ tone: "error", text: t })} onPick={(fs) => void act("f", async () => { for (const f of fs) await uploadPostFile(p.id, f); }, tr("wpx3.cls.uploaded"))} />
                  {busy === "f" ? <AppText variant="micro" color={th.c.mutedForeground}>{tr("wpx3.cls.uploading")}</AppText> : null}
                </View>
              ) : null}
              {canComment && p.status === "published" ? <Comments post={p} /> : null}
            </Panel>
          ))}
        </View>
      </DataState>
    </>
  );
  if (embedded) return content;
  return <SSubPage title={subject.subject} subtitle={subject.teachers?.join("، ") || tr("wpx3.cls.subjPosts")} onBack={onBack} refreshing={q.loading} onRefresh={q.reload}>{content}</SSubPage>;
};

const STATUS_KEY: Record<string, string> = { draft: "wpx3.cls.stDraft", published: "wpx3.cls.stPublished", archived: "wpx3.cls.stArchived" };

const Comments: React.FC<{ post: Post }> = ({ post }) => {
  const tr = useT(); const th = useTheme(); const styles = useStyles();
  const [open, setOpen] = useState(false);
  const q = useLoad(() => (open ? fetchComments(post.id) : Promise.resolve([])), [open, post.id]);
  const [body, setBody] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  if (!open) return <Button title={tr("wpx3.cls.comments")} variant="ghost" icon={MessageCircle} onPress={() => setOpen(true)} />;
  const send = async () => {
    setBusy(true); setErr(null);
    try { await addComment(post, body); setBody(""); q.reload(); } catch (e) { setErr(errorText(e)); } finally { setBusy(false); }
  };
  return (
    <View style={styles.comments}>
      {(q.data ?? []).map((c) => (
        <View key={c.id} style={styles.comment}><AppText variant="caption">{c.body}</AppText><AppText variant="micro" color={th.c.mutedForeground}>{schoolTime(c.created_at)}</AppText></View>
      ))}
      {!q.loading && !q.data?.length ? <AppText variant="micro" color={th.c.mutedForeground}>{tr("wpx3.cls.noComments")}</AppText> : null}
      {post.comments_enabled ? (
        <>
          <TextField label={tr("wpx3.cls.yourComment")} value={body} onChangeText={setBody} maxLength={2000} />
          {err ? <Notice tone="error">{err}</Notice> : null}
          <Button title={tr("wpx3.cls.sendComment")} variant="secondary" onPress={() => void send()} loading={busy} disabled={!body.trim()} />
        </>
      ) : <AppText variant="micro" color={th.c.mutedForeground}>{tr("wpx3.cls.commentsClosed")}</AppText>}
    </View>
  );
};

const mk_styles = (th: Theme) => StyleSheet.create({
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
  card: { flexBasis: "46%", flexGrow: 1, backgroundColor: th.c.card, borderWidth: 1, borderColor: th.c.border, borderRadius: 18, padding: SPACING.md, gap: 4 },
  pressed: { backgroundColor: th.c.primaryTint, borderColor: th.c.primary },
  list: { gap: SPACING.md },
  tools: { gap: SPACING.sm, borderTopWidth: 1, borderTopColor: th.c.border, paddingTop: SPACING.sm },
  post: { paddingVertical: SPACING.lg, gap: SPACING.sm, borderRadius: 28 },
  avatar: { width: 48, height: 48, borderRadius: 24, backgroundColor: th.s.mint, alignItems: "center", justifyContent: "center" },
  file: { flexDirection: "row", alignItems: "center", gap: SPACING.xs, minHeight: 40, borderWidth: 1, borderColor: th.c.border, borderRadius: 999, paddingHorizontal: SPACING.md },
  comments: { gap: SPACING.sm, borderTopWidth: 1, borderTopColor: th.c.border, paddingTop: SPACING.sm },
  comment: { backgroundColor: th.c.muted, borderRadius: 10, padding: SPACING.sm },
  tContent: { paddingHorizontal: 16, paddingTop: 18, paddingBottom: 40, gap: 16, width: "100%", maxWidth: 600, alignSelf: "center" },
  composer: { gap: 10, padding: 14, borderRadius: 22 },
  cIcon: { width: 32, height: 32, borderRadius: 11, backgroundColor: th.s.mint, alignItems: "center", justifyContent: "center" },
  cOpts: { flexDirection: "row", alignItems: "center", gap: 8, flexWrap: "wrap" },
  cBtns: { flexDirection: "row", alignItems: "center", gap: 8 },
  chip: { flexDirection: "row", alignItems: "center", gap: 6, minHeight: 40, paddingHorizontal: 12, borderRadius: 14, backgroundColor: th.s.mint },
  chipOn: { backgroundColor: th.s.primary },
  stChip: { borderRadius: 999, paddingHorizontal: 9, paddingVertical: 2 },
  statsRow: { flexDirection: "row", gap: 8 },
  statBox: { flex: 1, alignItems: "center", backgroundColor: th.s.surface, borderRadius: 16, paddingVertical: 8 },
  tabsRow: { flexDirection: "row", gap: 6, flexWrap: "wrap" },
  tabBtn: { minHeight: 40, paddingHorizontal: 14, borderRadius: 14, backgroundColor: th.s.mint, justifyContent: "center" },
  tabOn: { backgroundColor: th.s.primary },
  pick: { gap: 8, paddingVertical: 2 },
  pickItem: { minWidth: 150, maxWidth: 220, borderRadius: 16, borderWidth: 1, borderColor: th.s.border, backgroundColor: th.s.surface, paddingHorizontal: 12, paddingVertical: 8 },
  pickOn: { borderColor: th.s.primary, backgroundColor: th.s.mint },
  subHead: { flexDirection: "row", alignItems: "center", gap: 10, backgroundColor: th.s.surface, borderRadius: 16, paddingHorizontal: 12, paddingVertical: 8 },
  hwBtn: { minHeight: 40, paddingHorizontal: 12, borderRadius: 12, backgroundColor: th.s.mint, justifyContent: "center" },
  stuRow: { flexDirection: "row", alignItems: "center", gap: 10, minHeight: 40 },
  stuNo: { width: 26, height: 26, borderRadius: 13, backgroundColor: th.s.mint, alignItems: "center", justifyContent: "center" },
  tList: { gap: 10 },
  rCard: { flexDirection: "row", backgroundColor: th.s.surface, borderRadius: 20, overflow: "hidden", shadowColor: th.s.primary, shadowOpacity: 0.06, shadowRadius: 8, shadowOffset: { width: 0, height: 2 }, elevation: 2 },
  rAccent: { width: 5 },
  rBody: { flex: 1, padding: 12, gap: 8 },
  rTop: { flexDirection: "row", alignItems: "center", gap: 10 },
  rIcon: { width: 40, height: 40, borderRadius: 13, alignItems: "center", justifyContent: "center" },
  rYear: { borderRadius: 999, paddingHorizontal: 8, paddingVertical: 2 },
  rStats: { flexDirection: "row", flexWrap: "wrap", gap: 6 },
  rStat: { flexDirection: "row", alignItems: "center", gap: 4, borderRadius: 999, backgroundColor: th.s.well, paddingHorizontal: 9, minHeight: 26 },
  tHead: { flexDirection: "row", alignItems: "center", gap: 12, paddingHorizontal: 4, paddingTop: 10 },
  tGrid: { flexDirection: "row", flexWrap: "wrap", gap: 12 },
  tCard: { flexBasis: "47%", flexGrow: 1, backgroundColor: th.s.surface, borderRadius: 24, padding: 16, paddingTop: 78, gap: 6, minHeight: 170, shadowColor: th.s.primary, shadowOpacity: 0.06, shadowRadius: 10, shadowOffset: { width: 0, height: 3 }, elevation: 2 },
  tChip: { position: "absolute", top: 14, right: 14, width: 54, height: 54, borderRadius: 18, alignItems: "center", justifyContent: "center" },
});
