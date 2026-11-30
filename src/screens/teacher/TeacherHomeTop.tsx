import React, { useEffect, useState } from "react";
import * as SecureStore from "expo-secure-store";
import { Pressable, StyleSheet, View } from "react-native";
import { CalendarDays, ClipboardList, GraduationCap, MessageCircle, UsersRound } from "../../lib/icons";
import { AppText } from "../../components/ui";
import { AvatarIcon } from "../../components/Avatar";
import { TProgress, tStyles } from "../../components/teacher/TKit";
import { SSection } from "../../components/student/SKit";
import { fetchMyLessons, fetchMyMeetings, fetchMyTasks } from "../../api/teacher";
import { fetchConversations } from "../../api/family";
import { useAuth } from "../../hooks/useAuth";
import { useLoad } from "../../hooks/useLoad";
import { hm, riyadhToday, schoolDate } from "../../lib/studentData";
import { riyadhMinutes } from "../../lib/studentDay";
import { lessonProgress, upcoming } from "../../lib/teacherDay";
import { T } from "../../theme/teacher";
import type { Sec } from "./teacherMenu";

const SEEN_KEY = "teacher_quick_seen";
let seenCache: Set<string> | null = null;
const loadSeen = async () => { if (!seenCache) { try { seenCache = new Set(JSON.parse((await SecureStore.getItemAsync(SEEN_KEY)) ?? "[]") as string[]); } catch { seenCache = new Set(); } } return seenCache; };
const saveSeen = (s: Set<string>) => { void SecureStore.setItemAsync(SEEN_KEY, JSON.stringify([...s].slice(-60))).catch(() => undefined); };

