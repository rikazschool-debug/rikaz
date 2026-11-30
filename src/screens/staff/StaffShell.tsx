import { t as r11tr } from "../../i18n";
import React, { useEffect, useMemo, useState } from "react";
import { BackHandler, Linking, Pressable, StyleSheet, View } from "react-native";
import {
  Award, Pin, BarChart3, BookOpen, Briefcase, CalendarDays, Car, CheckCircle2, ClipboardList, DoorOpen, FileText, GraduationCap, HeartPulse, IdCard, LayoutGrid, Library, Megaphone,
  MessageCircle, MessagesSquare, PartyPopper, ScanLine, School, ShieldCheck, Sparkles, UserCog, UserRound, Users, UsersRound, MapPin, ClipboardCheck, Network, UserCheck,
  type LucideIcon,
} from "../../lib/icons";
import { BottomBar, type BottomItem } from "../../components/BottomBar";
import { AppText, Notice } from "../../components/ui";
import { SCard, SScreen, SSubBar, SSearch, SSection, SWell } from "../../components/student/SKit";
import { TTile, TTopBar, useTStyles } from "../../components/teacher/TKit";
import { fetchConversations, type Conversation } from "../../api/family";
import { fetchMyMeetings } from "../../api/teacher";
import { fetchBoard, fetchDelegateReviews } from "../../api/staff";
import { CONFIG } from "../../config";
import { useAuth } from "../../hooks/useAuth";
import { useStaffCaps } from "../../hooks/useStaffCaps";
import { useLoad } from "../../hooks/useLoad";
import { riyadhToday } from "../../lib/studentData";
import { schoolDate, hm } from "../../lib/studentData";
import { useServerNav } from "../../hooks/useServerNav";
import { applyServerNav } from "../../lib/staffCaps.serverNav";
import { STAFF_ITEM, groupKeys, hubKeys, staffGroups, staffKeys, type StaffKey } from "../../lib/staffNav";
import { ROLE_LABELS } from "../../api/types";
import { FontSetContext, READEX } from "../../theme/fontSet";
import { SPACING } from "../../theme/tokens";
import { TeacherAccount } from "../teacher/TeacherAccount";
import { TeacherComm, type TeacherCommTab } from "../teacher/TeacherComm";
import { NATIVE_SCREENS } from "./registry";
import { TeacherHr } from "../teacher/hr/TeacherHr";
import { TeacherNewChat, Thread } from "../shared/Conversations";
import { t, useT, fmtWeekday } from "../../i18n";
import { useTheme, type Theme } from "../../theme/ThemeProvider";
import { tintPair } from "../../theme/palettes";
import { dk } from "../../theme/dk";

const ICON: Record<StaffKey, LucideIcon> = {
  procurement: Briefcase, finance: Briefcase, operations: Briefcase, maintenance: Briefcase, bus_maintenance: Car, transport: Car, hr: IdCard, support: MessageCircle, calls: MessageCircle, automation: Sparkles,
  academic: Network, teachers: UsersRound, courses: BookOpen, students: GraduationCap, guardians: Users, classrooms: School, homework: ClipboardList, tests: ClipboardCheck,
  schedule: CalendarDays, attendance: ScanLine, pickup: DoorOpen, station: ScanLine, admin: Briefcase, duties: ShieldCheck, meetings: UsersRound, circulars: Megaphone,
  comm_groups: Users, comm_manage: UserCog, family_visits: CalendarDays, events: PartyPopper, collaboration: Library, reports: BarChart3, results: Award, grades: Award, comm_hub: Megaphone, hr_employees: UsersRound, hr_contracts: FileText, hr_documents: FileText, hr_letters: FileText, hr_recruit: UserCheck, hr_performance: Award, student_finance: Briefcase, hr_leave: CalendarDays, team_leave: UsersRound, hr_attendance: UserCheck, hr_payroll: Briefcase, hr_opening: ClipboardList, hr_assets: Library, hr_housing: School, hr_insurance: ShieldCheck, hr_reports: BarChart3, visits: ClipboardList,
  evaluation: Award, health: HeartPulse, student_guidance: UsersRound, gifted_care: Sparkles, remedial_plans: BookOpen, supervision: Award, admissions: UserCheck, org_docs: FileText,
  school_map: MapPin, tags: Pin, chat_settings: MessagesSquare, hr_training: GraduationCap, family_requests: ClipboardList, my_hr: IdCard,
};
const TONE: Partial<Record<StaffKey, "mint" | "amber" | "blue" | "violet" | "danger">> = {
  attendance: "mint", pickup: "amber", teachers: "violet", students: "blue", guardians: "danger", meetings: "blue", circulars: "mint", reports: "violet", my_hr: "mint",
};
const openWeb = (path: string) => void Linking.openURL(`${CONFIG.platformUrl}${path}`);

