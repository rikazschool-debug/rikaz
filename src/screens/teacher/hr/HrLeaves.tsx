import { SelectField } from "../../../components/SelectField";
import { DateField } from "../../../components/DateField";
import React, { useEffect, useState } from "react";
import { StyleSheet, View } from "react-native";
import { TreePalm, Plus, Thermometer } from "../../../lib/icons";
import { AppText, Notice } from "../../../components/ui";
import { Button, DataState, SubScreen, TextField } from "../../../components/teacher/TInner";
import { errorText, useLoad } from "../../../hooks/useLoad";
import { cancelLeave, fetchMyLeaves, previewLeave, requestLeave, type HrLeaveType } from "../../../api/hr";
import { HrBadge, HrCard, HrDivider, HrRow, HrSection, monthLabel, type Tone } from "./HrKit";
import { T, TR, TSHADOW } from "../../../theme/teacher";
import { SPACING } from "../../../theme/tokens";
import { t as tr } from "../../../i18n";
import { useTheme, type Theme } from "../../../theme/ThemeProvider";

/** الإجازات: الأرصدة من hr_leave_my، طلباتي، وطلب جديد مع معاينة المدة. */

const LEAVE_STATUS_f = (): Record<string, { label: string; tone: Tone }> => ({
  pending_manager: { label: tr("wp10.HrLeaves.1"), tone: "amber" },
  pending_hr: { label: tr("wp10.HrLeaves.2"), tone: "amber" },
  approved: { label: tr("wp10.HrLeaves.3"), tone: "mint" },
  rejected: { label: tr("wp10.HrLeaves.4"), tone: "danger" },
  returned: { label: tr("wp10.HrLeaves.5"), tone: "violet" },
  cancelled: { label: tr("wp10.HrLeaves.6"), tone: "muted" },
  canceled: { label: tr("wp10.HrLeaves.6"), tone: "muted" },
});

const dayMonthAr = (iso: string) => `${Number(iso.slice(8, 10))} ${monthLabel(iso).split(" ")[0]} ${iso.slice(0, 4)}`;
const rangeAr = (a?: string, b?: string) => (a && b ? `${dayMonthAr(a)} – ${dayMonthAr(b)}` : "");
const cancellable = (s?: string) => s === "pending_manager" || s === "pending_hr" || s === "approved" || s === "returned";

