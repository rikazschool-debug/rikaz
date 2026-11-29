import React, { useEffect, useState } from "react";
import { StyleSheet, View } from "react-native";
import { CheckCircle2, CircleAlert, DoorOpen, ScanLine } from "../../../lib/icons";
import { SCard, SChips, SSection, SSearch } from "../../../components/student/SKit";
import { AppText, Notice, TextField } from "../../../components/ui";
import { useChoose } from "../../../components/ChoiceSheet";
import { clock as hm, StaffBtn as Button, StaffActions, StaffList, StaffRow, useRunner, useStaffAsk, type StaffTone } from "../../../components/staff/StaffKit";
import { fetchPresentNow, fetchRoster, manualAttendance, recordReturn, scanAttendance, type PresentRow, type ScanResult } from "../../../api/staff-station";
import { errorText, useLoad } from "../../../hooks/useLoad";
import { T } from "../../../theme/teacher";

/**
 * تبويب «البوابة» (ws/16). مصدر الويب: GateTab/ManualEntry/PresentNow في src/components/attendance/staff.tsx.
 * نفس الاستدعاءات: scan_attendance، att_roster، manual_attendance، present_now، record_return؛ الخادم يحكم.
 * مسح البطاقة هنا لحساب البوابة فقط (gate.scan)؛ التسجيل اليدوي للمعتمدين (attendance.approve)؛
 * تسجيل العودة متاح لكل من يفتح التبويب كما في الويب.
 */
const MOVE_KIND: Record<string, string> = { in: "دخول", out: "خروج", return: "عودة" };
const MOVE_TONE: Record<string, StaffTone> = { in: "mint", return: "blue", out: "muted" };
const KIND_LABEL: Record<string, string> = { arrived: "وصل (يُحتسب الوقت الآن)", excused: "غياب بعذر" };

export const GateTab: React.FC<{ schoolId: string; canScan: boolean; canApprove: boolean; onOpenScanner: () => void; reloadKey: number }> = ({ schoolId, canScan, canApprove, onOpenScanner, reloadKey }) => (
  <View style={st.gap}>
    {canScan ? <GateScan schoolId={schoolId} onOpenScanner={onOpenScanner} /> : null}
    {canApprove ? <ManualEntry schoolId={schoolId} /> : <Notice tone="info">عرض فقط: التسجيل اليدوي الاستثنائي لمن يملك صلاحية «اعتماد الحضور».</Notice>}
    <PresentNow schoolId={schoolId} reloadKey={reloadKey} />
  </View>
);

