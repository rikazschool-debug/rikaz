import React, { useState } from "react";
import { StyleSheet, View } from "react-native";
import { CircleAlert, FilePenLine, FileText, Gavel, Package, Wallet } from "lucide-react-native";
import { AppText, Notice } from "../../../components/ui";
import { Button, DataState, SubScreen } from "../../../components/teacher/TInner";
import { errorText, useLoad } from "../../../hooks/useLoad";
import {
  ackAsset, fetchMyAssets, fetchMyContracts, fetchMyDocuments, fetchMyMoney, fetchMyPayslip,
  type HrAsset,
} from "../../../api/hr";
import { HrBadge, HrCard, HrDivider, HrRow, HrSection, money, monthLabel, type Tone } from "./HrKit";
import { T, TR, TSHADOW } from "../../../theme/teacher";
import { SPACING } from "../../../theme/tokens";

/** العهد (العينية والنقدية مع التسوية)، الجزاءات (من بنود الاستقطاع في القسائم)، والعقد والوثائق. */

export function HrCustody({ org, onBack }: { org: string; onBack: () => void }) {
  const assets = useLoad(() => fetchMyAssets(org), [org]);
  const mon = useLoad(() => fetchMyMoney(org), [org]);
  const custodies = mon.data?.custodies ?? [];
  const [busy, setBusy] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);

  async function ack(a: HrAsset) {
    setBusy(a.id); setErr(null);
    try { await ackAsset(a.id); assets.reload(); } catch (e) { setErr(errorText(e)); } finally { setBusy(null); }
  }

  return (
    <SubScreen title="العهد" eyebrow="الأصول والعهدة النقدية المسلمة لك" onBack={onBack} refreshing={assets.loading || mon.loading} onRefresh={() => { assets.reload(); mon.reload(); }}>
      {err ? <Notice tone="error">{err}</Notice> : null}

      <HrSection title="الأصول العينية" note={(assets.data ?? []).length ? `${(assets.data ?? []).length} أصول` : undefined} />
      <DataState loading={assets.loading} error={assets.error} empty={!(assets.data ?? []).length} emptyTitle="لا توجد أصول مسلمة لك" onRetry={assets.reload}>
        <HrCard>
          {(assets.data ?? []).map((a, i) => {
            const pending = !a.ack_at && !a.closed_at;
            const closed = !!a.closed_at;
            return (
              <React.Fragment key={a.id}>
                {i ? <HrDivider /> : null}
                <HrRow icon={Package} tone={pending ? "amber" : "mint"} title={a.asset ?? "عهدة"}
                  sub={`${a.category ? `${a.category} · ` : ""}${a.serial ? `تسلسلي ${a.serial} · ` : ""}${a.handed_at ? `سلمت في ${a.handed_at.slice(0, 10)}` : ""}${a.condition_out ? ` · حالتها عند التسليم: ${a.condition_out}` : ""}${closed && a.outcome ? ` · النتيجة: ${a.outcome}` : ""}${closed && a.condition_in ? ` · حالتها عند الإعادة: ${a.condition_in}` : ""}`}
                  end={pending ? (
                    <Button title="تأكيد الاستلام" loading={busy === a.id} onPress={() => void ack(a)} style={{ alignSelf: "flex-start" }} />
                  ) : <HrBadge label={closed ? "أعيدت" : "بحوزتك"} tone={closed ? "muted" : "mint"} />} />
                {pending ? (
                  <AppText color={T.text2} style={st.ackHint}>بالضغط على «تأكيد الاستلام» تقر إلكترونيًا باستلام العهدة بحالتها الموضحة.</AppText>
                ) : null}
              </React.Fragment>
            );
          })}
        </HrCard>
      </DataState>

      <HrSection title="العهد النقدية والتسوية" />
      <DataState loading={mon.loading} error={mon.error} empty={!custodies.length} emptyTitle="لا توجد عهد نقدية" onRetry={mon.reload}>
        <HrCard>
          {custodies.map((c, i) => {
            const remaining = c.available ?? c.book ?? c.amount ?? 0;
            const overdue = !!c.settle_due && c.settle_due < new Date().toISOString().slice(0, 10) && remaining > 0;
            const settled = c.status === "settled" || c.status === "closed";
            return (
              <React.Fragment key={c.id}>
                {i ? <HrDivider /> : null}
                <HrRow icon={Wallet} tone={overdue ? "danger" : "blue"} title={c.purpose ?? c.ref ?? "عهدة نقدية"}
                  sub={`المبلغ ${money(c.amount)} ر.س · المتبقي ${money(remaining)} ر.س${c.settle_due ? ` · التسوية قبل ${c.settle_due}` : ""}`}
                  end={<HrBadge label={overdue ? "تسوية متأخرة" : settled ? "مسواة" : "قائمة"} tone={overdue ? "danger" : settled ? "mint" : "amber"} />} />
                {overdue ? <AppText color="#C0283A" style={st.ackHint}>تجاوزت هذه العهدة تاريخ التسوية؛ سوّها مع الإدارة المالية في أقرب وقت.</AppText> : null}
              </React.Fragment>
            );
          })}
        </HrCard>
      </DataState>
    </SubScreen>
  );
}

