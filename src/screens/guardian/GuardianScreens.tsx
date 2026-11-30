import React, { useEffect, useMemo, useState } from "react";
import { Alert, BackHandler, Pressable, Platform, RefreshControl, StyleSheet, View } from "react-native";
import {
  Award, Bell, HeartHandshake, BookOpen, CalendarCheck, CalendarDays, ClipboardList, DoorOpen, IdCard, LayoutGrid, LifeBuoy, LogOut, MessageCircle, MessagesSquare,
  Car, Megaphone, PartyPopper, GraduationCap, Mail, Phone, Repeat, School, ShieldCheck, Users, Wallet, ChevronLeft, Clock3, UserRound, type LucideIcon,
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


export type GuardianTab = "account" | "comm" | "home" | "kids" | "more";
const TABS: BottomItem<GuardianTab>[] = [
  {key:"home",label: "الرئيسية", labelKey: "tabs.home",icon:Users},
  {key:"kids",label:"الجدول",labelKey:"tabs.timetable",icon:CalendarCheck},
  {key:"comm",label: "التواصل", labelKey: "tabs.comm",icon:MessageCircle},
  {key:"more",label: "الخدمات", labelKey: "tabs.services",icon:LayoutGrid},
  {key:"account",label: "حسابي", labelKey: "tabs.account",icon:UserRound},
];
const BAR={active:G.primary,inactive:"#7C908A",surface:"#FFFFFF",gradient:["#176B5D","#0F5145"] as [string,string]};
export const GUARDIAN_TABS = TABS;
export const GUARDIAN_BAR = BAR;

/** أقسام داخل التطبيق؛ «ابن» = تخص الابن المختار. */
type Sub = "evaluation" | "remedial" | "gifted" | "attendance" | "schedule" | "homework" | "classrooms" | "finance" | "pickup" | "visits" | "requests" | "events" | "circulars" | "guidance" | "thread" | "newchat";
const SUB: Record<Exclude<Sub, "thread" | "newchat">, { label: string; hint: string; icon: LucideIcon; child?: boolean }> = {
  attendance: { label: "الحضور والغياب", hint: "سجل أيام الحضور", icon: CalendarCheck, child: true },
  schedule: { label: "الجدول", hint: "حصص اليوم والأسبوع", icon: CalendarDays, child: true },
  homework: { label: "الواجبات", hint: "المهام والتسليم", icon: ClipboardList, child: true },
  classrooms: { label: "الفصول الرقمية", hint: "الدروس والمنشورات", icon: School },
  finance: { label: "الرسوم والمدفوعات", hint: "الرصيد والمدفوعات", icon: Wallet, child: true },
  pickup: { label: "الاستلام والاستئذان", hint: "استلام وانصراف مبكر", icon: Car },
  visits: { label: "الزيارات", hint: "احجز موعداً مع المعلم", icon: Users },
  requests: { label: "الطلبات الأسرية", hint: "إجازة واستئذان", icon: ClipboardList },
  events: { label: "الأنشطة والفعاليات", hint: "الرحلات والموافقات", icon: PartyPopper },
  circulars: { label: "التعاميم", hint: "إعلانات المدرسة", icon: Megaphone },
  evaluation: { label: "الدرجات والتقييم", hint: "نتائج الأبناء", icon: Award, child: true },
  remedial: { label: "الخطط العلاجية", hint: "خطط دعم أبنائك", icon: BookOpen },
  guidance: { label: "رسائل المتابعة", hint: "ملخصات يشاركها المرشد", icon: HeartHandshake, child: true },
  gifted: { label: "رعاية الموهبة", hint: "خطط وبرامج وموافقات", icon: Award, child: true },
};
const QUICK: (keyof typeof SUB)[] = ["attendance", "evaluation", "homework", "pickup", "visits", "requests"];
const QUICK_TXT: Partial<Record<keyof typeof SUB, [string, string]>> = { attendance: ["الحضور والغياب", "سجل الأيام"], evaluation: ["الدرجات", "التقييم والنتائج"], homework: ["الواجبات", "المهام والتسليم"], requests: ["الطلبات", "إجازة واستئذان"], visits: ["الزيارات", "احجز مع المعلم"], pickup: ["الاستلام والاستئذان", "استلام وانصراف"] };
const MORE: { title: string; keys: (keyof typeof SUB)[] }[] = [
  { title: "اليوم الدراسي", keys: ["attendance", "schedule", "homework", "classrooms", "pickup"] },
  { title: "المتابعة والطلبات", keys: ["visits", "requests", "finance", "events", "evaluation", "remedial", "guidance", "gifted"] },
];

/** ولي الأمر: أبناؤه الموثّقون في المدرسة النشطة كما تعيدهم المنصة؛ لا أسماء أو أرقام مصطنعة. */
export function GuardianShell({ onSwitch, initialTab, previewName, previewSchool }: { onSwitch: () => void; initialTab?: GuardianTab; previewName?: string; previewSchool?: string }) {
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
  const name = profile?.full_name || fullName || previewName || "ولي الأمر";
  const wkday = new Date(`${riyadhToday()}T12:00:00+03:00`).toLocaleDateString("ar-SA-u-ca-gregory-nu-latn", { weekday: "long", timeZone: "Asia/Riyadh" });
  const weekLabel = new Date(`${riyadhToday()}T12:00:00+03:00`).toLocaleDateString("ar-SA-u-ca-gregory-nu-latn", { day: "numeric", month: "long", timeZone: "Asia/Riyadh" });
  const back = () => { setSub(null); setConv(null); };

  // الشاشات الفرعية داخل التطبيق
  const scoped = (el: React.ReactNode) => (child ? <StudentScope studentId={child.student_id} schoolId={child.school_id}>{el}</StudentScope> : null);
  let screen: React.ReactNode = null;
  if (sub === "thread" && conv) screen = <Thread conv={conv} onBack={back} />;
  else if (sub === "newchat") screen = <NewChat role="guardian" onBack={back} onCreated={(id) => { setConv({ id, title: "محادثة جديدة", kind: "family" }); setSub("thread"); }} />;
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
  else if (sub === "circulars") screen = <SSubPage card title="التعاميم" subtitle="إعلانات إدارة المدرسة" onBack={back}><Circulars /></SSubPage>;
  else if (sub === "evaluation") screen = scoped(<GuardianGrades onBack={back} childName={child?.student ?? undefined} kids={kids} kid={selected} onKid={setSelected} />);
  else if (sub === "remedial") screen = <EduRecords kind="student_plan" eyebrow="الخطط المشاركة معك" readOnly onBack={back} />;

  const go = (k: keyof typeof SUB) => setSub(k);
  const tile = (k: keyof typeof SUB, badge?: number, hint?: string) => {
    const item=SUB[k]; const off=!!item.child&&!child;
    const tone=k==="homework"?"amber":k==="pickup"?"danger":k==="requests"||k==="evaluation"?"violet":k==="finance"?"blue":k==="events"||k==="circulars"?"amber":"mint";
    return <View key={k} style={styles.tileWrap}><SCard onPress={off?undefined:()=>go(k)} label={item.label} style={[styles.tile,{borderRadius:28,gap:6},off&&styles.disabled]}><SWell icon={item.icon} tone={tone} size={56}/><AppText weight="extrabold" color={G.ink} style={{fontSize:17,lineHeight:24}}>{item.label}</AppText><AppText variant="caption" color={G.text2}>{hint ?? item.hint}</AppText></SCard>{badge?<View style={styles.tileBadge}><AppText weight="extrabold" color="#FFFFFF" style={{fontSize:13,lineHeight:18}}>{badge}</AppText></View>:null}</View>;
  };
  const titles={home:t("tabs.children"),kids:t("tabs.timetable"),comm:t("tabs.comm"),more:t("tabs.services"),account:t("tabs.account")};
  const showComm=(value:GuardianCommTab)=>{setCommTab(value);setTab("comm");};

  return <FontSetContext.Provider value={READEX}><View style={styles.flex}>
    {!screen&&tab!=="comm"?<STopBar hideAvatar={tab==="more"||tab==="account"||tab==="kids"} title={tab==="home"?name:titles[tab]} subtitle={tab==="home"?`ولي أمر · ${active?.schoolName??previewSchool??""}`:tab==="kids"?`الأسبوع الدراسي · ${weekLabel}`:tab==="more"?"كل ما يخص أبناءك في مكان واحد":tab==="account"?"إدارة بياناتك وخصوصيتك":undefined} onBell={()=>showComm("feed")} onAccount={()=>setTab("account")} accountActive={tab==="account"}/>:null}
    <View style={styles.flex}>{screen??(tab==="kids"&&child?<GuardianSchedule kids={kids} child={child} onSelect={setSelected}/>:<SScreen refresh={<RefreshControl refreshing={loading} onRefresh={()=>setRevision(v=>v+1)} tintColor={G.primary}/> }>
      {failed?<><Notice tone="warning">تعذر تحميل بياناتك الآن.</Notice><Button title="إعادة المحاولة" variant="secondary" onPress={()=>setRevision(v=>v+1)}/></>:null}
      {!loading&&!failed&&!kids.length&&tab!=="account"&&tab!=="comm"?<Notice tone="info">{pending.length?"ستظهر بيانات أبنائك بعد توثيق المدرسة للعلاقة.":"لا يوجد أبناء مرتبطون بحسابك في هذه المدرسة. تواصل مع المدرسة لربطهم."}</Notice>:null}
      {tab==="home"?<>
        <View style={[styles.hero,styles.heroLight,{padding:16,gap:10}]}><View pointerEvents="none" style={styles.circA}/><View pointerEvents="none" style={styles.circB}/>
          <View style={{flexDirection:"row",justifyContent:"flex-start"}}><SBadge label={`${wkday} ${schoolDate(riyadhToday())}`} icon={CalendarDays} tone="primary"/></View>
          <View style={styles.row}><View style={styles.flex}><AppText weight="extrabold" color={G.ink} style={{ fontSize: 28, lineHeight: 36 }}>{`أهلاً بك، ${name.split(/\s+/)[0]}`}</AppText><AppText variant="caption" color={G.text2}>نتمنى لأبنائك يوماً دراسياً موفقاً</AppText></View><View style={{width:64,height:64,borderRadius:24,backgroundColor:G.primary,alignItems:"center",justifyContent:"center"}}><GraduationCap size={30} color={G.onPrimary}/></View></View>
          <View style={{height:1,backgroundColor:"#CFE6DC"}}/>
          <View style={[styles.row,{justifyContent:"space-between"}]}><View style={styles.row}><Users size={18} color={G.primary}/><AppText variant="label" weight="bold" color={G.primary}>أبنائي المسجّلون</AppText></View><AppText variant="caption" weight="bold" color={G.primary}>{`${presentToday} من ${kids.length} حاضرون`}</AppText></View>
          <View style={styles.progressTrack}><View style={[styles.progressFill,{width:`${kids.length?Math.round(100*presentToday/kids.length):0}%`}]}/></View>
        </View>
        <SSection title="وصول سريع" end={<Pressable onPress={()=>setTab("more")} hitSlop={8}><AppText variant="caption" weight="semibold" color={G.primary}>جميع الخدمات</AppText></Pressable>}/>
        <View style={styles.grid}>{QUICK.map((k)=>{const item=SUB[k];const off=!!item.child&&!child;return <TTile key={k} compact icon={item.icon} tone={k==="homework"?"amber":k==="pickup"?"danger":k==="visits"?"mint":k==="requests"?"violet":k==="evaluation"?"blue":"mint"} title={QUICK_TXT[k]?.[0]??item.label} hint={QUICK_TXT[k]?.[1]??item.hint} onPress={off?()=>undefined:()=>go(k)} style={{minHeight:146,paddingVertical:14}}/>;})}</View>
        {kids.length?<><SSection title="أبنائي"/>{kids.map((k,i)=>(
          <KidCard key={k.student_id} kid={k} tint={i%2===1} schoolId={schoolId} onOpen={()=>{setSelected(k.student_id);setTab("kids");}}/>))}</>:null}
        {notifs.data?.length?<><SSection title="آخر التنبيهات" end={<Pressable onPress={()=>showComm("feed")} hitSlop={8}><AppText variant="caption" weight="semibold" color={G.primary}>عرض الكل</AppText></Pressable>}/>
        <SCard style={{gap:0,borderRadius:28,paddingVertical:4}}>{notifs.data.slice(0,2).map((n,i,arr)=>(
          <View key={n.id} style={[styles.row,{paddingVertical:10,gap:12},i<arr.length-1&&{borderBottomWidth:1,borderBottomColor:"#EEF4F1"}]}>
            <SWell icon={/حضور|غياب/.test(n.title)?CalendarCheck:Bell} tone={/حضور|غياب/.test(n.title)?"mint":"amber"} size={40}/>
            <View style={styles.flex}><AppText weight="extrabold" color={G.ink} style={{fontSize:14,lineHeight:20}}>{n.title}</AppText>{n.body?<AppText variant="caption" color={G.text2} numberOfLines={1}>{n.body}</AppText>:null}</View>
            <AppText variant="caption" color={G.text2}>{notifDay(n.created_at)}</AppText>
          </View>))}</SCard></>:null}
      </>:null}
      {tab==="kids"&&!child?<><SHeader title="أبنائي"/>{pending.map(k=><SCard key={k.student_id}><GRow first icon={Users} title={k.student??"بانتظار توثيق العلاقة"} subtitle="ستظهر البيانات بعد توثيق المدرسة للعلاقة"/></SCard>)}</>:null}
      {tab==="comm"?<GuardianComm tab={commTab} onTab={setCommTab} onOpen={c=>{setConv(c);setSub("thread");}} onNew={()=>setSub("newchat")}/>:null}
      {tab==="more"?<>        <SCard style={[styles.row,{borderRadius:28,gap:14}]}><View style={{width:64,height:64,borderRadius:22,backgroundColor:G.primary,alignItems:"center",justifyContent:"center"}}><Users size={28} color={G.onPrimary}/></View><View style={styles.flex}><AppText weight="extrabold" color={G.ink} style={{fontSize:17,lineHeight:24}}>{`أبناؤك في ${active?.schoolName||"المدرسة"}`}</AppText><AppText variant="caption" color={G.text2}>{here.map(k=>{const gs=[k.grade,k.section].filter(Boolean).join("/");return `${(k.student??"").split(" ")[0]}${gs?` (${gs})`:""}`;}).join(" · ")}</AppText></View></SCard>
        <SSection title="جميع الخدمات"/><View style={styles.grid}>{(["attendance","evaluation","homework","requests","visits","pickup","finance","circulars"] as (keyof typeof SUB)[]).map((k)=>k==="circulars"?tile(k,circBadge||undefined):k==="homework"?tile(k,openHw||undefined):k==="finance"?tile(k,finBadge||undefined,overview.data?.finance?.note??undefined):tile(k))}</View>
        <SSection title="خدمات أخرى"/><View style={styles.grid}>{(["schedule","classrooms","events","remedial"] as (keyof typeof SUB)[]).map((k)=>tile(k))}</View>
      </>:null}
      {tab==="account"?<GuardianAccount name={name} schoolName={active?.schoolName??""} schoolId={active?.schoolId} kids={here} profile={profile} kidsLoading={loading}/>:null}
    </SScreen>)}</View><BottomBar items={TABS} value={tab} onChange={setTab} palette={BAR}/>
  </View></FontSetContext.Provider>;
}

const notifDay = (v: string) => { const d = new Date(v).toLocaleDateString("en-CA", { timeZone: "Asia/Riyadh" }); const t = riyadhToday(); if (d === t) return "اليوم"; const y = new Date(Date.now() - 86400000).toLocaleDateString("en-CA", { timeZone: "Asia/Riyadh" }); return d === y ? "أمس" : d; };

/** بطاقة ابن في الرئيسية: شارة حضور اليوم، واجبات معلقة، المعدل ونسبة الحضور، والحصة الحالية. */
const KidCard: React.FC<{ kid: FamilyChild; tint?: boolean; schoolId: string | null | undefined; onOpen: () => void }> = ({ kid, tint, schoolId, onOpen }) => {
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
        <View style={{width:56,height:56,borderRadius:28,backgroundColor:tint?"#FDEBD3":"#E0F1EB",alignItems:"center",justifyContent:"center"}}><AppText weight="extrabold" color={tint?"#C46A0A":G.primary} style={{fontSize:22,lineHeight:30}}>{(kid.student??"؟").trim().charAt(0)}</AppText></View>
        <View style={styles.flex}><AppText weight="extrabold" color={G.ink} style={{fontSize:17,lineHeight:24}}>{kid.student}</AppText><AppText variant="caption" color={G.text2}>{[kid.grade,kid.section].filter(Boolean).join(" · ")}</AppText></View>
        {present?<View style={styles.presentBadge}><AppText weight="bold" color="#17855E" style={{fontSize:11,lineHeight:16}}>حاضر اليوم ✓</AppText></View>:null}
      </View>
      <View style={styles.row}>
        <View style={styles.stat}><AppText weight="extrabold" color="#C46A0A" style={{fontSize:18,lineHeight:26}}>{pending}</AppText><AppText variant="caption" color={G.text2}>واجبات معلقة</AppText></View>
        <View style={styles.stat}><AppText weight="extrabold" color="#2F5BD3" style={{fontSize:18,lineHeight:26}}>{gpa!==null?`${gpa}%`:"—"}</AppText><AppText variant="caption" color={G.text2}>المعدل العام</AppText></View>
        <View style={styles.stat}><AppText weight="extrabold" color="#17855E" style={{fontSize:18,lineHeight:26}}>{pct!==null?`${pct}%`:"—"}</AppText><AppText variant="caption" color={G.text2}>نسبة الحضور</AppText></View>
      </View>
      <View style={[styles.row,{justifyContent:"space-between"}]}>
        <Pressable onPress={onOpen} hitSlop={8} style={[styles.row,{gap:4}]}><AppText variant="label" weight="bold" color={G.primary}>عرض التفاصيل</AppText><ChevronLeft size={18} color={G.primary}/></Pressable>
        {lesson?<View style={[styles.row,{gap:6}]}><Clock3 size={15} color={G.text2}/><AppText variant="caption" color={G.text2}>{`الحصة ${lesson.live?"الحالية":"القادمة"}: ${lesson.slot.subject}`}</AppText></View>:null}
      </View>
    </SCard>
  );
};

