import { supabase } from "./client";
import "../i18n/dict";
import { translate as t } from "../i18n/core";

/**
 * قراءات وكتابات أقسام الطالب وولي الأمر، منقولة كما هي من صفحات منصة ركاز.
 * كل استدعاء يمر بجلسة المستخدم؛ صلاحيات المنصة (RLS والدوال) هي الحَكَم.
 */
type Json = Record<string, unknown>;
const rpc = async <T>(name: string, args?: Json): Promise<T> => {
  const { data, error } = await supabase.rpc(name as never, (args ?? {}) as never);
  if (error) throw error;
  return data as unknown as T;
};
const uid = async () => (await supabase.auth.getUser()).data.user?.id ?? null;
export const newKey = () => "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (c) => {
  const r = (Math.random() * 16) | 0;
  return (c === "x" ? r : (r & 0x3) | 0x8).toString(16);
});

/* ---------- التواصل ---------- */
export type Conversation = {
  id: string; title: string | null; kind: string; status?: string | null; archived?: boolean | null; group_type?: string | null;
  student_name?: string | null; unread?: number | null; last_at?: string | null; last_body?: string | null;
  send_block?: string | null; allow_replies?: boolean | null; counterpart?: string | null; school_name?: string | null;
  my_role?: string | null; muted?: boolean | null; professional?: boolean | null; allow_attachments?: boolean | null; post_policy?: string | null; section_label?: string | null;
  avatar_path?: string | null; // يصل من my_conversations المحدَّثة فقط؛ غائب لدى الخوادم القديمة
};
export type Message = { id: string; seq: number; body: string | null; mine: boolean; sender_name?: string | null; sender_label?: string | null; created_at?: string; deleted_at?: string | null; files?: ChatFile[] | null; pinned_at?: string | null; edited_at?: string | null; reply_to?: string | null };
export type ChatFile = { id: string; name: string; mime?: string | null; size_bytes?: number | null; storage_path?: string | null; duration?: number | null };
export type Contact = { user_id: string; full_name: string; label: string | null; kind?: string | null; school_name?: string | null };

export const fetchConversations = (schoolId: string) => rpc<Conversation[]>("my_conversations", { _school: schoolId }).then((r) => r ?? []);
export const fetchMessages = (conv: string, before: number | null = null) =>
  rpc<Message[]>("conv_messages", { _conv: conv, _before: before, _limit: 30 }).then((r) => [...(r ?? [])].sort((a, b) => a.seq - b.seq));
export const markConversationRead = (conv: string, seq: number) => rpc<unknown>("mark_conversation_read", { _conv: conv, _seq: seq });
export const sendMessage = (conv: string, body: string, clientId: string, files: string[] = [], replyTo: string | null = null) => rpc<unknown>("send_message", { _conv: conv, _body: body, _client_id: clientId, _reply_to: replyTo, _files: files });

/* ---------- مرفقات المحادثة (نفس مسار المنصة: سجل الملف ثم الرفع إلى rikaz-files) ---------- */
const BUCKET = "rikaz-files";
export type ChatLimits = { voice: boolean; voice_max_sec: number; voice_max_bytes: number; attachments: boolean };
/** حظر المستخدمين: قوائم my_blocks من الخادم؛ غائبة لدى الخوادم القديمة (انفتاح آمن). */
export type { BlockLists } from "../lib/blocks";
import type { BlockLists as BL } from "../lib/blocks";
import { uploadWithRetry } from "./upload";
export const fetchMyBlocks = (schoolId: string) => rpc<BL>("my_blocks", { _school: schoolId }).then((r) => ({ i_blocked: r?.i_blocked ?? [], blocked_me: r?.blocked_me ?? [] }));
export const blockUser = (userId: string, schoolId: string) => rpc<unknown>("block_user", { _user: userId, _school: schoolId });
export const unblockUser = (userId: string) => rpc<unknown>("unblock_user", { _user: userId });

