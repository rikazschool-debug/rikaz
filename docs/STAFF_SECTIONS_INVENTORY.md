# حصر الأدوار والأقسام (ويب ← تطبيق)   [29 نوفمبر 2026]
المصدر: src/lib/roles.ts (NAV_BY_ROLE) + route.tsx + workspace-perms.ts في المنصة. الحالة تقديرية من الكود، لم تُجرَّب على جهاز.
الرموز: ✅ native في التطبيق (بنطاق الدور المذكور) | ◐ native جزئي (نطاق المعلم فقط أو بعض التبويبات) | 🌐 يفتح صفحة الويب | ❌ غير موجود

## 1) الأدوار (13 في الويب)
- طالب: واجهة native كاملة (الرئيسية، الواجبات، الجدول، الحضور، النتائج، الخروج، التواصل، المزيد).
- ولي الأمر: native (الأبناء، الحضور، الواجبات، الجدول، التقييم، الخروج والاستئذان، التواصل، طلبات ولي الأمر ◐).
- المعلم: native واسع (انظر 3).
- مدير المدرسة، الوكيل، شؤون الطلاب، رئيس القسم، المشرف، المرشد، التوجيه الصحي، الأمن: قشرة StaffShell (الرئيسية، الخدمات، التواصل، حسابي) + أقسام 🌐 حتى تُبنى.
- مالك المجموعة (org_owner) وأدمن المنصة (platform_admin): غير مدعومين في التطبيق ❌ (واجهة مجموعة/مدارس/اشتراكات). نقترح تركهما على الويب إلا لو طلبت العكس.

## 2) أقسام القائمة الأساسية لكل دور إداري (الويب)
- مدير: academic teachers courses students guardians classrooms homework/tests schedule attendance admin duties meetings visits evaluation family_visits events collaboration reports pickup station health results circulars groups chat_settings admissions org_docs school_map tags gifted_care supervision remedial_plans
- وكيل: نفس المدير بدون attendance (والأكاديمي: academic مرفوض) + family_visits events collaboration reports gifted_care supervision remedial_plans tests
- شؤون الطلاب: students guardians schedule attendance admin duties meetings events family_visits reports gifted_care tests
- رئيس القسم: teachers courses classrooms homework schedule admin duties meetings events family_visits supervision
- المشرف: teachers courses classrooms homework schedule visits admin duties meetings events family_visits collaboration supervision remedial_plans
- المرشد: attendance admin duties meetings events family_visits student_guidance
- التوجيه الصحي: health admin duties meetings events family_visits
- الأمن: attendance station admin duties meetings events family_visits
- الجميع: communication notifications profile support ملفي الوظيفي (my_hr) collaboration

## 3) حالة كل قسم في التطبيق
✅ native لكل الأدوار: ملفي الوظيفي (my_hr كامل: حضور، إجازات، راتب، عقد…)، التواصل (محادثات، إشعارات، أرشيف)، الحساب والصورة.
✅ native (نطاق المعلم) ويحتاج توسعة نطاق الإدارة: التكليفات admin، المناوبات duties، الاجتماعات meetings، تقويم الأنشطة، الفعاليات events، الزيارات family_visits، التعاون collaboration، التوجيه الطلابي، رعاية الموهوبين، الخطط العلاجية، الإشراف التربوي، الفصول classrooms، الواجبات/الاختبارات homework/tests، الجدول schedule (جدولي فقط).
✅ جديد في هذا الـOTA: المواظبة attendance (لوحة اليوم، مراجعة الغياب، طلبات التصحيح).
🌐 fallback الآن (لا شاشة native): pickup الخروج والاستئذان (إدارة/اعتماد)، station البوابة والمسح والنداء، students، guardians، teachers (دليل + ملف)، academic، courses، schedule (إدارة الجداول والبدلاء)، results، reports، circulars، communication/comm_groups/comm_manage، chat_settings، visits (الزيارات الصفية)، evaluation، health، admissions، family_requests (إدارة)، org_docs، school_map، tags، hr_training وباقي موارد HR (hr/*: payroll, leave, contracts, attendance, assets, housing, insurance, letters, opening, performance, recruit, reports)، calls المكالمات، support الدعم، permissions.

## 4) الأقسام الممنوحة بصلاحيات إضافية (المفتاح ← القسم)
perm_my_school (مبني الآن في staffKeys): academic_*.view/edit ← academic | course_setup.*/course_assignments.* ← courses | admin_tasks/requests/forms.* ← admin | school_schedule.*/schedule_*.*/bt_schedule.view ← schedule | bt_classroom.view ← classrooms | bt_homework.view ← homework+tests | student_guidance/gifted_care/remedial_plans.view|record|manage ← نفسها | bt_chat_* ← المجموعات | gate.operate/attendance.approve|follow|view|record ← attendance (+station لـgate.operate) | org_docs.view، school_map.view، health.*، people.view(tags)، chat_settings.*، groups.create، ev_* ← evaluation، hr_* ← HR، evt_* ← events، people_family.view|edit ← students+guardians. وbt_*=false تُخفي أدوات الدور.
من RPCs (غير مبنية بعد في التطبيق، تحتاج استدعاءات قراءة فقط، أسماؤها موجودة في الويب): pc_me ← procurement المشتريات | mt_me ← maintenance | ad_me ← admissions | au_me ← automation | hr_my_employment ← my_hr (مبني: دائما ظاهر) | evt_caps ← events | student_finance.view ← finance | ops (central/opsOnly) ← hr.
أقسام للمالك فقط خارج النطاق: members, schools, permissions, integrations, accounting, platform*.

## 5) ترتيب البناء المقترح (كل بند OTA مستقل، تقريبا 14 OTA)
1. ✅ (هذا) staffKeys بالصلاحيات + المواظبة.
2. الخروج والاستئذان للإدارة (pickup_queue, decide_pickup, decide_delegate) + البوابة station.
3. الطلاب + أولياء الأمور: بحث وملف (قراءة أولا).
4. الكادر التعليمي: دليل وملف + courses + academic (قراءة).
5. التعاميم + المجموعات + إدارة المجموعات + ضبط المحادثات.
6. الاجتماعات والمناوبات والتكليفات بنطاق الإدارة (توسعة الشاشات الموجودة) + family_visits + events.
7. التقارير + النتائج.
8. الجدول (إدارة/بدلاء) + classrooms/homework/tests بنطاق الإدارة.
9. الصحة، التوجيه، الموهوبين، الخطط العلاجية، الإشراف (توسعة نطاق).
10. الزيارات الصفية + التقييم الشامل + hr_training.
11. القبول والتسجيل + الوثائق + الخريطة المدرسية + الوسوم + طلبات ولي الأمر.
12. HR المركزي (hr/*) ← قد يكون OTAين.
13. المشتريات، الصيانة، الباصات، الأتمتة، المالية.
14. المكالمات، الدعم، تنظيف نهائي واختبار الأدوار.
قيد: كل شاشة تكتب على الخادم تبقى تحت RLS الموجودة؛ أي RPC أو سياسة ناقصة أبلغك قبلها.
