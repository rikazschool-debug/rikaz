/** harness ws/15-r10-wpx3: الفصول الرقمية، مرفقات المحادثة، وسائط الدردشة، رأس التواصل. Hash: #case-ar|en-light|dark (مثال cls-en-dark). */
import "../theme/installScale";
import React from "react";
import { ScrollView, View } from "react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { Tajawal_400Regular, Tajawal_500Medium, Tajawal_700Bold, Tajawal_800ExtraBold, useFonts } from "@expo-google-fonts/tajawal";
import { FontSetContext, READEX } from "../theme/fontSet";
import { ThemeProvider, useTheme, type ThemeMode } from "../theme/ThemeProvider";
import { setLangMemory } from "../i18n/core";
import "../i18n/dict";
import { AuthPreviewContext } from "../hooks/useAuth";
import { Classrooms, Room } from "../screens/shared/Classrooms";
import { ConvAttachments } from "../screens/shared/ConvAttachments";
import { AttachBar, MessageFiles, PendingList } from "../screens/shared/ChatMedia";
import { CommHeader, ConvRows } from "../components/CommKit";

const raw = typeof window !== "undefined" ? window.location.hash.replace("#", "") : "cls-ar-light";
const [name = "cls", lang = "ar", mode = "light"] = raw.split("-");
const en = lang === "en";
setLangMemory(en ? "en" : "ar");
if (typeof document !== "undefined") { document.documentElement.dir = en ? "ltr" : "rtl"; const st = document.createElement("style"); st.textContent = "::-webkit-scrollbar{width:0!important;height:0!important}"; document.head.appendChild(st); }
const noop = () => undefined;