type Tab = "home" | "more" | "comm" | "account";
const TABS: BottomItem<Tab>[] = [
  { key: "home", get label() { return r11tr("r1111.tabs.home"); }, labelKey: "tabs.home", icon: LayoutGrid },
  { key: "more", get label() { return r11tr("r1111.tabs.services"); }, labelKey: "tabs.services", icon: Briefcase },
  { key: "comm", get label() { return r11tr("r1111.tabs.comm"); }, labelKey: "tabs.comm", icon: MessagesSquare },
  { key: "account", get label() { return r11tr("r1111.tabs.account"); }, labelKey: "tabs.account", icon: UserRound },
];

/** بطاقة ترحيب + إحصاءات اليوم + «يحتاج انتباهك» (تُخفى عند عدم وجود شيء) + أبرز الأقسام. */
const StaffHome: React.FC<{ name: string; role: string; keys: StaffKey[]; onOpen: (k: StaffKey) => void; onComm: () => void }> = ({ name, role, keys, onOpen, onComm }) => {
  const { active } = useAuth();
  const tr = useT();
  const th = useTheme(); const tStyles = useTStyles();
  const st = use_st(th);
  const school = active?.schoolId ?? "";
  const today = riyadhToday();
  const board = useLoad(() => (school ? fetchBoard(school, today).catch(() => null) : Promise.resolve(null)), [school, today]);
  const deleg = useLoad(() => (school && keys.includes("pickup") ? fetchDelegateReviews(school).catch(() => null) : Promise.resolve(null)), [school]);
  const conv = useLoad(() => (school ? fetchConversations(school).catch(() => []) : Promise.resolve([])), [school]);
  const meets = useLoad(() => (school ? fetchMyMeetings(school).catch(() => []) : Promise.resolve([])), [school]);
  const b = board.data;
  const wk = fmtWeekday(`${today}T12:00:00+03:00`);
  const first = name.split(/\s+/)[0] ?? name;
  const present = (b?.present ?? 0) + (b?.late ?? 0);
  const pct = b && b.expected ? Math.round((present / b.expected) * 100) : null;
  const unread = (conv.data ?? []).reduce((n, c) => n + (c.unread ?? 0), 0);
  const nowIso = new Date().toISOString();
  const meet = (meets.data ?? []).filter((m) => m.status === "scheduled" && m.starts_at >= nowIso).sort((a, c) => a.starts_at.localeCompare(c.starts_at))[0];

  const stats: { label: string; value: string; color: string }[] = b ? [
    { label: tr("shell.attendance"), value: pct === null ? "—" : tr("shell.pct", { n: pct }), color: th.s.primary },
    { label: tr("shell.absent"), value: String(b.absent + b.pending_review), color: dk(th, "#D64545", "fg") },
    { label: tr("shell.inside"), value: String(b.inside), color: th.s.primary },
    { label: tr("shell.openReq"), value: String(b.open_requests), color: dk(th, "#C46A0A", "fg") },
  ] : [];
  const attn: { key: string; icon: LucideIcon; bg: string; fg: string; title: string; sub: string; label: string; onPress: () => void }[] = [];
  if (b && b.pending_review > 0) attn.push({ key: "rev", icon: ScanLine, ...tintPair(th.isDark, "#FDEBD3", "#C46A0A"), title: tr("shell.reviewTitle", { n: b.pending_review }), sub: tr("shell.reviewSub"), label: tr("shell.review"), onPress: () => onOpen("attendance") });
  if (b && b.pending_corrections > 0) attn.push({ key: "cor", icon: ClipboardCheck, ...tintPair(th.isDark, "#FDE4E4", "#D64545"), title: tr("shell.corrTitle", { n: b.pending_corrections }), sub: tr("shell.corrSub"), label: tr("shell.view"), onPress: () => onOpen("attendance") });
  if ((deleg.data?.length ?? 0) > 0) attn.push({ key: "del", icon: Car, ...tintPair(th.isDark, "#E3ECFF", "#2F5BD3"), title: tr("shell.delegTitle", { n: deleg.data!.length }), sub: tr("shell.delegSub"), label: tr("shell.review"), onPress: () => onOpen("pickup") });
  if (unread > 0) attn.push({ key: "msg", icon: MessageCircle, ...tintPair(th.isDark, "#E6EAFB", "#3447C9"), title: tr("shell.unreadTitle", { n: unread }), sub: tr("shell.commSub"), label: tr("shell.open"), onPress: onComm });
  if (meet) attn.push({ key: "meet", icon: UsersRound, ...tintPair(th.isDark, "#EDE4FA", "#6B2FD0"), title: meet.title, sub: tr("shell.meetingSub", { date: schoolDate(meet.starts_at.slice(0, 10)), time: hm(meet.starts_at) }), label: tr("shell.details"), onPress: () => onOpen("meetings") });

  const top = (["attendance", "pickup", "teachers", "students", "guardians", "meetings", "circulars", "reports", "my_hr"] as StaffKey[]).filter((k) => keys.includes(k)).slice(0, 8);
  return (
    <SScreen>
      <View style={tStyles.heroLight}>
        <View pointerEvents="none" style={tStyles.heroCircleA} /><View pointerEvents="none" style={tStyles.heroCircleB} />
        <View style={st.pill}><CalendarDays size={14} color={th.s.primary} /><AppText weight="bold" color={th.s.primary} style={{ fontSize: 12 }}>{`${wk} ${schoolDate(today)}`}</AppText></View>
        <AppText weight="extrabold" color={th.s.ink} style={st.hello}>{tr("shell.hello", { name: first })}</AppText>
        <AppText color={th.s.text2} style={{ fontSize: 12.5 }} numberOfLines={1}>{tr("shell.heroSub", { role })}</AppText>
        {stats.length ? (
          <View style={st.stats}>
            {stats.map((s) => (
              <View key={s.label} style={st.stat} accessible accessibilityLabel={`${s.label}: ${s.value}`}>
                <AppText weight="extrabold" color={s.color} style={st.statV}>{s.value}</AppText>
                <AppText color={th.s.text2} style={st.statL} numberOfLines={2}>{s.label}</AppText>
              </View>
            ))}
          </View>
        ) : null}
      </View>
      {attn.length ? (
        <View style={{ gap: 8 }}>
          <SSection title={tr("shell.needsAttention")} />
          {attn.map((t) => (
            <View key={t.key} style={st.card}>
              <View style={[st.well, { backgroundColor: t.bg }]}><t.icon size={20} color={t.fg} /></View>
              <View style={tStyles.flex}>
                <AppText weight="extrabold" color={th.s.ink} numberOfLines={1} style={{ fontSize: 14, lineHeight: 21 }}>{t.title}</AppText>
                <AppText color={th.s.text2} numberOfLines={1} style={{ fontSize: 12, lineHeight: 18 }}>{t.sub}</AppText>
              </View>
              <Pressable accessibilityRole="button" accessibilityLabel={`${t.label} ${t.title}`} onPress={t.onPress} style={[st.btn, { backgroundColor: t.bg }]}>
                <AppText weight="bold" color={t.fg} style={{ fontSize: 12.5 }}>{t.label}</AppText>
              </Pressable>
            </View>
          ))}
        </View>
      ) : null}
      <SSection title={tr("shell.sections")} />
      <View style={tStyles.grid}>
        {top.map((k) => <TTile key={k} compact icon={ICON[k]} tone={TONE[k]} title={STAFF_ITEM[k].label} hint={STAFF_ITEM[k].hint} onPress={() => onOpen(k)} />)}
      </View>
    </SScreen>
  );
};

