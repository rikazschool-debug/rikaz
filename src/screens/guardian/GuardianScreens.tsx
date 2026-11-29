import React, { useEffect, useMemo, useState } from "react";
import { Alert, BackHandler, Pressable, Platform, RefreshControl, StyleSheet, View } from "react-native";
import {
  Award, Bell, BookOpen, CalendarCheck, CalendarDays, ClipboardList, DoorOpen, IdCard, LayoutGrid, LifeBuoy, LogOut, MessagesSquare,
  PartyPopper, GraduationCap, Repeat, School, ShieldCheck, Users, Wallet, ChevronLeft, Clock3, UserRound, type LucideIcon,
} from "lucide-react-native";
import { BottomBar, type BottomItem } from "../../components/BottomBar";
import { AppText, Button, Notice } from "../../components/ui";
import { openSection } from "../../components/StudentKit";
import { fetchMyProfile, type MyProfile } from "../../api/profile";
import { canFollow, fetchFamilyChildren, type FamilyChild } from "../../api/student";
import type { Conversation } from "../../api/family";
import { useAuth } from "../../hooks/useAuth";
import { maskNationalId, maskPhone } from "../../lib/mask";
import { StudentScope } from "../student/useStudentData";
import { GuardianAttendance } from "./GuardianAttendance";
import { StudentSchedule } from "../student/StudentSchedule";
import { GuardianHomework } from "./GuardianHomework";
import { Classrooms } from "../shared/Classrooms";
import { NewChat, Thread } from "../shared/Conversations";
import { Events } from "../shared/Events";
import { GuardianPickup } from "../shared/Pickup";
import { GuardianEvaluation } from "./GuardianEvaluation";
import { EduRecords } from "../teacher/TeacherSections";
import { ChildFinance, FamilyRequests, Visits } from "./GuardianExtras";
import { SPACING } from "../../theme/tokens";
import { G, GR, GSHADOW } from "../../theme/guardian";
import { FontSetContext, READEX } from "../../theme/fontSet";
import { SBadge, SCard, SChips, SCircleButton, SHeader, SSearch, SScreen, SSection, STopBar, SWell } from "../../components/student/SKit";
import { GRow, LogoutButton, PrivacyRows, ProfileHero, VersionLine } from "../../components/guardian/GKit";
import { GuardianComm, type GuardianCommTab } from "./GuardianComm";
import { fetchOverview } from "../../api/student";
import { useLoad } from "../../hooks/useLoad";
import { currentOrNext, riyadhMinutes } from "../../lib/studentDay";
import { lessonsOn, riyadhWeekday, hm, riyadhToday, schoolDate } from "../../lib/studentData";
import { TTile } from "../../components/teacher/TKit";


export type GuardianTab = "account" | "comm" | "home" | "kids" | "more";
const TABS: BottomItem<GuardianTab>[] = [
  {key:"home",label:"أبنائي",icon:Users},
  {key:"kids",label:"الجدول",icon:CalendarCheck},
  {key:"comm",label:"التواصل",icon:MessagesSquare},
  {key:"more",label:"الخدمات",icon:LayoutGrid},
  {key:"account",label:"حسابي",icon:UserRound},
];
const BAR={active:G.primary,inactive:"#7C908A",surface:"#FFFFFF",gradient:["#176B5D","#0F5145"] as [string,string]};