/** إبلاغ عن رسالة واردة: يصل البلاغ إلى مراجعي المدرسة (دالة الخادم report_message). */
export const reportMessage = (message: string, reason: string) => rpc<unknown>("report_message", { _message: message, _reason: reason });
export const fetchChatLimits = (conv: string) => rpc<ChatLimits | null>("cs_conv_limits", { _conv: conv });
export async function putFile(rec: { id: string; storage_path: string }, uri: string, mime: string) {
  const buf = await (await fetch(uri)).arrayBuffer();
  const up = await uploadWithRetry(BUCKET, rec.storage_path, buf, { contentType: mime });
  if (up.error) { await supabase.from("files").delete().eq("id", rec.id); throw new Error(t("fam.uploadFailed")); }
  return rec.id;
}
export async function uploadChatFile(conv: string, f: { uri: string; name: string; mime: string; size: number }): Promise<string> {
  const rows = await rpc<{ id: string; storage_path: string }[]>("create_message_file", { _conv: conv, _name: f.name, _mime: f.mime, _size: f.size });
  return putFile(rows[0]!, f.uri, f.mime);
}
export async function uploadVoice(conv: string, v: { uri: string; mime: string; size: number; seconds: number }): Promise<string> {
  const rows = await rpc<{ id: string; storage_path: string }[]>("create_voice_file", { _conv: conv, _mime: v.mime, _size: v.size, _duration: v.seconds });
  return putFile(rows[0]!, v.uri, v.mime);
}
export async function signedFileUrl(path: string, download?: string): Promise<string | null> {
  const { data, error } = await supabase.storage.from(BUCKET).createSignedUrl(path, 300, download ? { download } : undefined);
  return error ? null : data?.signedUrl ?? null;
}
/** روابط الصور: تُخزَّن مؤقتًا بالمسار (الرابط نفسه = كاش الصورة في الجهاز) وتُوقَّع مرة واحدة بدل كل عرض. thumb يطلب نسخة مصغّرة إن كان التحويل مفعّلًا في التخزين. */
const IMG_TTL = 3600;
const imgCache = new Map<string, { url: string; exp: number }>();
const imgPending = new Map<string, Promise<string | null>>();
export function signedImageUrl(path: string, thumb = false): Promise<string | null> {
  const key = `${thumb ? "t" : "f"}:${path}`;
  const hit = imgCache.get(key);
  if (hit && hit.exp > Date.now() + 120_000) return Promise.resolve(hit.url);
  const run = imgPending.get(key);
  if (run) return run;
  const p = (async () => {
    const opts = thumb ? { transform: { width: 480, height: 480, resize: "cover" as const, quality: 60 } } : undefined;
    const { data, error } = await supabase.storage.from(BUCKET).createSignedUrl(path, IMG_TTL, opts);
    const url = error ? null : data?.signedUrl ?? null;
    if (url) imgCache.set(key, { url, exp: Date.now() + IMG_TTL * 1000 });
    return url;
  })().finally(() => imgPending.delete(key));
  imgPending.set(key, p);
  return p;
}
export function forgetImageUrl(path: string) { imgCache.delete(`t:${path}`); imgCache.delete(`f:${path}`); }
export const fetchStudentContacts = () => rpc<Contact[]>("student_contacts").then((r) => r ?? []);
export const startStudentConversation = (staff: string) => rpc<string>("start_student_admin_conversation", { _staff: staff });
export const fetchGuardianContacts = (student: string) => rpc<Contact[]>("guardian_contacts", { _student: student }).then((r) => (r ?? []).filter((c) => c.kind === "admin"));
export async function fetchGuardianLinks(schoolId: string): Promise<{ student_id: string; guardian_id: string; name: string }[]> {
  const me = await uid();
  if (!me) return [];
  const { data, error } = await supabase.from("student_guardians").select("student_id, guardian_id, students(full_name), guardians!inner(user_id)")
    .eq("school_id", schoolId).eq("guardians.user_id", me).eq("verified", true).eq("can_follow", true);
  if (error) throw error;
  return ((data ?? []) as unknown as { student_id: string; guardian_id: string; students: { full_name: string } | null }[]).map((r) => ({ student_id: r.student_id, guardian_id: r.guardian_id, name: r.students?.full_name ?? "" }));
}
/* المعلم: طلاب تكليفه الساري وأولياء أمورهم الموثّقون، وزملاء مدرسته (الخادم يحدد القوائم). */
export const fetchTeacherStudents = (schoolId: string) =>
  rpc<{ student_id: string; full_name: string; section: string | null; subject: string | null }[]>("teacher_students", { _school: schoolId }).then((r) => r ?? []);
export const fetchFamilyContacts = (student: string) =>
  rpc<{ guardian_id: string; full_name: string; relationship: string | null }[]>("family_contacts", { _student: student }).then((r) => r ?? []);