/** «الخدمات»: كل أقسام المنصة لهذه الصفة مجمّعة مع بحث. ما لم يُبنَ داخل التطبيق يفتح صفحته في المنصة. */
const HUBS = {
  hr: { get title() { return t("shell.hubHr"); }, get hint() { return t("shell.hubHrHint"); }, keys: ["hr_employees", "hr_contracts", "hr_documents", "hr_letters", "hr_recruit", "hr_performance", "hr_leave", "team_leave", "hr_attendance", "hr_payroll", "hr_opening", "hr_assets", "hr_housing", "hr_insurance", "hr_reports", "hr_training"] as StaffKey[] },
  operations: { get title() { return t("shell.hubOps"); }, get hint() { return t("shell.hubOpsHint"); }, keys: ["transport", "maintenance", "bus_maintenance"] as StaffKey[] },
};
/** صفحة تجميع: فروع القسم المتاحة لهذه الصفة (من نفس مفاتيح القائمة، فلا صلاحية جديدة). */
const StaffHubPage: React.FC<{ kind: "hr" | "operations"; keys: StaffKey[]; onOpen: (k: StaffKey) => void; onBack: () => void }> = ({ kind, keys, onOpen, onBack }) => {
  const h = HUBS[kind];
  const mine = h.keys.filter((k) => keys.includes(k));
  return <View style={{ flex: 1 }}><SSubBar title={h.title} subtitle={h.hint} onBack={onBack} /><StaffServices groups={[{ title: h.title, keys: mine }]} onOpen={onOpen} /></View>;
};

