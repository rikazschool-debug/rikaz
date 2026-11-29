import React, { useEffect, useState } from "react";
import { StyleSheet, View } from "react-native";
import { TreePalm, Plus, Thermometer } from "lucide-react-native";
import { AppText, Notice } from "../../../components/ui";
import { Button, DataState, SubScreen, TextField } from "../../../components/teacher/TInner";
import { errorText, useLoad } from "../../../hooks/useLoad";
import { cancelLeave, fetchMyLeaves, previewLeave, requestLeave, type HrLeaveType } from "../../../api/hr";
import { HrBadge, HrCard, HrDivider, HrRow, HrSection, monthLabel, type Tone } from "./HrKit";
import { T, TR, TSHADOW } from "../../../theme/teacher";
import { SPACING } from "../../../theme/tokens";

/** الإجازات: الأرصدة من hr_leave_my، طلباتي، وطلب جديد مع معاينة المدة. */

const LEAVE_STATUS: Record<string, { label: string; tone: Tone }> = {
  pending_manager: { label: "لدى المدير", tone: "amber" },
  pending_hr: { label: "لدى الموارد البشرية", tone: "amber" },
  approved: { label: "مقبولة", tone: "mint" },
  rejected: { label: "مرفوضة", tone: "danger" },
  returned: { label: "أعيدت للتعديل", tone: "violet" },
  cancelled: { label: "ملغاة", tone: "muted" },
  canceled: { label: "ملغاة", tone: "muted" },
};

const dayMonthAr = (iso: string) => `${Number(iso.slice(8, 10))} ${monthLabel(iso).split(" ")[0]} ${iso.slice(0, 4)}`;
const rangeAr = (a?: string, b?: string) => (a && b ? `${dayMonthAr(a)} – ${dayMonthAr(b)}` : "");
const cancellable = (s?: string) => s === "pending_manager" || s === "pending_hr" || s === "approved" || s === "returned";

export function HrLeaves({ org, onBack, onNew }: { org: string; onBack: () => void; onNew: () => void }) {
  const q = useLoad(() => fetchMyLeaves(org), [org]);
  const [cancelId, setCancelId] = useState<string | null>(null);
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const data = q.data && q.data.employee ? q.data : null;
  const types = data?.types ?? [];
  const requests = (data?.requests ?? []).filter((r) => r.status !== "cancelled" && r.status !== "canceled");

  async function doCancel(id: string, rev: number) {
    setBusy(true); setErr(null);
    try { await cancelLeave(id, rev, reason.trim()); setCancelId(null); setReason(""); q.reload(); } catch (e) { setErr(errorText(e)); } finally { setBusy(false); }
  }

  return (
    <SubScreen title="الإجازات" eyebrow={data?.manager ? `المعتمد: ${data.manager}` : "الأرصدة والطلبات"} onBack={onBack} refreshing={q.loading} onRefresh={q.reload}>
      {err ? <Notice tone="error">{err}</Notice> : null}
      {types.length ? (
        <View style={st.balRow}>
          {types.slice(0, 2).map((t) => <BalanceCard key={t.id} t={t} />)}
        </View>
      ) : null}
      <Button title="طلب إجازة جديدة" onPress={onNew} icon={Plus} />
      <HrSection title="طلباتي" note={requests.length ? `${requests.length} طلبات` : undefined} />
      <DataState loading={q.loading} error={q.error} empty={!requests.length} emptyTitle="لا توجد طلبات إجازة" emptyHint="قدّم أول طلب من الزر أعلاه." onRetry={q.reload}>
        <HrCard>
          {requests.map((r, i) => {
            const meta = LEAVE_STATUS[r.status ?? ""] ?? { label: r.status ?? "—", tone: "muted" as Tone };
            const sick = (r.type_name ?? r.type ?? "").includes("مرض");
            return (
              <React.Fragment key={r.id}>
                {i ? <HrDivider /> : null}
                <HrRow icon={sick ? Thermometer : TreePalm} tone={sick ? "danger" : "blue"}
                  title={`${r.type_name ?? "إجازة"}${r.days != null ? ` · ${r.days} ${r.days === 1 ? "يوم" : "أيام"}` : ""}`}
                  sub={`${rangeAr(r.start_date, r.end_date)}${r.decision_reason ? ` · ${r.decision_reason}` : ""}`}
                  end={cancellable(r.status) ? (
                    <Button variant="secondary" title="إلغاء" onPress={() => { setCancelId(cancelId === r.id ? null : r.id); setReason(""); }} style={{ alignSelf: "flex-start" }} />
                  ) : <HrBadge label={meta.label} tone={meta.tone} />} />
                {cancelId === r.id ? (
                  <View style={st.cancelBox}>
                    <HrBadge label={meta.label} tone={meta.tone} />
                    <TextField label="سبب الإلغاء" value={reason} onChangeText={setReason} placeholder="اذكر سبب الإلغاء" />
                    <View style={st.btnRow}>
                      <View style={st.flex}><Button title="تأكيد الإلغاء" variant="destructive" loading={busy} disabled={!reason.trim()} onPress={() => void doCancel(r.id, r.rev ?? 0)} /></View>
                      <Button title="تراجع" variant="secondary" onPress={() => setCancelId(null)} />
                    </View>
                  </View>
                ) : null}
              </React.Fragment>
            );
          })}
        </HrCard>
      </DataState>
    </SubScreen>
  );
}