/** بطاقة الترحيب بأسلوب التصميم المعتمد + «المهام السريعة» (تُخفى كلها عند عدم وجود شيء). */
export const TeacherHomeTop: React.FC<{ name: string; onSec: (s: Sec) => void; onComm: () => void }> = ({ name, onSec, onComm }) => {
  const { active } = useAuth();
  const school = active?.schoolId ?? "";
  const today = riyadhToday();
  const [clock, setClock] = useState(() => Date.now());
  useEffect(() => { const t = setInterval(() => setClock(Date.now()), 60000); return () => clearInterval(t); }, []);
  const now = riyadhMinutes(new Date(clock));
  const lq = useLoad(() => fetchMyLessons(today), [today]);
  const cq = useLoad(() => (school ? fetchConversations(school) : Promise.resolve([])), [school]);
  const mq = useLoad(() => (school ? fetchMyMeetings(school) : Promise.resolve([])), [school]);
  const tq = useLoad(() => (school ? fetchMyTasks(school) : Promise.resolve([])), [school]);
  const [seen, setSeen] = useState<Set<string>>(new Set());
  useEffect(() => { void loadSeen().then((x) => setSeen(new Set(x))); }, []);
  const lessons = lq.data ?? [];
  const prog = lessonProgress(lessons);
  const next = upcoming(lessons, now);
  const wk = new Date(`${today}T12:00:00+03:00`).toLocaleDateString("ar-SA-u-ca-gregory-nu-latn", { weekday: "long", timeZone: "Asia/Riyadh" });
  const first = name.split(/\s+/)[0] ?? name;

  const unread = (cq.data ?? []).reduce((n, c) => n + (c.unread ?? 0), 0);
  const nowIso = new Date(clock).toISOString();
  const meet = (mq.data ?? []).filter((m) => m.status === "scheduled" && m.starts_at >= nowIso).sort((a, b) => a.starts_at.localeCompare(b.starts_at))[0];
  const openTasks = (tq.data ?? []).filter((t) => t.status === "new" || t.status === "returned");
  const tasks: { key: string; sig: string; icon: typeof MessageCircle; bg: string; fg: string; title: string; sub: string; label: string; onPress: () => void }[] = [];
  if (unread > 0) tasks.push({ key: "msg", sig: `msg:${(cq.data ?? []).map((c) => c.last_at ?? "").sort().pop() ?? ""}`, icon: MessageCircle, bg: "#E6EAFB", fg: "#3447C9", title: `${unread} رسالة جديدة`, sub: "غير مقروءة في محادثاتك", label: "فتح", onPress: onComm });
  if (meet) tasks.push({ key: "meet", sig: `meet:${meet.id}`, icon: UsersRound, bg: "#EDE4FA", fg: "#6B2FD0", title: meet.title, sub: `اجتماع ${schoolDate(meet.starts_at.slice(0, 10))} · ${hm(new Date(new Date(meet.starts_at).getTime() + 3 * 3600000).toISOString().slice(11, 16))}`, label: "عرض", onPress: () => onSec("meetings") });
  if (openTasks.length) tasks.push({ key: "task", sig: `task:${openTasks.map((x) => x.id).sort().join(",")}`, icon: ClipboardList, bg: "#FDEBD3", fg: "#C46A0A", title: `${openTasks.length} تكليف يحتاج إجراء`, sub: openTasks[0]!.title, label: "فتح", onPress: () => onSec("tasks") });

  return (
    <>
      <View style={tStyles.heroLight}>
        <View pointerEvents="none" style={tStyles.heroCircleA} /><View pointerEvents="none" style={tStyles.heroCircleB} />
        <View style={st.pill}><CalendarDays size={14} color={T.primary} /><AppText weight="bold" color={T.primary} style={st.pillT}>{`${wk} ${schoolDate(today)}`}</AppText></View>
        <View style={tStyles.row}>
          <View style={tStyles.flex}>
            <AppText weight="extrabold" color={T.ink} style={st.hello}>{`أهلاً بك، ${first}`}</AppText>
            <AppText color={T.text2} style={st.sub} numberOfLines={1}>نتمنى لك يوماً دراسياً موفقاً</AppText>
          </View>
          <View style={st.icon}><AvatarIcon size={52} radius={16} icon={GraduationCap} iconSize={26} color={T.onPrimary} /></View>
        </View>
        <View style={tStyles.heroDivider} />
        <View style={[tStyles.row, st.between]}>
          <AppText weight="bold" color={T.primary} style={st.rowT} numberOfLines={1}>
            {lq.loading ? "…" : next ? `${next.live ? "الحصة الحالية" : "الحصة القادمة"}: ${next.item.subject} ${hm(next.item.start)} · ${next.item.section}` : lessons.length ? "انتهت حصص اليوم" : "لا حصص مجدولة اليوم"}
          </AppText>
          <AppText color={T.text2} style={st.cnt}>{lq.loading ? "" : `${prog.done} من ${prog.total}`}</AppText>
        </View>
        <TProgress ratio={prog.ratio} label="إنجاز حصص اليوم" />
      </View>
      {tasks.filter((t) => !seen.has(t.sig)).length ? (
        <View style={{ gap: 8 }}>
          <SSection title="المهام السريعة" />
          {tasks.filter((t) => !seen.has(t.sig)).map((t) => (
            <View key={t.key} style={st.card}>
              <View style={[st.well, { backgroundColor: t.bg }]}><t.icon size={20} color={t.fg} /></View>
              <View style={tStyles.flex}>
                <AppText weight="extrabold" color={T.ink} numberOfLines={1} style={st.ct}>{t.title}</AppText>
                <AppText color={T.text2} numberOfLines={1} style={st.cs}>{t.sub}</AppText>
              </View>
              <Pressable accessibilityRole="button" accessibilityLabel={`${t.label} ${t.title}`} onPress={() => { const n = new Set(seen); n.add(t.sig); seenCache = n; saveSeen(n); setSeen(n); t.onPress(); }} style={[st.btn, { backgroundColor: t.fg }]}><AppText weight="bold" color="#FFFFFF" style={st.bt}>{t.label}</AppText></Pressable>
            </View>
          ))}
        </View>
      ) : null}
    </>
  );
};

const st = StyleSheet.create({
  pill: { flexDirection: "row", alignItems: "center", gap: 6, alignSelf: "flex-start", backgroundColor: "#FFFFFF", borderRadius: 16, paddingHorizontal: 12, paddingVertical: 6 },
  pillT: { fontSize: 12 },
  hello: { fontSize: 19, lineHeight: 28 },
  sub: { fontSize: 12.5 },
  icon: { width: 52, height: 52, borderRadius: 16, alignItems: "center", justifyContent: "center", backgroundColor: T.primary },
  between: { justifyContent: "space-between", flexWrap: "nowrap", gap: 8 },
  rowT: { fontSize: 13, flex: 1 },
  cnt: { fontSize: 12.5 },
  card: { flexDirection: "row", alignItems: "center", gap: 10, backgroundColor: "#FFFFFF", borderRadius: 18, padding: 12 },
  well: { width: 42, height: 42, borderRadius: 14, alignItems: "center", justifyContent: "center" },
  ct: { fontSize: 14, lineHeight: 20 },
  cs: { fontSize: 12, lineHeight: 17 },
  btn: { minHeight: 44, minWidth: 64, borderRadius: 14, paddingHorizontal: 14, alignItems: "center", justifyContent: "center" },
  bt: { fontSize: 12.5 },
});
