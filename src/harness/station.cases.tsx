import React from "react";
import { View } from "react-native";
import { AuthPreviewContext } from "../hooks/useAuth";
import { FontSetContext, READEX } from "../theme/fontSet";
import { StaffStation } from "../screens/staff/station/StaffStation";

/** حالات harness لمحطة الحضور (ws/16). تُدمج في Preview محليا من المُدمِج؛ لا تعدّل Preview.tsx. الاسم = hash الصفحة. */
const noop = () => undefined;
const ctx = (role: string, extra: Record<string, unknown> = {}) => ({ key: "s", role, personName: "أبو فهد الحربي", orgId: "o", orgName: "مدرسة الاختبار", schoolId: "1", schoolName: "مدرسة الاختبار", departmentId: null, title: "الأمن والاستقبال", ...extra });
const wrap = (role: string, perms: Record<string, boolean> | null, node: React.ReactNode, extra: Record<string, unknown> = {}) => {
  const c = ctx(role, extra);
  return (
    <FontSetContext.Provider value={READEX}>
      <AuthPreviewContext.Provider value={{ fullName: "أبو فهد الحربي", contexts: [c], active: c, perms, chooseContext: async () => {}, contextsLoading: false, contextsError: false, reloadContexts: async () => {}, signOut: async () => true } as never}>
        <View style={{ flex: 1, backgroundColor: "#F3F9F6" }}>{node}</View>
      </AuthPreviewContext.Provider>
    </FontSetContext.Provider>
  );
};
const GATE_PERMS = { "gate.operate": true, "gate.scan": true };
const base = {
  NOW: Date.parse("2026-11-29T04:12:00.000Z"),
  MOCKS: {
    server_now: "2026-11-29T04:12:00.000Z",
    scan_attendance: { result: "present", name: "سارة أحمد السيد", section: "الثالث / أ", message: "حاضر — وصلت في الوقت", student_id: "st1024abcd", at: "2026-11-29T03:52:00.000Z" },
    att_search_students: [
      { id: "st1", full_name: "سارة أحمد السيد", code: "1024", section: "الثالث / أ" },
      { id: "st2", full_name: "يوسف أحمد السيد", code: "1031", section: "الخامس / ب" },
    ],
    checkin_student: { result: "late", name: "سارة أحمد السيد", section: "الثالث / أ", message: "متأخر — تأخرت 8 دقائق", at: "2026-11-29T04:12:00.000Z" },
    att_roster: [
      { id: "st1", full_name: "سارة أحمد السيد", section: "الثالث / أ" },
      { id: "st2", full_name: "يوسف أحمد السيد", section: "الخامس / ب" },
      { id: "st3", full_name: "ريان سعد القحطاني", section: "الثالث / أ" },
    ],
    present_now: [
      { student_id: "st1", student_name: "سارة أحمد السيد", section: "الثالث / أ", last_kind: "in", last_at: "2026-11-29T03:52:00.000Z" },
      { student_id: "st2", student_name: "يوسف أحمد السيد", section: "الخامس / ب", last_kind: "out", last_at: "2026-11-29T08:30:00.000Z" },
      { student_id: "st3", student_name: "ريان سعد القحطاني", section: "الثالث / أ", last_kind: "return", last_at: "2026-11-29T08:55:00.000Z" },
    ],
    call_next: [],
  },
  TBL: {
    call_queue: [
      { id: "cq1", announce: "سارة أحمد — الثالث / أ — البوابة الرئيسية", status: "played", attempts: 1, last_error: null, created_at: "2026-11-29T08:30:00.000Z", played_at: "2026-11-29T08:30:20.000Z" },
      { id: "cq2", announce: "يوسف أحمد — الخامس / ب — البوابة الرئيسية", status: "queued", attempts: 0, last_error: null, created_at: "2026-11-29T08:35:00.000Z", played_at: null },
      { id: "cq3", announce: "ريان سعد — الثالث / أ — البوابة الرئيسية", status: "failed", attempts: 2, last_error: "انتهت مهلة النطق", created_at: "2026-11-29T08:40:00.000Z", played_at: null },
    ],
  },
};
const page = (role: string, perms: Record<string, boolean> | null, initialTab: "scan" | "gate" | "calls" | "guide", extra: Record<string, unknown> = {}) => () => wrap(role, perms, <StaffStation onBack={noop} initialTab={initialTab} />, extra);

export const STATION_CASES: Record<string, { NOW?: number | null; MOCKS?: Record<string, unknown>; TBL?: Record<string, unknown>; render: () => React.ReactNode }> = {
  "stn-scan": { ...base, render: page("security", GATE_PERMS, "scan") },
  "stn-scan-camera": { ...base, render: page("security", GATE_PERMS, "scan") },
  "stn-gate": { ...base, render: page("security", GATE_PERMS, "gate") },
  "stn-gate-approve": { ...base, render: page("principal", { "gate.operate": true, "attendance.approve": true }, "gate", { title: "مدير المدرسة" }) },
  "stn-calls": { ...base, render: page("security", GATE_PERMS, "calls") },
  "stn-guide": { ...base, render: page("security", GATE_PERMS, "guide") },
  "stn-view": { ...base, render: page("student_affairs", { "gate.operate": true }, "gate", { title: "شؤون الطلاب" }) },
  "stn-closed": { ...base, render: page("nurse", {}, "gate", { title: "التوجيه الصحي" }) },
};