/** مسح بطاقة الحضور الصباحي من شاشة البوابة (قارئ لوحة المفاتيح)؛ رابط الشاشة الكاملة يفتح تبويب المسح. */
function GateScan({ schoolId, onOpenScanner }: { schoolId: string; onOpenScanner: () => void }) {
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [last, setLast] = useState<ScanResult | null>(null);
  const submit = async () => {
    const token = code.trim();
    if (!token || busy) return;
    setBusy(true);
    setCode("");
    try {
      setLast(await scanAttendance(schoolId, token));
    } catch (e) {
      setLast({ result: "error", message: errorText(e) });
    }
    setBusy(false);
  };
  const tone = last?.result === "present" ? st.okCard : last?.result === "late" ? st.lateCard : last?.result === "duplicate" ? st.dupCard : st.badCard;
  return (
    <SCard>
      <View style={st.headMeta}>
        <ScanLine size={20} color="#0F5145" />
        <AppText weight="extrabold" color={T.ink} style={st.title}>مسح بطاقة الحضور الصباحي</AppText>
      </View>
      <Button title="فتح شاشة المسح الكاملة (كاميرا/قارئ) ←" variant="ghost" onPress={onOpenScanner} />
      <AppText color={T.text2} style={[st.line, { marginBottom: 10 }]}>وجّه قارئ الباركود نحو البطاقة؛ يكتب القارئ الرمز ويضغط Enter تلقائيًا. الوقت يُحتسب من الخادم. البطاقة للحضور فقط وليست تصريح خروج.</AppText>
      <View style={st.formRow}>
        <View style={st.flex}>
          <TextField label="رمز البطاقة" ltr autoCapitalize="none" autoComplete="off" placeholder="رمز البطاقة" value={code} onChangeText={setCode} onSubmitEditing={() => void submit()} returnKeyType="done" blurOnSubmit={false} />
        </View>
        <Button title="تسجيل" disabled={busy} onPress={() => void submit()} />
      </View>
      {last ? (
        <View style={[st.resultCard, tone]} accessibilityLiveRegion="assertive">
          <View style={st.avatar}><AppText weight="extrabold" color={T.ink} style={{ fontSize: 20, lineHeight: 26 }}>{String(last.name ?? "؟").slice(0, 1)}</AppText></View>
          <View style={st.flex}>
            {last.name ? <AppText weight="extrabold" color={T.ink} style={{ fontSize: 16, lineHeight: 24 }}>{last.name}</AppText> : null}
            {last.section ? <AppText color={T.text2} style={st.line}>{last.section}</AppText> : null}
            <View style={st.headMeta}>
              {["present", "late"].includes(last.result ?? "") ? <CheckCircle2 size={18} color="#0F5145" /> : <CircleAlert size={18} color="#B3261E" />}
              <AppText weight="bold" color={T.ink} style={st.line}>{last.message ?? ""}</AppText>
            </View>
          </View>
        </View>
      ) : null}
    </SCard>
  );
}

/** تسجيل يدوي استثنائي (بسبب موثق) — للمعتمدين فقط. */
function ManualEntry({ schoolId }: { schoolId: string }) {
  const roster = useLoad(() => fetchRoster(schoolId).then((r) => r ?? []), [schoolId]);
  const [sid, setSid] = useState("");
  const [kind, setKind] = useState("arrived");
  const [reason, setReason] = useState("");
  const [chooseStudent, studentSheet] = useChoose();
  const [chooseKind, kindSheet] = useChoose();
  const { busy, run, node } = useRunner();
  const picked = (roster.data ?? []).find((s) => s.id === sid);
  const fmtStudent = (id: string) => { const s = (roster.data ?? []).find((x) => x.id === id); return s ? `${s.full_name}${s.section ? ` — ${s.section}` : ""}` : id; };
  const submit = async () => {
    if (!sid) return;
    if (!reason.trim()) return;
    const ok = await run(() => manualAttendance(sid, kind as "arrived" | "excused", reason.trim()), "سُجّل الحضور اليدوي", () => { setSid(""); setReason(""); roster.reload(); });
    void ok;
  };
  return (
    <SCard>
      <AppText weight="extrabold" color={T.ink} style={[st.title, { marginBottom: 10 }]}>تسجيل يدوي استثنائي (بسبب موثق)</AppText>
      {node}
      {roster.error ? <Notice tone="error">تعذّر تحميل قائمة الطلاب</Notice> : null}
      <View style={st.gapSmall}>
        <View>
          <AppText variant="label" color={T.ink}>الطالب</AppText>
          <Button title={picked ? fmtStudent(picked.id) : "— الطالب —"} variant="secondary" disabled={roster.loading} onPress={() => chooseStudent("اختر الطالب", (roster.data ?? []).map((s) => s.id), setSid, fmtStudent, sid)} />
        </View>
        <View>
          <AppText variant="label" color={T.ink}>النوع</AppText>
          <Button title={KIND_LABEL[kind] ?? kind} variant="secondary" onPress={() => chooseKind("نوع التسجيل", Object.keys(KIND_LABEL), setKind, (k) => KIND_LABEL[k] ?? k, kind)} />
        </View>
        <TextField label="السبب (إلزامي)" value={reason} onChangeText={setReason} placeholder="السبب (إلزامي)" />
        <Button title="تسجيل" disabled={busy || !sid || !reason.trim()} onPress={() => void submit()} />
      </View>
      {studentSheet}
      {kindSheet}
    </SCard>
  );
}

