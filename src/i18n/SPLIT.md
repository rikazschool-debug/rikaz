# خطة تقسيم التعريب والوضع الداكن — 12 حزمة عمل

كل ملف من الـ 343 ملفاً في FILES.md موجود في حزمة واحدة بالضبط. التوازن بعدد أسطر النصوص العربية (الهدف ~930 سطراً للحزمة). الحزمة WP1 هي المجموعة المشتركة وتُنفَّذ أولاً لأن بقية الحزم تعتمد على مكوّناتها. المجلدات الكبيرة (ops, eval, care) قُسّمت على حزمتين متتاليتين فقط؛ باقي المجلدات كاملة داخل حزمة واحدة.

كل حزمة: استخراج النصوص العربية إلى t() حسب README.md + تحويل الألوان إلى useTheme حسب THEME.md.

| الحزمة | النطاق | ملفات | أسطر |
|---|---|---|---|
| WP1 | المجموعة المشتركة (مكوّنات + lib + hooks + مشترك) | 61 | 966 |
| WP2 | العمليات ops (أول جزء) | 19 | 1003 |
| WP3 | العمليات ops (تكملة) + api + الفعاليات | 57 | 918 |
| WP4 | التقييم eval (أول جزء) | 10 | 1003 |
| WP5 | التقييم eval (تكملة) + الجدول + الطلاب + التعلّم | 38 | 897 |
| WP6 | الرعاية care (أول جزء) | 9 | 1003 |
| WP7 | الرعاية care (تكملة) + التواصل + ولي الأمر | 24 | 880 |
| WP8 | المالية finance | 21 | 915 |
| WP9 | الموارد البشرية hr-a + الطالب | 22 | 902 |
| WP10 | المعلم + الجذر + المحطات | 31 | 899 |
| WP11 | الأكاديمي + الموارد hr-b + المعلمون | 27 | 898 |
| WP12 | الإدارة + القبول + الحضور | 24 | 900 |
| **المجموع** | | **343** | **11184** |

## WP1 — المجموعة المشتركة (مكوّنات + lib + hooks + مشترك) (61 ملفات, 966 أسطر)

المجلدات: App.tsx، components/(root)، components/entry، components/guardian، components/staff، components/student، components/teacher، hooks، lib، screens/shared

- `src/App.tsx`: 5
- `src/components/AccountEntrySelector.tsx`: 7
- `src/components/Avatar.tsx`: 3
- `src/components/Brand.tsx`: 3
- `src/components/ChatImage.tsx`: 4
- `src/components/ChoiceSheet.tsx`: 2
- `src/components/CommKit.tsx`: 2
- `src/components/DateField.tsx`: 10
- `src/components/OtpCodeInput.tsx`: 2
- `src/components/RikazLogo.tsx`: 1
- `src/components/RoleSections.tsx`: 3
- `src/components/SelectField.tsx`: 3
- `src/components/Splash.tsx`: 6
- `src/components/StudentKit.tsx`: 2
- `src/components/TimeField.tsx`: 8
- `src/components/entry/EntryKit.tsx`: 1
- `src/components/guardian/GSub.tsx`: 3
- `src/components/staff/StaffKit.tsx`: 7
- `src/screens/staff/ops/shared.tsx`: 0 (ثيم فقط — ألوان ثابتة، لا نصوص عربية خارج التعليقات)
- `src/components/staff/useExport.tsx`: 3
- `src/components/staff/useRowSelect.tsx`: 2
- `src/components/student/ServiceTile.tsx`: 1
- `src/components/teacher/TInner.tsx`: 6
- `src/components/teacher/TKit.tsx`: 3
- `src/components/ui.tsx`: 1
- `src/hooks/useAvatar.ts`: 2
- `src/hooks/useLoad.ts`: 1
- `src/hooks/useOpsStaff.ts`: 11
- `src/hooks/usePresence.ts`: 5
- `src/lib/authDiagnostics.ts`: 13
- `src/lib/chatDay.ts`: 2
- `src/lib/contexts.ts`: 4
- `src/lib/convKinds.ts`: 1
- `src/lib/deletionPrompt.ts`: 7
- `src/lib/examRules.ts`: 19
- `src/lib/exportFile.ts`: 1
- `src/lib/homeworkReport.ts`: 9
- `src/lib/homeworkRules.ts`: 21
- `src/lib/loginMessages.ts`: 3
- `src/lib/mask.ts`: 1
- `src/lib/push.ts`: 1
- `src/lib/sections.ts`: 40
- `src/lib/staffCaps.academic.ts`: 8
- `src/lib/staffCaps.events.ts`: 67
- `src/lib/staffCaps.learning.ts`: 31
- `src/lib/staffCaps.schedule.ts`: 1
- `src/lib/staffCaps.teachers.ts`: 10
- `src/lib/staffNav.ts`: 73
- `src/lib/studentData.ts`: 7
- `src/lib/studentDay.ts`: 8
- `src/lib/subjectStyle.ts`: 13
- `src/lib/teacherData.ts`: 10
- `src/lib/teacherDay.ts`: 2
- `src/screens/shared/ChatMedia.tsx`: 23
- `src/screens/shared/Classrooms.tsx`: 60
- `src/screens/shared/ConvAttachments.tsx`: 8
- `src/screens/shared/Conversations.tsx`: 88
- `src/screens/shared/Events.tsx`: 39
- `src/screens/shared/HomeworkDetail.tsx`: 123
- `src/screens/shared/HomeworkExtras.tsx`: 44
- `src/screens/shared/Notifications.tsx`: 32
- `src/screens/shared/Pickup.tsx`: 90

