# حصر الحسابات والأدوار الكامل (منصة ركاز ← التطبيق)   29 نوفمبر 2026
المصدر: smart-school-management (src/lib/roles.ts، src/lib/ops-staff.ts، src/lib/demo-accounts.ts، src/components/hr/shared.tsx، migrations perm_roles/perm_role_grants وperm catalog). لم أصل لقاعدة الإنتاج: الأدوار المخصصة التي أنشأها المالك داخل كل مجموعة تظهر فقط عبر RPC، وغير مقروءة من الكود.

## البنية (مهم)
الحساب = عضوية بدور أساسي من 12 قيمة في enum app_role (+ platform_admin خارج الـenum) ثم **قوالب صلاحيات** (جدول perm_roles) و**منح فردية** (perm_role_grants / perm_my_school) تُسند فوق الدور الأساسي. الأدوار التي ذكرها المستخدم (مشتريات، صيانة، متابعة صيانة...) ليست قيم enum، بل قوالب على عضوية role=teacher بدون سجل معلم ("موظف تشغيل" opsOnly). لذلك حدّها الصحيح في التطبيق: الدور الأساسي + perms + قدرات RPC (pc_me, mt_me, ad_me, au_me, hr_me, evt_caps, ev_me)، وليس شاشة لكل قالب. المالك يستطيع أيضا إنشاء قوالب مخصصة غير محدودة (perm_roles بـorg_id)، فالتغطية العامة تحتاج بناء كل قسم والاعتماد على الصلاحيات.

## أ) الأدوار الأساسية (13)
| المفتاح | الاسم | الأقسام الافتراضية | حالة التطبيق |
|---|---|---|---|
| platform_admin | أدمن المنصة | منصة، اشتراكات، طلبات التسجيل، مدارس | خارج النطاق (ويب فقط، قرار المستخدم) |
| org_owner | مدير النظام / مالك المجموعة | كل أقسام المدرسة المفتوحة + أعضاء، صلاحيات، تكاملات | خارج النطاق (ويب فقط) |
| principal | مدير المدرسة | academic teachers courses students guardians classrooms homework/tests schedule attendance admin duties meetings visits evaluation family_visits events collaboration reports pickup station health results circulars groups chat_settings admissions org_docs school_map tags gifted_care supervision remedial_plans | StaffShell: جزئي (المواظبة، الخروج، HR، التواصل native؛ الباقي ويب) |
| vice_principal | الوكيل | كالمدير بدون attendance والإعداد الأكاديمي | StaffShell جزئي |
| student_affairs | شؤون الطلاب والقبول | students guardians schedule attendance admin duties meetings events family_visits reports gifted_care tests | StaffShell جزئي |
| dept_head | رئيس القسم | teachers courses classrooms homework schedule admin duties meetings events family_visits supervision tests | StaffShell جزئي |
| supervisor | المشرف التربوي | teachers courses classrooms homework schedule visits admin duties meetings events family_visits collaboration supervision remedial_plans tests | StaffShell جزئي |
| counselor | المرشد الطلابي | attendance(متابعة) admin duties meetings events family_visits student_guidance | StaffShell جزئي |
| nurse | التوجيه الصحي | health admin duties meetings events family_visits | StaffShell جزئي |
| security | الأمن والاستقبال | attendance station(gate) admin duties meetings events family_visits | StaffShell جزئي |
| teacher | المعلم | classrooms virtual homework schedule attendance(تحضير) admin duties meetings events communication family_visits collaboration + guidance/gifted/remedial/supervision | native واسع (TeacherShell) |
| guardian | ولي الأمر | أبناء، حضور، واجبات، جدول، تقييم، pickup، family_requests، events | native |
| student | الطالب | classrooms virtual homework schedule pickup events results | native |
الجميع (الموظفون): communication notifications profile support collaboration + «ملفي الوظيفي» my_hr.

