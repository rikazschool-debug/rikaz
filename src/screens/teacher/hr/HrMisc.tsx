import React, { useState } from "react";
import { StyleSheet, View } from "react-native";
import { CircleAlert, FilePenLine, FileText, Gavel, Package, Wallet } from "../../../lib/icons";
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
import { t as tr } from "../../../i18n";
import { useTheme, type Theme } from "../../../theme/ThemeProvider";
import { dk } from "../../../theme/dk";

/** العهد (العينية والنقدية مع التسوية)، الجزاءات (من بنود الاستقطاع في القسائم)، والعقد والوثائق. */

export function HrCustody({ org, onBack }: { org: string; onBack: () => void }) {
  const th = useTheme(); const st = use_st(th);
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
    <SubScreen title={tr("wp10.HrMisc.1")} eyebrow={tr("wp10.HrMisc.2")} onBack={onBack} refreshing={assets.loading || mon.loading} onRefresh={() => { assets.reload(); mon.reload(); }}>
      {err ? <Notice tone="error">{err}</Notice> : null}

      <HrSection title={tr("wp10.HrMisc.3")} note={(assets.data ?? []).length ? tr("wp10.HrMisc.4", { p0: (assets.data ?? []).length }) : undefined} />
      <DataState loading={assets.loading} error={assets.error} empty={!(assets.data ?? []).length} emptyTitle={tr("wp10.HrMisc.5")} onRetry={assets.reload}>
        <HrCard>
          {(assets.data ?? []).map((a, i) => {
            const pending = !a.ack_at && !a.closed_at;
            const closed = !!a.closed_at;
            return (
              <React.Fragment key={a.id}>
                {i ? <HrDivider /> : null}
                <HrRow icon={Package} tone={pending ? "amber" : "mint"} title={a.asset ?? tr("wp10.HrMisc.6")}
                  sub={`${a.category ? `${a.category} · ` : ""}${a.serial ? tr("wp10.HrMisc.7", { p0: a.serial }) : ""}${a.handed_at ? tr("wp10.HrMisc.8", { p0: a.handed_at.slice(0, 10) }) : ""}${a.condition_out ? tr("wp10.HrMisc.9", { p0: a.condition_out }) : ""}${closed && a.outcome ? tr("wp10.HrMisc.10", { p0: a.outcome }) : ""}${closed && a.condition_in ? tr("wp10.HrMisc.11", { p0: a.condition_in }) : ""}`}
                  end={pending ? (
                    <Button title={tr("wp10.HrMisc.12")} loading={busy === a.id} onPress={() => void ack(a)} style={{ alignSelf: "flex-start" }} />
                  ) : <HrBadge label={closed ? tr("wp10.HrMisc.13") : tr("wp10.HrMisc.14")} tone={closed ? "muted" : "mint"} />} />
                {pending ? (
                  <AppText color={th.s.text2} style={st.ackHint}>{tr("wp10.HrMisc.15")}</AppText>
                ) : null}
              </React.Fragment>
            );
          })}
        </HrCard>
      </DataState>

      <HrSection title={tr("wp10.HrMisc.16")} />
      <DataState loading={mon.loading} error={mon.error} empty={!custodies.length} emptyTitle={tr("wp10.HrMisc.17")} onRetry={mon.reload}>
        <HrCard>
          {custodies.map((c, i) => {
            const remaining = c.available ?? c.book ?? c.amount ?? 0;
            const overdue = !!c.settle_due && c.settle_due < new Date().toISOString().slice(0, 10) && remaining > 0;
            const settled = c.status === "settled" || c.status === "closed";
            return (
              <React.Fragment key={c.id}>
                {i ? <HrDivider /> : null}
                <HrRow icon={Wallet} tone={overdue ? "danger" : "blue"} title={c.purpose ?? c.ref ?? tr("wp10.HrMisc.18")}
                  sub={tr("wp10.HrMisc.19", { p0: money(c.amount), p1: money(remaining), p2: c.settle_due ? tr("wp10.HrMisc.20", { p0: c.settle_due }) : "" })}
                  end={<HrBadge label={overdue ? tr("wp10.HrMisc.21") : settled ? tr("wp10.HrMisc.22") : tr("wp10.HrMisc.23")} tone={overdue ? "danger" : settled ? "mint" : "amber"} />} />
                {overdue ? <AppText color={dk(th, "#C0283A", "fg")} style={st.ackHint}>{tr("wp10.HrMisc.24")}</AppText> : null}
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
  const th = useTheme(); const st = use_st(th);
  const moneyQ = useLoad(() => fetchMyMoney(org), [org]);
  const slips = (moneyQ.data?.payslips ?? []).slice(0, 6);
  const detail = useLoad(
    () => Promise.all(slips.map((s) => fetchMyPayslip(s.id).catch(() => null))),
    [slips.map((s) => s.id).join(",")],
  );
  const rows = (detail.data ?? []).flatMap((p) =>
    p ? (p.items ?? []).filter((l) => l.kind !== "earning").map((l) => ({ month: p.month, name: l.name ?? tr("wp10.HrMisc.25"), amount: l.amount ?? 0, note: l.note })) : [],
  );
  const total = rows.reduce((s, r) => s + r.amount, 0);
  const loading = moneyQ.loading || (slips.length > 0 && detail.loading);

  return (
    <SubScreen title={tr("wp10.HrMisc.26")} eyebrow={tr("wp10.HrMisc.27")} onBack={onBack} refreshing={loading} onRefresh={() => { moneyQ.reload(); detail.reload(); }}>
      <DataState loading={loading} error={moneyQ.error} empty={!rows.length} emptyTitle={tr("wp10.HrMisc.28")} emptyHint={tr("wp10.HrMisc.29")} onRetry={() => { moneyQ.reload(); detail.reload(); }}>
        <View style={st.totalCard}>
          <View style={st.totalIc}><Gavel size={20} color={dk(th, "#C0283A", "fg")} /></View>
          <View style={st.flex}>
            <AppText weight="extrabold" color={th.s.ink} style={{ fontSize: 15 }}>{tr("wp10.HrMisc.30", { p0: money(total) })}</AppText>
            <AppText color={th.s.text2} style={{ fontSize: 12 }}>{tr("wp10.HrMisc.31", { p0: slips.length, p1: slips.length === 1 ? tr("wp10.HrMisc.32") : tr("wp10.HrMisc.33") })}</AppText>
          </View>
        </View>
        <HrCard>
          {rows.map((r, i) => (
            <React.Fragment key={`${r.month}-${i}`}>
              {i ? <HrDivider /> : null}
              <HrRow icon={Gavel} tone="danger" title={r.name}
                sub={tr("wp10.HrMisc.34", { p0: money(r.amount), p1: monthLabel(r.month), p2: r.note ? ` · ${r.note}` : "" })}
                end={<HrBadge label={tr("wp10.HrMisc.35")} tone="danger" />} />
            </React.Fragment>
          ))}
        </HrCard>
        <AppText color={th.s.text2} style={st.footNote}>{tr("wp10.HrMisc.36")}</AppText>
      </DataState>
    </SubScreen>
  );
}

/* ---------- العقد والوثائق ---------- */
export function HrContract({ org, onBack }: { org: string; onBack: () => void }) {
  const th = useTheme(); const st = use_st(th);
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
    <SubScreen title={tr("wp10.HrMisc.37")} eyebrow={tr("wp10.HrMisc.38")} onBack={onBack} refreshing={contracts.loading || docs.loading} onRefresh={() => { contracts.reload(); docs.reload(); }}>
      <DataState loading={contracts.loading} error={contracts.error} empty={!c} emptyTitle={tr("wp10.HrMisc.39")} emptyHint={tr("wp10.HrMisc.40")} onRetry={contracts.reload}>
        {c ? (
          <View style={st.hero}>
            <View style={st.heroC1} /><View style={st.heroC2} />
            <View style={st.heroRow}>
              <View style={st.flex}>
                <AppText color={th.s.onPrimaryMuted} style={{ fontSize: 12 }}>{c.contract_no ? tr("wp10.HrMisc.41", { p0: c.contract_no }) : tr("wp10.HrMisc.42")}</AppText>
                <AppText weight="extrabold" color="#fff" style={{ fontSize: 19, lineHeight: 26 }}>{c.in_force ? tr("wp10.HrMisc.43") : c.status ?? tr("wp10.HrMisc.44")}</AppText>
                <AppText color={th.s.onPrimaryMuted} style={{ fontSize: 12 }}>
                  {tr("wp10.HrMisc.45", { p0: c.start_date ?? "…", p1: c.end_date ? tr("wp10.HrMisc.46", { p0: c.end_date }) : tr("wp10.HrMisc.47") })}{c.school ? ` · ${c.school}` : ""}
                </AppText>
              </View>
              <View style={st.heroIc}><FilePenLine size={26} color={th.isDark ? th.x.link : th.s.primary} /></View>
            </View>
            <View style={st.heroStats}>
              <View style={st.heroStat}><AppText style={st.heroStatL}>{tr("wp10.HrMisc.48")}</AppText><AppText style={st.heroStatV} weight="extrabold">{salary != null ? tr("wp10.HrMisc.49", { p0: money(salary) }) : "—"}</AppText></View>
              <View style={st.heroStat}><AppText style={st.heroStatL}>{tr("wp10.HrMisc.50")}</AppText><AppText style={st.heroStatV} weight="extrabold">{c.in_force ? tr("wp10.HrMisc.51") : c.status ?? "—"}</AppText></View>
              <View style={st.heroStat}><AppText style={st.heroStatL}>{tr("wp10.HrMisc.52")}</AppText><AppText style={st.heroStatV} weight="extrabold">{version?.effective_from ?? c.start_date ?? "—"}</AppText></View>
            </View>
          </View>
        ) : null}
      </DataState>

      {missing.length ? (
        <>
          <HrSection title={tr("wp10.HrMisc.53")} note={`${missing.length}`} />
          <HrCard>
            {missing.map((m, i) => (
              <React.Fragment key={m.type_id}>
                {i ? <HrDivider /> : null}
                <HrRow icon={CircleAlert} tone="amber" title={m.type} sub={m.employee_upload ? tr("wp10.HrMisc.54") : tr("wp10.HrMisc.55")}
                  end={<HrBadge label={tr("wp10.HrMisc.56")} tone="amber" />} />
              </React.Fragment>
            ))}
          </HrCard>
        </>
      ) : null}

      <HrSection title={tr("wp10.HrMisc.57")} note={docRows.length ? tr("wp10.HrMisc.58", { p0: docRows.length }) : undefined} />
      <DataState loading={docs.loading} error={docs.error} empty={!docRows.length} emptyTitle={tr("wp10.HrMisc.59")} emptyHint={tr("wp10.HrMisc.60")} onRetry={docs.reload}>
        <HrCard>
          {docRows.map((d, i) => {
            const cur = d.current;
            const title = cur?.title ?? d.type ?? tr("wp10.HrMisc.61");
            return (
              <React.Fragment key={d.id}>
                {i ? <HrDivider /> : null}
                <HrRow icon={FileText} tone="blue" title={title}
                  sub={`${d.type ?? tr("wp10.HrMisc.61")}${cur?.issuer ? ` · ${cur.issuer}` : ""}${cur?.expires_on ? tr("wp10.HrMisc.62", { p0: cur.expires_on }) : ""}${cur?.uploaded_at ? tr("wp10.HrMisc.63", { p0: cur.uploaded_at.slice(0, 10) }) : ""}${cur?.review_reason ? ` · ${cur.review_reason}` : ""}`}
                  end={cur?.has_file ? <HrBadge label={cur.file_name ? tr("wp10.HrMisc.64") : tr("wp10.HrMisc.65")} tone="mint" /> : <HrBadge label={tr("wp10.HrMisc.66")} tone="muted" />} />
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
  ackHint: { fontSize: 11, lineHeight: 16, paddingHorizontal: SPACING.lg, paddingBottom: 12, marginTop: -4 },
  totalCard: { flexDirection: "row", alignItems: "center", gap: SPACING.md, backgroundColor: th.s.dangerWash, borderRadius: TR.card, padding: SPACING.lg, borderWidth: 1, borderColor: th.s.dangerBorder },
  totalIc: { width: 44, height: 44, borderRadius: 14, backgroundColor: th.s.surface, alignItems: "center", justifyContent: "center" },
  footNote: { fontSize: 11.5, lineHeight: 17, paddingHorizontal: 6 },
  hero: { backgroundColor: th.s.primary, borderRadius: TR.card, padding: 18, gap: 12, overflow: "hidden", ...TSHADOW.l2 },
  heroC1: { position: "absolute", top: -70, left: -50, width: 170, height: 170, borderRadius: 85, backgroundColor: "rgba(255,255,255,0.07)" },
  heroC2: { position: "absolute", bottom: -70, left: 70, width: 130, height: 130, borderRadius: 65, backgroundColor: "rgba(255,255,255,0.05)" },
  heroRow: { flexDirection: "row", alignItems: "center", gap: SPACING.md },
  heroIc: { width: 56, height: 56, borderRadius: 20, backgroundColor: th.s.surface, alignItems: "center", justifyContent: "center" },
  heroStats: { flexDirection: "row", gap: 10 },
  heroStat: { flex: 1, backgroundColor: th.s.onPrimarySubtle, borderRadius: TR.tile, padding: 10, gap: 3, minWidth: 0 },
  heroStatL: { fontSize: 10.5, lineHeight: 15, color: th.s.onPrimaryMuted },
  heroStatV: { fontSize: 14, lineHeight: 20, color: "#fff" },
});
const use_st = (th: Theme) => React.useMemo(() => mk_st(th), [th]);