export const fetchStaffDirectory = (schoolId: string) =>
  rpc<{ user_id: string; full_name: string; role: string | null; department: string | null }[]>("staff_directory", { _school: schoolId, _org: null }).then((r) => r ?? []);
export const startDirectConversation = (schoolId: string, other: string) => rpc<string>("start_direct_conversation", { _school: schoolId, _other: other });
export const startFamilyConversation = (student: string, guardian: string, staff: string) => rpc<string>("start_family_conversation", { _student: student, _guardian: guardian, _staff_user: staff });

/** صندوق الوارد كما في المنصة: مجموعات المواد/الشعب داخل الفصل الرقمي، والطالب يرى محادثاته ومجموعاته فقط. */
export function inbox(rows: Conversation[], role: string, archive: boolean): Conversation[] {
  return rows.filter((c) => {
    const arch = !!c.archived || c.status === "archived";
    if (archive !== arch) return false;
    if (!archive && c.kind === "group" && ["course", "section", "class"].includes(c.group_type ?? "")) return false;
    if (role === "student" && c.kind !== "student" && c.kind !== "group") return false;
    return true;
  });
}
export const KIND_LABEL: Record<string, string> = { get family() { return t("fam.kind.family"); }, get direct() { return t("fam.kind.direct"); }, get group() { return t("fam.kind.group"); }, get student() { return t("fam.kind.student"); } };

/* ---------- الفصول الرقمية ---------- */
export type SectionRoom = { id: string; title: string; subjects?: number | null; teachers?: number | null; posts?: number | null };
export type RoomDetail = { id: string; title: string; school_id: string; view: string; subjects: { classroom_id: string; course_id: string; subject: string; can_post?: boolean; teachers: string[] }[]; class_group?: string | null; students?: string[] };
export type Post = { id: string; title: string; body: string | null; pinned: boolean | null; status: string; created_at: string; school_id: string; comments_enabled?: boolean | null; audience?: string | null; author_user_id?: string | null };
export type PostFile = { id: string; name: string; storage_path: string; source_id: string; size_bytes?: number | null };
export type Comment = { id: string; body: string; created_at: string };

export const fetchRooms = (schoolId: string) => rpc<SectionRoom[]>("section_rooms_list", { _school: schoolId }).then((r) => r ?? []);
export const fetchRoom = (id: string) => rpc<RoomDetail>("section_room_get", { _room: id });
export async function fetchPosts(classroom: string, all = false): Promise<{ posts: Post[]; files: PostFile[] }> {
  let qy = supabase.from("classroom_posts").select("*").eq("classroom_id", classroom);
  if (!all) qy = qy.eq("status", "published");
  const { data, error } = await qy
    .order("pinned", { ascending: false }).order("created_at", { ascending: false });
  if (error) throw error;
  const posts = (data ?? []) as unknown as Post[];
  if (!posts.length) return { posts, files: [] };
  const f = await supabase.from("files").select("id,name,storage_path,source_id,size_bytes").eq("source_type", "post").in("source_id", posts.map((p) => p.id));
  if (f.error) throw f.error;
  return { posts, files: (f.data ?? []) as unknown as PostFile[] };
}
/* نشر المعلم في فصل مقرره: المنصة تتحقق من التكليف الساري (is_course_teacher وسياسات الجدول). */
export const isCourseTeacher = (course: string) => rpc<boolean>("is_course_teacher", { _course: course }).then((r) => !!r).catch(() => false);
export const myUserId = uid;
export async function createPost(classroom: string, schoolId: string, title: string, body: string): Promise<string> {
  const { data, error } = await supabase.from("classroom_posts").insert({ classroom_id: classroom, school_id: schoolId, title: title.trim(), body } as never).select("id").single();
  if (error) throw error;
  return (data as unknown as { id: string }).id;
}
export async function updatePost(id: string, v: Partial<Pick<Post, "status" | "pinned" | "comments_enabled" | "audience">>) {
  const { error } = await supabase.from("classroom_posts").update(v as never).eq("id", id);
  if (error) throw error;
}
export async function uploadPostFile(post: string, f: { uri: string; name: string; mime: string; size: number }) {
  const rows = await rpc<{ id: string; storage_path: string }[]>("create_post_file", { _post: post, _name: f.name, _mime: f.mime || "application/octet-stream", _size: f.size });
  return putFile(rows[0]!, f.uri, f.mime);
}
export async function fileUrl(f: { storage_path: string; name: string }): Promise<string | null> {
  const { data } = await supabase.storage.from("rikaz-files").createSignedUrl(f.storage_path, 60, { download: f.name });
  return data?.signedUrl ?? null;
}
export async function fetchComments(post: string): Promise<Comment[]> {
  const { data, error } = await supabase.from("post_comments").select("id, body, created_at").eq("post_id", post).order("created_at");
  if (error) throw error;
  return (data ?? []) as unknown as Comment[];
}
export async function addComment(post: Post, body: string) {
  const { error } = await supabase.from("post_comments").insert({ post_id: post.id, school_id: post.school_id, body: body.trim() } as never);
  if (error) throw error;
}