## ب) القوالب والأدوار الوظيفية (على عضوية teacher أو أي موظف) — النظام يزرعها (org_id=null)
| المفتاح (perm_roles.key) | الاسم | الصلاحيات (قسم: إجراءات) والنطاق | يظهر في الويب | حالة التطبيق |
|---|---|---|---|---|
| procurement_officer | مسؤول مشتريات | procurement: view, create, edit, cancel (own) | المشتريات والعهد | ❌ يفتح TeacherShell (خطأ: لا واجهة) |
| fin_reviewer | مراجع مالي | procurement: view, review (branch) | المشتريات | ❌ |
| fin_approver | معتمد مالي | procurement: view, approve (branch) | المشتريات | ❌ |
| fin_disburser | منفذ صرف | procurement: view, disburse (branch) | المشتريات | ❌ |
| accountant | محاسب | procurement: view, export (org) | المشتريات | ❌ |
| maint_school_officer | مسؤول/مدير صيانة المدارس | maint_school: execute (branch) | صيانة المدارس | ❌ |
| maint_bus_officer | مسؤول/مدير صيانة الباصات | maint_bus: execute (branch) | تشغيل وصيانة الباصات | ❌ |
| maint_follow_school | مسؤول متابعة صيانة المدارس | maint_school: follow, view | صيانة المدارس | ❌ |
| maint_follow_bus | مسؤول متابعة صيانة الباصات | maint_bus: follow, view | الباصات | ❌ |
| maint_follow_all | مسؤول متابعة الصيانة | maint_school+maint_bus: follow, view | الاثنان | ❌ |
| transport_officer | مسؤول حركة النقل بالمدرسة | maint_bus: request, view, fleet | الباصات | ❌ |
| admissions_officer | مسؤول القبول والتسجيل | admissions: view, view_branch, create, edit, contact (branch) | القبول والتسجيل | ❌ |
| admissions_follow | موظف متابعة القبول | admissions: view, contact (branch؛ المسندة له) | القبول | ❌ |
| admin_assistant | مساعد إداري | school_schedule: view؛ attendance: view, record (branch) | الجدول والمواظبة | جزئي (المواظبة بعد هذا الـOTA؛ الجدول ويب) |
| hr_director | مدير إدارة الموارد البشرية (مركزي، عضوية بلا مدرسة) | hr_employees view/create/edit/sensitive؛ hr_leave view/approve؛ hr_payroll view/prepare (org) | الإدارة المركزية: الموارد البشرية | ❌ |
| cs_agent | مسؤول خدمة العملاء | customer_service: handle (branch)؛ support تذاكره فقط | الدعم/خدمة العملاء | ❌ |
| base_principal / base_vice / base_supervisor | قوالب «ما يملكه الدور اليوم» | meetings organize، circulars publish، groups create، attendance approve، gate operate | تعديل فردي للمنح | يُحسب من perms |
عدد القوالب المزروعة: 17 قالبا (+ قوالب المالك المخصصة: غير محدودة).

## ج) شجرة الصلاحيات (49 قسما صلاحية، المنح تفتح القسم؛ عرض مقابل تعديل)
school_admin: meetings(organize) circulars(publish) groups(create) attendance(approve, follow) gate(operate, scan) org_docs(view,create,edit,download) guardian_visits(view,manage,settings,reception) people_identity(view,edit) people(view,notes_view,notes_add,notes_edit_others,tags_manage,tags_assign,bulk,export) people_staff(view,edit) people_family(view,edit) chat_settings(view,replies,autoreply,media) school_schedule(view) contracts(match) customer_service(handle) calls(view,own,link,listen,download,export) health(view,record,manage,export) evt_trips/evt_general/evt_courses/evt_forms (view,create,edit,publish,...)
finance: procurement(view,create,edit,review,approve,disburse,cancel,export,settings)
operations: maint_school(request,execute,follow,view) maint_bus(request,execute,follow,view,fleet)
admissions: admissions(view,view_branch,create,edit,contact,assign,transfer,decide,export,link,students,settings)
evaluation: ev_summary ev_guardian ev_visits ev_monthly ev_forms
hr: hr_employees hr_contracts hr_documents hr_letters hr_leave hr_attendance hr_money hr_payroll hr_recruit hr_assets hr_housing hr_insurance hr_performance hr_reports
comm_hub: notices(view,draft,send) hub_meetings(view,create,publish,start,edit,manage,attend)
support: support(view,create,assign,transfer,status,follow,followers,export,settings) cs_comm(message) wa_inbox(mine,branch,transfer_branch,transfer_org)
وإضافات في الويب خارج الشجرة (workspace-perms): academic_*(view,edit) course_setup/course_assignments admin_tasks/requests/forms schedule_* student_guidance/gifted_care/remedial_plans(view,record,manage) bt_*(أدوات الدور المسموح بها: classroom, homework, schedule, chat_direct, chat_groups) automation au_view.center.

## د) حسابات تجريبية (demo-accounts.ts / seed): 12 دورا أساسيا + 7 قوالب: مدير صيانة المدارس، مدير صيانة الباصات، متابعة صيانة المدارس، مسؤول المشتريات، متابعة صيانة الباصات، مسؤول حركة النقل، مسؤول القبول والتسجيل.

## هـ) الفجوات في التطبيق
1. أي عضوية role=teacher بلا سجل معلم (مشتريات، صيانة، قبول، نقل، خدمة عملاء، مساعد إداري، HR مركزي) يعرض الآن لوحة المعلم: يجب تحويلها إلى StaffShell بعنوان وأقسام من القدرات (نفس منطق useOpsStaff في الويب: opsOnly/central/asst/cs).
2. أقسام لا شاشات native لها: المشتريات، صيانة المدارس، صيانة الباصات/النقل، القبول والتسجيل، HR المركزي (مسير/عقود/...)، خدمة العملاء، المكالمات، الأتمتة.
3. التطبيق يحتاج 4 قراءات قدرات إضافية (RPC موجودة في الويب): pc_me, mt_me, ad_me, au_me, hr_me, hr_my_employment, evt_caps, ev_me.
الإجمالي: 13 دورا أساسيا (11 ضمن النطاق) + 17 قالبا نظاميا + قوالب مخصصة غير محدودة.