const StaffServices: React.FC<{ groups: ReturnType<typeof groupKeys>; onOpen: (k: StaffKey) => void }> = ({ groups: all, onOpen }) => {
  const tr = useT();
  const th = useTheme(); const tStyles = useTStyles();
  const [search, setSearch] = useState("");
  const term = search.trim();
  const groups = useMemo(() => all.map((g) => ({ title: g.title, keys: g.keys.filter((k) => !term || STAFF_ITEM[k].label.includes(term) || STAFF_ITEM[k].hint.includes(term)) })).filter((g) => g.keys.length), [all, term]);
  return (
    <SScreen>
      <SSearch value={search} onChange={setSearch} placeholder={tr("shell.searchPh")} label={tr("shell.searchLabel")} />
      {groups.map((g) => (
        <View key={g.title} style={{ gap: SPACING.md, marginBottom: SPACING.md }}>
          <SSection title={g.title} />
          <View style={tStyles.grid}>{g.keys.map((k) => <TTile key={k} compact icon={ICON[k]} tone={TONE[k]} title={STAFF_ITEM[k].label} hint={STAFF_ITEM[k].hint} onPress={() => onOpen(k)} />)}</View>
        </View>
      ))}
      {term && !groups.length ? <Notice tone="info">{tr("shell.noMatch")}</Notice> : null}
      <AppText variant="micro" color={th.s.text2}>{tr("shell.webNote")}</AppText>
    </SScreen>
  );
};

