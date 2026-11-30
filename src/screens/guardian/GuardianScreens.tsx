import React, { useEffect, useMemo, useState } from "react";
import { Alert, BackHandler, Pressable, Platform, RefreshControl, StyleSheet, View } from "react-native";
import {
  Award, Bell, HeartHandshake, BookOpen, CalendarCheck, CalendarDays, ClipboardList, DoorOpen, IdCard, LayoutGrid, LifeBuoy, LogOut, MessageCircle, MessagesSquare,
  Car, Megaphone, PartyPopper, GraduationCap, Mail, Phone, Repeat, School, ShieldCheck, Users, Wallet, Clock3, UserRound, type LucideIcon,
} from "../../lib/icons";
import { BottomBar, type BottomItem } from "../../components/BottomBar";
import { AppText, Button, Notice } from "../../components/ui";
import { openSection } from "../../components/StudentKit";
import { fetchMyProfile, type MyProfile } from "../../api/profile";
import { canFollow, fetchAttendance, fetchFamilyChildren, fetchHomework, fetchResults, type FamilyChild } from "../../api/student";
import { fetchConversations, type Conversation } from "../../api/family";
import { useAuth } from "../../hooks/useAuth";
import { maskNationalId, maskPhone } from "../../lib/mask";
import { StudentScope } from "../student/useStudentData";
import { GuardianAttendance } from "./GuardianAttendance";
import { StudentSchedule } from "../student/StudentSchedule";
import { GuardianHomework } from "./GuardianHomework";
import { Classrooms } from "../shared/Classrooms";
import { NewChat, Thread } from "../shared/Conversations";
import { Events } from "../shared/Events";
import { GuardianPickupHub } from "../shared/Pickup";
import { GuardianGrades } from "./GuardianEvaluation";
import { EduRecords } from "../teacher/TeacherSections";
import { GuardianFamilyFinance, familyDue } from "./GuardianFamilyFinance";
import { sfFamily } from "../../api/staff-finance";
import { GuardianGuidance } from "./GuardianGuidance";
import { ChildGifted, Circulars, FamilyRequests, Visits } from "./GuardianExtras";
import { SPACING } from "../../theme/tokens";
import { G, GR, GSHADOW } from "../../theme/guardian";
import { FontSetContext, READEX } from "../../theme/fontSet";
import { SBadge, SCard, SChips, SCircleButton, SHeader, SSearch, SScreen, SSection, SSubPage, STopBar, SWell } from "../../components/student/SKit";
import { GRow, LogoutButton, PrivacyRows, ProfileHero, VersionLine } from "../../components/guardian/GKit";
import { GuardianComm, type GuardianCommTab } from "./GuardianComm";
import { GuardianSchedule } from "./GuardianSchedule";
import { fetchOverview } from "../../api/student";
import { fetchCirculars, needsAck } from "../../api/family";
import { fetchNotifications } from "../../api/notifications";
import { useLoad } from "../../hooks/useLoad";
import { currentOrNext, riyadhMinutes } from "../../lib/studentDay";
import { lessonsOn, riyadhWeekday, hm, riyadhToday, schoolDate } from "../../lib/studentData";
import { TTile } from "../../components/teacher/TKit";
import { t } from "../../i18n";
import { t as tt } from "../../i18n";
import { getLang, localeOf } from "../../i18n/core";
import { lazy } from "../../i18n/wp7.lazy";

import { useTheme, type Theme } from "../../theme/ThemeProvider";
import { dk } from "../../theme/dk";
import { ChevronNext } from "../../i18n/rtl";
export type GuardianTab = "account" | "comm" | "home" | "kids" | "more";
const TABS: BottomItem<GuardianTab>[] = lazy(() => ([
  {key:"home",label: tt("gScr.1"), labelKey: "tabs.home",icon:Users},
  {key:"kids",label:tt("gScr.2"),labelKey:"tabs.timetable",icon:CalendarCheck},
  {key:"comm",label: tt("gScr.3"), labelKey: "tabs.comm",icon:MessageCircle},
  {key:"more",label: tt("gScr.4"), labelKey: "tabs.services",icon:LayoutGrid},
  {key:"account",label: tt("gScr.5"), labelKey: "tabs.account",icon:UserRound},
]));
const BAR={active:G.primary,inactive:"#7C908A",surface:"#FFFFFF",gradient:["#176B5D","#0F5145"] as [string,string]};
export const GUARDIAN_TABS = TABS;
export const GUARDIAN_BAR = BAR;