/* ---------- الخروج والاستئذان ---------- */
export const PICKUP_KIND: Record<string, string> = { get quick() { return t("att.pickup.kind.quick"); }, get permission() { return t("att.pickup.kind.permission"); } };
export const PICKUP_STATUS: Record<string, string> = {
  get submitted() { return t("att.pickup.status.submitted"); }, get under_review() { return t("att.pickup.status.under_review"); }, get approved() { return t("att.pickup.status.approved"); },
  get rejected() { return t("att.pickup.status.rejected"); }, get arrived() { return t("att.pickup.status.arrived"); },
  get preparing() { return t("att.pickup.status.preparing"); }, get ready() { return t("att.pickup.status.ready"); }, get handed_over() { return t("att.pickup.status.handed_over"); }, get cancelled() { return t("att.pickup.status.cancelled"); },
};
export const MOVE_LABEL: Record<string, string> = { get in() { return t("att.move.in"); }, get out() { return t("att.move.out"); }, get return() { return t("att.move.return"); } };
export const CANCELLABLE = ["submitted", "under_review", "approved", "arrived"];
export type PickupRequest = { id: string; student_id: string; kind: string; status: string; reason: string | null; pickup_name: string | null; planned_at: string | null; created_at: string; decision_note: string | null; handed_at: string | null; decided_at?: string | null; en_route_at?: string | null; students?: { full_name: string } | null };
export type PickupChild = { student_id: string; can_pickup: boolean; name: string };
export type TimelineItem = { at: string; kind: "attendance" | "gate" | "pickup"; label: string; note?: string | null };

export async function fetchPickupChildren(schoolId: string): Promise<PickupChild[]> {
  const me = await uid();
  if (!me) return [];
  const { data, error } = await supabase.from("student_guardians").select("student_id, can_pickup, verified, guardians!inner(user_id), students(full_name)")
    .eq("guardians.user_id", me).eq("school_id", schoolId).eq("verified", true);
  if (error) throw error;
  return ((data ?? []) as unknown as { student_id: string; can_pickup: boolean; students: { full_name: string } | null }[]).map((r) => ({ student_id: r.student_id, can_pickup: !!r.can_pickup, name: r.students?.full_name ?? "" }));
}
export async function fetchAuthorizedPickups(student: string): Promise<{ id: string; full_name: string; relationship: string | null }[]> {
  const { data, error } = await supabase.from("authorized_pickups").select("id, full_name, relationship").eq("student_id", student).eq("active", true);
  if (error) throw error;
  return (data ?? []) as never;
}
export async function fetchMyPickupRequests(): Promise<PickupRequest[]> {
  const me = await uid();
  if (!me) return [];
  const { data, error } = await supabase.from("pickup_requests")
    .select("id, student_id, kind, status, reason, pickup_name, planned_at, created_at, decision_note, handed_at, students(full_name)")
    .eq("requested_by", me).order("created_at", { ascending: false }).limit(50);
  if (error) throw error;
  return (data ?? []) as unknown as PickupRequest[];
}
export type Delegate = { name: string; relationship: string; phone: string; id_last4: string; ack: boolean };
export type Recipient = { mode: "self" | "authorized" | "one_time"; person: string; delegate: Delegate };
/** نفس تحقق المنصة قبل الإرسال؛ الخادم يعيد التحقق. */
export function recipientError(r: Recipient): string | null {
  if (r.mode === "authorized" && !r.person) return t("fam.recip.choose");
  if (r.mode === "one_time") {
    const d = r.delegate;
    if (d.name.trim().split(/\s+/).length < 3) return t("fam.recip.nameMin");
    if (!d.relationship.trim()) return t("fam.recip.relReq");
    if (!/^\+?[0-9]{9,15}$/.test(d.phone.replace(/[\s-]/g, ""))) return t("fam.recip.phoneBad");
    if (!/^[0-9]{4}$/.test(d.id_last4)) return t("fam.recip.idLast4");
    if (!d.ack) return t("fam.recip.ackReq");
  }
  return null;
}
/** وقت HH:MM اليوم بتوقيت الرياض. */
export function plannedAt(time: string, today: string): string | null {
  if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(time)) return null;
  return new Date(`${today}T${time}:00+03:00`).toISOString();
}
export const submitPickup = (p: { student: string; kind: "quick" | "permission"; reason: string | null; planned: string | null; recipient: Recipient }) =>
  rpc<unknown>("submit_pickup_request", {
    _student: p.student, _kind: p.kind, _reason: p.kind === "permission" ? p.reason : null, _planned_at: p.planned,
    _mode: p.recipient.mode, _person: p.recipient.mode === "authorized" ? p.recipient.person || null : null,
    _delegate: p.recipient.mode === "one_time" ? p.recipient.delegate : null,
  });
