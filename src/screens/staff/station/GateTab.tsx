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
import { t as tr } from "../../../i18n";
import { useTheme, type Theme } from "../../../theme/ThemeProvider";
import { dk } from "../../../theme/dk";

/**
 * تبويب «البوابة» (ws/16). مصدر الويب: GateTab/ManualEntry/PresentNow في src/components/attendance/staff.tsx.
 * نفس الاستدعاءات: scan_attendance، att_roster، manual_attendance، present_now، record_return؛ الخادم يحكم.
 * مسح البطاقة هنا لحساب البوابة فقط (gate.scan)؛ التسجيل اليدوي للمعتمدين (attendance.approve)؛
 * تسجيل العودة متاح لكل من يفتح التبويب كما في الويب.
 */
const MOVE_KIND_f = (): Record<string, string> => ({ in: tr("wp10.GateTab.1"), out: tr("wp10.GateTab.2"), return: tr("wp10.GateTab.3") });
const MOVE_TONE: Record<string, StaffTone> = { in: "mint", return: "blue", out: "muted" };
const KIND_LABEL_f = (): Record<string, string> => ({ arrived: tr("wp10.GateTab.4"), excused: tr("wp10.GateTab.5") });

export const GateTab: React.FC<{ schoolId: string; canScan: boolean; canApprove: boolean; onOpenScanner: () => void; reloadKey: number }> = ({ schoolId, canScan, canApprove, onOpenScanner, reloadKey }) => {
  const th = useTheme(); const st = use_st(th);
  return (
  <View style={st.gap}>
    {canScan ? <GateScan schoolId={schoolId} onOpenScanner={onOpenScanner} /> : null}
    {canApprove ? <ManualEntry schoolId={schoolId} /> : <Notice tone="info">{tr("wp10.GateTab.6")}</Notice>}
    <PresentNow schoolId={schoolId} reloadKey={reloadKey} />
  </View>
);
};

/** مسح بطاقة الحضور الصباحي من شاشة البوابة (قارئ لوحة المفاتيح)؛ رابط الشاشة الكاملة يفتح تبويب المسح. */
function GateScan({ schoolId, onOpenScanner }: { schoolId: string; onOpenScanner: () => void }) {
  const th = useTheme(); const st = use_st(th);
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
        <ScanLine size={20} color={th.isDark ? th.x.link : th.s.primary} />
        <AppText weight="extrabold" color={th.s.ink} style={st.title}>{tr("wp10.GateTab.7")}</AppText>
      </View>
      <Button title={tr("wp10.GateTab.8")} variant="ghost" onPress={onOpenScanner} />
      <AppText color={th.s.text2} style={[st.line, { marginBottom: 10 }]}>{tr("wp10.GateTab.9")}</AppText>
      <View style={st.formRow}>
        <View style={st.flex}>
          <TextField label={tr("wp10.GateTab.10")} ltr autoCapitalize="none" autoComplete="off" placeholder={tr("wp10.GateTab.10")} value={code} onChangeText={setCode} onSubmitEditing={() => void submit()} returnKeyType="done" blurOnSubmit={false} />
        </View>
        <Button title={tr("wp10.GateTab.11")} disabled={busy} onPress={() => void submit()} />
      </View>
      {last ? (
        <View style={[st.resultCard, tone]} accessibilityLiveRegion="assertive">
          <View style={st.avatar}><AppText weight="extrabold" color={th.s.ink} style={{ fontSize: 20, lineHeight: 26 }}>{String(last.name ?? tr("wp10.GateTab.12")).slice(0, 1)}</AppText></View>
          <View style={st.flex}>
            {last.name ? <AppText weight="extrabold" color={th.s.ink} style={{ fontSize: 16, lineHeight: 24 }}>{last.name}</AppText> : null}
            {last.section ? <AppText color={th.s.text2} style={st.line}>{last.section}</AppText> : null}
            <View style={st.headMeta}>
              {["present", "late"].includes(last.result ?? "") ? <CheckCircle2 size={18} color={th.isDark ? th.x.link : th.s.primary} /> : <CircleAlert size={18} color={dk(th, "#B3261E", "fg")} />}
              <AppText weight="bold" color={th.s.ink} style={st.line}>{last.message ?? ""}</AppText>
            </View>
          </View>
        </View>
      ) : null}
    </SCard>
  );
}

