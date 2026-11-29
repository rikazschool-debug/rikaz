# خطة بناء أقسام الكادر الإداري (14 مسارا متوازيا)
قاعدة البداية: develop عند commit 3e90ac0 أو أحدث. المراجع: docs/STAFF_ROLES_INVENTORY.md وdocs/STAFF_SECTIONS_INVENTORY.md. مصدر الحقيقة للويب: المستودع rikazschool-debug/smart-school-management (يُنسخ محليا ويُقرأ فقط).

## 1) قواعد عامة
- JS فقط (لا حزم native جديدة، لا تعديل app.json/eas.json/android/ios). لا RPC ولا RLS ولا migrations: إن احتاج قسمك شيئا غير موجود في الويب فاكتب blocker ولا تخترعه.
- لا تدفع إلى develop أبدا. فرعك: ws/NN-name من develop. الدمج والـOTA للمُدمِج فقط.
- لا تعدّل ملفات غيرك. التعارض الوحيد المسموح: سطر واحد لكل قسم في src/screens/staff/registry.ts (NATIVE_SCREENS).
- كل شاشة تتبع الويب حرفيا: الحقول، الحالات، التدفق، النصوص العربية، الإجراءات، وتقسيم الصلاحيات (عرض مقابل إنشاء/تعديل/اعتماد/حذف). اكتب في رأس الملف: مصدر الويب + مفاتيح الصلاحيات المستخدمة.
- كل قراءة/كتابة عبر RPC/جدول موجود كما يستعمله الويب (نفس الاستعلام). الخادم هو الحكم؛ الواجهة تخفي/تعطّل فقط.

## 2) عقد المكوّنات المشتركة (يجب استعمالها، لا تبتكر بدائل)
src/components/staff/StaffKit.tsx
- StaffRow {icon, tone, title, lines[], chips[], onPress?, children=أزرار}: بطاقة صف (مربع أيقونة + نص + شارات).
- StaffActions: صف أزرار؛ StaffBtn {title,onPress,variant: primary|secondary|ghost,disabled} زر ارتفاع 40.
- StaffList {loading,error,rows,emptyTitle,onRetry,render}: حالات التحميل/الخطأ/الفراغ.
- useRunner() → {busy, run(fn, okMsg, after), node}: تنفيذ كتابة مع رسالة نجاح/خطأ عربية.
- useStaffAsk() → {askText({title,label,numeric?,required?}), confirm(title,msg,okLabel), node}: أوراق سفلية بدل نوافذ النظام (ممنوع Alert/Alert.prompt).
- clock(iso): وقت الرياض.
من النظام الحالي: SSubPage (صفحة فرعية بشريط علوي)، SSection، SCard، SBadge، SWell، SChips/SPillTabs، SSearch، DataState، Notice، TextField، DateField/TimeField (منتقي التاريخ والوقت)، useChoose (ورقة اختيار)، TTile.
الأرقام والجوال والهوية داخل نص عربي: غلّفها بـ \u2066 … \u2069.
الصلاحيات: src/hooks/useStaffCan.ts → {role, perms, any(...keys), approveAttendance, gate}؛ src/lib/staffCaps.ts للدوال الصرفة؛ وuseAuth().perms هي خريطة perm_my_school المسطحة ("hr_leave.approve": true). أضف دوال القسم في ملف staffCaps خاص بك (src/lib/staffCaps.<ws>.ts) بنفس منطق الويب (الدور الافتراضي + المنح − bt_*). عرض فقط: اخفِ أزرار الكتابة واعرض Notice «عرض فقط».
التصميم: بطاقات بيضاء ناعمة، Tajawal، أحجام معتدلة (عنوان 14.5، وصف 12.5)، مربعات أيقونات ملوّنة، RTL، لا ألوان خارج T/ SKit.
سجل الشاشات: src/screens/staff/registry.ts: NATIVE_SCREENS[StaffKey] = مكوّن بخاصية onBack فقط. المفاتيح والتسميات في src/lib/staffNav.ts (أضف مفتاحا جديدا عبر المُدمِج).
الاختبار البصري: harness/README.md (طبّق تعديلات index.js وmetro.config.js يدويا لأن patch قديم، ولا تلتزم بهما) وأضف حالاتك في ملف src/harness/<ws>.cases.tsx ولا تعدّل Preview.tsx؛ صوّر بـ harness/shot.sh وقارن بالويب.