/** نفس القشرة لكل الصفات الإدارية: مدير المدرسة، الوكيل، شؤون الطلاب، رئيس القسم، المشرف، المرشد، التوجيه الصحي، الأمن. */
export type OpsProps = { keys: StaffKey[]; title: string | null; central: boolean };
export function StaffShell({ onSwitch, ops, initialTab, initialSec }: { onSwitch: () => void; ops?: OpsProps; initialTab?: "home" | "more" | "comm" | "account"; initialSec?: StaffKey }) {
  const { active, fullName, perms } = useAuth();
  const tr = useT();
  const th = useTheme(); const tStyles = useTStyles();
  const st = use_st(th);
  const role = active?.role ?? "principal";
  const roleLabel = ops?.title ?? active?.title ?? ROLE_LABELS[role];
  const { apply } = useStaffCaps();
  const baseKeys = useMemo(() => apply(ops ? ops.keys : staffKeys(role, perms)), [apply, ops, role, perms]);
  const srv = useServerNav(baseKeys);
  const navKeys = useMemo(() => applyServerNav(baseKeys, srv), [baseKeys, srv]);
  const groups = useMemo(() => groupKeys(navKeys), [navKeys]);
  const keys = useMemo(() => groups.flatMap((g) => g.keys), [groups]);
  const hubAll = useMemo(() => hubKeys(navKeys), [navKeys]);
  const [tab, setTabRaw] = useState<Tab>(initialTab ?? "home");
  const [hr, setHr] = useState(false);
  const [hub, setHub] = useState<"hr" | "operations" | null>(null);
  const [sec, setSec] = useState<StaffKey | null>(initialSec ?? null);
  const [conv, setConv] = useState<Conversation | null>(null);
  const [newChat, setNewChat] = useState(false);
  const [commTab, setCommTab] = useState<TeacherCommTab>("chats");
  const setTab = (t: Tab) => { setHub(null); setHr(false); setSec(null); setConv(null); setNewChat(false); setTabRaw(t); };
  const showComm = (t: TeacherCommTab) => { setCommTab(t); setTab("comm"); };
  const open = (k: StaffKey) => {
    if (k === "my_hr") { setHr(true); return; }
    if (k === "hr" || k === "operations") { setHub(k); return; }
    if (NATIVE_SCREENS[k]) { setSec(k); return; }
    openWeb(STAFF_ITEM[k].path);
  };
  useEffect(() => {
    const h = BackHandler.addEventListener("hardwareBackPress", () => {
      if (hr) { setHr(false); return true; }
      if (sec) { setSec(null); return true; }
      if (conv) { setConv(null); return true; }
      if (newChat) { setNewChat(false); return true; }
      if (tab !== "home") { setTabRaw("home"); return true; }
      return false;
    });
    return () => h.remove();
  }, [tab, hr, sec, conv, newChat]);

  const name = fullName || roleLabel;
  let screen: React.ReactNode = null;
  if (hr) screen = <TeacherHr onBack={() => setHr(false)} />;
  else if (hub && !sec) screen = <StaffHubPage kind={hub} keys={hubAll} onOpen={open} onBack={() => setHub(null)} />;
  else if (sec && NATIVE_SCREENS[sec]) { const Sec = NATIVE_SCREENS[sec]!; screen = <Sec onBack={() => setSec(null)} />; }
  else if (conv) screen = <Thread conv={conv} onBack={() => setConv(null)} eyebrow={conv.kind === "family" ? tr("shell.guardian") + (conv.student_name ? ` ${conv.student_name}` : "") : undefined} />;
  else if (newChat) screen = <TeacherNewChat onBack={() => setNewChat(false)} onCreated={async (id) => {
    const rows = await fetchConversations(active?.schoolId ?? "").catch(() => []);
    setNewChat(false);
    const c = rows.find((x) => x.id === id);
    if (c) setConv(c);
  }} />;

  let body: React.ReactNode;
  if (tab === "account") body = <TeacherAccount staffLabel={roleLabel} onSwitch={onSwitch} onNotifications={() => showComm("notifications")} onHr={navKeys.includes("my_hr") ? () => setHr(true) : undefined} trustHr />;
  else if (tab === "comm") body = <SScreen><TeacherComm tab={commTab} onTab={setCommTab} onOpen={setConv} onNew={() => setNewChat(true)} /></SScreen>;
  else if (tab === "more") body = <StaffServices groups={groups} onOpen={open} />;
  else body = <StaffHome name={name} role={roleLabel} keys={keys} onOpen={open} onComm={() => setTab("comm")} />;

  return (
    <FontSetContext.Provider value={READEX}>
      <View style={st.flex}>
        {!screen ? <TTopBar name={name} school={active?.schoolName} title={tab === "account" ? t("tabs.account") : tab === "more" ? t("tabs.services") : tab === "comm" ? t("tabs.comm") : undefined} onBell={() => showComm("notifications")} onAccount={() => setTab("account")} /> : null}
        <View style={st.flex}>{screen ?? body}</View>
        <BottomBar items={TABS} value={tab} onChange={setTab} palette={{ active: th.s.primary, inactive: th.x.barInactive, surface: th.x.barSurface }} />
      </View>
    </FontSetContext.Provider>
  );
}

const mk_st = (t: Theme) => StyleSheet.create({
  flex: { flex: 1, backgroundColor: t.s.canvas },
  pill: { flexDirection: "row", alignItems: "center", gap: 6, alignSelf: "flex-start", backgroundColor: t.s.surface, borderRadius: 16, paddingHorizontal: 12, paddingVertical: 6 },
  hello: { fontSize: 19, lineHeight: 28 },
  stats: { flexDirection: "row", gap: 8, marginTop: 6 },
  stat: { flex: 1, backgroundColor: t.s.surface, borderRadius: 16, paddingVertical: 10, paddingHorizontal: 6, alignItems: "center", gap: 2, borderWidth: 1, borderColor: dk(t, "#D6ECE3", "line") },
  statV: { fontSize: 20, lineHeight: 28 },
  statL: { fontSize: 11, lineHeight: 16, textAlign: "center" },
  card: { flexDirection: "row", alignItems: "center", gap: 12, backgroundColor: t.s.surface, borderRadius: 20, padding: 12, borderWidth: 1, borderColor: dk(t, "#E3EFE9", "line") },
  well: { width: 44, height: 44, borderRadius: 14, alignItems: "center", justifyContent: "center" },
  btn: { borderRadius: 14, paddingHorizontal: 14, minHeight: 40, justifyContent: "center" },
});
const use_st = (t: Theme) => React.useMemo(() => mk_st(t), [t]);