/** أقسام داخل التطبيق؛ «ابن» = تخص الابن المختار. */
type Sub = "evaluation" | "remedial" | "attendance" | "schedule" | "homework" | "classrooms" | "finance" | "pickup" | "visits" | "requests" | "events" | "thread" | "newchat";
const SUB: Record<Exclude<Sub, "thread" | "newchat">, { label: string; hint: string; icon: LucideIcon; child?: boolean }> = {
  attendance: { label: "الحضور والغياب", hint: "سجل أيام الحضور", icon: CalendarCheck, child: true },
  schedule: { label: "الجدول", hint: "حصص اليوم والأسبوع", icon: CalendarDays, child: true },
  homework: { label: "الواجبات", hint: "المهام والتسليم", icon: ClipboardList, child: true },
  classrooms: { label: "الفصول الرقمية", hint: "الدروس والمنشورات", icon: School },
  finance: { label: "الرسوم والمدفوعات", hint: "الرصيد والمدفوعات", icon: Wallet, child: true },
  pickup: { label: "الاستلام", hint: "طلب وتتبع حالة", icon: DoorOpen },
  visits: { label: "الزيارات", hint: "احجز موعداً مع المعلم", icon: Users },
  requests: { label: "الطلبات الأسرية", hint: "إجازة واستئذان", icon: ClipboardList },
  events: { label: "الأنشطة والفعاليات", hint: "الرحلات والموافقات", icon: PartyPopper },
  evaluation: { label: "تقييم المعلمين", hint: "قيّم معلمي ابنك", icon: Award },
  remedial: { label: "الخطط العلاجية", hint: "خطط دعم أبنائك", icon: BookOpen },
};
const QUICK: (keyof typeof SUB)[] = ["attendance", "homework", "requests", "visits", "pickup", "schedule"];
const QUICK_TXT: Partial<Record<keyof typeof SUB, [string, string]>> = { attendance: ["الحضور", "سجل الأيام"], homework: ["الواجبات", "المهام والتسليم"], requests: ["الطلبات", "إجازة واستئذان"], visits: ["الزيارات", "احجز مع المعلم"], pickup: ["الاستلام", "طلب وتتبع"], schedule: ["الجدول", "حصص اليوم"] };
const MORE: { title: string; keys: (keyof typeof SUB)[] }[] = [
  { title: "اليوم الدراسي", keys: ["attendance", "schedule", "homework", "classrooms", "pickup"] },
  { title: "المتابعة والطلبات", keys: ["visits", "requests", "finance", "events", "evaluation", "remedial"] },
];