/** تسجيل يدوي استثنائي (بسبب موثق) — للمعتمدين فقط. */
function ManualEntry({ schoolId }: { schoolId: string }) {
  const th = useTheme(); const st = use_st(th);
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
    const ok = await run(() => manualAttendance(sid, kind as "arrived" | "excused", reason.trim()), tr("wp10.GateTab.13"), () => { setSid(""); setReason(""); roster.reload(); });
    void ok;
  };
  return (
    <SCard>
      <AppText weight="extrabold" color={th.s.ink} style={[st.title, { marginBottom: 10 }]}>{tr("wp10.GateTab.14")}</AppText>
      {node}
      {roster.error ? <Notice tone="error">{tr("wp10.GateTab.15")}</Notice> : null}
      <View style={st.gapSmall}>
        <View>
          <AppText variant="label" color={th.s.ink}>{tr("wp10.GateTab.16")}</AppText>
          <Button title={picked ? fmtStudent(picked.id) : tr("wp10.GateTab.17")} variant="secondary" disabled={roster.loading} onPress={() => chooseStudent(tr("wp10.GateTab.18"), (roster.data ?? []).map((s) => s.id), setSid, fmtStudent, sid)} />
        </View>
        <View>
          <AppText variant="label" color={th.s.ink}>{tr("wp10.GateTab.19")}</AppText>
          <Button title={KIND_LABEL_f()[kind] ?? kind} variant="secondary" onPress={() => chooseKind(tr("wp10.GateTab.20"), Object.keys(KIND_LABEL_f()), setKind, (k) => KIND_LABEL_f()[k] ?? k, kind)} />
        </View>
        <TextField label={tr("wp10.GateTab.21")} value={reason} onChangeText={setReason} placeholder={tr("wp10.GateTab.21")} />
        <Button title={tr("wp10.GateTab.11")} disabled={busy || !sid || !reason.trim()} onPress={() => void submit()} />
      </View>
      {studentSheet}
      {kindSheet}
    </SCard>
  );
}

/** الموجودون بالمدرسة اليوم: آخر حركة لكل طالب، مع تسجيل العودة. */
function PresentNow({ schoolId, reloadKey }: { schoolId: string; reloadKey: number }) {
  const th = useTheme(); const st = use_st(th);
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
    const n = await ask.askText({ title: tr("wp10.GateTab.22"), label: tr("wp10.GateTab.23"), required: false });
    if (n === null) return;
    await run(() => recordReturn(r.student_id, n || null), tr("wp10.GateTab.24"), rows.reload);
  };
  return (
    <View style={st.gap}>
      <SSection title={tr("wp10.GateTab.25")} icon={DoorOpen} />
      <AppText color={th.s.text2} style={st.line}>{tr("wp10.GateTab.26")}</AppText>
      {node}
      <SChips label={tr("wp10.GateTab.27")} value={filter} onChange={setFilter} items={[{ key: "all", label: tr("wp10.GateTab.28") }, { key: "inside", label: tr("wp10.GateTab.29") }, { key: "out", label: tr("wp10.GateTab.30") }]} />
      <SSearch value={q} onChange={setQ} placeholder={tr("wp10.GateTab.31")} label={tr("wp10.GateTab.32")} />
      <StaffList loading={rows.loading} error={rows.error} rows={filtered} emptyTitle={tr("wp10.GateTab.33")} onRetry={rows.reload} render={(r) => (
        <StaffRow key={r.student_id} icon={DoorOpen} tone={MOVE_TONE[r.last_kind] ?? "muted"} title={r.student_name} lines={[r.section]}
          chips={[{ label: `${MOVE_KIND_f()[r.last_kind] ?? r.last_kind} ⁦${hm(r.last_at)}⁩`, tone: MOVE_TONE[r.last_kind] ?? "muted" }]}>
          {r.last_kind === "out" ? (
            <StaffActions>
              <Button title={tr("wp10.GateTab.22")} variant="secondary" disabled={busy} onPress={() => void back(r)} />
            </StaffActions>
          ) : null}
        </StaffRow>
      )} />
      {ask.node}
    </View>
  );
}

const mk_st = (th: Theme) => StyleSheet.create({
  gap: { gap: 12 },
  gapSmall: { gap: 10 },
  flex: { flex: 1, gap: 2 },
  headMeta: { flexDirection: "row", alignItems: "center", gap: 6, flexWrap: "wrap" },
  title: { fontSize: 14.5, lineHeight: 22 },
  line: { fontSize: 12.5, lineHeight: 19 },
  formRow: { flexDirection: "row", alignItems: "flex-end", gap: 8 },
  resultCard: { flexDirection: "row", gap: 12, borderWidth: 2, borderRadius: 16, padding: 14, alignItems: "flex-start", marginTop: 10 },
  avatar: { width: 52, height: 52, borderRadius: 26, backgroundColor: th.s.surface, alignItems: "center", justifyContent: "center" },
  okCard: { borderColor: dk(th, "#0F5145", "line"), backgroundColor: dk(th, "#E9F5F0", "bg") },
  lateCard: { borderColor: dk(th, "#C77700", "line"), backgroundColor: dk(th, "#FBF3E2", "bg") },
  dupCard: { borderColor: dk(th, "#B9CCC6", "line"), backgroundColor: dk(th, "#F1F5F3", "bg") },
  badCard: { borderColor: dk(th, "#B3261E", "line"), backgroundColor: dk(th, "#FBECEA", "bg") },
});
const use_st = (th: Theme) => React.useMemo(() => mk_st(th), [th]);
