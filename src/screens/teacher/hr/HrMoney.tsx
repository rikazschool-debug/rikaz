import { ChevronNext, ChevronPrev } from "../../../i18n/rtl";
import { DateField } from "../../../components/DateField";
import React, { useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { ChevronLeft, HandCoins, Plus, ReceiptText, TrendingDown, TrendingUp } from "../../../lib/icons";
import { AppText, Notice } from "../../../components/ui";
import { Button, DataState, SubScreen, TextField } from "../../../components/teacher/TInner";
import { errorText, useLoad } from "../../../hooks/useLoad";
import { fetchMyMoney, fetchMyPayslip, requestAdvance, type HrMoney } from "../../../api/hr";
import { riyadhToday } from "../../../lib/studentData";
import { HrBadge, HrCard, HrDivider, HrProgress, HrRow, HrSection, money, monthLabel, type Tone } from "./HrKit";
import { TR, TSHADOW } from "../../../theme/teacher";
import { SPACING } from "../../../theme/tokens";
import { t as tr } from "../../../i18n";
import { useTheme, type Theme } from "../../../theme/ThemeProvider";
import { dk } from "../../../theme/dk";

/** الراتب والسلف: قسائم الرواتب وتفاصيلها من hr_my_money/hr_my_payslip، وطلب السلفة ومتابعتها. */

export function HrSalary({ org, onBack, onOpen, onAdvances }: { org: string; onBack: () => void; onOpen: (id: string) => void; onAdvances: () => void }) {
  const th = useTheme(); const st = use_st(th);
  const q = useLoad(() => fetchMyMoney(org), [org]);
  const payslips = q.data?.payslips ?? [];
  const advances = q.data?.advances ?? [];
  const latest = payslips[0];
  const activeAdv = advances.find((a) => a.status === "active" || a.status === "approved");

  return (
    <SubScreen title={tr("wp10.HrMoney.1")} eyebrow={tr("wp10.HrMoney.2")} onBack={onBack} refreshing={q.loading} onRefresh={q.reload}>
      <DataState loading={q.loading} error={q.error} empty={!payslips.length} emptyTitle={tr("wp10.HrMoney.3")} emptyHint={tr("wp10.HrMoney.4")} onRetry={q.reload}>
        {latest ? (
          <View style={st.hero}>
            <View style={st.heroC1} /><View style={st.heroC2} />
            <AppText color={th.s.onPrimaryMuted} style={st.heroLabel}>{tr("wp10.HrMoney.5", { p0: monthLabel(latest.month) })}</AppText>
            <AppText weight="extrabold" color={th.s.onPrimary} style={st.heroValue}>
              {money(latest.net)} <AppText color={th.s.onPrimaryMuted} style={st.heroCur}>{tr("wp10.HrMoney.6")}</AppText>
            </AppText>
            <View style={st.heroStats}>
              <View style={st.heroStat}><AppText style={st.heroStatL}>{tr("wp10.HrMoney.7")}</AppText><AppText style={st.heroStatV} weight="extrabold">{money(latest.gross)}</AppText></View>
              <View style={st.heroStat}><AppText style={st.heroStatL}>{tr("wp10.HrMoney.8")}</AppText><AppText style={st.heroStatV} weight="extrabold">{money(latest.deductions)}</AppText></View>
              <View style={st.heroStat}><AppText style={st.heroStatL}>{tr("wp10.HrMoney.9")}</AppText><AppText style={st.heroStatV} weight="extrabold">{latest.payment_status === "paid" ? tr("wp10.HrMoney.10") : tr("wp10.HrMoney.11")}</AppText></View>
            </View>
            <Button title={tr("wp10.HrMoney.12")} variant="secondary" onPress={() => onOpen(latest.id)} />
          </View>
        ) : null}

        {activeAdv ? (
          <HrCard>
            <HrRow icon={HandCoins} tone="amber" title={tr("wp10.HrMoney.13", { p0: money(activeAdv.amount) })}
              sub={tr("wp10.HrMoney.14", { p0: money(activeAdv.repaid), p1: money(activeAdv.amount) })}
              end={<HrBadge label={tr("wp10.HrMoney.15")} tone="amber" />} />
            <View style={st.padRow}><HrProgress ratio={(activeAdv.repaid ?? 0) / Math.max(1, activeAdv.amount ?? 1)} color={th.s.amber} /></View>
          </HrCard>
        ) : null}

        <HrSection title={tr("wp10.HrMoney.16")} note={payslips.length ? tr("wp10.HrMoney.17", { p0: payslips.length }) : undefined} />
        <HrCard>
          {payslips.map((p, i) => (
            <React.Fragment key={p.id}>
              {i ? <HrDivider /> : null}
              <Pressable onPress={() => onOpen(p.id)} accessibilityRole="button" accessibilityLabel={tr("wp10.HrMoney.18", { p0: monthLabel(p.month) })} style={({ pressed }) => pressed && { backgroundColor: th.s.mint }}>
                <HrRow icon={ReceiptText} tone="violet" title={tr("wp10.HrMoney.18", { p0: monthLabel(p.month) })}
                  sub={tr("wp10.HrMoney.19", { p0: money(p.net), p1: p.payment_status === "paid" ? tr("wp10.HrMoney.20") : tr("wp10.HrMoney.21") })}
                  end={<ChevronNext size={18} color={th.s.muted} />} />
              </Pressable>
            </React.Fragment>
          ))}
        </HrCard>

        <Pressable onPress={onAdvances} accessibilityRole="button" accessibilityLabel={tr("wp10.HrMoney.22")} style={({ pressed }) => [st.advLink, pressed && { backgroundColor: th.s.mint }]}>
          <View style={st.advIc}><HandCoins size={20} color={th.s.amberText} /></View>
          <View style={st.flex}>
            <AppText weight="bold" color={th.s.ink} style={{ fontSize: 15 }}>{tr("wp10.HrMoney.22")}</AppText>
            <AppText color={th.s.text2} style={{ fontSize: 12 }}>{tr("wp10.HrMoney.23")}</AppText>
          </View>
          <ChevronNext size={18} color={th.s.muted} />
        </Pressable>
      </DataState>
    </SubScreen>
  );
}

/* ---------- تفاصيل القسيمة ---------- */
export function HrPayslip({ id, onBack }: { id: string; onBack: () => void }) {
  const th = useTheme(); const st = use_st(th);
  const q = useLoad(() => fetchMyPayslip(id), [id]);
  const p = q.data;
  const items = p?.items ?? [];
  const earnings = items.filter((l) => l.kind === "earning");
  const deductions = items.filter((l) => l.kind !== "earning");

  return (
    <SubScreen title={p ? tr("wp10.HrMoney.18", { p0: monthLabel(p.month) }) : tr("wp10.HrMoney.24")} eyebrow={p?.org ?? tr("wp10.HrMoney.25")} onBack={onBack} refreshing={q.loading} onRefresh={q.reload}>
      <DataState loading={q.loading} error={q.error} empty={!p} emptyTitle={tr("wp10.HrMoney.26")} onRetry={q.reload}>
        {p ? (
          <>
            <View style={st.hero}>
              <View style={st.heroC1} /><View style={st.heroC2} />
              <AppText color={th.s.onPrimaryMuted} style={st.heroLabel}>{tr("wp10.HrMoney.27")}</AppText>
              <AppText weight="extrabold" color={th.s.onPrimary} style={st.heroValue}>
                {money(p.net)} <AppText color={th.s.onPrimaryMuted} style={st.heroCur}>{tr("wp10.HrMoney.6")}</AppText>
              </AppText>
              <AppText color={th.s.onPrimaryMuted} style={{ fontSize: 12 }}>
                {p.payment_status === "paid" ? tr("wp10.HrMoney.20") : tr("wp10.HrMoney.21")}{p.published_at ? tr("wp10.HrMoney.28", { p0: p.published_at.slice(0, 10) }) : ""}{p.payment_ref ? tr("wp10.HrMoney.29", { p0: p.payment_ref }) : ""}
              </AppText>
            </View>

            {earnings.length ? (
              <>
                <HrSection title={tr("wp10.HrMoney.30")} note={tr("wp10.HrMoney.31", { p0: earnings.length })} />
                <HrCard>
                  {earnings.map((l, i) => (
                    <React.Fragment key={`e${i}`}>
                      {i ? <HrDivider /> : null}
                      <HrRow icon={TrendingUp} tone="mint" title={l.name ?? tr("wp10.HrMoney.32")} sub={l.note ?? undefined}
                        end={<AppText weight="extrabold" color={th.isDark ? th.x.link : th.s.primary} style={{ fontSize: 14 }}>{money(l.amount)}</AppText>} />
                    </React.Fragment>
                  ))}
                  <HrDivider />
                  <View style={st.totalRow}><AppText weight="bold" color={th.s.ink} style={{ fontSize: 14 }}>{tr("wp10.HrMoney.33")}</AppText><AppText weight="extrabold" color={th.s.ink} style={{ fontSize: 14 }}>{money(p.gross)} {tr("wp10.HrMoney.6")}</AppText></View>
                </HrCard>
              </>
            ) : null}

            {deductions.length ? (
              <>
                <HrSection title={tr("wp10.HrMoney.8")} note={tr("wp10.HrMoney.31", { p0: deductions.length })} />
                <HrCard>
                  {deductions.map((l, i) => (
                    <React.Fragment key={`d${i}`}>
                      {i ? <HrDivider /> : null}
                      <HrRow icon={TrendingDown} tone="danger" title={l.name ?? tr("wp10.HrMoney.32")} sub={l.note ?? undefined}
                        end={<AppText weight="extrabold" color={dk(th, "#C0283A", "fg")} style={{ fontSize: 14 }}>{money(l.amount)}-</AppText>} />
                    </React.Fragment>
                  ))}
                  <HrDivider />
                  <View style={st.totalRow}><AppText weight="bold" color={th.s.ink} style={{ fontSize: 14 }}>{tr("wp10.HrMoney.34")}</AppText><AppText weight="extrabold" color={th.s.ink} style={{ fontSize: 14 }}>{money(p.deductions)} {tr("wp10.HrMoney.6")}</AppText></View>
                </HrCard>
              </>
            ) : null}

            <View style={st.netCard}>
              <View style={st.flex}>
                <AppText weight="extrabold" color={th.s.onPrimary} style={{ fontSize: 15 }}>{tr("wp10.HrMoney.35")}</AppText>
                <AppText color={th.s.onPrimaryMuted} style={{ fontSize: 12 }}>{tr("wp10.HrMoney.36")}</AppText>
              </View>
              <AppText weight="extrabold" color={th.s.onPrimary} style={{ fontSize: 20 }}>{money(p.net)} {tr("wp10.HrMoney.6")}</AppText>
            </View>
          </>
        ) : null}
      </DataState>
    </SubScreen>
  );
}

/* ---------- السلف ---------- */
const ADV_STATUS_f = (): Record<string, { label: string; tone: Tone }> => ({
  pending: { label: tr("wp10.HrMoney.37"), tone: "amber" },
  approved: { label: tr("wp10.HrMoney.38"), tone: "mint" },
  active: { label: tr("wp10.HrMoney.15"), tone: "amber" },
  settled: { label: tr("wp10.HrMoney.39"), tone: "blue" },
  rejected: { label: tr("wp10.HrMoney.40"), tone: "danger" },
});

export function HrAdvances({ org, onBack }: { org: string; onBack: () => void }) {
  const th = useTheme(); const st = use_st(th);
  const q = useLoad<HrMoney>(() => fetchMyMoney(org), [org]);
  const advances = q.data?.advances ?? [];
  const [amount, setAmount] = useState("");
  const [installments, setInstallments] = useState("");
  const [startMonth, setStartMonth] = useState(riyadhToday().slice(0, 7));
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const amt = Number(amount);
  const inst = Number(installments);
  const monthOk = /^\d{4}-\d{2}$/.test(startMonth) && startMonth >= riyadhToday().slice(0, 7);
  const valid = Number.isFinite(amt) && amt > 0 && Number.isInteger(inst) && inst >= 1 && inst <= 240 && monthOk && reason.trim().length >= 3;

  async function submit() {
    setBusy(true); setErr(null); setDone(false);
    try {
      await requestAdvance(org, amt, inst, startMonth, reason.trim());
      setDone(true); setAmount(""); setInstallments(""); setReason("");
      q.reload();
    } catch (e) { setErr(errorText(e)); } finally { setBusy(false); }
  }

  return (
    <SubScreen title={tr("wp10.HrMoney.22")} eyebrow={tr("wp10.HrMoney.41")} onBack={onBack} refreshing={q.loading} onRefresh={q.reload}>
      {err ? <Notice tone="error">{err}</Notice> : null}
      {done ? <Notice tone="success">{tr("wp10.HrMoney.42")}</Notice> : null}

      <HrSection title={tr("wp10.HrMoney.43")} />
      <HrCard style={st.form}>
        <TextField label={tr("wp10.HrMoney.44")} value={amount} onChangeText={setAmount} placeholder="3000" keyboardType="numeric" ltr />
        <TextField label={tr("wp10.HrMoney.45")} value={installments} onChangeText={setInstallments} placeholder="3" keyboardType="numeric" ltr />
        <DateField mode="month" label={tr("wp10.HrMoney.46")} value={startMonth} onChange={setStartMonth} min={riyadhToday().slice(0, 7)} />
        <TextField label={tr("wp10.HrMoney.47")} value={reason} onChangeText={setReason} placeholder={tr("wp10.HrMoney.48")} multiline hint={tr("wp10.HrMoney.49")} />
        {valid ? <AppText color={th.s.text2} style={{ fontSize: 12, paddingHorizontal: 4 }}>{tr("wp10.HrMoney.50", { p0: money(Math.ceil(amt / inst)), p1: inst, p2: monthLabel(startMonth + "-01") })}</AppText> : null}
        <Button title={tr("wp10.HrMoney.51")} icon={Plus} onPress={() => void submit()} loading={busy} disabled={!valid} />
      </HrCard>

      <HrSection title={tr("wp10.HrMoney.52")} note={advances.length ? tr("wp10.HrMoney.53", { p0: advances.length }) : undefined} />
      <DataState loading={q.loading} error={q.error} empty={!advances.length} emptyTitle={tr("wp10.HrMoney.54")} onRetry={q.reload}>
        <HrCard>
          {advances.map((a, i) => {
            const meta = ADV_STATUS_f()[a.status ?? ""] ?? { label: a.status ?? "—", tone: "muted" as Tone };
            return (
              <React.Fragment key={a.id}>
                {i ? <HrDivider /> : null}
                <HrRow icon={HandCoins} tone={a.status === "rejected" ? "danger" : "amber"} title={tr("wp10.HrMoney.55", { p0: money(a.amount), p1: a.installments ? ` · ${a.installments} ${a.installments === 1 ? tr("wp10.HrMoney.56") : tr("wp10.HrMoney.57")}` : "" })}
                  sub={`${a.requested_at ? tr("wp10.HrMoney.58", { p0: a.requested_at.slice(0, 10) }) : ""}${a.start_month ? tr("wp10.HrMoney.59", { p0: monthLabel(a.start_month + "-01") }) : ""}${a.installment_amount ? tr("wp10.HrMoney.60", { p0: money(a.installment_amount) }) : ""}${a.outstanding != null && a.status !== "pending" ? tr("wp10.HrMoney.61", { p0: money(a.outstanding) }) : ""}${a.decision_reason ? ` · ${a.decision_reason}` : a.reason ? ` · ${a.reason}` : ""}`}
                  end={<HrBadge label={meta.label} tone={meta.tone} />} />
              </React.Fragment>
            );
          })}
        </HrCard>
      </DataState>
    </SubScreen>
  );
}

const mk_st = (th: Theme) => StyleSheet.create({
  flex: { flex: 1, minWidth: 0 },
  hero: { backgroundColor: th.s.primary, borderRadius: TR.card, padding: 18, gap: 10, overflow: "hidden", ...TSHADOW.l2 },
  heroC1: { position: "absolute", top: -70, left: -50, width: 170, height: 170, borderRadius: 85, backgroundColor: "rgba(255,255,255,0.07)" },
  heroC2: { position: "absolute", bottom: -70, left: 70, width: 130, height: 130, borderRadius: 65, backgroundColor: "rgba(255,255,255,0.05)" },
  heroLabel: { fontSize: 12.5, lineHeight: 18 },
  heroValue: { fontSize: 30, lineHeight: 38 },
  heroCur: { fontSize: 14 },
  heroStats: { flexDirection: "row", gap: 10 },
  heroStat: { flex: 1, backgroundColor: th.s.onPrimarySubtle, borderRadius: TR.tile, padding: 10, gap: 3, minWidth: 0 },
  heroStatL: { fontSize: 10.5, lineHeight: 15, color: th.s.onPrimaryMuted },
  heroStatV: { fontSize: 14.5, lineHeight: 20, color: th.s.onPrimary },
  padRow: { paddingHorizontal: SPACING.lg, paddingBottom: SPACING.lg },
  advLink: { flexDirection: "row", alignItems: "center", gap: SPACING.md, backgroundColor: th.s.surface, borderRadius: TR.card, borderWidth: 1, borderColor: th.s.hairline, padding: SPACING.lg, ...TSHADOW.l1 },
  advIc: { width: 44, height: 44, borderRadius: 14, backgroundColor: th.s.amberWash, alignItems: "center", justifyContent: "center" },
  totalRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", paddingHorizontal: SPACING.lg, paddingVertical: 12, backgroundColor: th.s.mint },
  netCard: { flexDirection: "row", alignItems: "center", gap: SPACING.md, backgroundColor: th.s.primary, borderRadius: TR.card, padding: SPACING.lg, ...TSHADOW.l2 },
  form: { padding: SPACING.lg, gap: SPACING.md },
});
const use_st = (th: Theme) => React.useMemo(() => mk_st(th), [th]);