/* ---------- بيانات ---------- */
const subjects = [
  { classroom_id: "k1", course_id: "c1", subject: "الرياضيات", can_post: true, teachers: ["محمد الغامدي"] },
  { classroom_id: "k2", course_id: "c2", subject: "العلوم", can_post: false, teachers: ["سلمان الدوسري", "ريم القحطاني"] },
];
const rooms = [
  { id: "r1", title: "الثالث المتوسط – أ – 1448", subjects: 2, teachers: 3, posts: 3 },
  { id: "r2", title: "الثالث المتوسط – ب – 1448", subjects: 1, teachers: 1, posts: 0 },
];
const post = (id: string, title: string, status: string, extra: Record<string, unknown> = {}) => ({ id, title, body: "الاختبار يوم الأحد القادم في الحصة الثانية، يرجى المراجعة.", pinned: false, status, created_at: "2026-11-28T05:00:00Z", school_id: "1", comments_enabled: true, audience: "students_guardians", author_user_id: "u1", ...extra });
const RPC: Record<string, unknown> = {
  section_rooms_list: rooms,
  section_room_get: { id: "r1", title: "الثالث المتوسط – أ – 1448", school_id: "1", view: "teacher", subjects, students: ["أحمد خالد العتيبي", "فهد عبدالله الزهراني", "ماجد سعد القحطاني"], class_group: "g1" },
  is_course_teacher: name === "room-t" || name === "cls" || name === "cls-s",
  conv_files: [],
};
const FILES = [
  { id: "f1", name: "ملخص الفصل الثالث.pdf", mime: "application/pdf", size_bytes: 245760, duration: null, storage_path: null, created_at: "2026-11-28T05:00:00Z", message_id: "m1", seq: 1, sender_name: "ريم القحطاني" },
  { id: "f2", name: "تمارين.docx", mime: "application/msword", size_bytes: 20480, duration: null, storage_path: null, created_at: "2026-11-27T05:00:00Z", message_id: "m2", seq: 2, sender_name: "محمد الغامدي" },
];
const TBL: Record<string, unknown> = {
  classroom_posts: [post("p1", "تذكير بالاختبار", "published", { pinned: true }), post("p2", "ملخص الدرس", "draft", { audience: "students", comments_enabled: false })],
  files: [{ id: "pf1", name: "ملخص.pdf", storage_path: "a/b", source_id: "p1", source_type: "post", size_bytes: 20480 }],
  post_comments: [{ id: "cm1", body: "شكرًا أستاذ", created_at: "2026-11-28T06:00:00Z" }],
};
const realFetch = globalThis.fetch;
const json = (v: unknown) => Promise.resolve(new Response(JSON.stringify(v ?? null), { status: 200, headers: { "content-type": "application/json" } }));
globalThis.fetch = ((input: RequestInfo | URL, init?: RequestInit) => {
  const url = String(typeof input === "string" ? input : (input as Request).url ?? input);
  if (/\/auth\/v1\/user/.test(url)) return json({ id: "u1" });
  const m = url.match(/\/rest\/v1\/rpc\/(\w+)/);
  if (m) {
    if (m[1] === "conv_files") { let b: { _tab?: string } = {}; try { b = JSON.parse(String(init?.body ?? "{}")) as { _tab?: string }; } catch { /* */ } return json(b._tab === "files" ? FILES : []); }
    return json(RPC[m[1]!]);
  }
  const tb = url.match(/\/rest\/v1\/(\w+)\?/);
  if (tb) return json(TBL[tb[1]!] ?? []);
  if (/\/rest\/v1\//.test(url)) return json([]);
  return realFetch(input as never, init);
}) as typeof fetch;

/** ضغطة آلية على نص ظاهر (لفتح تبويب الملفات في الصور المرجعية). */
const ClickText: React.FC<{ text: string }> = ({ text }) => {
  React.useEffect(() => { const id = setTimeout(() => { const all = Array.from(document.querySelectorAll("[role=tab],[role=button],div")) as HTMLElement[]; const el = all.reverse().find((e) => e.textContent?.trim() === text && e.children.length <= 1); el?.click(); }, 1200); return () => clearTimeout(id); }, [text]);
  return null;
};

const ctxOf = (role: string) => ({ key: "s", role, personName: "عبدالله الراشد", orgId: "o", orgName: "مدرسة الاختبار", schoolId: "1", schoolName: "مدرسة الاختبار", departmentId: null, title: "معلم" });
const wrap = (role: string, node: React.ReactNode) => {
  const c = ctxOf(role);
  return <AuthPreviewContext.Provider value={{ fullName: "عبدالله الراشد", contexts: [c], active: c, perms: null, chooseContext: async () => {}, contextsLoading: false, contextsError: false, reloadContexts: async () => {}, signOut: async () => true } as never}>{node}</AuthPreviewContext.Provider>;
};

const convs = [
  { id: "c1", title: "أ. ريم القحطاني", kind: "direct", unread: 3, last_at: new Date().toISOString(), last_body: "تم إرسال الواجب" },
  { id: "c2", title: "الثالث المتوسط – أ", kind: "group", unread: 0, last_at: "2026-11-27T05:00:00Z", last_body: "شكرًا لكم" },
] as never;
const Media: React.FC = () => {
  const th = useTheme();
  const f = [{ id: "a", name: "ملخص الفصل الثالث.pdf", mime: "application/pdf", size_bytes: 245760 }];
  return (
    <ScrollView style={{ flex: 1, backgroundColor: th.s.canvas }} contentContainerStyle={{ padding: 16, gap: 14 }}>
      <CommHeader title={en ? "Chats" : "المحادثات"} unread={3} onNew={noop} />
      <ConvRows rows={convs} onOpen={noop} />
      <View style={{ backgroundColor: th.x.bubbleOther, borderRadius: 18, padding: 10, alignSelf: "flex-start" }}><MessageFiles files={f as never} mine={false} /></View>
      <View style={{ backgroundColor: th.x.bubbleMine, borderRadius: 18, padding: 10, alignSelf: "flex-end" }}><MessageFiles files={f as never} mine /></View>
      <PendingList items={[{ key: "1", uri: "x", name: "a.pdf", mime: "application/pdf", size: 1 }, { key: "2", uri: "x", name: "b.jpg", mime: "image/jpeg", size: 1 }]} onRemove={noop} />
      <AttachBar box onPick={noop} onError={noop} />
      <AttachBar onPick={noop} onError={noop} />
    </ScrollView>
  );
};

const Screen: React.FC = () => {
  switch (name) {
    case "cls": return wrap("teacher", <Classrooms onBack={noop} canComment={false} grid />);
    case "cls2": return wrap("student", <Classrooms onBack={noop} canComment grid onHomework={noop} />);
    case "room": return wrap("student", <Room id="r1" canComment onHomework={noop} onBack={noop} />);
    case "room2": return wrap("teacher", <Room id="r1" canComment={false} onBack={noop} initialTab="students" />);
    case "roomt": return wrap("teacher", <Room id="r1" canComment={false} onBack={noop} />);
    case "att": return wrap("teacher", <><ConvAttachments convId="c1" title={en ? "Class chat" : "الثالث المتوسط – أ"} onBack={noop} /><ClickText text={en ? "Files" : "الملفات"} /></>);
    default: return <Media />;
  }
};
export default function Harness() {
  const [ok, err] = useFonts({ Tajawal_400Regular, Tajawal_500Medium, Tajawal_700Bold, Tajawal_800ExtraBold });
  return (
    <ThemeProvider initialMode={mode as ThemeMode}>
      <SafeAreaProvider><View style={{ flex: 1 }} {...({ dir: en ? "ltr" : "rtl" } as object)}>{ok || err ? (
        <FontSetContext.Provider value={READEX}><Bg><Screen /></Bg></FontSetContext.Provider>
      ) : null}</View></SafeAreaProvider>
    </ThemeProvider>
  );
}
const Bg: React.FC<{ children: React.ReactNode }> = ({ children }) => { const th = useTheme(); return <View style={{ flex: 1, backgroundColor: th.s.canvas }}>{children}</View>; };
