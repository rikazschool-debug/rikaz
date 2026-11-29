/* HARNESS ONLY (dev): renders ws/09 care screens with canned RPC data. Hash: #case~tap text 1|tap text 2 (taps by visible text, in order). */
import "../theme/installScale";
import React, { useEffect } from "react";
import { ScrollView, View } from "react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { Tajawal_400Regular, Tajawal_500Medium, Tajawal_700Bold, Tajawal_800ExtraBold, useFonts } from "@expo-google-fonts/tajawal";
import { FontSetContext, READEX } from "../theme/fontSet";
import { AuthPreviewContext } from "../hooks/useAuth";
import { StaffHealth } from "../screens/staff/care/StaffHealth";
import { StaffGuidance } from "../screens/staff/care/StaffGuidance";
import { StaffRemedial } from "../screens/staff/care/StaffRemedial";
import { StaffGifted, FamilyGifted } from "../screens/staff/care/StaffGifted";

const noop = () => undefined;
const plan = (over: Record<string, unknown> = {}) => ({
  id: "p1", kind: "student_plan", category: "math", student_id: "st1", teacher_id: null, course_id: "c1", person: "نورة العتيبي", course: "الرياضيات — 3/أ", title: "خطة علاجية — الرياضيات", description: "تخطئ في توحيد المقامات قبل الجمع في 4 من 5 مسائل",
  record_date: "2026-11-10", due_date: "2026-12-10", goals: ["تجمع كسرين مختلفي المقام", "تحل 5 مسائل كسور بدقة"], shared: true, status: "active", rev: 3, can_edit: true, can_ack: false, priority: "high", area: "small_group", actions: "جلسة أسبوعية يوم الأحد", level: "school", rating: null,
  followups: [{ id: "f1", goal_index: 0, completed: true, note: "", actor_name: "أ. خالد", created_at: "2026-11-20T08:00:00Z", mark: "activity" }],
  plan: { skills: ["جمع الكسور مختلفة المقامات"], unit: "الوحدة الثانية", strengths: "تتقن جدول الضرب", evidence: ["diagnostic"], baseline: { type: "count", score: "1", total: "5" }, notes: "", share: { goals: true, home: false, dates: true, progress: false, home_notes: false },
    goal_details: [{ skill: "جمع الكسور", baseline: "1 من 5", target: "4 من 5", mastery: "4 من 5 في جلستين", activity: "تدريب موجه", strategy: "النمذجة", resources: "بطاقات", owner: "معلم المقرر", start: "2026-11-10", review: "2026-11-24", end: "2026-12-10", verify: "اختبار قصير", evidence: "" }, { skill: "", baseline: "", target: "5", mastery: "5", activity: "ورقة عمل", strategy: "", resources: "", owner: "", start: "", review: "", end: "", verify: "اختبار", evidence: "" }] },
  sessions: [{ id: "s1", goal_index: 0, session_date: "2026-11-17", activity: "تدريب موجه على 5 مسائل", achieved: "حلت 3 مسائل بمساعدة", note: "", actor_name: "أ. خالد", created_at: "2026-11-17T08:00:00Z" }],
  measures: [{ id: "m1", goal_index: 0, phase: "pre", scale: "count", score: 1, total: 5, level: "", scale_label: "", tool: "اختبار قصير", sample: 5, measured_on: "2026-11-10", note: "", actor_name: "أ. خالد", created_at: "2026-11-10T08:00:00Z" }, { id: "m2", goal_index: 0, phase: "formative", scale: "count", score: 3, total: 5, level: "", scale_label: "", tool: "اختبار قصير", sample: 5, measured_on: "2026-11-24", note: "", actor_name: "أ. خالد", created_at: "2026-11-24T08:00:00Z" }],
  evidence: [{ id: "e1", goal_index: 0, session_id: null, title: "ورقة الاختبار القصير", note: "", kind: "upload", link_type: null, link_id: null, shared: false, actor_name: "أ. خالد", created_at: "2026-11-24T08:00:00Z", files: [{ id: "x", name: "ورقة.pdf", mime: "application/pdf", size: 1000, path: "p" }] }],
  events: [{ action: "create", details: {}, created_at: "2026-11-10T08:00:00Z", actor_name: "أ. خالد" }], acks: [], home_notes: [], goals_done: 1, mastered: 0, ...over,
});
const planRow = (id: string, status: string, person: string) => ({ ...plan({ id, status, person }), skill: "جمع الكسور", responsible: "أ. خالد", section_label: "3/أ", next_date: "2026-12-02", last_session: "2026-11-17", attention: id === "p2" });
const nom = (id: string, status: string, student: string) => ({ id, no: 12, student_id: "st" + id, student, csmart: "1042", grade: "الثالث", section: "أ", stage: "الابتدائية", domains: ["intellectual", "creative"], indicators: [{ domain: "intellectual", note: "يحل مسائل متقدمة بسرعة", date: "2026-11-12" }], indicator_count: 1, source: "teacher", status, request_note: null, decision_reason: null, nominator: "أ. هدى", mine: true, decider: null, decided_at: null, rev: 1, updated_at: "2026-11-12T08:00:00Z", year: "1448" });
const gplan = { id: "gp1", no: 3, kind: "individual", title: "خطة إثراء الرياضيات", domain: "intellectual", strengths: "تفكير منطقي", need: "تحدٍّ يناسب قدراتها", resources: "مواد إثرائية", outputs: "مشروع", owner_name: "أ. هدى", start_date: "2026-11-01", end_date: "2026-12-30", goals: [{ text: "تنجز مشروعًا رياضيًا", criteria: "عرض أمام الصف", owner: "المعلمة", due: "2026-12-20" }], activities: [{ type: "applied", title: "مشروع تطبيقي" }], status: "running", close_result: null, rev: 2, students: [{ id: "st1", name: "نورة العتيبي", goal_status: { "0": { status: "progress" } }, acts_done: [], last: "2026-11-20" }], followups: [{ id: "gf1", student_id: "st1", on_date: "2026-11-20", feedback: "تقدم جيد", student_note: null, changes: [], by: "أ. هدى" }] };
const gprog = { id: "pg1", no: 1, kind: "school", title: "معسكر الرياضيات", domain: "intellectual", organizer: "المدرسة", audience: "الصف الثالث", description: "برنامج إثرائي", owner_name: "أ. هدى", starts_on: "2026-12-05", ends_on: "2026-12-07", apply_by: "2026-12-01", seats: 20, needs_consent: true, source_url: null, verified_on: null, status: "open", rev: 1, counts: { total: 1, approved: 1, registered: 0, attending: 0, completed: 0, consent_pending: 1 }, participants: [{ student_id: "st1", name: "نورة العتيبي", grade: "الثالث", section: "أ", nom: "approved", reg: "none", att: "none", done: "none", consent: "pending", consent_at: null, ack_at: null }] };
const gwork = { id: "w1", no: 1, kind: "achievement", title: "المركز الثاني في أولمبياد الرياضيات", domain: "intellectual", description: "", supervisor: "أ. هدى", stages: [{ title: "التسجيل", done: true }], outputs: null, event_name: "أولمبياد الرياضيات", organizer: "الإدارة", event_date: "2026-11-15", level: "district", result: "المركز الثاني", program_id: null, program: null, links: [], verify: "pending", verify_note: null, verifier: null, verified_at: null, by: "أ. هدى", rev: 1, members: [{ student_id: "st1", name: "نورة العتيبي", role: null }], files: [] };
const gstu = [{ id: "st1", name: "نورة العتيبي", csmart: "1042", grade: "الثالث", section: "أ", stage: "الابتدائية", domains: ["intellectual"], care: "active", last: "2026-11-20" }];
const opts = { stages: [{ id: "g", name: "الابتدائية" }], grades: [{ id: "gr", name: "الثالث", stage_id: "g" }], sections: [{ id: "se", name: "3/أ", grade_id: "gr" }], courses: [{ id: "c1", name: "الرياضيات", section_id: "se" }], teachers: [{ id: "t1", name: "أ. خالد" }] };
const evG = [{ id: "ev1", title: "عينة كتابة", note: "", doc_type: "work_sample", actor_name: "أ. هدى", created_at: "2026-11-20T08:00:00Z", files: [{ id: "f1", path: "p", name: "عينة.pdf" }] }];
const refD = (status: string, over: Record<string, unknown> = {}) => ({ ...plan({ id: "r1", status, person: "نورة العتيبي", kind: "referral", can_edit: false }), kind: "referral", ref_no: "REF-0012", category: "academic", title: "تعثر في القراءة", description: "تتعثر في قراءة النصوص القصيرة وتتجنب القراءة الجهرية", goals: [], plan: { observed_on: "2026-11-20", context: "class", frequency: "repeated", prior_support: "جلسة تقوية داخل الفصل", case_id: null, request_note: status === "needs_info" ? "أضف مثالًا مكتوبًا" : undefined }, events: [{ action: "create", details: { status: "sent" }, created_at: "2026-11-20T08:00:00Z", actor_name: "أ. هدى" }], evidence: evG, ...over });
const caseD = { ...plan({ id: "c1", status: "open", person: "ماجد الحربي", kind: "case", can_edit: true }), kind: "case", ref_no: "CASE-0007", category: "academic", title: "تعثر دراسي", description: "انخفاض مستوى التحصيل خلال الفصل", goals: ["يرفع نسبة حضوره إلى 90%"], plan: { track: "school", facts: "تأخر في ثلاث مواد", assessment: "يحتاج دعمًا", strengths: "متعاون", supports: "متابعة أسبوعية", goal_details: [{ actions: "جلسة أسبوعية", indicator: "حضور 90%", due: "2026-12-20", progress: "progress" }] }, sessions: [{ id: "s1", activity: "جلسة أولى", session_date: "2026-11-18", status: "done", mode: "individual", group_id: null, topic: "التعارف", start_time: "10:00", place: "غرفة التوجيه", next_step: "", reason: "", achieved: "تعارف", note: "", goal_index: 0, actor_name: "أ. خالد" }], evidence: evG, shares: [], events: [], followups: [] };
const gboard = { new_referrals: 1, in_triage: 0, needs_info: 1, accepted: 2, open_cases: 3, due_today: 1, overdue: 1, urgent: 0, items: [{ id: "r1", kind: "referral", ref_no: "REF-0012", status: "sent", due_date: null, priority: "normal", person: "نورة العتيبي", reason: "تعثر في القراءة" }, { id: "c1", kind: "case", ref_no: "CASE-0007", status: "open", due_date: "2026-12-01", priority: "high", person: "ماجد الحربي", reason: "تعثر دراسي" }] };
const gstats = { suppressed: true, referrals: 8, referrals_by_status: { sent: 3, accepted: 5 }, cases_opened: 4, cases_by_status: { open: 3, closed: 1 }, cases_by_category: { academic: 2, social: -1 }, closed_by_outcome: { none: 1 }, sessions_done: 14, sessions_missed: 2, group_sessions: 3, goals_achieved: 2, programs_by_kind: { preventive: 2 }, programs_by_status: { planned: 1 }, participants: 40, by_month: [{ month: "2026-10", cases: 2, sessions: 5 }] };
const gop = { today: "2026-11-29", cases: [{ id: "c1", ref_no: "CASE-0007", person: "ماجد الحربي", status: "open", category: "academic", record_date: "2026-10-12", due_date: "2026-12-01", overdue: false, outcome: null, sessions_done: 3, sessions_missed: 1, last_session: "2026-11-18", next_session: null, goals_total: 2, goals_achieved: 1, goals: [] }], referrals: [{ id: "r1", ref_no: "REF-0012", person: "نورة العتيبي", status: "sent", record_date: "2026-11-20", waiting: 9 }] };
const base: Record<string, unknown> = {
  health_today: { doses: [{ med_id: "d1", student_id: "st1", student: "نورة العتيبي", name: "فنتولين", dose: "بخة", time: "10:00", given: false }], visits_today: 3, sent_home_today: 1, recent: [{ id: "r", student_id: "st1", student: "ماجد", kind: "visit", summary: "صداع", at: "2026-11-29T06:00:00Z" }], can_record: true, can_manage: true, can_export: true },
  health_students: [{ id: "st1", name: "نورة العتيبي", national_id: "1099", section: "3/أ", blood: "O+", allergies: "الفول السوداني", conditions: [{ name: "ربو", severity: "moderate" }], meds: 1, school_meds: 1, last_event: "2026-11-20", has_file: true }],
  edu_guidance_me: { counselor: true, can_refer: true, can_export: true, stats: true, stats_export: true },
  edu_stats: { total: 6, open: 4, overdue: 1, urgent: 1, this_month: 3, shared: 2, avg_rating: null, goals_total: 10, goals_done: 6, people: 5, by_status: {}, by_category: {}, by_priority: {}, by_area: {}, by_month: [], top_people: [], goals_mastered: 3, active: 4, attention: 1, closed: 1, mine: 2, by_outcome: { achieved: 1 } },
  edu_plan_filters: opts,
 edu_pool: [{ id: "st1", name: "نورة العتيبي", csmart: "1042", section_id: "se", section: "أ", grade_id: "gr", grade: "الثالث", stage_id: "g", stage: "الابتدائية" }], edu_courses: [{ id: "c1", name: "الرياضيات — 3/أ" }],
  edu_guidance_board: gboard, edu_guidance_stats: gstats, edu_guidance_report: gop, edu_prog_list: { can_edit: true, today: "2026-11-29", rows: [{ id: "pr1", title: "حملة الانضباط", kind: "preventive", domain: "behavioral", target: "الصف الأول", objectives: "", activities: "", indicator: "انخفاض التأخر", start_date: "2026-10-01", end_date: "2026-11-30", status: "planned", outcome: null, participants: null, rev: 1 }] }, edu_access_view: [], edu_guidance_export_log: null,
  edu_find: (a: Record<string, unknown>) => (a["_kind"] === "referral" ? { total: 1, can_create: true, rows: [{ ...refD("sent"), ref_no: "REF-0012" }] } : a["_kind"] === "case" ? { total: 1, can_create: true, rows: [{ ...caseD, ref_no: "CASE-0007" }] } : { total: 3, can_create: true, can_export: true, rows: [planRow("p1", "active", "نورة العتيبي"), planRow("p2", "review", "ماجد الحربي"), planRow("p3", "draft", "ريم القحطاني")] }),
  edu_detail: (a: Record<string, unknown>) => (a["_id"] === "r1" ? refD("sent") : a["_id"] === "c1" ? caseD : plan()),
  gt_targets: [{ id: "se", section: "أ", grade_id: "gr", grade: "الثالث", stage: "الابتدائية" }], edu_evidence_links: [{ id: "h1", title: "واجب الكسور", type: "homework" }],
  gt_student_file: { student: gstu[0], coord: true, nominations: [{ id: "1", no: 12, domains: ["intellectual"], status: "approved", decision_reason: "تفوق ملحوظ", year: "1448", indicator_count: 2 }], measures: [{ id: "m", name: "مقياس موهبة", issuer: "جهة معتمدة", taken_on: "2026-10-01", result: "فوق المتوسط", verified: true, note: null, by: "أ. هدى" }], plans: [{ id: "gp1", no: 3, title: "خطة إثراء الرياضيات", status: "running", goals: 2, activities: 3, achieved: 1, acts_done: 2, last: "2026-11-20" }] },
  gt_family: { viewer: "guardian", domains: ["intellectual"], can_send: true, plans: [{ id: "gp1", title: "خطة إثراء الرياضيات", kind: "individual", domain: "intellectual", status: "running", start_date: "2026-11-01", end_date: "2026-12-30", owner_name: "أ. هدى", goals: [{ text: "تنجز مشروعًا رياضيًا", due: "2026-12-20", status: "progress" }], activities: [{ title: "مشروع تطبيقي", type: "applied", done: true }], close_result: null }], programs: [{ id: "pg1", title: "معسكر الرياضيات", kind: "school", organizer: null, starts_on: "2026-12-05", ends_on: null, apply_by: "2026-12-01", status: "open", needs_consent: true, source_url: null, verified_on: null, reg: "none", att: "none", done: "none", consent: "pending", consent_at: null, ack_at: null }], works: [], notes: [{ id: "n1", kind: "note", body: "يحب الرياضيات كثيرًا في البيت", url: null, by_role: "guardian", status: "pending", review_note: null, at: "2026-11-25T08:00:00Z" }] },
  gt_me: { coord: true, viewer: true, nominate: true }, gt_nom_list: [nom("1", "sent", "نورة العتيبي"), nom("2", "approved", "ماجد الحربي")], gt_plan_list: [gplan], gt_prog_list: [gprog], gt_work_list: [gwork], gt_students: gstu,
};
const OVER: Record<string, Record<string, unknown>> = {
  "rm-view": { edu_find: { total: 1, can_create: false, can_export: false, rows: [planRow("p1", "active", "نورة العتيبي")] }, edu_detail: plan({ can_edit: false }) },
  "gf-view": { gt_me: { coord: false, viewer: true, nominate: false } },
  "gf-nom": { gt_me: { coord: false, viewer: false, nominate: true } },
  "gd-ref": { edu_guidance_me: { counselor: false, can_refer: true, can_export: false, stats: false, stats_export: false }, edu_detail: refD("needs_info", { can_edit: true }) },
  "fm-st": { gt_family: { ...(base["gt_family"] as object), viewer: "student", can_send: false } },
  "gd-view": { edu_guidance_me: { counselor: false, can_refer: false, can_export: false, stats: true, stats_export: false } },
};
let CASE = "";
const realFetch = globalThis.fetch;
globalThis.fetch = ((input: RequestInfo | URL, init?: RequestInit) => {
  const url = String(typeof input === "string" ? input : (input as Request).url ?? input);
  const m = url.match(/\/rest\/v1\/rpc\/(\w+)/);
  if (m) {
    let args: Record<string, unknown> = {};
    try { args = JSON.parse(String(init?.body ?? "{}")); } catch { /* none */ }
    let v = (OVER[CASE] ?? {})[m[1]!] ?? base[m[1]!];
    if (typeof v === "function") v = (v as (a: Record<string, unknown>) => unknown)(args);
    return Promise.resolve(new Response(JSON.stringify(v ?? null), { status: 200, headers: { "content-type": "application/json" } }));
  }
  if (/\/rest\/v1\//.test(url)) return Promise.resolve(new Response("[]", { status: 200, headers: { "content-type": "application/json" } }));
  return realFetch(input as never, init);
}) as typeof fetch;

const ctx = (role: string) => ({ key: "s", role, personName: "عبدالله الراشد", orgId: "o", orgName: "مدرسة الاختبار", schoolId: "1", schoolName: "مدرسة الاختبار", departmentId: null, title: role });
const wrap = (role: string, node: React.ReactNode, perms: Record<string, boolean> | null = null) => { const c = ctx(role); return <FontSetContext.Provider value={READEX}><AuthPreviewContext.Provider value={{ fullName: "عبدالله الراشد", contexts: [c], active: c, perms, chooseContext: async () => {}, contextsLoading: false, contextsError: false, reloadContexts: async () => {}, signOut: async () => true } as never}><View style={{ flex: 1, backgroundColor: "#F3F9F6" }}>{node}</View></AuthPreviewContext.Provider></FontSetContext.Provider>; };

const Screen: React.FC<{ name: string }> = ({ name }) => {
  CASE = name;
  const k = name.split("-")[0];
  if (k === "hl") return wrap("nurse", <StaffHealth onBack={noop} />);
  if (k === "gd") return wrap("counselor", <StaffGuidance onBack={noop} />);
  if (k === "rm") return wrap("teacher", <StaffRemedial onBack={noop} />);
  if (k === "fm") return wrap("counselor", <ScrollView contentContainerStyle={{ padding: 16, gap: 10 }}><FamilyGifted studentId="st1" /></ScrollView>);
  if (k === "gf") return wrap("counselor", <StaffGifted onBack={noop} />);
  return <View />;
};
function useTaps(steps: string[]) {
  useEffect(() => {
    if (typeof document === "undefined" || !steps.length) return undefined;
    let i = 0;
    const t = setInterval(() => {
      if (i >= steps.length) { clearInterval(t); return; }
      const label = steps[i]!;
      const res = document.evaluate(`//*[normalize-space(text())="${label}" or @aria-label="${label}"]`, document, null, XPathResult.ORDERED_NODE_SNAPSHOT_TYPE, null);
      const el = res.snapshotLength ? (res.snapshotItem(0) as HTMLElement) : null;
      if (el) { el.click(); i += 1; }
    }, 900);
    return () => clearInterval(t);
  }, []);
}
export default function CarePreview() {
  const [ok, err] = useFonts({ Tajawal_400Regular, Tajawal_500Medium, Tajawal_700Bold, Tajawal_800ExtraBold });
  const raw = typeof window !== "undefined" ? decodeURIComponent(window.location.hash.replace("#", "")) : "";
  const [name, taps] = raw.split("~");
  useTaps(taps ? taps.split("|") : []);
  return <SafeAreaProvider><View style={{ flex: 1 }} {...({ dir: "rtl" } as object)}>{ok || err ? <Screen name={name ?? ""} /> : <View />}</View></SafeAreaProvider>;
}
