import React, { useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { ChevronLeft, HandCoins, Plus, ReceiptText, TrendingDown, TrendingUp } from "lucide-react-native";
import { AppText, Notice } from "../../../components/ui";
import { Button, DataState, SubScreen, TextField } from "../../../components/teacher/TInner";
import { errorText, useLoad } from "../../../hooks/useLoad";
import { fetchMyMoney, fetchMyPayslip, requestAdvance, type HrMoney } from "../../../api/hr";
import { riyadhToday } from "../../../lib/studentData";
import { HrBadge, HrCard, HrDivider, HrProgress, HrRow, HrSection, money, monthLabel, type Tone } from "./HrKit";
import { T, TR, TSHADOW } from "../../../theme/teacher";
import { SPACING } from "../../../theme/tokens";

/** الراتب والسلف: قسائم الرواتب وتفاصيلها من hr_my_money/hr_my_payslip، وطلب السلفة ومتابعتها. */

export function HrSalary({ org, onBack, onOpen, onAdvances }: { org: string; onBack: () => void; onOpen: (id: string) => void; onAdvances: () => void }) {
  const q = useLoad(() => fetchMyMoney(org), [org]);
  const payslips = q.data?.payslips ?? [];
  const advances = q.data?.advances ?? [];
  const latest = payslips[0];
  const activeAdv = advances.find((a) => a.status === "active" || a.status === "approved");

  return (
    <SubScreen title="الراتب" eyebrow="القسائم الشهرية" onBack={onBack} refreshing={q.loading} onRefresh={q.reload}>
      <DataState loading={q.loading} error={q.error} empty={!payslips.length} emptyTitle="لا توجد قسائم رواتب بعد" emptyHint="تظهر القسيمة هنا بعد نشر مسير الرواتب." onRetry={q.reload}>
        {latest ? (
          <View style={st.hero}>
            <View style={st.heroC1} /><View style={st.heroC2} />
            <AppText color={T.onPrimaryMuted} style={st.heroLabel}>{`صافي راتب ${monthLabel(latest.month)}`}</AppText>
            <AppText weight="extrabold" color="#fff" style={st.heroValue}>
              {money(latest.net)} <AppText color={T.onPrimaryMuted} style={st.heroCur}>ر.س</AppText>
            </AppText>
            <View style={st.heroStats}>
              <View style={st.heroStat}><AppText style={st.heroStatL}>الإجمالي</AppText><AppText style={st.heroStatV} weight="extrabold">{money(latest.gross)}</AppText></View>
              <View style={st.heroStat}><AppText style={st.heroStatL}>الاستقطاعات</AppText><AppText style={st.heroStatV} weight="extrabold">{money(latest.deductions)}</AppText></View>
              <View style={st.heroStat}><AppText style={st.heroStatL}>الحالة</AppText><AppText style={st.heroStatV} weight="extrabold">{latest.payment_status === "paid" ? "مدفوع" : "منشور"}</AppText></View>
            </View>
            <Button title="عرض تفاصيل القسيمة" variant="secondary" onPress={() => onOpen(latest.id)} />
          </View>
        ) : null}

        {activeAdv ? (
          <HrCard>
            <HrRow icon={HandCoins} tone="amber" title={`سلفة قائمة · ${money(activeAdv.amount)} ر.س`}
              sub={`سُدد ${money(activeAdv.repaid)} من ${money(activeAdv.amount)} ر.س`}
              end={<HrBadge label="قيد السداد" tone="amber" />} />
            <View style={st.padRow}><HrProgress ratio={(activeAdv.repaid ?? 0) / Math.max(1, activeAdv.amount ?? 1)} color={T.amber} /></View>
          </HrCard>
        ) : null}

        <HrSection title="القسائم" note={payslips.length ? `${payslips.length} قسائم` : undefined} />
        <HrCard>
          {payslips.map((p, i) => (
            <React.Fragment key={p.id}>
              {i ? <HrDivider /> : null}
              <Pressable onPress={() => onOpen(p.id)} accessibilityRole="button" accessibilityLabel={`قسيمة ${monthLabel(p.month)}`} style={({ pressed }) => pressed && { backgroundColor: T.mint }}>
                <HrRow icon={ReceiptText} tone="violet" title={`قسيمة ${monthLabel(p.month)}`}
                  sub={`صافي ${money(p.net)} ر.س · ${p.payment_status === "paid" ? "مدفوعة" : "منشورة"}`}
                  end={<ChevronLeft size={18} color={T.muted} />} />
              </Pressable>
            </React.Fragment>
          ))}
        </HrCard>

        <Pressable onPress={onAdvances} accessibilityRole="button" accessibilityLabel="السلف" style={({ pressed }) => [st.advLink, pressed && { backgroundColor: T.mint }]}>
          <View style={st.advIc}><HandCoins size={20} color={T.amberText} /></View>
          <View style={st.flex}>
            <AppText weight="bold" color={T.ink} style={{ fontSize: 15 }}>السلف</AppText>
            <AppText color={T.text2} style={{ fontSize: 12 }}>طلب سلفة على الراتب ومتابعة الأقساط</AppText>
          </View>
          <ChevronLeft size={18} color={T.muted} />
        </Pressable>
      </DataState>
    </SubScreen>
  );
}

/* ---------- تفاصيل القسيمة ---------- */
export function HrPayslip({ id, onBack }: { id: string; onBack: () => void }) {
  const q = useLoad(() => fetchMyPayslip(id), [id]);
  const p = q.data;
  const items = p?.items ?? [];
  const earnings = items.filter((l) => l.kind === "earning");
  const deductions = items.filter((l) => l.kind !== "earning");

  return (
    <SubScreen title={p ? `قسيمة ${monthLabel(p.month)}` : "قسيمة الراتب"} eyebrow={p?.org ?? "التفاصيل"} onBack={onBack} refreshing={q.loading} onRefresh={q.reload}>
      <DataState loading={q.loading} error={q.error} empty={!p} emptyTitle="تعذر عرض القسيمة" onRetry={q.reload}>
        {p ? (
          <>
            <View style={st.hero}>
              <View style={st.heroC1} /><View style={st.heroC2} />
              <AppText color={T.onPrimaryMuted} style={st.heroLabel}>صافي الراتب</AppText>
              <AppText weight="extrabold" color="#fff" style={st.heroValue}>
                {money(p.net)} <AppText color={T.onPrimaryMuted} style={st.heroCur}>ر.س</AppText>
              </AppText>
              <AppText color={T.onPrimaryMuted} style={{ fontSize: 12 }}>
                {p.payment_status === "paid" ? "مدفوعة" : "منشورة"}{p.published_at ? ` · نشرت في ${p.published_at.slice(0, 10)}` : ""}{p.payment_ref ? ` · مرجع ${p.payment_ref}` : ""}
              </AppText>
            </View>

            {earnings.length ? (
              <>
                <HrSection title="الاستحقاقات" note={`${earnings.length} بنود`} />
                <HrCard>
                  {earnings.map((l, i) => (
                    <React.Fragment key={`e${i}`}>
                      {i ? <HrDivider /> : null}
                      <HrRow icon={TrendingUp} tone="mint" title={l.name ?? "بند"} sub={l.note ?? undefined}
                        end={<AppText weight="extrabold" color={T.primary} style={{ fontSize: 14 }}>{money(l.amount)}</AppText>} />
                    </React.Fragment>
                  ))}
                  <HrDivider />
                  <View style={st.totalRow}><AppText weight="bold" color={T.ink} style={{ fontSize: 14 }}>إجمالي الاستحقاقات</AppText><AppText weight="extrabold" color={T.ink} style={{ fontSize: 14 }}>{money(p.gross)} ر.س</AppText></View>
                </HrCard>
              </>
            ) : null}

            {deductions.length ? (
              <>
                <HrSection title="الاستقطاعات" note={`${deductions.length} بنود`} />
                <HrCard>
                  {deductions.map((l, i) => (
                    <React.Fragment key={`d${i}`}>
                      {i ? <HrDivider /> : null}
                      <HrRow icon={TrendingDown} tone="danger" title={l.name ?? "بند"} sub={l.note ?? undefined}
                        end={<AppText weight="extrabold" color="#C0283A" style={{ fontSize: 14 }}>{money(l.amount)}-</AppText>} />
                    </React.Fragment>
                  ))}
                  <HrDivider />
                  <View style={st.totalRow}><AppText weight="bold" color={T.ink} style={{ fontSize: 14 }}>إجمالي الاستقطاعات</AppText><AppText weight="extrabold" color={T.ink} style={{ fontSize: 14 }}>{money(p.deductions)} ر.س</AppText></View>
                </HrCard>
              </>
            ) : null}

            <View style={st.netCard}>
              <View style={st.flex}>
                <AppText weight="extrabold" color={T.onPrimary} style={{ fontSize: 15 }}>الصافي المستحق</AppText>
                <AppText color={T.onPrimaryMuted} style={{ fontSize: 12 }}>بعد كل الاستقطاعات</AppText>
              </View>
              <AppText weight="extrabold" color="#fff" style={{ fontSize: 20 }}>{money(p.net)} ر.س</AppText>
            </View>
          </>
        ) : null}
      </DataState>
    </SubScreen>
  );
}

/* ---------- السلف ---------- */
const ADV_STATUS: Record<string, { label: string; tone: Tone }> = {
  pending: { label: "قيد المراجعة", tone: "amber" },
  approved: { label: "معتمدة", tone: "mint" },
  active: { label: "قيد السداد", tone: "amber" },
  settled: { label: "مسددة", tone: "blue" },
  rejected: { label: "مرفوضة", tone: "danger" },
};

export function HrAdvances({ org, onBack }: { org: string; onBack: () => void }) {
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
    <SubScreen title="السلف" eyebrow="طلب ومتابعة السلف على الراتب" onBack={onBack} refreshing={q.loading} onRefresh={q.reload}>
      {err ? <Notice tone="error">{err}</Notice> : null}
      {done ? <Notice tone="success">أرسل طلب السلفة للاعتماد.</Notice> : null}

      <HrSection title="طلب سلفة جديدة" />
      <HrCard style={st.form}>
        <TextField label="المبلغ (ر.س)" value={amount} onChangeText={setAmount} placeholder="3000" keyboardType="numeric" ltr />
        <TextField label="عدد الأقساط الشهرية (1-240)" value={installments} onChangeText={setInstallments} placeholder="3" keyboardType="numeric" ltr />
        <TextField label="شهر بدء الخصم (سنة-شهر)" value={startMonth} onChangeText={setStartMonth} placeholder={riyadhToday().slice(0, 7)} keyboardType="numbers-and-punctuation" ltr hint="لا يمكن أن يكون قبل الشهر الحالي" />
        <TextField label="السبب" value={reason} onChangeText={setReason} placeholder="مثال: ظرف طارئ" multiline hint="3 أحرف على الأقل" />
        {valid ? <AppText color={T.text2} style={{ fontSize: 12, paddingHorizontal: 4 }}>{`قسط شهري تقريبي: ${money(Math.ceil(amt / inst))} ر.س × ${inst} أشهر، من ${monthLabel(startMonth + "-01")}`}</AppText> : null}
        <Button title="إرسال الطلب" icon={Plus} onPress={() => void submit()} loading={busy} disabled={!valid} />
      </HrCard>

      <HrSection title="سلفي" note={advances.length ? `${advances.length} طلبات` : undefined} />
      <DataState loading={q.loading} error={q.error} empty={!advances.length} emptyTitle="لا توجد سلف سابقة" onRetry={q.reload}>
        <HrCard>
          {advances.map((a, i) => {
            const meta = ADV_STATUS[a.status ?? ""] ?? { label: a.status ?? "—", tone: "muted" as Tone };
            return (
              <React.Fragment key={a.id}>
                {i ? <HrDivider /> : null}
                <HrRow icon={HandCoins} tone={a.status === "rejected" ? "danger" : "amber"} title={`${money(a.amount)} ر.س${a.installments ? ` · ${a.installments} ${a.installments === 1 ? "قسط" : "أقساط"}` : ""}`}
                  sub={`${a.requested_at ? `طلبت في ${a.requested_at.slice(0, 10)}` : ""}${a.start_month ? ` · يبدأ الخصم ${monthLabel(a.start_month + "-01")}` : ""}${a.installment_amount ? ` · قسط ${money(a.installment_amount)} ر.س` : ""}${a.outstanding != null && a.status !== "pending" ? ` · متبقٍ ${money(a.outstanding)} ر.س` : ""}${a.decision_reason ? ` · ${a.decision_reason}` : a.reason ? ` · ${a.reason}` : ""}`}
                  end={<HrBadge label={meta.label} tone={meta.tone} />} />
              </React.Fragment>
            );
          })}
        </HrCard>
      </DataState>
    </SubScreen>
  );
}