export const updatePickupDelegate = (id: string, r: Recipient) => rpc<unknown>("update_pickup_delegate", {
  _id: id, _mode: r.mode, _person: r.mode === "authorized" ? r.person || null : null, _delegate: r.mode === "one_time" ? r.delegate : null,
});
export type PickupFile = { id: string; name: string; storage_path: string; size_bytes: number | null };
export async function fetchPickupFiles(pickup: string): Promise<PickupFile[]> {
  const { data, error } = await supabase.from("files").select("id, name, storage_path, size_bytes").eq("source_type", "pickup").eq("source_id", pickup);
  if (error) throw error;
  return (data ?? []) as PickupFile[];
}
export async function uploadPickupFile(pickup: string, f: { uri: string; name: string; mime: string; size: number }) {
  const rows = await rpc<{ id: string; storage_path: string }[]>("create_pickup_file", { _pickup: pickup, _name: f.name, _mime: f.mime || "application/octet-stream", _size: f.size });
  return putFile(rows[0]!, f.uri, f.mime || "application/octet-stream");
}
export const removePickupFile = (file: string) => rpc<unknown>("remove_pickup_file", { _file: file });
export const cancelPickup = (id: string, reason: string | null) => rpc<unknown>("cancel_pickup", { _id: id, _reason: reason });