const BalanceCard: React.FC<{ t: HrLeaveType }> = ({ t }) => {
  const sick = t.name.includes("مرض");
  return (
    <View style={st.balCard}>
      <View style={st.balHead}>
        <View style={[st.balIc, { backgroundColor: sick ? T.dangerWash : T.mint }]}>{sick ? <Thermometer size={18} color={T.danger} /> : <TreePalm size={18} color={T.primary} />}</View>
        <AppText weight="bold" color={T.ink} style={{ fontSize: 13.5 }} numberOfLines={1}>{t.name}</AppText>
      </View>
      <AppText weight="extrabold" color={T.ink} style={{ fontSize: 21, lineHeight: 27 }}>
        {t.balance ?? 0} <AppText color={T.text2} style={{ fontSize: 12 }}>يوم متبقٍ</AppText>
      </AppText>
      {t.pending ? <AppText color={T.amberText} style={{ fontSize: 11 }}>{`${t.pending} يوم قيد الاعتماد`}</AppText> : null}
    </View>
  );
};

/* ---------- طلب إجازة ---------- */
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

export function HrLeaveNew({ org, onBack }: { org: string; onBack: () => void }) {
  const q = useLoad(() => fetchMyLeaves(org), [org]);
  const types = q.data && q.data.employee ? q.data.types ?? [] : [];
  const [type, setType] = useState<string | null>(null);
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const [preview, setPreview] = useState<{ ok: boolean; days?: number; error?: string; balance?: number | null } | null>(null);
  const chosen = type ?? types[0]?.id ?? null;
  const validDates = DATE_RE.test(from) && DATE_RE.test(to) && from <= to;

  useEffect(() => {
    let alive = true;
    if (!chosen || !validDates) { setPreview(null); return; }
    previewLeave(org, chosen, from, to).then((p) => alive && setPreview(p)).catch(() => alive && setPreview(null));
    return () => { alive = false; };
  }, [org, chosen, from, to, validDates]);

  async function submit() {
    if (!chosen || !validDates) return;
    setBusy(true); setErr(null);
    try {
      await requestLeave(org, chosen, from, to, note.trim() || null);
      setDone(true);
      setTimeout(onBack, 900);
    } catch (e) { setErr(errorText(e)); } finally { setBusy(false); }
  }

  return (
    <SubScreen title="طلب إجازة" eyebrow="يُرسل للاعتماد" onBack={onBack}>
      {err ? <Notice tone="error">{err}</Notice> : null}
      {done ? <Notice tone="success">أُرسل الطلب للاعتماد.</Notice> : null}
      <AppText weight="extrabold" color={T.ink} style={st.label}>نوع الإجازة</AppText>
      <View style={st.seg}>
        {types.map((t) => (
          <AppText key={t.id} onPress={() => setType(t.id)} style={[st.segO, chosen === t.id && st.segOn]}>{t.name}</AppText>
        ))}
        {!types.length && !q.loading ? <AppText color={T.text2} style={{ fontSize: 12 }}>لا توجد أنواع إجازات مفعّلة.</AppText> : null}
      </View>
      <View style={st.frow}>
        <View style={st.fgroup}>
          <TextField label="من تاريخ" value={from} onChangeText={setFrom} placeholder="2026-12-14" keyboardType="numbers-and-punctuation" ltr />
        </View>
        <View style={st.fgroup}>
          <TextField label="إلى تاريخ" value={to} onChangeText={setTo} placeholder="2026-12-18" keyboardType="numbers-and-punctuation" ltr />
        </View>
      </View>
      {from && to && !validDates ? <Notice tone="warning">صيغة التاريخ: سنة-شهر-يوم، ويجب ألا يسبق تاريخ النهاية بدايتها.</Notice> : null}
      {preview ? (
        preview.ok ? (
          <View style={st.preview}>
            <View style={st.flex}>
              <AppText weight="extrabold" color={T.primary} style={{ fontSize: 14 }}>{`المدة: ${preview.days ?? "…"} ${preview.days === 1 ? "يوم عمل" : "أيام عمل"}`}</AppText>
              {preview.balance != null ? <AppText color={T.text2} style={{ fontSize: 12 }}>{`الرصيد الحالي: ${preview.balance} يوم`}</AppText> : null}
            </View>
            <HrBadge label="صالح للتقديم" tone="mint" />
          </View>
        ) : <Notice tone="warning">{preview.error ?? "لا يمكن تقديم الطلب لهذه المدة."}</Notice>
      ) : null}
      <TextField label="ملاحظة (اختياري)" value={note} onChangeText={setNote} placeholder="مثال: سفر عائلي" multiline />
      <View style={st.btnRow}>
        <View style={st.flex}><Button title="إرسال الطلب" onPress={() => void submit()} loading={busy} disabled={!chosen || !validDates || preview?.ok === false} /></View>
        <Button title="إلغاء" variant="secondary" onPress={onBack} />
      </View>
    </SubScreen>
  );
}

