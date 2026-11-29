import React, { useState } from "react";
import { StyleSheet, View } from "react-native";
import { Archive, PenSquare } from "lucide-react-native";
import { AppText } from "../../components/ui";
import { CommHeader, ConvRows } from "../../components/CommKit";
import { DataState } from "../../components/StudentKit";
import { SBadge, SCard, SChips, SCircleButton, SHeader, SSearch, SWell } from "../../components/student/SKit";
import { GRow } from "../../components/guardian/GKit";
import { kindFilterItems, matchKind } from "../../lib/convKinds";
import { fetchConversations, inbox, KIND_LABEL, type Conversation } from "../../api/family";
import { useAuth } from "../../hooks/useAuth";
import { useLoad } from "../../hooks/useLoad";
import { shortWhen } from "../../lib/studentDay";
import { NotificationsList } from "../shared/Notifications";
import { CircularDetail, Circulars } from "./GuardianExtras";
import type { Circular } from "../../api/family";
import { G } from "../../theme/guardian";
import { SPACING } from "../../theme/tokens";
export type GuardianCommTab="chats"|"notifications"|"circulars"|"archive";
export function GuardianComm({tab,onTab,onOpen,onNew}:{tab:GuardianCommTab;onTab:(t:GuardianCommTab)=>void;onOpen:(c:Conversation)=>void;onNew:()=>void}){
 const {active}=useAuth(); const [search,setSearch]=useState(""); const [kind,setKind]=useState("all");
 const [circ,setCirc]=useState<{c:Circular;me:string|null}|null>(null);
 const q=useLoad(()=>fetchConversations(active?.schoolId??""),[active?.schoolId]);
 const rows=inbox(q.data??[],"guardian",tab==="archive").filter(c=>matchKind(c,kind)&&[c.title,c.student_name,c.last_body].some(v=>(v??"").includes(search.trim())));
 const unread=inbox(q.data??[],"guardian",false).reduce((n,c)=>n+(c.unread??0),0);
 const chats=tab==="chats"||tab==="archive";
 const kinds=chats?kindFilterItems(inbox(q.data??[],"guardian",tab==="archive")):[];
 return <><CommHeader title="التواصل" unread={unread} onNew={onNew}/><SChips label="التواصل" value={tab} onChange={(t)=>{setCirc(null);onTab(t);}} items={[{key:"chats",label:"المحادثات",count:unread||undefined},{key:"notifications",label:"الإشعارات"},{key:"circulars",label:"التعاميم"},{key:"archive",label:"الأرشيف"}]}/>{chats?<SSearch value={search} onChange={setSearch} placeholder="ابحث في المحادثات" label="البحث في المحادثات"/>:null}
 {chats&&kinds.length?<SChips label="تصفية حسب النوع" value={kind} onChange={setKind} items={kinds}/>:null}
 {chats?<DataState loading={q.loading} error={q.error} empty={!rows.length} emptyTitle={search?"لا توجد نتائج مطابقة":tab==="archive"?"الأرشيف فارغ":"لا توجد محادثات"} onRetry={q.reload}><ConvRows rows={rows} onOpen={onOpen}/></DataState>:tab==="notifications"?<NotificationsList/>:circ?<CircularDetail c={circ.c} me={circ.me} onBack={()=>setCirc(null)} onAcked={()=>setCirc(null)}/>:<Circulars onOpen={(c,me)=>setCirc({c,me})}/>}
 {tab==="chats"?<GRow icon={Archive} title="المحادثات المؤرشفة" first onPress={()=>onTab("archive")}/>:null}</>;
}
const st=StyleSheet.create({flex:{flex:1},list:{gap:SPACING.md},row:{flexDirection:"row",alignItems:"center",gap:SPACING.md},avatar:{width:52,height:52,borderRadius:26,backgroundColor:G.mintStrong,alignItems:"center",justifyContent:"center"},initial:{fontSize:22,lineHeight:32},meta:{gap:SPACING.sm,alignItems:"center"},unread:{borderStartWidth:5,borderStartColor:G.primary},message:{marginTop:SPACING.md}});