## WP2 — العمليات ops (أول جزء) (19 ملفات, 1003 أسطر)

المجلدات: screens/staff/ops

- `src/screens/staff/ops/OpsWhatsApp.tsx`: 93
- `src/screens/staff/ops/au-access.tsx`: 43
- `src/screens/staff/ops/au-overview.tsx`: 45
- `src/screens/staff/ops/au-rules.tsx`: 49
- `src/screens/staff/ops/au-runs.tsx`: 53
- `src/screens/staff/ops/au-settings.tsx`: 32
- `src/screens/staff/ops/au-shared.ts`: 91
- `src/screens/staff/ops/au-templates.tsx`: 59
- `src/screens/staff/ops/mq-call-detail.tsx`: 61
- `src/screens/staff/ops/mq-live.tsx`: 36
- `src/screens/staff/ops/mq-reports.tsx`: 21
- `src/screens/staff/ops/mq-settings.tsx`: 36
- `src/screens/staff/ops/mt-buses.tsx`: 41
- `src/screens/staff/ops/mt-detail.tsx`: 86
- `src/screens/staff/ops/sp-detail.tsx`: 68
- `src/screens/staff/ops/sp-form.tsx`: 51
- `src/screens/staff/ops/sp-internal.tsx`: 37
- `src/screens/staff/ops/sp-settings.tsx`: 49
- `src/screens/staff/ops/wa-links.tsx`: 52

## WP3 — العمليات ops (تكملة) + api + الفعاليات (57 ملفات, 918 أسطر)

المجلدات: api، screens/staff/(root)، screens/staff/events، screens/staff/ops