const styles=StyleSheet.create({
 flex:{flex:1,},row:{flexDirection:"row",alignItems:"center",gap:SPACING.md},
 hero:{backgroundColor:G.primary,borderRadius:GR.card,padding:SPACING.xl,gap:SPACING.lg,...GSHADOW.l2},
 avatar:{width:68,height:68,borderRadius:34,backgroundColor:G.mintStrong,alignItems:"center",justifyContent:"center"},initial:{fontSize:30,lineHeight:44},
 grid:{flexDirection:"row",flexWrap:"wrap",gap:SPACING.md},tileWrap:{flexBasis:"46%",flexGrow:1},tileBadge:{position:"absolute",top:12,end:12,minWidth:26,height:26,borderRadius:13,backgroundColor:G.primary,alignItems:"center",justifyContent:"center",paddingHorizontal:6},tile:{minHeight:156,gap:SPACING.sm},disabled:{opacity:0.5},progressTrack:{height:8,borderRadius:4,backgroundColor:"#D8EAE2",overflow:"hidden"},progressFill:{height:8,borderRadius:4,backgroundColor:G.primary},presentBadge:{backgroundColor:"#DDF3E8",borderRadius:999,paddingHorizontal:10,paddingVertical:4},stat:{flex:1,alignItems:"center",gap:2,backgroundColor:"#F6FAF8",borderRadius:16,paddingVertical:8},
 listGroup:{backgroundColor:G.surface,paddingHorizontal:SPACING.lg,borderRadius:GR.tile},group:{gap:SPACING.md},
 profileHero:{alignItems:"center"},circA:{position:"absolute",top:-50,start:-40,width:150,height:150,borderRadius:75,backgroundColor:"#DDF0E8",opacity:0.8},circB:{position:"absolute",bottom:-60,end:60,width:130,height:130,borderRadius:65,backgroundColor:"#DDF0E8",opacity:0.6},heroLight:{backgroundColor:"#EAF6F1",borderWidth:1,borderColor:"#D6ECE3",borderRadius:28,overflow:"hidden",...GSHADOW.l1},ltr:{writingDirection:"ltr",textAlign:"right",flexShrink:1},empty:{paddingVertical:SPACING.lg},academicHeader:{padding:SPACING.lg,gap:SPACING.md,backgroundColor:G.canvas}
});