/** أقسام داخل التطبيق؛ «ابن» = تخص الابن المختار. */
/** أقسام داخل التطبيق؛ «ابن» = تخص الابن المختار. */
type Sub = "evaluation" | "remedial" | "gifted" | "attendance" | "schedule" | "homework" | "classrooms" | "finance" | "pickup" | "visits" | "requests" | "events" | "circulars" | "guidance" | "thread" | "newchat";
const SUB: Record<Exclude<Sub, "thread" | "newchat">, { label: string; hint: string; icon: LucideIcon; child?: boolean }> = lazy(() => ({
  attendance: { label: tt("gScr.6"), hint: tt("gScr.7"), icon: CalendarCheck, child: true },
  schedule: { label: tt("gScr.2"), hint: tt("gScr.8"), icon: CalendarDays, child: true },
  homework: { label: tt("gScr.9"), hint: tt("gScr.10"), icon: ClipboardList, child: true },
  classrooms: { label: tt("gScr.11"), hint: tt("gScr.12"), icon: School },
  finance: { label: tt("gScr.13"), hint: tt("gScr.14"), icon: Wallet, child: true },
  pickup: { label: tt("gScr.15"), hint: tt("gScr.16"), icon: Car },
  visits: { label: tt("gScr.17"), hint: tt("gScr.18"), icon: Users },
  requests: { label: tt("gScr.19"), hint: tt("gScr.20"), icon: ClipboardList },
  events: { label: tt("gScr.21"), hint: tt("gScr.22"), icon: PartyPopper },
  circulars: { label: tt("gScr.23"), hint: tt("gScr.24"), icon: Megaphone },
  evaluation: { label: tt("gScr.25"), hint: tt("gScr.26"), icon: Award, child: true },
  remedial: { label: tt("gScr.27"), hint: tt("gScr.28"), icon: BookOpen },
  guidance: { label: tt("gScr.29"), hint: tt("gScr.30"), icon: HeartHandshake, child: true },
  gifted: { label: tt("gScr.31"), hint: tt("gScr.32"), icon: Award, child: true },
}));
const QUICK: (keyof typeof SUB)[] = ["attendance", "evaluation", "homework", "pickup", "visits", "requests"];
const QUICK_TXT: Partial<Record<keyof typeof SUB, [string, string]>> = lazy(() => ({ attendance: [tt("gScr.6"), tt("gScr.33")], evaluation: [tt("gScr.34"), tt("gScr.35")], homework: [tt("gScr.9"), tt("gScr.10")], requests: [tt("gScr.36"), tt("gScr.20")], visits: [tt("gScr.17"), tt("gScr.37")], pickup: [tt("gScr.15"), tt("gScr.38")] }));
const MORE: { title: string; keys: (keyof typeof SUB)[] }[] = lazy(() => ([
  { title: tt("gScr.39"), keys: ["attendance", "schedule", "homework", "classrooms", "pickup"] },
  { title: tt("gScr.40"), keys: ["visits", "requests", "finance", "events", "evaluation", "remedial", "guidance", "gifted"] },
]));