- `src/api/accountDeletion.ts`: 2
- `src/api/auth.ts`: 8
- `src/api/avatar.ts`: 3
- `src/api/collab.ts`: 2
- `src/api/family.ts`: 22
- `src/api/meeting.ts`: 4
- `src/api/staff-admin.ts`: 27
- `src/api/staff-admissions.ts`: 3
- `src/api/staff-attendance.ts`: 7
- `src/api/staff-comm.ts`: 4
- `src/api/staff-eval.ts`: 5
- `src/api/staff-events.ts`: 3
- `src/api/staff-finance.ts`: 2
- `src/api/staff-hr-a.ts`: 5
- `src/api/staff-hr-b.ts`: 39
- `src/api/staff-learning.ts`: 2
- `src/api/staff-ops.ts`: 1
- `src/api/staff-schedule.ts`: 2
- `src/api/staff-students.ts`: 18
- `src/api/teacher.ts`: 1
- `src/api/types.ts`: 13
- `src/screens/staff/StaffAttendance.tsx`: 4
- `src/screens/staff/StaffPickup.tsx`: 29
- `src/screens/staff/StaffShell.tsx`: 23
- `src/screens/staff/events/EventApps.tsx`: 32
- `src/screens/staff/events/EventFamily.tsx`: 26
- `src/screens/staff/events/EventFiles.tsx`: 7
- `src/screens/staff/events/EventForms.tsx`: 64
- `src/screens/staff/events/EventItem.tsx`: 96
- `src/screens/staff/events/EventLog.tsx`: 8
- `src/screens/staff/events/StaffEvents.tsx`: 37
- `src/screens/staff/events/shared.tsx`: 22
- `src/screens/staff/ops/OpsAutomation.tsx`: 12
- `src/screens/staff/ops/OpsCalls.tsx`: 7
- `src/screens/staff/ops/OpsMaintenance.tsx`: 8
- `src/screens/staff/ops/OpsSupport.tsx`: 10
- `src/screens/staff/ops/OpsTransport.tsx`: 3
- `src/screens/staff/ops/au-approvals.tsx`: 26
- `src/screens/staff/ops/au-audit.tsx`: 10
- `src/screens/staff/ops/au-channels.tsx`: 16
- `src/screens/staff/ops/au-guides.tsx`: 25
- `src/screens/staff/ops/au-simulate.tsx`: 27
- `src/screens/staff/ops/mq-calls.tsx`: 26
- `src/screens/staff/ops/mq-followups.tsx`: 12
- `src/screens/staff/ops/mq-shared.ts`: 3
- `src/screens/staff/ops/mt-form.tsx`: 30
- `src/screens/staff/ops/mt-list.tsx`: 22
- `src/screens/staff/ops/mt-need.tsx`: 16
- `src/screens/staff/ops/mt-shared.ts`: 17
- `src/screens/staff/ops/sp-follow.tsx`: 11
- `src/screens/staff/ops/sp-list.tsx`: 26
- `src/screens/staff/ops/sp-manage.tsx`: 26
- `src/screens/staff/ops/sp-reports.tsx`: 20
- `src/screens/staff/ops/sp-route.tsx`: 11
- `src/screens/staff/ops/sp-shared.ts`: 23
- `src/screens/staff/ops/sp-summary.tsx`: 6
- `src/screens/staff/ops/wa-shared.ts`: 4

## WP4 — التقييم eval (أول جزء) (10 ملفات, 1003 أسطر)

المجلدات: screens/staff/eval

- `src/screens/staff/eval/StaffEvaluation.tsx`: 119
- `src/screens/staff/eval/StaffSupervision.tsx`: 131
- `src/screens/staff/eval/StaffVisits.tsx`: 38
- `src/screens/staff/eval/caps.ts`: 1
- `src/screens/staff/eval/rpt/defs.ts`: 108
- `src/screens/staff/eval/sv/Lo.tsx`: 168
- `src/screens/staff/eval/sv/Pd.tsx`: 172
- `src/screens/staff/eval/sv/Res.tsx`: 105
- `src/screens/staff/eval/sv/Work.tsx`: 124
- `src/screens/staff/eval/sv/pdmodel.ts`: 37

## WP5 — التقييم eval (تكملة) + الجدول + الطلاب + التعلّم (38 ملفات, 897 أسطر)

المجلدات: screens/staff/eval، screens/staff/learning، screens/staff/schedule، screens/staff/students

- `src/screens/staff/eval/StaffReports.tsx`: 27
- `src/screens/staff/eval/kit.tsx`: 5
- `src/screens/staff/eval/rpt/core.ts`: 4
- `src/screens/staff/eval/sv/Evidence.tsx`: 19
- `src/screens/staff/eval/sv/Filler.tsx`: 22
- `src/screens/staff/eval/sv/FormEditor.tsx`: 33
- `src/screens/staff/eval/sv/actmodel.ts`: 16
- `src/screens/staff/eval/sv/dashmodel.ts`: 8
- `src/screens/staff/eval/sv/forms.ts`: 28
- `src/screens/staff/eval/sv/lomodel.ts`: 19
- `src/screens/staff/eval/sv/model.ts`: 12
- `src/screens/staff/eval/sv/pfmodel.ts`: 8
- `src/screens/staff/eval/sv/resmodel.ts`: 13
- `src/screens/staff/eval/sv/ui.tsx`: 1
- `src/screens/staff/learning/StaffClassrooms.tsx`: 39
- `src/screens/staff/learning/StaffHomework.tsx`: 48
- `src/screens/staff/schedule/GenerateSheet.tsx`: 29
- `src/screens/staff/schedule/Settings.tsx`: 92
- `src/screens/staff/schedule/StaffSchedule.tsx`: 2
- `src/screens/staff/schedule/Subs.tsx`: 25
- `src/screens/staff/schedule/Timetable.tsx`: 66
- `src/screens/staff/schedule/bits.tsx`: 3
- `src/screens/staff/schedule/ttModel.ts`: 28
- `src/screens/staff/schedule/ttSolver.ts`: 14
- `src/screens/staff/students/BulkBar.tsx`: 27
- `src/screens/staff/students/ContractMatch.tsx`: 33
- `src/screens/staff/students/GuardianImport.tsx`: 30
- `src/screens/staff/students/GuardianSheets.tsx`: 32
- `src/screens/staff/students/PersonCardSheet.tsx`: 31
- `src/screens/staff/students/StaffFamilyRequests.tsx`: 24
- `src/screens/staff/students/StaffGuardians.tsx`: 18
- `src/screens/staff/students/StaffStudents.tsx`: 25
- `src/screens/staff/students/StaffTags.tsx`: 24
- `src/screens/staff/students/StudentSheets.tsx`: 48
- `src/screens/staff/students/format.ts`: 2
- `src/screens/staff/students/importLib.ts`: 27
- `src/screens/staff/students/kit.tsx`: 11
- `src/screens/staff/students/pickSheet.ts`: 4

