// Automation shared maps — verbatim from the web sources so Arabic copy and semantics match exactly.
// Sources: smart-school-management/src/components/automation/{lib.ts,page.tsx,access.tsx,channels-tab.tsx,templates.tsx,dashboard.tsx,designer/meta.ts,designer/sim.tsx,designer/groups.tsx}
import type { AuMe, Row } from "../../../api/staff-ops";

// ---- lib.ts ----
export const msFmt = (v?: number | null) => (v == null ? "—" : v >= 60000 ? `${Math.round(v / 60000)} د` : v >= 1000 ? `${(v / 1000).toFixed(1)} ث` : `${v} ms`);

export const can = (me: AuMe | null | undefined, k: string) => !!me && (me.owner || !!me.perms[k]);

export const RULE_ST: Record<string, [string, string, string]> = {
  draft: ["مسودة", "bg-muted text-muted-foreground", "تُعدَّل بحرية، ولا تعمل."],
  validated: ["تم التحقق", "bg-secondary text-secondary-foreground", "اجتازت فحص الخادم؛ المحاكاة هي الخطوة التالية."],
  simulated: ["تمت المحاكاة", "bg-secondary text-secondary-foreground", "جُرّبت على البيانات الحالية دون إرسال؛ جاهزة للإرسال للاعتماد."],
  pending_review: ["بانتظار المراجعة", "bg-warning/15 text-warning-foreground", "متوسطة أو عالية الخطورة؛ تحتاج مراجعة قبل الاعتماد."],
  pending_approval: ["بانتظار الاعتماد", "bg-warning/15 text-warning-foreground", "تنتظر معتمدًا مخوّلًا غير منشئها."],
  needs_changes: ["تحتاج إلى تعديل", "bg-destructive/10 text-destructive", "أُعيدت مع ملاحظات؛ عدّلها ثم أعد التحقق والمحاكاة."],
  rejected: ["مرفوضة", "bg-destructive/10 text-destructive", "رُفضت مع السبب؛ يمكن تعديلها وإعادة إرسالها."],
  approved: ["معتمدة", "bg-primary/10 text-primary", "لها إصدار معتمد، ولا تعمل حتى تفعيلها."],
  paused: ["متوقفة مؤقتًا", "bg-secondary text-secondary-foreground", "سبق تفعيلها ثم أوقفت؛ الإصدار المعتمد محفوظ."],
  active: ["مفعّلة", "bg-primary/15 text-primary", "الإصدار المعتمد يعمل الآن."],
  archived: ["مؤرشفة", "bg-muted text-muted-foreground", "متوقفة ومخفية من القوائم؛ سجلات تنفيذها محفوظة."],
};
export const RISK: Record<string, [string, string, string]> = {
  low: ["منخفضة", "bg-primary/10 text-primary", "إشعار داخلي روتيني في مدرسة واحدة: اعتماد مباشر بعد الإرسال."],
  medium: ["متوسطة", "bg-warning/15 text-warning-foreground", "مهام أو تصعيد أو أولياء أمور أو عدة مدارس: مراجعة ثم اعتماد."],
  high: ["عالية", "bg-destructive/10 text-destructive", "مالية أو موارد بشرية أو مقيدة أو واسعة: لا يعتمدها ولا يفعّلها إلا مدير النظام."],
};
export const JOB_ST: Record<string, [string, string]> = {
  queued: ["بالانتظار", "bg-secondary text-secondary-foreground"], done: ["منفّذة", "bg-primary/15 text-primary"],
  cancelled: ["ملغاة", "bg-muted text-muted-foreground"], dead: ["فاشلة — معزولة", "bg-destructive/10 text-destructive"],
};
export const SCHED: Record<string, string> = {
  event: "فوري عند وقوع الحدث", condition: "عند تحقق الشرط", every_5m: "كل 5 دقائق", every_15m: "كل 15 دقيقة", every_30m: "كل 30 دقيقة",
  hourly: "كل ساعة", daily: "يوميًا", weekly: "أسبوعيًا", monthly: "شهريًا", at: "موعد مخصص", manual: "يدوي", on_change: "فور تغيّر السجلات (خلال دقيقة)",
};
export const AUDIT_ACT: Record<string, string> = {
  save_draft: "حفظ مسودة", approve: "اعتماد إصدار", activate: "تفعيل", deactivate: "إيقاف", run_now: "تشغيل يدوي", retry: "إعادة محاولة",
  kill_switch: "الإيقاف الطارئ", clone: "نسخ قاعدة", archive: "أرشفة", unarchive: "استرجاع من الأرشيف", restore_version: "استرجاع إصدار سابق", settings: "تعديل الإعدادات",
  validate: "تحقق", simulate: "محاكاة", submit: "إرسال للاعتماد", review_pass: "اجتياز المراجعة", return: "إعادة للتعديل", reject: "رفض", create: "إنشاء",
  delegation_create: "منح تفويض", delegation_revoke: "سحب تفويض", policy: "تعديل سياسة الاعتماد", denied: "محاولة وصول مرفوضة", platform_kill: "إيقاف المنصة الطارئ",
};
const ERR: [RegExp, string][] = [
  [/condition no longer true/, "انتهى المسار: لم يعد السجل مطابقًا (مثل إنجاز التكليف)"], [/rule condition false/, "لم يعد شرط القاعدة متحققًا"],
  [/rule inactive\/changed or killed/, "القاعدة أوقفت أو تغيّر إصدارها أو الإيقاف الطارئ مفعّل"], [/school out of scope/, "الفرع خارج النطاق أو موقوف"],
  [/event not ready/, "الحدث لم يعد جاهزًا"], [/approval authority lost/, "أُلغي: لم يعد من اعتمد القاعدة أو فعّلها مخوّلًا"],
];
export const jobError = (e?: string | null) => (e ? ERR.find(([r]) => r.test(e))?.[1] ?? e : "—");
export const DOW = ["الأحد", "الاثنين", "الثلاثاء", "الأربعاء", "الخميس", "الجمعة", "السبت"];