export function HrLeaves({ org, onBack, onNew }: { org: string; onBack: () => void; onNew: () => void }) {
  const th = useTheme(); const st = use_st(th);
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
    <SubScreen title={tr("wp10.HrLeaves.7")} eyebrow={data?.manager ? tr("wp10.HrLeaves.8", { p0: data.manager }) : tr("wp10.HrLeaves.9")} onBack={onBack} refreshing={q.loading} onRefresh={q.reload}>
      {err ? <Notice tone="error">{err}</Notice> : null}
      {types.length ? (
        <View style={st.balRow}>
          {types.slice(0, 2).map((t) => <BalanceCard key={t.id} t={t} />)}
        </View>
      ) : null}
      <Button title={tr("wp10.HrLeaves.10")} onPress={onNew} icon={Plus} />
      <HrSection title={tr("wp10.HrLeaves.11")} note={requests.length ? tr("wp10.HrLeaves.12", { p0: requests.length }) : undefined} />
      <DataState loading={q.loading} error={q.error} empty={!requests.length} emptyTitle={tr("wp10.HrLeaves.13")} emptyHint={tr("wp10.HrLeaves.14")} onRetry={q.reload}>
        <HrCard>
          {requests.map((r, i) => {
            const meta = LEAVE_STATUS_f()[r.status ?? ""] ?? { label: r.status ?? "—", tone: "muted" as Tone };
            const sick = (r.type ?? "").includes("مرض");
            return (
              <React.Fragment key={r.id}>
                {i ? <HrDivider /> : null}
                <HrRow icon={sick ? Thermometer : TreePalm} tone={sick ? "danger" : "blue"}
                  title={`${r.type ?? tr("wp10.HrLeaves.15")}${r.days != null ? ` · ${r.days} ${r.days === 1 ? tr("wp10.HrLeaves.16") : tr("wp10.HrLeaves.17")}` : ""}`}
                  sub={`${rangeAr(r.start_date, r.end_date)}${r.decision_reason ? ` · ${r.decision_reason}` : ""}`}
                  end={cancellable(r.status) ? (
                    <Button variant="secondary" title={tr("wp10.HrLeaves.18")} onPress={() => { setCancelId(cancelId === r.id ? null : r.id); setReason(""); }} style={{ alignSelf: "flex-start" }} />
                  ) : <HrBadge label={meta.label} tone={meta.tone} />} />
                {cancelId === r.id ? (
                  <View style={st.cancelBox}>
                    <HrBadge label={meta.label} tone={meta.tone} />
                    <TextField label={tr("wp10.HrLeaves.19")} value={reason} onChangeText={setReason} placeholder={tr("wp10.HrLeaves.20")} />
                    <View style={st.btnRow}>
                      <View style={st.flex}><Button title={tr("wp10.HrLeaves.21")} variant="destructive" loading={busy} disabled={!reason.trim()} onPress={() => void doCancel(r.id, r.rev ?? 0)} /></View>
                      <Button title={tr("wp10.HrLeaves.22")} variant="secondary" onPress={() => setCancelId(null)} />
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
  const th = useTheme(); const st = use_st(th);
  const sick = t.name.includes("مرض");
  return (
    <View style={st.balCard}>
      <View style={st.balHead}>
        <View style={[st.balIc, { backgroundColor: sick ? th.s.dangerWash : th.s.mint }]}>{sick ? <Thermometer size={18} color={th.s.danger} /> : <TreePalm size={18} color={th.isDark ? th.x.link : th.s.primary} />}</View>
        <AppText weight="bold" color={th.s.ink} style={{ fontSize: 13.5 }} numberOfLines={1}>{t.name}</AppText>
      </View>
      <AppText weight="extrabold" color={th.s.ink} style={{ fontSize: 21, lineHeight: 27 }}>
        {t.balance ?? 0} <AppText color={th.s.text2} style={{ fontSize: 12 }}>{tr("wp10.HrLeaves.23")}</AppText>
      </AppText>
      {t.pending ? <AppText color={th.s.amberText} style={{ fontSize: 11 }}>{tr("wp10.HrLeaves.24", { p0: t.pending })}</AppText> : null}
    </View>
  );
};

/* ---------- طلب إجازة ---------- */
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

export function HrLeaveNew({ org, onBack }: { org: string; onBack: () => void }) {
  const th = useTheme(); const st = use_st(th);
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
    <SubScreen title={tr("wp10.HrLeaves.25")} eyebrow={tr("wp10.HrLeaves.26")} onBack={onBack}>
      {err ? <Notice tone="error">{err}</Notice> : null}
      {done ? <Notice tone="success">{tr("wp10.HrLeaves.27")}</Notice> : null}
      {types.length ? (
        <SelectField label={tr("wp10.HrLeaves.28")} value={chosen} options={types.map((t) => ({ value: t.id, label: t.name }))} onChange={setType} />
      ) : !q.loading ? (
        <Notice tone="warning">{tr("wp10.HrLeaves.29")}</Notice>
      ) : null}
      <View style={st.frow}>
        <View style={st.fgroup}>
          <DateField label={tr("wp10.HrLeaves.30")} value={from} onChange={(v) => { setFrom(v); if (to && to < v) setTo(v); }} />
        </View>
        <View style={st.fgroup}>
          <DateField label={tr("wp10.HrLeaves.31")} value={to} onChange={setTo} min={from || undefined} />
        </View>
      </View>
      {from && to && !validDates ? <Notice tone="warning">{tr("wp10.HrLeaves.32")}</Notice> : null}
      {preview ? (
        preview.ok ? (
          <View style={st.preview}>
            <View style={st.flex}>
              <AppText weight="extrabold" color={th.isDark ? th.x.link : th.s.primary} style={{ fontSize: 14 }}>{tr("wp10.HrLeaves.33", { p0: preview.days ?? "…", p1: preview.days === 1 ? tr("wp10.HrLeaves.34") : tr("wp10.HrLeaves.35") })}</AppText>
              {preview.balance != null ? <AppText color={th.s.text2} style={{ fontSize: 12 }}>{tr("wp10.HrLeaves.36", { p0: preview.balance })}</AppText> : null}
            </View>
            <HrBadge label={tr("wp10.HrLeaves.37")} tone="mint" />
          </View>
        ) : <Notice tone="warning">{preview.error ?? tr("wp10.HrLeaves.38")}</Notice>
      ) : null}
      <TextField label={tr("wp10.HrLeaves.39")} value={note} onChangeText={setNote} placeholder={tr("wp10.HrLeaves.40")} multiline />
      <View style={st.btnRow}>
        <View style={st.flex}><Button title={tr("wp10.HrLeaves.41")} onPress={() => void submit()} loading={busy} disabled={!chosen || !validDates || preview?.ok === false} /></View>
        <Button title={tr("wp10.HrLeaves.18")} variant="secondary" onPress={onBack} />
      </View>
    </SubScreen>
  );
}

const mk_st = (th: Theme) => StyleSheet.create({
  balRow: { flexDirection: "row", gap: 10 },
  balCard: { flex: 1, backgroundColor: th.s.surface, borderRadius: TR.card, borderWidth: 1, borderColor: th.s.hairline, padding: SPACING.lg, gap: 8, ...TSHADOW.l1 },
  balHead: { flexDirection: "row", alignItems: "center", gap: 8 },
  balIc: { width: 34, height: 34, borderRadius: 12, alignItems: "center", justifyContent: "center" },
  label: { fontSize: 14, paddingHorizontal: 4 },
  seg: { backgroundColor: th.s.mint, borderRadius: TR.chip, padding: 4, flexDirection: "row", flexWrap: "wrap", gap: 4 },
  segO: { flexGrow: 1, textAlign: "center", paddingVertical: 9, paddingHorizontal: 12, borderRadius: TR.chip, fontSize: 13.5, fontWeight: "700", color: th.s.text2, overflow: "hidden" },
  segOn: { backgroundColor: th.s.primary, color: "#fff" },
  frow: { flexDirection: "row", gap: 10 },
  fgroup: { flex: 1 },
  preview: { backgroundColor: th.s.mint, borderRadius: 22, borderWidth: 1, borderColor: th.s.mintStrong, padding: SPACING.lg, flexDirection: "row", alignItems: "center", gap: SPACING.md },
  flex: { flex: 1, minWidth: 0 },
  btnRow: { flexDirection: "row", gap: 10, alignItems: "center" },
  cancelBox: { paddingHorizontal: SPACING.lg, paddingBottom: SPACING.lg, gap: SPACING.sm },
});
const use_st = (th: Theme) => React.useMemo(() => mk_st(th), [th]);