## WP6 — الرعاية care (أول جزء) (9 ملفات, 1003 أسطر)

المجلدات: screens/staff/care

- `src/screens/staff/care/StaffGifted.tsx`: 99
- `src/screens/staff/care/StaffGiftedForms.tsx`: 185
- `src/screens/staff/care/StaffGuidance.tsx`: 286
- `src/screens/staff/care/StaffHealth.tsx`: 94
- `src/screens/staff/care/StaffRemedial.tsx`: 204
- `src/screens/staff/care/TalentEditor.tsx`: 20
- `src/screens/staff/care/careKit.tsx`: 4
- `src/screens/staff/care/model/edu.ts`: 61
- `src/screens/staff/care/model/gifted.ts`: 50

## WP7 — الرعاية care (تكملة) + التواصل + ولي الأمر (24 ملفات, 880 أسطر)

المجلدات: screens/guardian، screens/staff/care، screens/staff/comm، screens/staff/family-visits

- `src/screens/guardian/GuardianAttendance.tsx`: 13
- `src/screens/guardian/GuardianComm.tsx`: 15
- `src/screens/guardian/GuardianEvaluation.tsx`: 30
- `src/screens/guardian/GuardianExtras.tsx`: 69
- `src/screens/guardian/GuardianFamilyFinance.tsx`: 43
- `src/screens/guardian/GuardianGuidance.tsx`: 5
- `src/screens/guardian/GuardianHomework.tsx`: 14
- `src/screens/guardian/GuardianSchedule.tsx`: 18
- `src/screens/guardian/GuardianScreens.tsx`: 56
- `src/screens/staff/care/EvidenceAdd.tsx`: 35
- `src/screens/staff/care/GiftedFamilyInbox.tsx`: 9
- `src/screens/staff/care/LegacyTalent.tsx`: 45
- `src/screens/staff/care/model/guidance.ts`: 7
- `src/screens/staff/care/model/guidanceCase.ts`: 36
- `src/screens/staff/comm/ClassGroupRoom.tsx`: 41
- `src/screens/staff/comm/GroupPanel.tsx`: 36
- `src/screens/staff/comm/PeoplePick.tsx`: 10
- `src/screens/staff/comm/StaffChatSettings.tsx`: 61
- `src/screens/staff/comm/StaffCirculars.tsx`: 100
- `src/screens/staff/comm/StaffGroups.tsx`: 14
- `src/screens/staff/comm/StaffGroupsManage.tsx`: 51
- `src/screens/staff/comm/StaffHub.tsx`: 55
- `src/screens/staff/comm/common.tsx`: 17
- `src/screens/staff/family-visits/StaffFamilyVisits.tsx`: 100

## WP8 — المالية finance (21 ملفات, 915 أسطر)

المجلدات: screens/staff/finance