/** «حسابي» لولي الأمر كما في الموك أب 58: بطاقة الملف، البيانات الشخصية، الخصوصية والحساب، تسجيل الخروج. */
export const GuardianAccount: React.FC<{ name: string; schoolName: string; schoolId?: string | null; kids: FamilyChild[]; profile: MyProfile | null; kidsLoading?: boolean }> = ({ name, schoolName, schoolId, kids, profile, kidsLoading }) => {
  const { signOut } = useAuth();
  const [confirm, setConfirm] = useState(false);
  const [busy, setBusy] = useState(false);
  const [exitError, setExitError] = useState(false);
  const convs = useLoad(() => (schoolId ? fetchConversations(schoolId) : Promise.resolve([])), [schoolId]);
  const unreadMsgs = (convs.data ?? []).reduce((n, c) => n + (c.unread ?? 0), 0);
  async function leave() { setBusy(true); setExitError(!(await signOut())); setBusy(false); }
  function askLeave() {
    if (Platform.OS === "web") { setConfirm(true); return; }
    Alert.alert("تسجيل الخروج", "هل تريد تسجيل الخروج من حسابك؟", [{ text: "إلغاء", style: "cancel" }, { text: "تسجيل الخروج", style: "destructive", onPress: () => void leave() }]);
  }
  return <>
    <ProfileHero name={name} subtitle={`ولي أمر · ${schoolName}`} badge={<SBadge label="ولي الأمر" icon={ShieldCheck}/>} stats={[{label:"الأبناء المرتبطون",value:`${kids.length} ${kids.length===1?"ابن":"أبناء"}`},{label:"الرسائل غير المقروءة",value:`${unreadMsgs} ${unreadMsgs===1?"رسالة":"رسائل"}`}]}/>
    <SSection title="البيانات الشخصية"/><View style={styles.listGroup}>
      <GRow first icon={Phone} title="رقم الجوال" subtitle={maskPhone(profile?.phone)||(kidsLoading&&!profile?"جارٍ التحميل…":"غير مسجل")}/>
      <GRow icon={Mail} tone="blue" title="البريد الإلكتروني" subtitle={profile?.email||(kidsLoading&&!profile?"جارٍ التحميل…":"غير مسجل")}/>
      <GRow icon={Users} tone="violet" title="الأبناء المرتبطون" subtitle={kids.map(k=>[k.student,[k.grade,k.section].filter(Boolean).join("/")].filter(Boolean).join(" (")+((k.grade||k.section)?")":"")).filter(Boolean).join(" · ")||(kidsLoading?"جارٍ التحميل…":"لا يوجد أبناء مرتبطون")}/>
      <GRow icon={School} title="المدرسة" subtitle={schoolName||"غير مسجلة"}/>
    </View>
    <PrivacyRows schoolId={schoolId}/>
    {exitError?<Notice tone="error">تعذر تسجيل الخروج. حاول مرة أخرى.</Notice>:null}
    {confirm?<View style={styles.group}><AppText>تأكيد تسجيل الخروج</AppText><Button title="إلغاء" variant="secondary" onPress={()=>setConfirm(false)}/><Button title="تأكيد الخروج" variant="destructive" loading={busy} onPress={()=>void leave()}/></View>:<LogoutButton busy={busy} onPress={askLeave}/>}
    <VersionLine/>
  </>;
};