## 3) المسارات (كل مسار يملك مجلدين فقط: src/screens/staff/<ws>/** و src/api/staff-<ws>.ts)
1 students: الطلاب، أولياء الأمور، الوسوم، طلبات ولي الأمر، family_requests. ويب: students.tsx, guardians.tsx, tags.tsx, family-requests.tsx, child.$id.tsx. صلاحيات: people_family.view|edit, people.*, people_identity.
2 teachers: الكادر التعليمي والإداري (دليل + ملف)، الهويات. ويب: teachers.tsx. صلاحيات: people_staff.view|edit, people_identity.view|edit.
3 academic: الإعداد الأكاديمي، المقررات وإسنادها، النتائج، أرشيف الدرجات. ويب: academic.tsx, courses.tsx, results.tsx, grades.tsx. صلاحيات: academic_*.view|edit, course_setup.*, course_assignments.*.
4 schedule: الجدول المدرسي (عرض/إدارة)، البدلاء، school-day. ويب: schedule.tsx, substitutions.tsx, school-day.tsx. صلاحيات: school_schedule.view, schedule_*.*, bt_schedule.
5 comm: التعاميم، المجموعات، إدارة المجموعات، ضبط المحادثات، الإشعارات (hub)، notice. ويب: circulars.tsx, communication.tsx, chat-settings.tsx, hub.tsx, notice.$id.tsx. صلاحيات: circulars.publish, groups.create, chat_settings.*, notices.view|draft|send, hub_meetings.*.
6 admin: التكليفات والطلبات والنماذج، المناوبات، الاجتماعات بنطاق الإدارة، التقويم. ويب: admin.*.tsx. صلاحيات: admin_tasks/requests/forms.*, meetings.organize, duties.
7 events: الفعاليات (رحلات/عامة/دورات/نماذج)، الزيارات العائلية، استقبال ولي الأمر، التعاون والمكتبة. ويب: events.tsx, family-visits.tsx, collaboration.tsx. صلاحيات: evt_*.*, guardian_visits.*.
8 eval: التقييم الشامل، الزيارات الصفية، الإشراف التربوي، التقارير ومنشئ التقارير والتقارير التلقائية. ويب: evaluation.tsx, visits.tsx, supervision*.tsx, reports.tsx, auto-reports.*.tsx. صلاحيات: ev_*.*.
9 care: الصحة المدرسية، التوجيه الطلابي، رعاية الموهوبين، الخطط العلاجية (نطاق الإدارة). ويب: health.*.tsx, student-guidance.tsx, gifted-care.tsx, remedial-plans.tsx. صلاحيات: health.*, student_guidance/gifted_care/remedial_plans.view|record|manage.
10 admissions: القبول والتسجيل، الوثائق والعقود، الخريطة المدرسية. ويب: admissions.tsx, org-docs.tsx, school-map.tsx. صلاحيات: admissions.* (ad_me), org_docs.*.
11 hr-a: الموارد البشرية (1): ملفات الموظفين، العقود، المستندات، الخطابات، التوظيف، الأداء، التدريب. ويب: hr.tsx, hr_.contracts/documents/letters/recruit/performance/training.tsx. صلاحيات: hr_employees, hr_contracts, hr_documents, hr_letters, hr_recruit, hr_performance (hr_me).
12 hr-b: الموارد البشرية (2): الإجازات، حضور الموظفين، القرارات والمستحقات، المسير، العهد العينية، السكن، التأمين، التقارير، team-leave، الافتتاح. ويب: hr_.leave/attendance/money(opening)/payroll/assets/housing/insurance/reports.tsx, team-leave.tsx. صلاحيات: hr_leave, hr_attendance, hr_money, hr_payroll, hr_assets, hr_housing, hr_insurance, hr_reports.
13 finance: المشتريات والعهد، المالية، المحاسبة. ويب: procurement.tsx, finance.tsx, accounting.tsx. صلاحيات: procurement.* (pc_me), student_finance.view.
14 ops: صيانة المدارس، صيانة الباصات، حركة النقل، خدمة العملاء والدعم وواتساب، المكالمات، الأتمتة. ويب: maintenance.tsx, bus-maintenance.tsx, transport.tsx, operations.tsx, support.tsx, calls.tsx, automation.tsx. صلاحيات: maint_school/maint_bus.* (mt_me), customer_service.handle, support.*, calls.*, au_view.center (au_me).
المُدمِج (أنا): StaffShell، registry، staffNav، قراءة القدرات (pc_me/mt_me/ad_me/au_me/hr_me/evt_caps/ev_me) وتحويل حسابات التشغيل (opsOnly/central) إلى StaffShell، الدمج، التحقق، التسريب، الـOTA.