- `src/screens/staff/finance/ProcurementBatch.tsx`: 28
- `src/screens/staff/finance/ProcurementDetails.tsx`: 118
- `src/screens/staff/finance/ProcurementFormBuilder.tsx`: 29
- `src/screens/staff/finance/ProcurementForms.tsx`: 93
- `src/screens/staff/finance/ProcurementLists.tsx`: 43
- `src/screens/staff/finance/ProcurementOps.tsx`: 44
- `src/screens/staff/finance/ProcurementScreen.tsx`: 11
- `src/screens/staff/finance/ProcurementTabs.tsx`: 53
- `src/screens/staff/finance/SfCarry.tsx`: 29
- `src/screens/staff/finance/SfFeeSetup.tsx`: 93
- `src/screens/staff/finance/SfOwnerTools.tsx`: 19
- `src/screens/staff/finance/SfPaySettings.tsx`: 22
- `src/screens/staff/finance/SfReports.tsx`: 95
- `src/screens/staff/finance/StatementView.tsx`: 13
- `src/screens/staff/finance/StudentFileActions.tsx`: 26
- `src/screens/staff/finance/StudentFinanceScreen.tsx`: 8
- `src/screens/staff/finance/StudentFinanceViews.tsx`: 148
- `src/screens/staff/finance/sfLabels.ts`: 19
- `src/screens/staff/finance/sfStatement.ts`: 10
- `src/screens/staff/finance/shared.ts`: 9
- `src/screens/staff/finance/ui.tsx`: 5

## WP9 — الموارد البشرية hr-a + الطالب (22 ملفات, 902 أسطر)

المجلدات: screens/staff/hr-a، screens/student

- `src/screens/staff/hr-a/DocDateField.tsx`: 14
- `src/screens/staff/hr-a/EmployeeTools.tsx`: 18
- `src/screens/staff/hr-a/ImportEmployees.tsx`: 90
- `src/screens/staff/hr-a/StaffHrContracts.tsx`: 128
- `src/screens/staff/hr-a/StaffHrDocuments.tsx`: 56
- `src/screens/staff/hr-a/StaffHrEmployees.tsx`: 140
- `src/screens/staff/hr-a/StaffHrLetters.tsx`: 66
- `src/screens/staff/hr-a/StaffHrPerformance.tsx`: 65
- `src/screens/staff/hr-a/StaffHrRecruit.tsx`: 67
- `src/screens/staff/hr-a/StaffHrTraining.tsx`: 23
- `src/screens/staff/hr-a/ext.tsx`: 7
- `src/screens/staff/hr-a/fields.ts`: 73
- `src/screens/staff/hr-a/importFields.ts`: 79
- `src/screens/staff/hr-a/kit.tsx`: 9
- `src/screens/staff/hr-a/printHtml.ts`: 2
- `src/screens/staff/hr-a/xlsxRead.ts`: 3
- `src/screens/student/StudentAccount.tsx`: 1
- `src/screens/student/StudentAttendance.tsx`: 16
- `src/screens/student/StudentHomework.tsx`: 11
- `src/screens/student/StudentMore.tsx`: 13
- `src/screens/student/StudentResults.tsx`: 12
- `src/screens/student/StudentSchedule.tsx`: 9

## WP10 — المعلم + الجذر + المحطات (31 ملفات, 899 أسطر)

المجلدات: screens/(root)، screens/staff/station، screens/teacher

- `src/screens/AccountScreen.tsx`: 18
- `src/screens/ChooseContextScreen.tsx`: 18
- `src/screens/HomeScreen.tsx`: 13
- `src/screens/LoginScreen.tsx`: 1
- `src/screens/PostLoginWelcome.tsx`: 10
- `src/screens/WelcomeScreen.tsx`: 16
- `src/screens/staff/station/CallsTab.tsx`: 19
- `src/screens/staff/station/GateTab.tsx`: 26
- `src/screens/staff/station/GuideTab.tsx`: 20
- `src/screens/staff/station/ScanTab.tsx`: 39
- `src/screens/staff/station/StaffStation.tsx`: 6
- `src/screens/teacher/Collaboration.tsx`: 23
- `src/screens/teacher/MeetingRoom.tsx`: 60
- `src/screens/teacher/NewHomework.tsx`: 55
- `src/screens/teacher/NewTest.tsx`: 44
- `src/screens/teacher/TeacherAccount.tsx`: 18
- `src/screens/teacher/TeacherCalendar.tsx`: 15
- `src/screens/teacher/TeacherComm.tsx`: 8
- `src/screens/teacher/TeacherHome.tsx`: 21
- `src/screens/teacher/TeacherHomeTop.tsx`: 9
- `src/screens/teacher/TeacherSections.tsx`: 132
- `src/screens/teacher/TeacherShell.tsx`: 27
- `src/screens/teacher/TeacherTimetable.tsx`: 18
- `src/screens/teacher/hr/HrExtra.tsx`: 75
- `src/screens/teacher/hr/HrKit.tsx`: 2
- `src/screens/teacher/hr/HrLeaves.tsx`: 34
- `src/screens/teacher/hr/HrMisc.tsx`: 38
- `src/screens/teacher/hr/HrMoney.tsx`: 50
- `src/screens/teacher/hr/HrTeam.tsx`: 4
- `src/screens/teacher/hr/TeacherHr.tsx`: 62
- `src/screens/teacher/teacherMenu.ts`: 18