/** ولي الأمر: أبناؤه الموثّقون في المدرسة النشطة كما تعيدهم المنصة؛ لا أسماء أو أرقام مصطنعة. */
/** ولي الأمر: أبناؤه الموثّقون في المدرسة النشطة كما تعيدهم المنصة؛ لا أسماء أو أرقام مصطنعة. */
export function GuardianShell({ onSwitch, initialTab, previewName, previewSchool }: { onSwitch: () => void; initialTab?: GuardianTab; previewName?: string; previewSchool?: string }) { const th = useTheme(); const G = th.s; const styles = React.useMemo(() => mk_styles(th), [th]); 
  const { active, fullName, contexts, signOut } = useAuth();
  const [tab, setTabRaw] = useState<GuardianTab>(initialTab ?? "home");
  const [sub, setSub] = useState<Sub | null>(null);
  const [conv, setConv] = useState<Conversation | null>(null);
  const [profile, setProfile] = useState<MyProfile | null>(null);
  const [kidsAll, setKids] = useState<FamilyChild[]>([]);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [revision, setRevision] = useState(0);
  const [selected, setSelected] = useState("");
  const [commTab, setCommTab] = useState<GuardianCommTab>("feed");
  const schoolId = active?.schoolId;
  const setTab = (t: GuardianTab) => { setSub(null); setTabRaw(t); };

  useEffect(() => {
    let alive = true;
    setFailed(false); setLoading(true);
    Promise.all([fetchMyProfile(schoolId), fetchFamilyChildren()])
      .then(([p, k]) => { if (alive) { setProfile(p); setKids(k); } })
      .catch(() => { if (alive) setFailed(true); })
      .finally(() => { if (alive) setLoading(false); });
    return () => { alive = false; };
  }, [schoolId, revision]);

  const here = useMemo(() => kidsAll.filter((k) => k.school_id === schoolId), [kidsAll, schoolId]);
  const kids = here.filter(canFollow);
  const pending = here.filter((k) => !canFollow(k));
  useEffect(() => { const first = kids[0]; if (first && !kids.some((k) => k.student_id === selected)) setSelected(first.student_id); }, [kids, selected]);
  const child = kids.find((k) => k.student_id === selected);
  const overview=useLoad(()=>child?fetchOverview(child.student_id):Promise.resolve(null),[child?.student_id,schoolId,revision]);
  const hwAll=useLoad(()=>child?fetchHomework(child.student_id):Promise.resolve([]),[child?.student_id,schoolId,revision]);
  const circs=useLoad(()=>schoolId?fetchCirculars(schoolId):Promise.resolve(null),[schoolId,revision]);
  const openHw=(hwAll.data??[]).filter((r)=>!["submitted","resubmitted","paper","returned"].includes(r.sub_status)).length;
  const circBadge=(circs.data?.rows??[]).filter((c)=>!c.circular_recipients?.find((x)=>x.user_id===circs.data?.me&&x.opened_at)||needsAck(c,circs.data?.me??null)).length;
  // مثل الويب: المصدر الوحيد sf_family (نفس «إجمالي المطلوب سداده») وليس overview.finance
  const fam=useLoad(()=>sfFamily(null),[schoolId,revision]);
  const due=familyDue(fam.data);
  const finBadge=due!==null&&due>0?1:0;
  const [clock,setClock]=useState(()=>Date.now());
  useEffect(()=>{const timer=setInterval(()=>setClock(Date.now()),60000);return()=>clearInterval(timer);},[]);
  const next=currentOrNext(lessonsOn(overview.data?.timetable??[],riyadhWeekday(new Date(clock))),riyadhMinutes(new Date(clock)));
  const [search,setSearch]=useState("");

  useEffect(() => {
    const h = BackHandler.addEventListener("hardwareBackPress", () => {
      if (sub === "thread" || sub === "newchat") { setSub(null); setConv(null); return true; }
      if (sub) { setSub(null); return true; }
      if (tab !== "home") { setTabRaw("home"); return true; }
      return false;
    });
    return () => h.remove();
  }, [tab, sub]);

  const kidIds = kids.map((k) => k.student_id).join(",");
  const todayAtt = useLoad(() => Promise.all(kids.map((k) => fetchAttendance(k.student_id, riyadhToday(), riyadhToday()).then((r) => r.rows.some((x) => x.status === "present" || x.status === "late")).catch(() => false))), [kidIds]);
  const presentToday = (todayAtt.data ?? []).filter(Boolean).length;
  const notifs = useLoad(() => fetchNotifications().catch(() => []), []);
  const name = profile?.full_name || fullName || previewName || tt("gScr.41");
  const wkday = new Date(`${riyadhToday()}T12:00:00+03:00`).toLocaleDateString(localeOf(getLang(), true), { weekday: "long", timeZone: "Asia/Riyadh" });
  const weekLabel = new Date(`${riyadhToday()}T12:00:00+03:00`).toLocaleDateString(localeOf(getLang(), true), { day: "numeric", month: "long", timeZone: "Asia/Riyadh" });
  const back = () => { setSub(null); setConv(null); };

  // الشاشات الفرعية داخل التطبيق
  const scoped = (el: React.ReactNode) => (child ? <StudentScope studentId={child.student_id} schoolId={child.school_id}>{el}</StudentScope> : null);
  let screen: React.ReactNode = null;
  if (sub === "thread" && conv) screen = <Thread conv={conv} onBack={back} />;
  else if (sub === "newchat") screen = <NewChat role="guardian" onBack={back} onCreated={(id) => { setConv({ id, title: tt("gScr.42"), kind: "family" }); setSub("thread"); }} />;
  else if (sub === "attendance") screen = scoped(<GuardianAttendance onBack={back} childName={child ? [child.student, child.grade].filter(Boolean).join(" · ") : undefined} kids={kids} kid={selected} onKid={setSelected} />);
  else if (sub === "schedule") screen = scoped(<StudentSchedule onBack={back} />);
  else if (sub === "homework") screen = scoped(<GuardianHomework onBack={back} onMessageTeacher={() => { setTab("comm"); setSub("newchat"); }} />);
  else if (sub === "finance" && child) screen = <GuardianFamilyFinance studentId={child.student_id} onBack={back} />;
  else if (sub === "guidance" && child) screen = <GuardianGuidance studentId={child.student_id} name={child.student ?? ""} onBack={back} kids={kids.map((k) => ({ id: k.student_id, name: k.student ?? "" }))} onSwitch={setSelected} />;
  else if (sub === "gifted" && child) screen = <ChildGifted studentId={child.student_id} name={child.student ?? ""} onBack={back} kids={kids.map((k) => ({ id: k.student_id, name: k.student ?? "" }))} onSwitch={setSelected} />;
  else if (sub === "classrooms") screen = <Classrooms onBack={back} canComment={false} />;
  else if (sub === "pickup") screen = <GuardianPickupHub onBack={back} initialChild={child?.student_id} />;
  else if (sub === "visits") screen = <Visits kids={kids} onBack={back} />;
  else if (sub === "requests") screen = <FamilyRequests kids={kids} onBack={back} />;
  else if (sub === "events") screen = <Events onBack={back} />;
  else if (sub === "circulars") screen = <SSubPage card title={tt("gScr.23")} subtitle={tt("gScr.43")} onBack={back}><Circulars /></SSubPage>;
  else if (sub === "evaluation") screen = scoped(<GuardianGrades onBack={back} childName={child?.student ?? undefined} kids={kids} kid={selected} onKid={setSelected} />);
  else if (sub === "remedial") screen = <EduRecords kind="student_plan" eyebrow={tt("gScr.44")} readOnly onBack={back} />;

  const go = (k: keyof typeof SUB) => setSub(k);
  const tile = (k: keyof typeof SUB, badge?: number, hint?: string) => {
    const item=SUB[k]; const off=!!item.child&&!child;
    const tone=k==="homework"?"amber":k==="pickup"?"danger":k==="requests"||k==="evaluation"?"violet":k==="finance"?"blue":k==="events"||k==="circulars"?"amber":"mint";
    return <View key={k} style={styles.tileWrap}><SCard onPress={off?undefined:()=>go(k)} label={item.label} style={[styles.tile,{borderRadius:28,gap:6},off&&styles.disabled]}><SWell icon={item.icon} tone={tone} size={56}/><AppText weight="extrabold" color={G.ink} style={{fontSize:17,lineHeight:24}}>{item.label}</AppText><AppText variant="caption" color={G.text2}>{hint ?? item.hint}</AppText></SCard>{badge?<View style={styles.tileBadge}><AppText weight="extrabold" color={dk(th, "#FFFFFF", "fg")} style={{fontSize:13,lineHeight:18}}>{badge}</AppText></View>:null}</View>;
  };
  const titles={home:t("tabs.children"),kids:t("tabs.timetable"),comm:t("tabs.comm"),more:t("tabs.services"),account:t("tabs.account")};
  const showComm=(value:GuardianCommTab)=>{setCommTab(value);setTab("comm");};

  return <FontSetContext.Provider value={READEX}><View style={styles.flex}>
    {!screen&&tab!=="comm"?<STopBar hideAvatar={tab==="more"||tab==="account"||tab==="kids"} title={tab==="home"?name:titles[tab]} subtitle={tab==="home"?tt("gScr.45", { v0: active?.schoolName??previewSchool??"" }):tab==="kids"?tt("gScr.46", { weekLabel }):tab==="more"?tt("gScr.47"):tab==="account"?tt("gScr.48"):undefined} onBell={()=>showComm("feed")} onAccount={()=>setTab("account")} accountActive={tab==="account"}/>:null}
    <View style={styles.flex}>{screen??(tab==="kids"&&child?<GuardianSchedule kids={kids} child={child} onSelect={setSelected}/>:<SScreen refresh={<RefreshControl refreshing={loading} onRefresh={()=>setRevision(v=>v+1)} tintColor={G.primary}/> }>
      {failed?<><Notice tone="warning">{tt("gScr.49")}</Notice><Button title={tt("gScr.50")} variant="secondary" onPress={()=>setRevision(v=>v+1)}/></>:null}
      {!loading&&!failed&&!kids.length&&tab!=="account"&&tab!=="comm"?<Notice tone="info">{pending.length?tt("gScr.51"):tt("gScr.52")}</Notice>:null}
      {tab==="home"?<>
        <View style={[styles.hero,styles.heroLight,{padding:16,gap:10}]}><View pointerEvents="none" style={styles.circA}/><View pointerEvents="none" style={styles.circB}/>
          <View style={{flexDirection:"row",justifyContent:"flex-start"}}><SBadge label={`${wkday} ${schoolDate(riyadhToday())}`} icon={CalendarDays} tone="primary"/></View>
          <View style={styles.row}><View style={styles.flex}><AppText weight="extrabold" color={G.ink} style={{ fontSize: 28, lineHeight: 36 }}>{tt("gScr.53", { v0: name.split(/\s+/)[0] })}</AppText><AppText variant="caption" color={G.text2}>{tt("gScr.54")}</AppText></View><View style={{width:64,height:64,borderRadius:24,backgroundColor:G.primary,alignItems:"center",justifyContent:"center"}}><GraduationCap size={30} color={G.onPrimary}/></View></View>
          <View style={{height:1,backgroundColor:dk(th, "#CFE6DC", "bg")}}/>
          <View style={[styles.row,{justifyContent:"space-between"}]}><View style={styles.row}><Users size={18} color={G.primary}/><AppText variant="label" weight="bold" color={G.primary}>{tt("gScr.55")}</AppText></View><AppText variant="caption" weight="bold" color={G.primary}>{tt("gScr.56", { presentToday, length: kids.length })}</AppText></View>
          <View style={styles.progressTrack}><View style={[styles.progressFill,{width:`${kids.length?Math.round(100*presentToday/kids.length):0}%`}]}/></View>
        </View>
        <SSection title={tt("gScr.57")} end={<Pressable onPress={()=>setTab("more")} hitSlop={8}><AppText variant="caption" weight="semibold" color={G.primary}>{tt("gScr.58")}</AppText></Pressable>}/>
        <View style={styles.grid}>{QUICK.map((k)=>{const item=SUB[k];const off=!!item.child&&!child;return <TTile key={k} compact icon={item.icon} tone={k==="homework"?"amber":k==="pickup"?"danger":k==="visits"?"mint":k==="requests"?"violet":k==="evaluation"?"blue":"mint"} title={QUICK_TXT[k]?.[0]??item.label} hint={QUICK_TXT[k]?.[1]??item.hint} onPress={off?()=>undefined:()=>go(k)} style={{minHeight:146,paddingVertical:14}}/>;})}</View>
        {kids.length?<><SSection title={tt("gScr.59")}/>{kids.map((k,i)=>(
          <KidCard key={k.student_id} kid={k} tint={i%2===1} schoolId={schoolId} onOpen={()=>{setSelected(k.student_id);setTab("kids");}}/>))}</>:null}
        {notifs.data?.length?<><SSection title={tt("gScr.60")} end={<Pressable onPress={()=>showComm("feed")} hitSlop={8}><AppText variant="caption" weight="semibold" color={G.primary}>{tt("gScr.61")}</AppText></Pressable>}/>
        <SCard style={{gap:0,borderRadius:28,paddingVertical:4}}>{notifs.data.slice(0,2).map((n,i,arr)=>(
          <View key={n.id} style={[styles.row,{paddingVertical:10,gap:12},i<arr.length-1&&{borderBottomWidth:1,borderBottomColor:dk(th, "#EEF4F1", "line")}]}>
            <SWell icon={/حضور|غياب/.test(n.title)?CalendarCheck:Bell} tone={/حضور|غياب/.test(n.title)?"mint":"amber"} size={40}/>
            <View style={styles.flex}><AppText weight="extrabold" color={G.ink} style={{fontSize:14,lineHeight:20}}>{n.title}</AppText>{n.body?<AppText variant="caption" color={G.text2} numberOfLines={1}>{n.body}</AppText>:null}</View>
            <AppText variant="caption" color={G.text2}>{notifDay(n.created_at)}</AppText>
          </View>))}</SCard></>:null}
      </>:null}
      {tab==="kids"&&!child?<><SHeader title={tt("gScr.59")}/>{pending.map(k=><SCard key={k.student_id}><GRow first icon={Users} title={k.student??tt("gScr.62")} subtitle={tt("gScr.63")}/></SCard>)}</>:null}
      {tab==="comm"?<GuardianComm tab={commTab} onTab={setCommTab} onOpen={c=>{setConv(c);setSub("thread");}} onNew={()=>setSub("newchat")}/>:null}
      {tab==="more"?<>        <SCard style={[styles.row,{borderRadius:28,gap:14}]}><View style={{width:64,height:64,borderRadius:22,backgroundColor:G.primary,alignItems:"center",justifyContent:"center"}}><Users size={28} color={G.onPrimary}/></View><View style={styles.flex}><AppText weight="extrabold" color={G.ink} style={{fontSize:17,lineHeight:24}}>{tt("gScr.65", { v0: active?.schoolName||tt("gScr.64") })}</AppText><AppText variant="caption" color={G.text2}>{here.map(k=>{const gs=[k.grade,k.section].filter(Boolean).join("/");return `${(k.student??"").split(" ")[0]}${gs?` (${gs})`:""}`;}).join(" · ")}</AppText></View></SCard>
        <SSection title={tt("gScr.58")}/><View style={styles.grid}>{(["attendance","evaluation","homework","requests","visits","pickup","finance","circulars"] as (keyof typeof SUB)[]).map((k)=>k==="circulars"?tile(k,circBadge||undefined):k==="homework"?tile(k,openHw||undefined):k==="finance"?tile(k,finBadge||undefined,overview.data?.finance?.note??undefined):tile(k))}</View>
        <SSection title={tt("gScr.66")}/><View style={styles.grid}>{(["schedule","classrooms","events","remedial"] as (keyof typeof SUB)[]).map((k)=>tile(k))}</View>
      </>:null}
      {tab==="account"?<GuardianAccount name={name} schoolName={active?.schoolName??""} schoolId={active?.schoolId} kids={here} profile={profile} kidsLoading={loading}/>:null}
    </SScreen>)}</View><BottomBar items={TABS} value={tab} onChange={setTab} palette={th.isDark ? undefined : BAR}/>
  </View></FontSetContext.Provider>;
}