// ---- designer/meta.ts (serverMsg) ----
const SERVER: [RegExp, string][] = [
  [/forbidden|permission denied|42501/, "لا تملك صلاحية هذا الإجراء ضمن نطاق تفويضك"],
  [/simulate the saved rule first/, "احفظ القاعدة ثم تحقق منها وشغّل المحاكاة قبل الإرسال"], [/submit for approval first/, "أرسل القاعدة للاعتماد أولًا"],
  [/no changes to approve/, "لا تغييرات عن الإصدار المعتمد"], [/rule changed since submission/, "تغيّرت القاعدة بعد إرسالها؛ أعد الإرسال"],
  [/rule is not awaiting review/, "القاعدة لا تنتظر المراجعة"], [/rule is not awaiting a decision/, "القاعدة لا تنتظر قرارًا"],
  [/high risk rules are approved by the system manager only/, "القواعد عالية الخطورة يعتمدها مدير النظام فقط"],
  [/high risk rules are activated by the system manager only/, "القواعد عالية الخطورة يفعّلها مدير النظام فقط"],
  [/cannot approve your own or reviewed rule/, "لا يمكنك اعتماد قاعدة أنشأتها أو أرسلتها أو راجعتها"], [/cannot decide on your own rule/, "لا يمكنك مراجعة قاعدتك أو البت فيها"],
  [/separate approver required/, "سياسة المجموعة تشترط معتمدًا غير منشئ القاعدة"], [/submitter delegation ended/, "انتهى تفويض من أرسل القاعدة؛ أعدها للتعديل"],
  [/approval authority ended/, "انتهت صلاحية من اعتمد هذا الإصدار؛ اعتمده من جديد"], [/reason required/, "اكتب السبب (3 أحرف على الأقل)"],
  [/cannot delegate to yourself/, "لا يمكنك تفويض نفسك"], [/user already has full authority/, "هذا المستخدم يملك الصلاحية الكاملة أصلًا"],
  [/not a staff member/, "التفويض للموظفين النشطين في المجموعة فقط"], [/scope exceeds the user's schools/, "النطاق يتجاوز مدارس هذا الموظف"],
  [/end must be after start/, "تاريخ النهاية يجب أن يكون بعد البداية"], [/action not delegable/, "هذا الإجراء لا يُفوَّض"],
  [/choose schools or all/, "اختر مدرسة واحدة على الأقل أو «جميع مدارسه»"], [/already revoked/, "التفويض مسحوب مسبقًا"],
  [/recipient (\w+) already notified by an existing service/, "المستلم «$1» يُبلَّغ أصلًا من خدمة قائمة لهذا الحدث"],
  [/recipient (\w+) not allowed/, "المستلم «$1» غير مؤهل لهذا الحدث"], [/assignee (\w+) not allowed/, "المكلَّف «$1» غير مؤهل لهذا الحدث"],
  [/guardian not allowed/, "لا يُسمح بولي الأمر في هذا الحدث"], [/central events notify the owner only/, "أحداث الإدارة المركزية تُرسل لمدير النظام فقط"],
  [/variables are not allowed in family messages/, "لا يُسمح بالمتغيرات في رسائل أولياء الأمور"], [/variable (\w+) not allowed/, "المتغير «$1» غير مسموح لهذا الحدث"],
  [/message may not contain code or markup/, "الرسالة لا تقبل أكوادًا أو وسومًا أو أقواسًا"], [/schedule (\w+) does not fit this event/, "نوع التشغيل لا يناسب هذا الحدث"],
  [/at needs a future Riyadh time/, "اختر موعدًا مستقبليًا بتوقيت الرياض"], [/tasks need a school event/, "المهام تحتاج حدثًا مدرسيًا"],
  [/too many steps/, "عدد الخطوات يتجاوز 15"], [/too many conditions/, "الشروط تتجاوز 20"], [/nesting too deep/, "التداخل أعمق من المسموح"],
  [/unknown operator|operator .* not valid/, "نوع المقارنة لا يناسب المتغير"], [/number expected|percent 0..100|date YYYY-MM-DD|boolean expected|text expected|unknown status value|one value required|list value required/, "قيمة الشرط غير صالحة لنوع المتغير"],
  [/unknown variable/, "متغير غير معروف لهذا الحدث"], [/name 3..120/, "اسم القاعدة من 3 إلى 120 حرفًا"], [/event not ready/, "الحدث غير جاهز للتشغيل"],
  [/step (\w+) not available/, "الخطوة «$1» غير متاحة في المحرك"], [/archived rule/, "القاعدة مؤرشفة — استرجعها أولًا"], [/approve first/, "اعتمد القاعدة أولًا"],
  [/choose a maintenance category/, "اختر تصنيف صيانة متاحًا"],
  [/this event has no employee/, "هذا الحدث لا يرتبط بموظف لإنشاء خطاب"], [/choose an active letter template/, "اختر قالب خطاب نشطًا"],
  [/choose who may open the report/, "اختر من يطّلع على التقرير"], [/report fields/, "اختر من 1 إلى 12 حقلًا مسجلًا للتقرير"], [/report source not available/, "مصدر التقرير غير متاح"],
  [/field\/value not allowed/, "هذا الحقل أو القيمة غير مسموح لهذا الحدث"], [/grouped mode/, "التجميع لكل مدرسة متاح لمصادر البيانات فقط"],
  [/check every|maximum wait/, "مدة الفحص أو المهلة القصوى خارج الحدود"], [/wait until: choose a date field/, "اختر حقل تاريخ للانتظار"],
  [/choose an approved WhatsApp template/, "اختر قالب واتساب معتمدًا من النوع التشغيلي"], [/map every template variable/, "اربط كل متغيرات القالب بحقول من السجل"],
  [/template variable (\w+) needs a value/, "متغير القالب «$1» يحتاج قيمة"], [/channel (\w+) is not ready/, "هذه القناة غير جاهزة بعد"], [/template set without the WhatsApp channel/, "فعّل قناة واتساب أو احذف القالب"],
  [/escalation uses internal notifications only/, "التصعيد يكون بإشعار داخلي فقط"], [/WhatsApp is not allowed for restricted events/, "واتساب غير مسموح للأحداث المقيدة"],
  [/choose a bus maintenance category/, "اختر تصنيف صيانة باصات"], [/choose a bus/, "اختر الباص"], [/document text/, "نص المستند من 10 إلى 4000 حرف"], [/choose who may open the document/, "اختر من يطّلع على المستند"],
  [/instant reaction is not available/, "التفاعل الفوري غير متاح لهذا المصدر"],
  [/school/i, "الفرع المختار خارج مجموعتك أو غير نشط"],
];
export function serverMsg(m: string): string {
  for (const [r, s] of SERVER) { const x = r.exec(m); if (x) return s.replace("$1", x[1] ?? ""); }
  return m;
}

// ---- page.tsx maps ----
export const EV_ST: Record<string, string> = { tested: "مرتبط ومختبَر", wired: "مرتبط", registered: "بانتظار الربط", blocked: "مغطى بوظيفة قائمة / ممنوع" };
export const AC_ST: Record<string, string> = { ready: "جاهز", registered: "مسجل — غير مفعّل", forbidden: "ممنوع" };
export const SEC_ST: Record<string, string> = { wired: "مرتبط", pending: "بانتظار الربط", excluded: "مستثنى" };
export const DELIV: Record<string, string> = { captured_instant: "يُلتقط فورًا عند الحفظ ويُنفَّذ في الدورة التالية (خلال دقيقة)", scheduled_scan: "فحص حسب توقيت القاعدة" };
export const MANAGE: Record<string, string> = { keep: "تبقى مستقلة", candidate: "مرشحة للإدارة من المركز", later: "لاحقًا بعد اعتماد القسم", engine: "المحرك نفسه" };
const SKIP: Record<string, string> = { "not_allowed": "المستلم غير مخوّل لحظة التنفيذ", "conflict:other_rule_first": "تعارض: قاعدة أعلى أولوية أرسلت للشخص نفسه", "cap:deferred_next_day": "تجاوز الحد اليومي — أُجّل لليوم التالي", "cap:cancelled_after_0_days": "تجاوز الحد — أُلغي (لا تأجيل)", "loop_guard:automated_source": "منع الحلقات: المصدر أنشأه المحرك", "task:no_authorized_assignee": "لا يوجد مكلَّف مخوّل", "review:no_authorized_assignee": "لا يوجد مراجع مخوّل" };
export const skipLabel = (k: string) => SKIP[k] ?? (k.startsWith("not_allowed") ? `${SKIP["not_allowed"]} (${k.split(":")[1]})` : k.startsWith("cap:cancelled") ? "تجاوز الحد بعد مهلة التأجيل — أُلغي وسُجّل" : k);
export const SENS: Record<string, string> = { normal: "عادي", sensitive: "حساس", restricted: "مقيد" };
export const TYPE: Record<string, string> = { number: "رقم", percent: "نسبة", text: "نص", status: "حالة", date: "تاريخ", bool: "نعم/لا", uuid: "معرّف" };

// ---- tabs (page.tsx AU_GROUPS/TAB_PERM) ----
export type AuTab = "overview" | "rules" | "designer" | "approvals" | "events" | "conditions" | "actions" | "schedule" | "simulate" | "monitor" | "failed" | "existing" | "audit" | "channels" | "access" | "settings" | "templates";
export const AU_GROUPS: { l: string; d: string; tabs: { k: AuTab; l: string }[] }[] = [
  { l: "الإدارة", d: "القواعد والاعتماد", tabs: [{ k: "overview", l: "نظرة عامة" }, { k: "rules", l: "قواعد الأتمتة" }, { k: "templates", l: "قوالب الأتمتة الجاهزة" }, { k: "designer", l: "المصمم المرئي" }, { k: "approvals", l: "المراجعة والاعتماد" }] },
  { l: "الأدلة", d: "الأحداث والشروط", tabs: [{ k: "events", l: "دليل الأحداث" }, { k: "conditions", l: "الشروط والمتغيرات" }, { k: "actions", l: "دليل الإجراءات" }, { k: "schedule", l: "الجدولة" }] },
  { l: "التشغيل", d: "التنفيذ والمراقبة", tabs: [{ k: "simulate", l: "المحاكاة والاختبار" }, { k: "monitor", l: "مراقبة التنفيذ" }, { k: "failed", l: "العمليات الفاشلة" }, { k: "existing", l: "الوظائف القائمة" }, { k: "channels", l: "القنوات والرسائل" }, { k: "audit", l: "سجل التدقيق" }] },
  { l: "الضبط", d: "الوصول والإعدادات", tabs: [{ k: "access", l: "الصلاحيات والتفويض" }, { k: "settings", l: "الإعدادات" }] },
];
const TAB_PERM: Record<AuTab, string[] | "owner"> = {
  overview: ["au_view.dashboard"], rules: ["au_view.rules"], designer: ["au_manage.designer"], approvals: ["au_control.review", "au_control.approve", "au_control.reject"],
  events: ["au_view.events"], conditions: ["au_view.conditions"], actions: ["au_view.actions"], schedule: ["au_view.schedule"], simulate: ["au_manage.simulate"],
  monitor: ["au_view.runs"], failed: ["au_view.failed"], existing: ["au_view.jobs"], channels: ["au_view.runs"], audit: ["au_view.audit"], access: "owner", settings: "owner", templates: ["au_view.center"],
};
export const tabAllowed = (me: AuMe | null | undefined, t: AuTab) => { const p = TAB_PERM[t]; return !!me && (me.owner || (p !== "owner" && p.some((k) => can(me, k)))); };
export const allowedGroups = (me: AuMe | null | undefined) =>
  AU_GROUPS.map((g) => ({ ...g, tabs: g.tabs.filter((t) => tabAllowed(me, t.k)) })).filter((g) => g.tabs.length > 0);

// ---- access.tsx ----
export const DST: Record<string, string> = { live: "نشط", scheduled: "مجدول", expired: "منتهٍ", revoked: "مسحوب" };
export const ACTS: [string, string][] = [["notify", "إشعار داخلي"], ["reminder", "تذكير"], ["escalate", "تصعيد"], ["task", "مهمة متابعة"], ["review", "طلب مراجعة"]];
export const ROLE: Record<string, string> = { principal: "مدير مدرسة", vice_principal: "وكيل", teacher: "معلم", dept_head: "رئيس قسم", supervisor: "مشرف", student_affairs: "شؤون الطلاب", counselor: "موجّه", nurse: "التوجيه الصحي", security: "أمن" };

// ---- channels-tab.tsx ----
export const MSG_ST: Record<string, string> = {
  simulated: "محاكاة", queued: "بالانتظار", sending: "جارٍ الإرسال",
  accepted: "قبلها المزود", delivered: "سُلّمت", read: "قُرئت",
  failed: "فشلت", unknown: "غير مؤكدة — لا تُعاد آليًا", cancelled: "أُلغيت",
};
export const READY: Record<string, string> = { ready: "جاهزة", simulation: "محاكاة فقط", not_ready: "غير جاهزة" };

// ---- templates.tsx ----
export const TPL_RISK: Record<string, string> = { low: "منخفض", medium: "متوسط", high: "مرتفع" };
export const TPL_ST: Record<string, string> = { ready: "معتمد", draft: "مسودة", archived: "مؤرشف" };
export const OPS: Record<string, string> = { eq: "يساوي", neq: "لا يساوي", gt: "أكبر من", lt: "أقل من", gte: "أكبر من أو يساوي", lte: "أقل من أو يساوي", contains: "يحتوي", not_contains: "لا يحتوي", in: "ضمن", not_in: "ليس ضمن", between: "بين", empty: "فارغ", not_empty: "غير فارغ", before: "قبل", after: "بعد", within_days: "خلال أيام" };
export const TPL_SCHED: Record<string, string> = { daily: "يوميًا", weekly: "أسبوعيًا", monthly: "شهريًا", condition: "عند تحقق الشرط", on_change: "فور تغيّر السجلات", hourly: "كل ساعة", manual: "يدويًا" };

// ---- dashboard.tsx STEP ----
export const STEP: Record<string, string> = { notify: "إشعار", reminder: "تذكير", escalate: "تصعيد", task: "مهمة", review: "طلب مراجعة", wait: "انتظار", if: "إعادة تحقق", parallel: "فروع متوازية", stop: "إنهاء" };

// ---- designer/groups.tsx (groupLabel + BY) ----
export const BY: [string, string][] = [
  ["role", "حسب الدور"], ["person", "موظف بالاسم"], ["record", "المسؤول المرتبط بالسجل"], ["title", "حسب المسمى الوظيفي"],
  ["category", "حسب التصنيف الوظيفي"], ["dept", "حسب القسم"], ["manager", "المدير المباشر أو ما فوقه"], ["step", "مستلمو خطوة سابقة"],
];
export const groupLabel = (via: string) => { const f = via?.startsWith("fallback:"); const k = f ? via.slice(9) : via; return (f ? "بديل: " : "") + (BY.find((b) => b[0] === k)?.[1] ?? k); };

// ---- designer/sim.tsx ----
export const SIM_STEP: Record<string, string> = { notify: "إشعار", reminder: "تذكير", escalate: "تصعيد", task: "مهمة", review: "طلب مراجعة" };
export const SIM_EXCL: Record<string, string> = { outside_scope: "خارج نطاق المدارس المختارة", condition_false: "الشرط غير متحقق" };
export const simRC = (r: Row | null | undefined, c: string) => ((r?.recipients ?? []) as Row[]).find((x) => x.code === c)?.label ?? c;