const ATT: Record<string, string> = { get present() { return t("att.status.present"); }, get late() { return t("att.status.late"); }, get pending_review() { return t("att.status.pending_review"); }, get absent() { return t("att.status.absent"); }, get excused() { return t("att.status.excused"); }, get in_school_absent() { return t("att.status.in_school_absent"); } };
/** الخط الزمني لآخر 30 يومًا: الحضور، الخروج من البوابة، طلبات الاستلام (حركات الدخول لا تُعرض). */
export async function fetchTimeline(student: string, from: string): Promise<TimelineItem[]> {
  const [a, g, p] = await Promise.all([
    supabase.from("attendance_days").select("date, status, late_minutes, first_in_at, note").eq("student_id", student).gte("date", from),
    supabase.from("gate_movements").select("date, kind, at, note").eq("student_id", student).gte("date", from),
    supabase.from("pickup_requests").select("req_date, kind, status, created_at, handed_at, pickup_name").eq("student_id", student).gte("req_date", from),
  ]);
  for (const r of [a, g, p]) if (r.error) throw r.error;
  const out: TimelineItem[] = [];
  for (const r of (a.data ?? []) as Json[]) out.push({ at: String(r.first_in_at ?? `${r.date}T00:00:00`), kind: "attendance", label: `${ATT[String(r.status)] ?? r.status}${r.late_minutes ? t("fam.lateMinParen", { n: Number(r.late_minutes) }) : ""}`, note: r.note as string | null });
  for (const r of (g.data ?? []) as Json[]) if (r.kind !== "in") out.push({ at: String(r.at), kind: "gate", label: MOVE_LABEL[String(r.kind)] ?? String(r.kind), note: r.note as string | null });
  for (const r of (p.data ?? []) as Json[]) out.push({ at: String(r.handed_at ?? r.created_at), kind: "pickup", label: `${PICKUP_KIND[String(r.kind)] ?? r.kind} · ${PICKUP_STATUS[String(r.status)] ?? r.status}`, note: (r.pickup_name as string | null) ?? null });
  return out.sort((x, y) => y.at.localeCompare(x.at));
}
export type TodayPathItem = { at: string; kind: "attendance" | "gate" | "pickup"; reqKind?: string; status?: string; note: string | null };
/** حركات اليوم فقط للطالب: الحضور، الخروج من البوابة، طلبات الاستلام بحالتها. */
export async function fetchTodayPath(student: string, today: string): Promise<TodayPathItem[]> {
  const [a, g, p] = await Promise.all([
    supabase.from("attendance_days").select("first_in_at, note").eq("student_id", student).eq("date", today),
    supabase.from("gate_movements").select("kind, at, note").eq("student_id", student).eq("date", today),
    supabase.from("pickup_requests").select("kind, status, created_at, handed_at, pickup_name").eq("student_id", student).eq("req_date", today),
  ]);
  for (const r of [a, g, p]) if (r.error) throw r.error;
  const out: TodayPathItem[] = [];
  for (const r of (a.data ?? []) as Json[]) if (r.first_in_at) out.push({ at: String(r.first_in_at), kind: "attendance", note: (r.note as string | null) ?? null });
  for (const r of (g.data ?? []) as Json[]) if (r.kind !== "in") out.push({ at: String(r.at), kind: "gate", note: (r.note as string | null) ?? null });
  for (const r of (p.data ?? []) as Json[]) out.push({ at: String(r.handed_at ?? r.created_at), kind: "pickup", reqKind: String(r.kind), status: String(r.status), note: (r.pickup_name as string | null) ?? null });
  return out.sort((x, y) => x.at.localeCompare(y.at));
}
/** خطة استلام اليوم: أحدث طلب له وقت مخطط، وإلا أحدث طلب. */
export async function fetchTodayPickupPlan(student: string, today: string): Promise<{ kind: string; status: string; planned_at: string | null; pickup_name: string | null } | null> {
  const { data, error } = await supabase.from("pickup_requests").select("kind, status, planned_at, pickup_name, created_at").eq("student_id", student).eq("req_date", today);
  if (error) throw error;
  const rows = (data ?? []) as Json[];
  rows.sort((a, b) => String(b.created_at).localeCompare(String(a.created_at)));
  const r = (rows.find((x) => x.planned_at) ?? rows[0]) as Json | undefined;
  return r ? { kind: String(r.kind), status: String(r.status), planned_at: (r.planned_at as string | null) ?? null, pickup_name: (r.pickup_name as string | null) ?? null } : null;
}

export async function fetchSelfStudent(): Promise<string | null> {
  const me = await uid();
  if (!me) return null;
  const { data } = await supabase.from("students").select("id").eq("user_id", me).limit(1);
  return ((data ?? []) as { id: string }[])[0]?.id ?? null;
}

/* ---------- الفعاليات ---------- */
export const EVT_KIND: Record<string, string> = { get trip() { return t("fam.evtKind.trip"); }, get general() { return t("fam.evtKind.general"); }, get course() { return t("fam.evtKind.course"); }, get exhibition() { return t("fam.evtKind.exhibition"); }, get competition() { return t("fam.evtKind.competition"); } };
export const EVT_STATUS: Record<string, string> = { get draft() { return t("fam.evtStatus.draft"); }, get published() { return t("fam.evtStatus.published"); }, get cancelled() { return t("fam.evtStatus.cancelled"); }, get completed() { return t("fam.evtStatus.completed"); }, get archived() { return t("fam.evtStatus.archived"); } };
export const APP_STATUS: Record<string, string> = { get new() { return t("fam.appStatus.new"); }, get review() { return t("fam.appStatus.review"); }, get info_needed() { return t("fam.appStatus.info_needed"); }, get accepted() { return t("fam.appStatus.accepted"); }, get rejected() { return t("fam.appStatus.rejected"); }, get cancelled() { return t("fam.appStatus.cancelled"); } };
export type FamilyEvent = {
  id: string; kind: string; title: string; description: string | null; status: string; location: string | null; school: string | null;
  student_id: string | null; student: string | null; cancel_reason: string | null; conditions: string | null;
  consent_required: boolean; consent_deadline: string | null; need_emergency: boolean; need_medical: boolean;
  sessions: { starts_at: string; ends_at: string | null; title: string | null }[];
  consent: null | { decision: string; at: string };
};
export type FamilyEvents = { guardian: boolean; events: FamilyEvent[]; courses: { id: string; title: string; description: string | null; school: string | null; location: string | null; trainer: string | null; reg_closes: string | null; sessions: { starts_at: string }[] }[]; apps: { id: string; ref: string | null; item: string; student: string | null; status: string; created_at: string }[] };
export const fetchEvents = () => rpc<FamilyEvents>("evt_family", {});
export const canConsent = (e: FamilyEvent, now = Date.now()) => e.status === "published" && e.consent_required && !!e.student_id && (!e.consent_deadline || new Date(e.consent_deadline).getTime() >= now);
export const giveConsent = (e: FamilyEvent, decision: "approved" | "declined", p: { emergency_name?: string; emergency_phone?: string; medical_ack?: boolean; medical_note?: string }) =>
  rpc<unknown>("evt_consent", { _item: e.id, _student: e.student_id, _decision: decision, _p: p });