const notifDay = (v: string) => { const d = new Date(v).toLocaleDateString("en-CA", { timeZone: "Asia/Riyadh" }); const t = riyadhToday(); if (d === t) return tt("gScr.67"); const y = new Date(Date.now() - 86400000).toLocaleDateString("en-CA", { timeZone: "Asia/Riyadh" }); return d === y ? tt("gScr.68") : d; };

/** بطاقة ابن في الرئيسية: شارة حضور اليوم، واجبات معلقة، المعدل ونسبة الحضور، والحصة الحالية. */
/** بطاقة ابن في الرئيسية: شارة حضور اليوم، واجبات معلقة، المعدل ونسبة الحضور، والحصة الحالية. */
const KidCard: React.FC<{ kid: FamilyChild; tint?: boolean; schoolId: string | null | undefined; onOpen: () => void }> = ({ kid, tint, schoolId, onOpen }) => { const th = useTheme(); const G = th.s; const styles = React.useMemo(() => mk_styles(th), [th]); 
  const monthStart = `${riyadhToday().slice(0, 8)}01`;
  const att = useLoad(() => fetchAttendance(kid.student_id, monthStart, riyadhToday()).catch(() => null), [kid.student_id]);
  const hw = useLoad(() => fetchHomework(kid.student_id).catch(() => []), [kid.student_id]);
  const res = useLoad(() => fetchResults(schoolId ?? "", kid.student_id).catch(() => []), [schoolId, kid.student_id]);
  const ov = useLoad(() => fetchOverview(kid.student_id).catch(() => null), [kid.student_id]);
  const rows = att.data?.rows ?? [];
  const todayRow = rows.find((r) => r.date === (att.data?.today ?? riyadhToday()));
  const present = !!todayRow && (todayRow.status === "present" || todayRow.status === "late");
  const pct = rows.length ? Math.round((100 * rows.filter((r) => r.status === "present" || r.status === "late").length) / rows.length) : null;
  const pending = (hw.data ?? []).filter((h) => !h.removed && h.sub_status === "none").length;
  const graded = (res.data ?? []).filter((r) => r.total !== null && r.max_total);
  const gpa = graded.length ? Math.round(graded.reduce((a, r) => a + (100 * (r.total ?? 0)) / (r.max_total || 100), 0) / graded.length) : null;
  const now = new Date();
  const lesson = currentOrNext(lessonsOn(ov.data?.timetable ?? [], riyadhWeekday(now)), riyadhMinutes(now));
  return (
    <SCard onPress={onOpen} label={kid.student ?? ""} style={{gap:12,borderRadius:28}}>
      <View style={styles.row}>
        <View style={{width:56,height:56,borderRadius:28,backgroundColor:tint?dk(th, "#FDEBD3", "bg"):dk(th, "#E0F1EB", "bg"),alignItems:"center",justifyContent:"center"}}><AppText weight="extrabold" color={tint?dk(th, "#C46A0A", "fg"):G.primary} style={{fontSize:22,lineHeight:30}}>{(kid.student??tt("gScr.69")).trim().charAt(0)}</AppText></View>
        <View style={styles.flex}><AppText weight="extrabold" color={G.ink} style={{fontSize:17,lineHeight:24}}>{kid.student}</AppText><AppText variant="caption" color={G.text2}>{[kid.grade,kid.section].filter(Boolean).join(" · ")}</AppText></View>
        {present?<View style={styles.presentBadge}><AppText weight="bold" color={dk(th, "#17855E", "fg")} style={{fontSize:11,lineHeight:16}}>{tt("gScr.70")}</AppText></View>:null}
      </View>
      <View style={styles.row}>
        <View style={styles.stat}><AppText weight="extrabold" color={dk(th, "#C46A0A", "fg")} style={{fontSize:18,lineHeight:26}}>{pending}</AppText><AppText variant="caption" color={G.text2}>{tt("gScr.71")}</AppText></View>
        <View style={styles.stat}><AppText weight="extrabold" color={dk(th, "#2F5BD3", "fg")} style={{fontSize:18,lineHeight:26}}>{gpa!==null?`${gpa}%`:"—"}</AppText><AppText variant="caption" color={G.text2}>{tt("gScr.72")}</AppText></View>
        <View style={styles.stat}><AppText weight="extrabold" color={dk(th, "#17855E", "fg")} style={{fontSize:18,lineHeight:26}}>{pct!==null?`${pct}%`:"—"}</AppText><AppText variant="caption" color={G.text2}>{tt("gScr.73")}</AppText></View>
      </View>
      <View style={[styles.row,{justifyContent:"space-between"}]}>
        <Pressable onPress={onOpen} hitSlop={8} style={[styles.row,{gap:4}]}><AppText variant="label" weight="bold" color={G.primary}>{tt("gScr.74")}</AppText><ChevronNext size={18} color={G.primary}/></Pressable>
        {lesson?<View style={[styles.row,{gap:6}]}><Clock3 size={15} color={G.text2}/><AppText variant="caption" color={G.text2}>{tt("gScr.77", { v0: lesson.live?tt("gScr.75"):tt("gScr.76"), subject: lesson.slot.subject })}</AppText></View>:null}
      </View>
    </SCard>
  );
};