const st = StyleSheet.create({
  balRow: { flexDirection: "row", gap: 10 },
  balCard: { flex: 1, backgroundColor: T.surface, borderRadius: TR.card, borderWidth: 1, borderColor: T.hairline, padding: SPACING.lg, gap: 8, ...TSHADOW.l1 },
  balHead: { flexDirection: "row", alignItems: "center", gap: 8 },
  balIc: { width: 34, height: 34, borderRadius: 12, alignItems: "center", justifyContent: "center" },
  label: { fontSize: 14, paddingHorizontal: 4 },
  seg: { backgroundColor: T.mint, borderRadius: TR.chip, padding: 4, flexDirection: "row", flexWrap: "wrap", gap: 4 },
  segO: { flexGrow: 1, textAlign: "center", paddingVertical: 9, paddingHorizontal: 12, borderRadius: TR.chip, fontSize: 13.5, fontWeight: "700", color: T.text2, overflow: "hidden" },
  segOn: { backgroundColor: T.primary, color: "#fff" },
  frow: { flexDirection: "row", gap: 10 },
  fgroup: { flex: 1 },
  preview: { backgroundColor: T.mint, borderRadius: 22, borderWidth: 1, borderColor: T.mintStrong, padding: SPACING.lg, flexDirection: "row", alignItems: "center", gap: SPACING.md },
  flex: { flex: 1, minWidth: 0 },
  btnRow: { flexDirection: "row", gap: 10, alignItems: "center" },
  cancelBox: { paddingHorizontal: SPACING.lg, paddingBottom: SPACING.lg, gap: SPACING.sm },
});