/* ---------- التعاميم ---------- */
export type Circular = { id: string; title: string; body: string | null; status: string; created_at: string; published_at?: string | null; version?: number | null; ack_required?: boolean | null; circular_recipients?: { user_id: string; opened_at: string | null; ack_required_version: number | null }[]; circular_acks?: { user_id: string; version: number }[] };
export async function fetchCirculars(schoolId: string): Promise<{ me: string | null; rows: Circular[] }> {
  const me = await uid();
  const { data, error } = await supabase.from("circulars")
    .select("*, circular_recipients(user_id, opened_at, ack_required_version, first_version), circular_acks(user_id, version)")
    .or(`school_id.eq.${schoolId},target_schools.cs.{${schoolId}}`).neq("status", "draft").order("created_at", { ascending: false });
  if (error) throw error;
  return { me, rows: (data ?? []) as unknown as Circular[] };
}
/** يحتاج إقرارًا: نسخة الإقرار المطلوبة لهذا المستلم لم يُقرّ بها بعد. */
export function needsAck(c: Circular, me: string | null): boolean {
  const r = c.circular_recipients?.find((x) => x.user_id === me);
  if (!r?.ack_required_version) return false;
  return !(c.circular_acks ?? []).some((a) => a.user_id === me && a.version >= (r.ack_required_version ?? 0));
}
export const openCircular = (id: string) => rpc<unknown>("open_circular", { _id: id });
export const ackCircular = (id: string) => rpc<unknown>("ack_circular", { _id: id });

/* ---------- طلبات ولي الأمر ---------- */
export const REQ_KIND: Record<string, string> = { get leave() { return t("fam.reqKind.leave"); }, get early_leave() { return t("fam.reqKind.early_leave"); }, get mother_account() { return t("fam.reqKind.mother_account"); }, get withdrawal() { return t("fam.reqKind.withdrawal"); }, get data_change() { return t("fam.reqKind.data_change"); }, get section_change() { return t("fam.reqKind.section_change"); }, get other() { return t("fam.reqKind.other"); } };
export const REQ_STATUS: Record<string, string> = { get review() { return t("fam.reqStatus.review"); }, get processing() { return t("fam.reqStatus.processing"); }, get accepted() { return t("fam.reqStatus.accepted"); }, get rejected() { return t("fam.reqStatus.rejected"); } };
export type FamilyRequest = { id: string; ref: string | null; kind: string; body: string; status: string; response: string | null; rejection_reason: string | null; created_at: string; title?: string | null; date_from?: string | null; date_to?: string | null; students?: { full_name: string } | null };
export async function fetchFamilyRequests(orgId: string): Promise<FamilyRequest[]> {
  const me = await uid();
  if (!me) return [];
  const { data, error } = await supabase.from("family_requests").select("*, students(full_name)").eq("org_id", orgId).eq("requested_by", me)
    .order("created_at", { ascending: false }).order("id").range(0, 49);
  if (error) throw error;
  return (data ?? []) as unknown as FamilyRequest[];
}
export const createFamilyRequest = (student: string, kind: string, body: string) => rpc<unknown>("family_request_create", { _student: student, _kind: kind, _body: body });