/* ---------- الجزاءات والخصومات (من بنود القسائم المنشورة) ---------- */
export function HrPenalties({ org, onBack }: { org: string; onBack: () => void }) {
  const moneyQ = useLoad(() => fetchMyMoney(org), [org]);
  const slips = (moneyQ.data?.payslips ?? []).slice(0, 6);
  const detail = useLoad(
    () => Promise.all(slips.map((s) => fetchMyPayslip(s.id).catch(() => null))),
    [slips.map((s) => s.id).join(",")],
  );
  const rows = (detail.data ?? []).flatMap((p) =>
    p ? (p.items ?? []).filter((l) => l.kind !== "earning").map((l) => ({ month: p.month, name: l.name ?? "خصم", amount: l.amount ?? 0, note: l.note })) : [],
  );
  const total = rows.reduce((s, r) => s + r.amount, 0);
  const loading = moneyQ.loading || (slips.length > 0 && detail.loading);

  return (
    <SubScreen title="الجزاءات والخصومات" eyebrow="ما طُبق من استقطاعات على رواتبك" onBack={onBack} refreshing={loading} onRefresh={() => { moneyQ.reload(); detail.reload(); }}>
      <DataState loading={loading} error={moneyQ.error} empty={!rows.length} emptyTitle="لا توجد خصومات مسجلة" emptyHint="أي خصم أو جزاء يظهر في قسائمك يُعرض هنا مع شهره وسببه." onRetry={() => { moneyQ.reload(); detail.reload(); }}>
        <View style={st.totalCard}>
          <View style={st.totalIc}><Gavel size={20} color="#C0283A" /></View>
          <View style={st.flex}>
            <AppText weight="extrabold" color={T.ink} style={{ fontSize: 15 }}>{`إجمالي الخصومات: ${money(total)} ر.س`}</AppText>
            <AppText color={T.text2} style={{ fontSize: 12 }}>{`في آخر ${slips.length} ${slips.length === 1 ? "قسيمة" : "قسائم"}`}</AppText>
          </View>
        </View>
        <HrCard>
          {rows.map((r, i) => (
            <React.Fragment key={`${r.month}-${i}`}>
              {i ? <HrDivider /> : null}
              <HrRow icon={Gavel} tone="danger" title={r.name}
                sub={`${money(r.amount)} ر.س · ${monthLabel(r.month)}${r.note ? ` · ${r.note}` : ""}`}
                end={<HrBadge label="مطبق" tone="danger" />} />
            </React.Fragment>
          ))}
        </HrCard>
        <AppText color={T.text2} style={st.footNote}>للاعتراض على خصم، تواصل مع إدارة الموارد البشرية في مدرستك.</AppText>
      </DataState>
    </SubScreen>
  );
}