/** الموجودون بالمدرسة اليوم: آخر حركة لكل طالب، مع تسجيل العودة. */
function PresentNow({ schoolId, reloadKey }: { schoolId: string; reloadKey: number }) {
  const rows = useLoad(() => fetchPresentNow(schoolId).then((r) => r ?? []), [schoolId, reloadKey]);
  const [filter, setFilter] = useState<"all" | "inside" | "out">("all");
  const [q, setQ] = useState("");
  const ask = useStaffAsk();
  const { busy, run, node } = useRunner();
  useEffect(() => {
    const t = setInterval(() => rows.reload(), 15000);
    return () => clearInterval(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [schoolId]);
  const term = q.trim();
  const filtered = (rows.data ?? []).filter((r) =>
    (filter === "all" || (filter === "out" ? r.last_kind === "out" : r.last_kind !== "out")) &&
    (!term || `${r.student_name} ${r.section ?? ""}`.includes(term)));
  const back = async (r: PresentRow) => {
    const n = await ask.askText({ title: "تسجيل عودة", label: "ملاحظة العودة (اختياري)", required: false });
    if (n === null) return;
    await run(() => recordReturn(r.student_id, n || null), "سُجّلت العودة", rows.reload);
  };
  return (
    <View style={st.gap}>
      <SSection title="الموجودون بالمدرسة اليوم" icon={DoorOpen} />
      <AppText color={T.text2} style={st.line}>آخر حركة لكل طالب: الدخول أو الخروج أو العودة.</AppText>
      {node}
      <SChips label="الحالة" value={filter} onChange={setFilter} items={[{ key: "all", label: "الكل" }, { key: "inside", label: "داخل المدرسة" }, { key: "out", label: "خرج" }]} />
      <SSearch value={q} onChange={setQ} placeholder="ابحث بالطالب أو الشعبة" label="بحث في الموجودين" />
      <StaffList loading={rows.loading} error={rows.error} rows={filtered} emptyTitle="لا توجد حركات اليوم بعد" onRetry={rows.reload} render={(r) => (
        <StaffRow key={r.student_id} icon={DoorOpen} tone={MOVE_TONE[r.last_kind] ?? "muted"} title={r.student_name} lines={[r.section]}
          chips={[{ label: `${MOVE_KIND[r.last_kind] ?? r.last_kind} ⁦${hm(r.last_at)}⁩`, tone: MOVE_TONE[r.last_kind] ?? "muted" }]}>
          {r.last_kind === "out" ? (
            <StaffActions>
              <Button title="تسجيل عودة" variant="secondary" disabled={busy} onPress={() => void back(r)} />
            </StaffActions>
          ) : null}
        </StaffRow>
      )} />
      {ask.node}
    </View>
  );
}

const st = StyleSheet.create({
  gap: { gap: 12 },
  gapSmall: { gap: 10 },
  flex: { flex: 1, gap: 2 },
  headMeta: { flexDirection: "row", alignItems: "center", gap: 6, flexWrap: "wrap" },
  title: { fontSize: 14.5, lineHeight: 22 },
  line: { fontSize: 12.5, lineHeight: 19 },
  formRow: { flexDirection: "row", alignItems: "flex-end", gap: 8 },
  resultCard: { flexDirection: "row", gap: 12, borderWidth: 2, borderRadius: 16, padding: 14, alignItems: "flex-start", marginTop: 10 },
  avatar: { width: 52, height: 52, borderRadius: 26, backgroundColor: "#FFFFFF", alignItems: "center", justifyContent: "center" },
  okCard: { borderColor: "#0F5145", backgroundColor: "#E9F5F0" },
  lateCard: { borderColor: "#C77700", backgroundColor: "#FBF3E2" },
  dupCard: { borderColor: "#B9CCC6", backgroundColor: "#F1F5F3" },
  badCard: { borderColor: "#B3261E", backgroundColor: "#FBECEA" },
});