const mk_styles = (th: Theme) => { const G = th.s;  return StyleSheet.create({
 flex:{flex:1,},row:{flexDirection:"row",alignItems:"center",gap:SPACING.md},
 hero:{backgroundColor:G.primary,borderRadius:GR.card,padding:SPACING.xl,gap:SPACING.lg,...GSHADOW.l2},
 avatar:{width:68,height:68,borderRadius:34,backgroundColor:G.mintStrong,alignItems:"center",justifyContent:"center"},initial:{fontSize:30,lineHeight:44},
 grid:{flexDirection:"row",flexWrap:"wrap",gap:SPACING.md},tileWrap:{flexBasis:"46%",flexGrow:1},tileBadge:{position:"absolute",top:12,end:12,minWidth:26,height:26,borderRadius:13,backgroundColor:G.primary,alignItems:"center",justifyContent:"center",paddingHorizontal:6},tile:{minHeight:156,gap:SPACING.sm},disabled:{opacity:0.5},progressTrack:{height:8,borderRadius:4,backgroundColor:dk(th, "#D8EAE2", "bg"),overflow:"hidden"},progressFill:{height:8,borderRadius:4,backgroundColor:G.primary},presentBadge:{backgroundColor:dk(th, "#DDF3E8", "bg"),borderRadius:999,paddingHorizontal:10,paddingVertical:4},stat:{flex:1,alignItems:"center",gap:2,backgroundColor:dk(th, "#F6FAF8", "bg"),borderRadius:16,paddingVertical:8},
 listGroup:{backgroundColor:G.surface,paddingHorizontal:SPACING.lg,borderRadius:GR.tile},group:{gap:SPACING.md},
 profileHero:{alignItems:"center"},circA:{position:"absolute",top:-50,start:-40,width:150,height:150,borderRadius:75,backgroundColor:dk(th, "#DDF0E8", "bg"),opacity:0.8},circB:{position:"absolute",bottom:-60,end:60,width:130,height:130,borderRadius:65,backgroundColor:dk(th, "#DDF0E8", "bg"),opacity:0.6},heroLight:{backgroundColor:dk(th, "#EAF6F1", "bg"),borderWidth:1,borderColor:dk(th, "#D6ECE3", "line"),borderRadius:28,overflow:"hidden",...GSHADOW.l1},ltr:{writingDirection:"ltr",textAlign:"right",flexShrink:1},empty:{paddingVertical:SPACING.lg},academicHeader:{padding:SPACING.lg,gap:SPACING.md,backgroundColor:G.canvas}
}); };