/* ---------- العقد والوثائق ---------- */
export function HrContract({ org, onBack }: { org: string; onBack: () => void }) {
  const contracts = useLoad(() => fetchMyContracts(org), [org]);
  const docs = useLoad(() => fetchMyDocuments(org), [org]);
  const current = (contracts.data ?? [])[0];
  const c = current?.contract;
  const version = (current?.versions ?? [])[0];
  const vData = (version?.data ?? {}) as Record<string, unknown>;
  const comp = (vData.comp ?? vData.compensation ?? {}) as Record<string, unknown>;
  const salary = version?.comp_hidden ? null : (typeof vData.basic_salary === "number" ? vData.basic_salary : typeof comp.basic_salary === "number" ? comp.basic_salary : null);
  const docData = docs.data && docs.data.employee ? docs.data : null;
  const docRows = docData?.documents ?? [];
  const missing = docData?.missing ?? [];

  return (
    <SubScreen title="العقد والوثائق" eyebrow="عقدك الحالي ووثائقك الوظيفية" onBack={onBack} refreshing={contracts.loading || docs.loading} onRefresh={() => { contracts.reload(); docs.reload(); }}>
      <DataState loading={contracts.loading} error={contracts.error} empty={!c} emptyTitle="لا يوجد عقد منشور" emptyHint="يظهر عقدك هنا بعد إصداره من الموارد البشرية." onRetry={contracts.reload}>
        {c ? (
          <View style={st.hero}>
            <View style={st.heroC1} /><View style={st.heroC2} />
            <View style={st.heroRow}>
              <View style={st.flex}>
                <AppText color={T.onPrimaryMuted} style={{ fontSize: 12 }}>{c.contract_no ? `عقد رقم ${c.contract_no}` : "العقد الحالي"}</AppText>
                <AppText weight="extrabold" color="#fff" style={{ fontSize: 19, lineHeight: 26 }}>{c.in_force ? "عقد سارٍ" : c.status ?? "عقد عمل"}</AppText>
                <AppText color={T.onPrimaryMuted} style={{ fontSize: 12 }}>
                  {`من ${c.start_date ?? "…"}${c.end_date ? ` إلى ${c.end_date}` : " · غير محدد المدة"}`}{c.school ? ` · ${c.school}` : ""}
                </AppText>
              </View>
              <View style={st.heroIc}><FilePenLine size={26} color={T.primary} /></View>
            </View>
            <View style={st.heroStats}>
              <View style={st.heroStat}><AppText style={st.heroStatL}>الراتب الأساسي</AppText><AppText style={st.heroStatV} weight="extrabold">{salary != null ? `${money(salary)} ر.س` : "—"}</AppText></View>
              <View style={st.heroStat}><AppText style={st.heroStatL}>الحالة</AppText><AppText style={st.heroStatV} weight="extrabold">{c.in_force ? "سارٍ" : c.status ?? "—"}</AppText></View>
              <View style={st.heroStat}><AppText style={st.heroStatL}>ساري من</AppText><AppText style={st.heroStatV} weight="extrabold">{version?.effective_from ?? c.start_date ?? "—"}</AppText></View>
            </View>
          </View>
        ) : null}
      </DataState>

      {missing.length ? (
        <>
          <HrSection title="وثائق مطلوبة" note={`${missing.length}`} />
          <HrCard>
            {missing.map((m, i) => (
              <React.Fragment key={m.type_id}>
                {i ? <HrDivider /> : null}
                <HrRow icon={CircleAlert} tone="amber" title={m.type} sub={m.employee_upload ? "يمكنك رفعها من بوابة الويب" : "تطلبها منك الموارد البشرية"}
                  end={<HrBadge label="مطلوبة" tone="amber" />} />
              </React.Fragment>
            ))}
          </HrCard>
        </>
      ) : null}

      <HrSection title="الوثائق" note={docRows.length ? `${docRows.length} وثائق` : undefined} />
      <DataState loading={docs.loading} error={docs.error} empty={!docRows.length} emptyTitle="لا توجد وثائق بعد" emptyHint="تظهر هنا خطابات التعريف والوثائق التي تصدرها المدرسة." onRetry={docs.reload}>
        <HrCard>
          {docRows.map((d, i) => {
            const cur = d.current;
            const title = cur?.title ?? d.type ?? "وثيقة";
            return (
              <React.Fragment key={d.id}>
                {i ? <HrDivider /> : null}
                <HrRow icon={FileText} tone="blue" title={title}
                  sub={`${d.type ?? "وثيقة"}${cur?.issuer ? ` · ${cur.issuer}` : ""}${cur?.expires_on ? ` · تنتهي ${cur.expires_on}` : ""}${cur?.uploaded_at ? ` · رفعت ${cur.uploaded_at.slice(0, 10)}` : ""}${cur?.review_reason ? ` · ${cur.review_reason}` : ""}`}
                  end={cur?.has_file ? <HrBadge label={cur.file_name ? "ملف مرفق" : "مرفقة"} tone="mint" /> : <HrBadge label="بلا ملف" tone="muted" />} />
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
  ackHint: { fontSize: 11, lineHeight: 16, paddingHorizontal: SPACING.lg, paddingBottom: 12, marginTop: -4 },
  totalCard: { flexDirection: "row", alignItems: "center", gap: SPACING.md, backgroundColor: T.dangerWash, borderRadius: TR.card, padding: SPACING.lg, borderWidth: 1, borderColor: T.dangerBorder },
  totalIc: { width: 44, height: 44, borderRadius: 14, backgroundColor: "#fff", alignItems: "center", justifyContent: "center" },
  footNote: { fontSize: 11.5, lineHeight: 17, paddingHorizontal: 6 },
  hero: { backgroundColor: T.primary, borderRadius: TR.card, padding: 18, gap: 12, overflow: "hidden", ...TSHADOW.l2 },
  heroC1: { position: "absolute", top: -70, left: -50, width: 170, height: 170, borderRadius: 85, backgroundColor: "rgba(255,255,255,0.07)" },
  heroC2: { position: "absolute", bottom: -70, left: 70, width: 130, height: 130, borderRadius: 65, backgroundColor: "rgba(255,255,255,0.05)" },
  heroRow: { flexDirection: "row", alignItems: "center", gap: SPACING.md },
  heroIc: { width: 56, height: 56, borderRadius: 20, backgroundColor: "#fff", alignItems: "center", justifyContent: "center" },
  heroStats: { flexDirection: "row", gap: 10 },
  heroStat: { flex: 1, backgroundColor: T.onPrimarySubtle, borderRadius: TR.tile, padding: 10, gap: 3, minWidth: 0 },
  heroStatL: { fontSize: 10.5, lineHeight: 15, color: T.onPrimaryMuted },
  heroStatV: { fontSize: 14, lineHeight: 20, color: "#fff" },
});