const st = StyleSheet.create({
  flex: { flex: 1, minWidth: 0 },
  hero: { backgroundColor: T.primary, borderRadius: TR.card, padding: 18, gap: 10, overflow: "hidden", ...TSHADOW.l2 },
  heroC1: { position: "absolute", top: -70, left: -50, width: 170, height: 170, borderRadius: 85, backgroundColor: "rgba(255,255,255,0.07)" },
  heroC2: { position: "absolute", bottom: -70, left: 70, width: 130, height: 130, borderRadius: 65, backgroundColor: "rgba(255,255,255,0.05)" },
  heroLabel: { fontSize: 12.5, lineHeight: 18 },
  heroValue: { fontSize: 30, lineHeight: 38 },
  heroCur: { fontSize: 14 },
  heroStats: { flexDirection: "row", gap: 10 },
  heroStat: { flex: 1, backgroundColor: T.onPrimarySubtle, borderRadius: TR.tile, padding: 10, gap: 3, minWidth: 0 },
  heroStatL: { fontSize: 10.5, lineHeight: 15, color: T.onPrimaryMuted },
  heroStatV: { fontSize: 14.5, lineHeight: 20, color: "#fff" },
  padRow: { paddingHorizontal: SPACING.lg, paddingBottom: SPACING.lg },
  advLink: { flexDirection: "row", alignItems: "center", gap: SPACING.md, backgroundColor: T.surface, borderRadius: TR.card, borderWidth: 1, borderColor: T.hairline, padding: SPACING.lg, ...TSHADOW.l1 },
  advIc: { width: 44, height: 44, borderRadius: 14, backgroundColor: T.amberWash, alignItems: "center", justifyContent: "center" },
  totalRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", paddingHorizontal: SPACING.lg, paddingVertical: 12, backgroundColor: T.mint },
  netCard: { flexDirection: "row", alignItems: "center", gap: SPACING.md, backgroundColor: T.primary, borderRadius: TR.card, padding: SPACING.lg, ...TSHADOW.l2 },
  form: { padding: SPACING.lg, gap: SPACING.md },
});