## WP11 — الأكاديمي + الموارد hr-b + المعلمون (27 ملفات, 898 أسطر)

المجلدات: screens/staff/academic، screens/staff/hr-b، screens/staff/teachers

- `src/screens/staff/academic/AKit.tsx`: 16
- `src/screens/staff/academic/AcademicAllocation.tsx`: 26
- `src/screens/staff/academic/MultiAssign.tsx`: 25
- `src/screens/staff/academic/StaffAcademic.tsx`: 48
- `src/screens/staff/academic/StaffCourses.tsx`: 30
- `src/screens/staff/academic/StaffGrades.tsx`: 60
- `src/screens/staff/academic/StaffResults.tsx`: 12
- `src/screens/staff/academic/academicData.ts`: 1
- `src/screens/staff/academic/subjectPresets.ts`: 10
- `src/screens/staff/hr-b/AdmsPanel.tsx`: 45
- `src/screens/staff/hr-b/Assets.tsx`: 28
- `src/screens/staff/hr-b/Attendance.tsx`: 95
- `src/screens/staff/hr-b/Devices.tsx`: 39
- `src/screens/staff/hr-b/Ext.tsx`: 3
- `src/screens/staff/hr-b/Housing.tsx`: 39
- `src/screens/staff/hr-b/Insurance.tsx`: 55
- `src/screens/staff/hr-b/Leave.tsx`: 79
- `src/screens/staff/hr-b/Opening.tsx`: 39
- `src/screens/staff/hr-b/Payroll.tsx`: 121
- `src/screens/staff/hr-b/Perm.tsx`: 10
- `src/screens/staff/hr-b/Reports.tsx`: 20
- `src/screens/staff/hr-b/TeamLeave.tsx`: 9
- `src/screens/staff/hr-b/kit.tsx`: 12
- `src/screens/staff/hr-b/xlsxRead.ts`: 2
- `src/screens/staff/teachers/StaffDirectoryView.tsx`: 23
- `src/screens/staff/teachers/TeachersListView.tsx`: 43
- `src/screens/staff/teachers/parts.tsx`: 8

## WP12 — الإدارة + القبول + الحضور (24 ملفات, 900 أسطر)

المجلدات: screens/staff/admin، screens/staff/admissions، screens/staff/attendance، screens/staff/collaboration

- `src/screens/staff/admin/RequestDetail.tsx`: 26
- `src/screens/staff/admin/StaffAdmin.tsx`: 70
- `src/screens/staff/admin/StaffDuties.tsx`: 133
- `src/screens/staff/admin/StaffMeetings.tsx`: 136
- `src/screens/staff/admin/TaskDetail.tsx`: 28
- `src/screens/staff/admin/kit.tsx`: 28
- `src/screens/staff/admissions/AdmissionsDetail.tsx`: 45
- `src/screens/staff/admissions/AdmissionsSettings.tsx`: 21
- `src/screens/staff/admissions/StaffAdmissions.tsx`: 59
- `src/screens/staff/admissions/StaffOrgDocs.tsx`: 72
- `src/screens/staff/admissions/StaffSchoolMap.tsx`: 80
- `src/screens/staff/admissions/adLabels.ts`: 5
- `src/screens/staff/admissions/kit.tsx`: 4
- `src/screens/staff/attendance/CardsTab.tsx`: 25
- `src/screens/staff/attendance/CompareTab.tsx`: 5
- `src/screens/staff/attendance/FollowupTab.tsx`: 6
- `src/screens/staff/attendance/LessonsTab.tsx`: 30
- `src/screens/staff/attendance/RecordsTab.tsx`: 23
- `src/screens/staff/attendance/SectionToday.tsx`: 5
- `src/screens/staff/attendance/SettingsTab.tsx`: 27
- `src/screens/staff/attendance/TodayTab.tsx`: 27
- `src/screens/staff/attendance/common.tsx`: 1
- `src/screens/staff/attendance/exports.ts`: 6
- `src/screens/staff/collaboration/StaffCollaboration.tsx`: 38