/* ---------- الزيارات ---------- */
export const VISIT_STATUS: Record<string, string> = { get pending() { return t("fam.visitStatus.pending"); }, get proposed() { return t("fam.visitStatus.proposed"); }, get confirmed() { return t("fam.visitStatus.confirmed"); }, get rejected() { return t("fam.visitStatus.rejected"); }, get cancelled() { return t("fam.visitStatus.cancelled"); }, get arrived() { return t("fam.visitStatus.arrived"); }, get no_show() { return t("fam.visitStatus.no_show"); }, get completed() { return t("fam.visitStatus.completed"); }, get expired() { return t("fam.visitStatus.expired"); } };
export const VISIT_REASON: Record<string, string> = { get academic() { return t("fam.visitReason.academic"); }, get behavior() { return t("fam.visitReason.behavior"); }, get attendance() { return t("fam.visitReason.attendance"); }, get health() { return t("fam.visitReason.health"); }, get admin() { return t("fam.visitReason.admin"); }, get other() { return t("fam.visitReason.other"); } };
export const VISIT_SOURCE: Record<string, string> = { get school() { return t("fam.visitSource.school"); }, get guardian() { return t("fam.visitSource.guardian"); } };
export type Visit = { id: string; rev: number; school_id: string; student_id: string; student: string | null; guardian?: string | null; section?: string | null; host: string | null; host_subject?: string | null; slot_date: string; slot_time: string; status: string; source: string; reason_cat: string | null; details: string | null; awaiting: string | null; conf_date: string | null; conf_time: string | null; decision_reason: string | null };
export const ACTIVE_VISIT = ["pending", "proposed", "confirmed"];
export async function fetchVisits(schoolId: string): Promise<Visit[]> {
  try { await rpc<unknown>("gv_expire_due", { _school: null }); } catch { /* اختياري كما في المنصة */ }
  return rpc<Visit[]>("gv_list", { _school: schoolId, _view: "mine", _q: null, _status: null, _from: null, _to: null }).then((r) => r ?? []);
}
export const fetchSlots = (schoolId: string, from: string, to: string) => rpc<{ day: string; at: string; free: boolean }[]>("gv_slots", { _school: schoolId, _from: from, _to: to, _exclude: null }).then((r) => r ?? []);
export const createVisit = (p: { student: string; reason: string; details: string; date: string; time: string }) =>
  rpc<unknown>("gv_create", { _p: { source: "guardian", student_id: p.student, reason_cat: p.reason, details: p.details, slot_date: p.date, slot_time: p.time } });
export const visitAction = (v: Visit, action: "confirm" | "decline" | "cancel", reason?: string) => rpc<unknown>("gv_act", { _id: v.id, _action: action, _rev: v.rev, _p: action === "confirm" ? {} : { reason: reason ?? "" } });
/** أفعال ولي الأمر حسب الحالة، كما في صفحة الزيارات بالمنصة. */
export function visitActions(v: Visit): ("confirm" | "decline" | "cancel")[] {
  if (["pending", "proposed"].includes(v.status) && v.awaiting === "guardian") return ["confirm", "decline"];
  return ACTIVE_VISIT.includes(v.status) ? ["cancel"] : [];
}

/* ---------- مرفقات المحادثة (نفس دالة المنصة conv_files) ---------- */
export type ConvFile = { id: string; name: string; mime: string | null; size_bytes: number | null; duration: number | null; storage_path: string | null; created_at: string; message_id: string; seq: number; sender_name: string | null };
export const fetchConvFiles = (conv: string, tab: "images" | "voice" | "files", before: string | null = null) =>
  rpc<ConvFile[]>("conv_files", { _conv: conv, _tab: tab, _before: before, _limit: 30 }).then((r) => r ?? []);

/* ---------- الحضور (نفس دوال المنصة presence_*) ---------- */
export type PresenceInfo = { online: boolean; last_seen: string | null };
export const presenceBeat = (tab: string) => rpc<unknown>("presence_beat", { _tab: tab });
export const presenceEnd = (tab: string) => rpc<unknown>("presence_end", { _tab: tab });
export const fetchPresenceMyConvs = (school: string) =>
  rpc<{ conversation_id: string; online: boolean; last_seen: string | null }[]>("presence_my_convs", { _school: school || null })
    .then((r) => new Map((r ?? []).map((x) => [x.conversation_id, { online: x.online, last_seen: x.last_seen } as PresenceInfo])));