/** ولي الأمر: أبناؤه الموثّقون في المدرسة النشطة كما تعيدهم المنصة؛ لا أسماء أو أرقام مصطنعة. */
export function GuardianShell({ onSwitch }: { onSwitch: () => void }) {
  const { active, fullName, contexts, signOut } = useAuth();
  const [tab, setTabRaw] = useState<GuardianTab>("home");
  const [sub, setSub] = useState<Sub | null>(null);
  const [conv, setConv] = useState<Conversation | null>(null);
  const [profile, setProfile] = useState<MyProfile | null>(null);
  const [kidsAll, setKids] = useState<FamilyChild[]>([]);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [revision, setRevision] = useState(0);
  const [selected, setSelected] = useState("");
  const [commTab, setCommTab] = useState<GuardianCommTab>("chats");
  const [confirm, setConfirm] = useState(false);
  const [busy, setBusy] = useState(false);
  const [exitError, setExitError] = useState(false);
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
  const [clock,setClock]=useState(()=>Date.now());
  useEffect(()=>{const timer=setInterval(()=>setClock(Date.now()),60000);return()=>clearInterval(timer);},[]);
  const next=currentOrNext(lessonsOn(overview.data?.timetable??[],riyadhWeekday(new Date(clock))),riyadhMinutes(new Date(clock)));
  const [academic,setAcademic]=useState<"attendance"|"schedule"|"homework">("attendance");
  const [search,setSearch]=useState("");

  useEffect(() => {
    const h = BackHandler.addEventListener("hardwareBackPress", () => {
      if (confirm) { setConfirm(false); return true; }
      if (sub === "thread" || sub === "newchat") { setSub(null); setConv(null); return true; }
      if (sub) { setSub(null); return true; }
      if (tab !== "home") { setTabRaw("home"); return true; }
      return false;
    });
    return () => h.remove();
  }, [tab, sub, confirm]);

  const name = profile?.full_name || fullName || "ولي الأمر";
  const wkday = new Date(`${riyadhToday()}T12:00:00+03:00`).toLocaleDateString("ar-SA-u-ca-gregory-nu-latn", { weekday: "long", timeZone: "Asia/Riyadh" });
  const back = () => { setSub(null); setConv(null); };
  async function leave() { setBusy(true); setExitError(!(await signOut())); setBusy(false); }
  function askLeave() {
    if (Platform.OS === "web") { setConfirm(true); return; }
    Alert.alert("تسجيل الخروج", "هل تريد تسجيل الخروج من حسابك؟", [{ text: "إلغاء", style: "cancel" }, { text: "تسجيل الخروج", style: "destructive", onPress: () => void leave() }]);
  }

  // الشاشات الفرعية داخل التطبيق
  const scoped = (el: React.ReactNode) => (child ? <StudentScope studentId={child.student_id} schoolId={child.school_id}>{el}</StudentScope> : null);
  let screen: React.ReactNode = null;
  if (sub === "thread" && conv) screen = <Thread conv={conv} onBack={back} />;
  else if (sub === "newchat") screen = <NewChat role="guardian" onBack={back} onCreated={(id) => { setConv({ id, title: "محادثة جديدة", kind: "family" }); setSub("thread"); }} />;
  else if (sub === "attendance") screen = scoped(<GuardianAttendance onBack={back} />);
  else if (sub === "schedule") screen = scoped(<StudentSchedule onBack={back} />);
  else if (sub === "homework") screen = scoped(<GuardianHomework onBack={back} />);
  else if (sub === "finance" && child) screen = <ChildFinance studentId={child.student_id} name={child.student ?? ""} onBack={back} />;
  else if (sub === "classrooms") screen = <Classrooms onBack={back} canComment={false} />;
  else if (sub === "pickup") screen = <GuardianPickup onBack={back} initialChild={child?.student_id} />;
  else if (sub === "visits") screen = <Visits kids={kids} onBack={back} />;
  else if (sub === "requests") screen = <FamilyRequests kids={kids} onBack={back} />;
  else if (sub === "events") screen = <Events onBack={back} />;
  else if (sub === "evaluation") screen = <GuardianEvaluation onBack={back} />;
  else if (sub === "remedial") screen = <EduRecords kind="student_plan" eyebrow="الخطط المشاركة معك" onBack={back} />;

  const go = (k: keyof typeof SUB) => setSub(k);
  const tile = (k: keyof typeof SUB) => {
    const item=SUB[k]; const off=!!item.child&&!child;
    const tone=k==="homework"?"amber":k==="pickup"?"danger":k==="requests"?"violet":k==="finance"?"blue":k==="events"?"amber":"mint";
    return <View key={k} style={styles.tileWrap}><SCard onPress={off?undefined:()=>go(k)} label={item.label} style={[styles.tile,{borderRadius:28,gap:6},off&&styles.disabled]}><SWell icon={item.icon} tone={tone} size={56}/><AppText weight="extrabold" color={G.ink} style={{fontSize:17,lineHeight:24}}>{item.label}</AppText><AppText variant="caption" color={G.text2}>{item.hint}</AppText></SCard></View>;
  };
  const childPicker=kids.length>1?<SChips label="الأبناء" value={selected} onChange={setSelected} items={kids.map(k=>({key:k.student_id,label:k.student??""}))}/>:null;
  const titles={home:"أبنائي",kids:"الجدول والحضور",comm:"التواصل",more:"الخدمات",account:"حسابي"};
  const childHeader=child?<SCard style={styles.row}><SWell icon={Users} round/><View style={styles.flex}><AppText weight="bold" color={G.ink}>{child.student}</AppText><AppText variant="caption" color={G.text2}>{[child.grade,child.section].filter(Boolean).join(" · ")}</AppText></View></SCard>:null;
  const showComm=(value:GuardianCommTab)=>{setCommTab(value);setTab("comm");};

  return <FontSetContext.Provider value={READEX}><View style={styles.flex}>
    {!screen&&tab!=="comm"?<STopBar hideAvatar={tab==="more"||tab==="account"} title={tab==="home"?name:titles[tab]} subtitle={tab==="home"?`ولي أمر · ${active?.schoolName??""}`:tab==="more"?"كل ما يخص أبناءك في مكان واحد":tab==="account"?"إدارة بياناتك وخصوصيتك":undefined} onBell={()=>showComm("notifications")} onAccount={()=>setTab("account")} accountActive={tab==="account"}/>:null}
    <View style={styles.flex}>{screen??(tab==="kids"&&child?<View style={styles.flex}>
      <View style={styles.academicHeader}>{childPicker}{childHeader}<SChips label="المتابعة الدراسية" value={academic} onChange={setAcademic} items={[{key:"attendance",label:"الحضور والغياب"},{key:"schedule",label:"الجدول الدراسي"},{key:"homework",label:"الواجبات والاختبارات"}]}/></View>
      <StudentScope key={child.student_id} studentId={child.student_id} schoolId={child.school_id}>{academic==="attendance"?<GuardianAttendance onBack={()=>setTab("home")}/>:academic==="schedule"?<StudentSchedule onBack={()=>setTab("home")}/>:<GuardianHomework onBack={()=>setTab("home")}/>}</StudentScope>
    </View>:<SScreen refresh={<RefreshControl refreshing={loading} onRefresh={()=>setRevision(v=>v+1)} tintColor={G.primary}/> }>
      {failed?<><Notice tone="warning">تعذر تحميل بياناتك الآن.</Notice><Button title="إعادة المحاولة" variant="secondary" onPress={()=>setRevision(v=>v+1)}/></>:null}
      {!loading&&!failed&&!kids.length&&tab!=="account"&&tab!=="comm"?<Notice tone="info">{pending.length?"ستظهر بيانات أبنائك بعد توثيق المدرسة للعلاقة.":"لا يوجد أبناء مرتبطون بحسابك في هذه المدرسة. تواصل مع المدرسة لربطهم."}</Notice>:null}
      {tab==="home"?<>
        <View style={[styles.hero,styles.heroLight]}><View pointerEvents="none" style={styles.circA}/><View pointerEvents="none" style={styles.circB}/>
          <View style={{flexDirection:"row",justifyContent:"flex-start"}}><SBadge label={`${wkday} ${schoolDate(riyadhToday())}`} icon={CalendarDays} tone="primary"/></View>
          <View style={styles.row}><View style={styles.flex}><AppText variant="title" weight="bold" color={G.ink}>{`أهلاً بك، ${name.split(/\s+/)[0]}`}</AppText><AppText variant="caption" color={G.text2}>نتمنى لأبنائك يوماً دراسياً موفقاً</AppText></View><View style={{width:64,height:64,borderRadius:24,backgroundColor:G.primary,alignItems:"center",justifyContent:"center"}}><GraduationCap size={30} color={G.onPrimary}/></View></View>
          <View style={{height:1,backgroundColor:"#CFE6DC"}}/>
          <View style={[styles.row,{justifyContent:"space-between"}]}><View style={styles.row}><Users size={18} color={G.primary}/><AppText variant="label" weight="bold" color={G.primary}>أبنائي المسجّلون</AppText></View><AppText variant="caption" color={G.text2}>{`${kids.length} ${kids.length===1?"ابن":"أبناء"}`}</AppText></View>
        </View>
        <SSection title="وصول سريع" end={<Pressable onPress={()=>setTab("more")} hitSlop={8}><AppText variant="caption" weight="semibold" color={G.primary}>جميع الخدمات</AppText></Pressable>}/>
        <View style={styles.grid}>{QUICK.map((k)=>{const item=SUB[k];const off=!!item.child&&!child;return <TTile key={k} compact icon={item.icon} tone={k==="homework"?"amber":k==="pickup"?"danger":k==="visits"?"mint":k==="requests"?"violet":k==="schedule"?"blue":"mint"} title={QUICK_TXT[k]?.[0]??item.label} hint={QUICK_TXT[k]?.[1]??item.hint} onPress={off?()=>undefined:()=>go(k)}/>;})}</View>
        {kids.length?<><SSection title="أبنائي"/>{kids.map((k)=>(
          <SCard key={k.student_id} onPress={()=>{setSelected(k.student_id);setAcademic("attendance");setTab("kids");}} label={k.student??""} style={{gap:12,borderRadius:28}}>
            <View style={styles.row}><View style={{width:56,height:56,borderRadius:28,backgroundColor:"#E0F1EB",alignItems:"center",justifyContent:"center"}}><AppText weight="extrabold" color={G.primary} style={{fontSize:22,lineHeight:30}}>{(k.student??"؟").trim().charAt(0)}</AppText></View><View style={styles.flex}><AppText weight="extrabold" color={G.ink} style={{fontSize:17,lineHeight:24}}>{k.student}</AppText><AppText variant="caption" color={G.text2}>{[k.grade,k.section].filter(Boolean).join(" · ")}</AppText></View></View>
            {child?.student_id===k.student_id&&next?<View style={[styles.row,{gap:6}]}><Clock3 size={16} color={G.text2}/><AppText variant="caption" color={G.text2}>{`الحصة ${next.live?"الحالية":"القادمة"}: ${next.slot.subject}`}</AppText></View>:null}
            <Pressable onPress={()=>{setSelected(k.student_id);setAcademic("attendance");setTab("kids");}} hitSlop={8} style={[styles.row,{gap:4}]}><AppText variant="label" weight="bold" color={G.primary}>عرض التفاصيل</AppText><ChevronLeft size={18} color={G.primary}/></Pressable>
          </SCard>))}</>:null}
      </>:null}
      {tab==="kids"&&!child?<><SHeader title="أبنائي"/>{pending.map(k=><SCard key={k.student_id}><GRow first icon={Users} title={k.student??"بانتظار توثيق العلاقة"} subtitle="ستظهر البيانات بعد توثيق المدرسة للعلاقة"/></SCard>)}</>:null}
      {tab==="comm"?<GuardianComm tab={commTab} onTab={setCommTab} onOpen={c=>{setConv(c);setSub("thread");}} onNew={()=>setSub("newchat")}/>:null}
      {tab==="more"?<>        <SCard style={[styles.row,{borderRadius:28,gap:14}]}><View style={{width:64,height:64,borderRadius:22,backgroundColor:G.primary,alignItems:"center",justifyContent:"center"}}><Users size={28} color={G.onPrimary}/></View><View style={styles.flex}><AppText weight="extrabold" color={G.ink} style={{fontSize:17,lineHeight:24}}>{`أبناؤك في ${active?.schoolName||"المدرسة"}`}</AppText><AppText variant="caption" color={G.text2}>{here.map(k=>[k.student,[k.grade,k.section].filter(Boolean).join("/")].filter(Boolean).join(" ")).join(" · ")}</AppText></View></SCard>
        <SSection title="جميع الخدمات"/><View style={styles.grid}>{(["attendance","homework","requests","visits","pickup","finance","events","schedule","classrooms","evaluation","remedial"] as (keyof typeof SUB)[]).map(tile)}</View>
      </>:null}
      {tab==="account"?<>
        <ProfileHero name={name} subtitle={`ولي أمر · ${active?.schoolName??""}`} badge={<SBadge label="ولي أمر" icon={ShieldCheck}/>} stats={[{icon:Users,label:"الأبناء المرتبطون",value:`${here.length} ${here.length===1?"ابن":"أبناء"}`},{icon:School,label:"المدرسة",value:active?.schoolName||"غير مسجلة"}]}/>
        <SSection title="بيانات ولي الأمر"/><View style={styles.listGroup}><GRow first icon={IdCard} title="رقم الهوية الوطنية"><AppText style={styles.ltr} color={G.ink}>{maskNationalId(profile?.national_id)||"غير مسجل"}</AppText></GRow><GRow icon={UserRound} title="رقم الجوال المسجل"><AppText style={styles.ltr} color={G.ink}>{maskPhone(profile?.phone)||"غير مسجل"}</AppText></GRow><GRow icon={School} title="المدرسة التابع لها" subtitle={active?.schoolName||"غير مسجلة"}/></View>
        <SSection title="الأبناء المرتبطون بالحساب" end={<SBadge label={`${here.length} مرتبطين`}/>}/><View style={styles.listGroup}>{here.map((k,i)=><GRow key={k.student_id} first={i===0} icon={Users} title={k.student??"بانتظار توثيق العلاقة"} subtitle={canFollow(k)?[k.grade,k.section].filter(Boolean).join(" · "):"بانتظار توثيق المدرسة"} onPress={canFollow(k)?()=>{setSelected(k.student_id);setTab("kids");}:undefined}/>)}{!here.length?<AppText style={styles.empty} color={G.text2}>{loading?"جارٍ التحميل…":"لا يوجد أبناء مرتبطون في هذه المدرسة"}</AppText>:null}</View>
        <SSection title="إدارة الحساب والخدمات"/><View style={styles.listGroup}>{contexts.length>1?<GRow first icon={Repeat} title="تبديل الصفة" onPress={onSwitch}/>:null}<GRow first={contexts.length<=1} icon={ClipboardList} title="طلبات ولي الأمر والأذونات" subtitle="الموافقات والزيارات والاستئذان" onPress={()=>go("requests")}/><GRow icon={Bell} title="التنبيهات والرسائل" onPress={()=>showComm("notifications")}/><GRow icon={LifeBuoy} title="الدعم الفني والمساعدة المدرسية" onPress={()=>openSection("support")}/></View>
        <PrivacyRows schoolId={active?.schoolId}/>
        {exitError?<Notice tone="error">تعذر تسجيل الخروج. حاول مرة أخرى.</Notice>:null}
        {confirm?<View style={styles.group}><AppText>تأكيد تسجيل الخروج</AppText><Button title="إلغاء" variant="secondary" onPress={()=>setConfirm(false)}/><Button title="تأكيد الخروج" variant="destructive" loading={busy} onPress={()=>void leave()}/></View>:<LogoutButton busy={busy} onPress={askLeave}/>}
        <VersionLine/>
      </>:null}
    </SScreen>)}</View><BottomBar items={TABS} value={tab} onChange={setTab} palette={BAR}/>
  </View></FontSetContext.Provider>;
}
const styles=StyleSheet.create({
 flex:{flex:1,},row:{flexDirection:"row",alignItems:"center",gap:SPACING.md},
 hero:{backgroundColor:G.primary,borderRadius:GR.card,padding:SPACING.xl,gap:SPACING.lg,...GSHADOW.l2},
 avatar:{width:68,height:68,borderRadius:34,backgroundColor:G.mintStrong,alignItems:"center",justifyContent:"center"},initial:{fontSize:30,lineHeight:44},
 grid:{flexDirection:"row",flexWrap:"wrap",gap:SPACING.md},tileWrap:{flexBasis:"46%",flexGrow:1},tile:{minHeight:156,gap:SPACING.sm},disabled:{opacity:0.5},
 listGroup:{backgroundColor:G.surface,paddingHorizontal:SPACING.lg,borderRadius:GR.tile},group:{gap:SPACING.md},
 profileHero:{alignItems:"center"},circA:{position:"absolute",top:-50,start:-40,width:150,height:150,borderRadius:75,backgroundColor:"#DDF0E8",opacity:0.8},circB:{position:"absolute",bottom:-60,end:60,width:130,height:130,borderRadius:65,backgroundColor:"#DDF0E8",opacity:0.6},heroLight:{backgroundColor:"#EAF6F1",borderWidth:1,borderColor:"#D6ECE3",borderRadius:28,overflow:"hidden",...GSHADOW.l1},ltr:{writingDirection:"ltr",textAlign:"right",flexShrink:1},empty:{paddingVertical:SPACING.lg},academicHeader:{padding:SPACING.lg,gap:SPACING.md,backgroundColor:G.canvas}
});