/** «حسابي» لولي الأمر كما في الموك أب 58: بطاقة الملف، البيانات الشخصية، الخصوصية والحساب، تسجيل الخروج. */
/** «حسابي» لولي الأمر كما في الموك أب 58: بطاقة الملف، البيانات الشخصية، الخصوصية والحساب، تسجيل الخروج. */
export const GuardianAccount: React.FC<{ name: string; schoolName: string; schoolId?: string | null; kids: FamilyChild[]; profile: MyProfile | null; kidsLoading?: boolean }> = ({ name, schoolName, schoolId, kids, profile, kidsLoading }) => { const th = useTheme(); const styles = React.useMemo(() => mk_styles(th), [th]); 
  const { signOut } = useAuth();
  const [confirm, setConfirm] = useState(false);
  const [busy, setBusy] = useState(false);
  const [exitError, setExitError] = useState(false);
  const convs = useLoad(() => (schoolId ? fetchConversations(schoolId) : Promise.resolve([])), [schoolId]);
  const unreadMsgs = (convs.data ?? []).reduce((n, c) => n + (c.unread ?? 0), 0);
  async function leave() { setBusy(true); setExitError(!(await signOut())); setBusy(false); }
  function askLeave() {
    if (Platform.OS === "web") { setConfirm(true); return; }
    Alert.alert(tt("gScr.78"), tt("gScr.79"), [{ text: tt("gScr.80"), style: "cancel" }, { text: tt("gScr.78"), style: "destructive", onPress: () => void leave() }]);
  }
  return <>
    <ProfileHero name={name} subtitle={tt("gScr.81", { schoolName })} badge={<SBadge label={tt("gScr.41")} icon={ShieldCheck}/>} stats={[{label:tt("gScr.82"),value:`${kids.length} ${kids.length===1?tt("gScr.83"):tt("gScr.84")}`},{label:tt("gScr.85"),value:`${unreadMsgs} ${unreadMsgs===1?tt("gScr.86"):tt("gScr.87")}`}]}/>
    <SSection title={tt("gScr.88")}/><View style={styles.listGroup}>
      <GRow first icon={Phone} title={tt("gScr.89")} subtitle={maskPhone(profile?.phone)||(kidsLoading&&!profile?tt("gScr.90"):tt("gScr.91"))}/>
      <GRow icon={Mail} tone="blue" title={tt("gScr.92")} subtitle={profile?.email||(kidsLoading&&!profile?tt("gScr.90"):tt("gScr.91"))}/>
      <GRow icon={Users} tone="violet" title={tt("gScr.82")} subtitle={kids.map(k=>[k.student,[k.grade,k.section].filter(Boolean).join("/")].filter(Boolean).join(" (")+((k.grade||k.section)?")":"")).filter(Boolean).join(" · ")||(kidsLoading?tt("gScr.90"):tt("gScr.93"))}/>
      <GRow icon={School} title={tt("gScr.64")} subtitle={schoolName||tt("gScr.94")}/>
    </View>
    <PrivacyRows schoolId={schoolId}/>
    {exitError?<Notice tone="error">{tt("gScr.95")}</Notice>:null}
    {confirm?<View style={styles.group}><AppText>{tt("gScr.96")}</AppText><Button title={tt("gScr.80")} variant="secondary" onPress={()=>setConfirm(false)}/><Button title={tt("gScr.97")} variant="destructive" loading={busy} onPress={()=>void leave()}/></View>:<LogoutButton busy={busy} onPress={askLeave}/>}
    <VersionLine/>
  </>;
};