## 4) بروتوكول الفروع
- git clone بالرمز من vault فقط (الرمز لا يظهر في محادثة)؛ git checkout -b ws/NN-name <commit>.
- التزامات صغيرة، [skip eas] في كل رسالة. قبل التسليم: npx tsc --noEmit و npx jest و(إن أمكن) لقطة harness لكل شاشة وحالة عرض فقط.
- ادفع ws/NN-name فقط، ثم أبلغ: الفرع، آخر sha، الأقسام المنجزة/الناقصة، مفاتيح الصلاحيات المستعملة، فروق عن الويب، أي RPC/RLS ناقص.
- المُدمِج يدمج فرعا واحدا في الوقت إلى develop (rebase/merge)، يشغّل tsc وjest وexport وفحص التسريب، ثم OTA واحد، ثم يطلب من المسارات التالية إعادة الأخذ من develop.
- صلاحية GitHub: رمز بصلاحية Contents:write على rikazschool-debug/rikaz فقط (fine-grained)، يُسلَّم لكل مبرمج عبر vault write-file (ملف) أو vault link ولا يُرسل نصا. ملاحظة: الرمز لا يقيّد الدفع لفرع بعينه، فالانضباط قاعدة: الدفع إلى ws/* فقط، والمراجعة ترفض أي شيء على develop خارج المُدمِج.

## 5) قائمة المراجعة (لكل فرع قبل الدمج)
التصميم: StaffKit فقط؛ لا Alert؛ أوراق سفلية؛ منتقي تاريخ DateField؛ Tajawal؛ أحجام معتدلة؛ حالات تحميل/خطأ/فراغ؛ عزل الأرقام LTR؛ لقطة RTL بعرض 390 مقابل الويب.
الأدوار: القسم يعمل لكل دور يملكه في NAV_BY_ROLE + منح المالك؛ يختفي لمن حُجب بـbt_*؛ حسابات التشغيل (role=teacher بلا سجل معلم) تفتحه بقدرتها.
الصلاحيات: كل زر كتابة محكوم بمفتاح الويب الدقيق؛ عرض فقط بلا أزرار ولا نماذج؛ النطاق (own/assigned/branch/org) كما في الويب؛ لا اعتماد على الواجهة لأمان (الخادم يحكم).
الدقة: الحقول والحالات والتسميات والتدفق مطابقة للويب؛ الأخطاء عربية؛ لا بيانات وهمية؛ لا أسرار؛ لا تعديل خارج الملكية؛ لا مكتبات جديدة؛ tsc وjest ناجحان.
