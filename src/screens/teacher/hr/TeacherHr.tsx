import { DateField } from "../../../components/DateField";
import React, { useMemo, useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { Banknote, CalendarClock, Check, ChevronLeft, FingerprintPattern, FilePenLine, Gavel, HandCoins, MapPin, Package, TreePalm, Wallet, X } from "../../../lib/icons";
import Svg, { Circle } from "react-native-svg";
import { AppText, Notice } from "../../../components/ui";
import { Button, DataState, SubScreen, TextField } from "../../../components/teacher/TInner";
import { useAuth } from "../../../hooks/useAuth";
import { errorText, useLoad } from "../../../hooks/useLoad";
import { riyadhToday } from "../../../lib/studentData";
import {
  fetchMyAssets, fetchMyAttendance, fetchMyEmployment, fetchMyLeaves, fetchMyMoney,
  requestAttCorrection, selfPunch, type HrAttendance as HrAttData, type HrEmployment,
} from "../../../api/hr";
import { HrBadge, HrCard, HrDivider, HrRow, HrSection, money, monthLabel, t12, type Tone } from "./HrKit";
import { TeamLeave } from "../../staff/hr-b/TeamLeave";
import { HrTeamSection } from "./HrTeam";
import { HrLeaves, HrLeaveNew } from "./HrLeaves";
import { HrAdvances, HrPayslip, HrSalary } from "./HrMoney";
import { HrContract, HrCustody, HrPenalties } from "./HrMisc";
import { HrChips, HrDocs, HrHousing, HrInsurance, HrLetters, HrMe, HrPerformance, HrPermissions } from "./HrExtra";
import { TR, TSHADOW } from "../../../theme/teacher";
import { SPACING } from "../../../theme/tokens";
import { t as tr, getLang } from "../../../i18n";
import { useTheme, type Theme } from "../../../theme/ThemeProvider";
import { dk } from "../../../theme/dk";

/**
 * «ملفي الوظيفي»: قسم الموارد البشرية للمعلم، دخولًا من صفحة حسابي.
 * يظهر فقط عندما يفعّل قسم الموارد البشرية للمدرسة ويكون حساب الموظف مربوطًا وفعالًا
 * (hr_my_employment يعيد null وإلا)، وحالة «بانتظار التفعيل» تُعرض داخل القسم.
 */

export type HrPage =
  | { k: "home" } | { k: "att" } | { k: "leaves" } | { k: "leaveNew" }
  | { k: "salary" } | { k: "payslip"; id: string } | { k: "adv" }
  | { k: "custody" } | { k: "pen" } | { k: "contract" }
  | { k: "docs" } | { k: "letters" } | { k: "perms" } | { k: "perf" } | { k: "ins" } | { k: "housing" } | { k: "team" };

export function TeacherHr({ onBack, initial }: { onBack: () => void; initial?: HrPage }) {
  const { active } = useAuth();
  const org = active?.orgId ?? "";
  const emp = useLoad(() => fetchMyEmployment(org), [org]);
  const [page, setPage] = useState<HrPage>(initial ?? { k: "home" });
  const home = () => setPage({ k: "home" });

  if (page.k === "att") return <HrAttendance org={org} onBack={home} />;
  if (page.k === "leaves") return <HrLeaves org={org} onBack={home} onNew={() => setPage({ k: "leaveNew" })} />;
  if (page.k === "leaveNew") return <HrLeaveNew org={org} onBack={() => setPage({ k: "leaves" })} />;
  if (page.k === "salary") return <HrSalary org={org} onBack={home} onOpen={(id) => setPage({ k: "payslip", id })} onAdvances={() => setPage({ k: "adv" })} />;
  if (page.k === "payslip") return <HrPayslip id={page.id} onBack={() => setPage({ k: "salary" })} />;
  if (page.k === "adv") return <HrAdvances org={org} onBack={home} />;
  if (page.k === "custody") return <HrCustody org={org} onBack={home} />;
  if (page.k === "pen") return <HrPenalties org={org} onBack={home} />;
  if (page.k === "contract") return <HrContract org={org} onBack={home} />;

  if (page.k === "docs") return <HrDocs org={org} onBack={home} />;
  if (page.k === "letters") return <HrLetters org={org} onBack={home} />;
  if (page.k === "perms") return <HrPermissions org={org} onBack={home} />;
  if (page.k === "perf") return <HrPerformance org={org} onBack={home} />;
  if (page.k === "ins") return <HrInsurance org={org} onBack={home} />;
  if (page.k === "team") return <TeamLeave onBack={home} />;
  if (page.k === "housing") return <HrHousing org={org} onBack={home} />;

  return <HrHome org={org} emp={emp} onBack={onBack} go={setPage} />;
}

const dayMonthAr = (iso: string) => `${Number(iso.slice(8, 10))} ${monthLabel(iso).split(" ")[0]} ${iso.slice(0, 4)}`;

/* ---------- الرئيسية ---------- */
function HrHome({ org, emp, onBack, go }: { org: string; emp: ReturnType<typeof useLoad<HrEmployment | null>>; onBack: () => void; go: (p: HrPage) => void }) {
  const th = useTheme(); const st = use_st(th);
  const today = riyadhToday();
  const data = emp.data;
  const pending = !!data && "pending" in data && data.pending;
  const e = data && "employee" in data ? data.employee : undefined;
  const primary = (data && "assignments" in data ? data.assignments : undefined)?.find((a) => a.is_primary) ?? (data && "assignments" in data ? data.assignments : undefined)?.[0];
  const leaves = useLoad(() => (e ? fetchMyLeaves(org) : Promise.resolve(null)), [org, e?.id]);
  const att = useLoad(() => (e ? fetchMyAttendance(org, today.slice(0, 8) + "01", today) : Promise.resolve(null)), [org, e?.id, today]);
  const mon = useLoad(() => (e ? fetchMyMoney(org) : Promise.resolve(null)), [org, e?.id]);
  const assets = useLoad(() => (e ? fetchMyAssets(org) : Promise.resolve([])), [org, e?.id]);

  const days = att.data?.days ?? [];
  const worked = days.filter((d) => d.status === "present" || d.status === "late").length;
  const workable = days.filter((d) => d.status !== "off" && d.status !== "holiday").length;
  const pct = workable ? Math.round((worked / workable) * 100) : 100;
  const types = leaves.data && leaves.data.employee ? leaves.data.types ?? [] : [];
  const annual = types.find((t2) => t2.name.includes("سنوي")) ?? types[0];
  const lastPay = mon.data?.payslips?.[0];
  const pendingAsset = (assets.data ?? []).find((a) => !a.ack_at && !a.closed_at);

  const tiles: { key: HrPage["k"]; icon: typeof FingerprintPattern; tone: Tone; label: string }[] = [
    { key: "att", icon: FingerprintPattern, tone: "mint", label: tr("wp10.TeacherHr.1") },
    { key: "leaves", icon: TreePalm, tone: "blue", label: tr("wp10.TeacherHr.2") },
    { key: "salary", icon: Banknote, tone: "violet", label: tr("wp10.TeacherHr.3") },
    { key: "adv", icon: HandCoins, tone: "amber", label: tr("wp10.TeacherHr.4") },
    { key: "custody", icon: Package, tone: "mint", label: tr("wp10.TeacherHr.5") },
    { key: "pen", icon: Gavel, tone: "danger", label: tr("wp10.TeacherHr.6") },
    { key: "contract", icon: FilePenLine, tone: "blue", label: tr("wp10.TeacherHr.7") },
  ];

  return (
    <SubScreen title={tr("wp10.TeacherHr.8")} eyebrow={tr("wp10.TeacherHr.9")} onBack={onBack} refreshing={emp.loading} onRefresh={() => { emp.reload(); leaves.reload(); att.reload(); mon.reload(); assets.reload(); }}>
      <DataState loading={emp.loading} error={emp.error} missing={!data} onRetry={emp.reload}>
        {pending ? (
          <Notice tone="warning" title={tr("wp10.TeacherHr.10")}>{tr("wp10.TeacherHr.11")}</Notice>
        ) : e ? (
          <>
            <View style={st.hero}>
              <View style={st.heroC1} /><View style={st.heroC2} />
              <View style={st.heroRow}>
                <View style={st.heroTx}>
                  <AppText weight="extrabold" color={th.s.onPrimary} style={st.heroName} numberOfLines={1}>{e.job_title ?? tr("wp10.TeacherHr.12")}</AppText>
                  <AppText color={th.s.onPrimaryMuted} style={st.heroSub} numberOfLines={2}>
                    {[e.display_name ?? e.full_name, e.employee_no ? tr("wp10.TeacherHr.13", { p0: e.employee_no }) : null, e.hire_date ? tr("wp10.TeacherHr.14", { p0: dayMonthAr(e.hire_date) }) : null, primary?.department].filter(Boolean).join(" · ")}
                  </AppText>
                  <View style={st.heroBadge}><AppText weight="bold" color={th.isDark ? th.x.link : th.s.primary} style={st.heroBadgeT}>{e.status === "active" ? tr("wp10.TeacherHr.15") : tr("wp10.TeacherHr.15")}</AppText></View>
                </View>
                <View style={st.heroIc}><Wallet size={26} color={th.isDark ? th.x.link : th.s.primary} /></View>
              </View>
              <View style={st.heroStats}>
                <View style={st.heroStat}><AppText style={st.heroStatL}>{tr("wp10.TeacherHr.16")}</AppText><AppText style={st.heroStatV} weight="extrabold">{annual?.balance != null ? tr("wp10.TeacherHr.17", { p0: annual.balance }) : "…"}</AppText></View>
                <View style={st.heroStat}><AppText style={st.heroStatL}>{tr("wp10.TeacherHr.18")} {monthLabel(today).split(" ")[0]}</AppText><AppText style={st.heroStatV} weight="extrabold">{att.data ? tr("wp10.TeacherHr.19", { p0: pct }) : "…"}</AppText></View>
                <View style={st.heroStat}><AppText style={st.heroStatL}>{tr("wp10.TeacherHr.20")}</AppText><AppText style={st.heroStatV} weight="extrabold">{lastPay ? money(lastPay.net) : "…"}</AppText></View>
              </View>
            </View>

            {pendingAsset ? (
              <>
                <HrSection title={tr("wp10.TeacherHr.21")} />
                <HrCard>
                  <HrRow icon={Package} tone="amber" title={tr("wp10.TeacherHr.22")} sub={`${pendingAsset.asset ?? tr("wp10.TeacherHr.23")}${pendingAsset.handed_at ? tr("wp10.TeacherHr.24", { p0: dayMonthAr(pendingAsset.handed_at) }) : ""}`}
                    end={<Pressable accessibilityRole="button" accessibilityLabel={tr("wp10.TeacherHr.25")} onPress={() => go({ k: "custody" })} style={st.ackBtn}><AppText weight="bold" color={th.s.onPrimary} style={{ fontSize: 12.5 }}>{tr("wp10.TeacherHr.25")}</AppText></Pressable>} />
                </HrCard>
              </>
            ) : null}

            <HrSection title={tr("wp10.TeacherHr.26")} />
            <HrChips active="me" onPick={(k) => { if (k !== "me") go({ k } as HrPage); }} items={[
              { key: "me", label: tr("wp10.TeacherHr.27") }, { key: "contract", label: tr("wp10.TeacherHr.28") }, { key: "docs", label: tr("wp10.TeacherHr.29") }, { key: "letters", label: tr("wp10.TeacherHr.30") },
              { key: "leaves", label: tr("wp10.TeacherHr.31") }, { key: "perms", label: tr("wp10.TeacherHr.32") }, { key: "att", label: tr("wp10.TeacherHr.33") }, { key: "salary", label: tr("wp10.TeacherHr.34") }, { key: "adv", label: tr("wp10.TeacherHr.35") },
              { key: "custody", label: tr("wp10.TeacherHr.36") }, { key: "pen", label: tr("wp10.TeacherHr.37") }, { key: "perf", label: tr("wp10.TeacherHr.38") }, { key: "ins", label: tr("wp10.TeacherHr.39") }, { key: "housing", label: tr("wp10.TeacherHr.40") },
            ]} />
            <HrTeamSection org={org} onOpen={() => go({ k: "team" })} />
            <HrMe emp={e as unknown as Record<string, unknown>} assignments={((data && "assignments" in data ? data.assignments : undefined) ?? []) as unknown as Record<string, unknown>[]} />
          </>
        ) : null}
      </DataState>
    </SubScreen>
  );
}

const wellBg = (th: Theme, t: Tone) => (t === "mint" ? th.s.mint : t === "amber" ? th.s.amberWash : t === "blue" ? dk(th, "#E4ECFD", "bg") : t === "violet" ? dk(th, "#EFE7FD", "bg") : t === "danger" ? dk(th, "#FCE4E6", "bg") : th.s.well);
const wellFg = (th: Theme, t: Tone) => (t === "mint" ? th.s.primary : t === "amber" ? dk(th, "#B45309", "fg") : t === "blue" ? dk(th, "#2F55C8", "fg") : t === "violet" ? dk(th, "#6D3FD1", "fg") : t === "danger" ? dk(th, "#C0283A", "fg") : dk(th, "#6B7F79", "fg"));

/* ---------- الحضور ---------- */
const ATT_STATUS_f = (): Record<string, { label: string; tone: Tone }> => ({
  present: { label: tr("wp10.TeacherHr.41"), tone: "mint" },
  late: { label: tr("wp10.TeacherHr.42"), tone: "amber" },
  absent: { label: tr("wp10.TeacherHr.43"), tone: "danger" },
  leave: { label: tr("wp10.TeacherHr.44"), tone: "blue" },
  off: { label: tr("wp10.TeacherHr.45"), tone: "muted" },
  holiday: { label: tr("wp10.TeacherHr.45"), tone: "muted" },
});

export function HrAttendance({ org, onBack }: { org: string; onBack: () => void }) {
  const th = useTheme(); const st = use_st(th);
  const today = riyadhToday();
  const q = useLoad(() => fetchMyAttendance(org, today.slice(0, 8) + "01", today), [org, today]);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [corr, setCorr] = useState(false);
  const days = useMemo(() => (q.data?.days ?? []).slice().reverse(), [q.data]);
  const present = days.filter((d) => d.status === "present").length;
  const late = days.filter((d) => d.status === "late").length;
  const absent = days.filter((d) => d.status === "absent").length;
  const workable = present + late + absent;
  const pct = workable ? Math.round(((present + late) / workable) * 100) : 100;
  const commitment = pct >= 90 ? tr("wp10.TeacherHr.46") : pct >= 75 ? tr("wp10.TeacherHr.47") : pct >= 60 ? tr("wp10.TeacherHr.48") : tr("wp10.TeacherHr.49");
  const t = useMemo(() => days.find((d) => d.date === today) ?? null, [days, today]);

  async function punch() {
    setBusy(true); setErr(null);
    try {
      const school = q.data?.punch_schools?.[0]?.id;
      if (!school) { setErr(tr("wp10.TeacherHr.50")); return; }
      // بلا حزمة موقع في التطبيق حاليًا؛ الخادم يرد برسالة عربية واضحة عند غياب الإحداثيات.
      await selfPunch(org, `mob-${Date.now()}`, school, null, null, null, null);
      q.reload();
    } catch (e2) { setErr(errorText(e2)); } finally { setBusy(false); }
  }

  return (
    <SubScreen title={tr("wp10.TeacherHr.51")} eyebrow={monthLabel(today)} onBack={onBack} refreshing={q.loading} onRefresh={q.reload}>
      {err ? <Notice tone="error">{err}</Notice> : null}
      <DataState loading={q.loading} error={q.error} empty={q.data?.employee === false} emptyTitle={tr("wp10.TeacherHr.52")} onRetry={q.reload}>
        <View style={st.heroL}>
          <View style={st.heroLC1} /><View style={st.heroLC2} />
          <View style={st.heroLRow}>
            <View style={st.flex}>
              <AppText color={th.s.text2} style={st.heroLLabel}>{tr("wp10.TeacherHr.53")}</AppText>
              <AppText weight="extrabold" color={th.s.ink} style={st.heroLValue}>{commitment}</AppText>
              <AppText color={th.s.text2} style={st.heroLSub}>{workable} {tr("wp10.TeacherHr.54")}</AppText>
            </View>
            <Ring pct={pct} />
          </View>
          <View style={st.attStats}>
            <AttStat n={present} label={tr("wp10.TeacherHr.18")} tone="mint" icon={<Check size={15} color={th.isDark ? th.x.link : th.s.primary} strokeWidth={2.6} />} />
            <AttStat n={late} label={tr("wp10.TeacherHr.55")} tone="amber" icon={<CalendarClock size={15} color={th.s.amberText} />} />
            <AttStat n={absent} label={tr("wp10.TeacherHr.56")} tone="danger" icon={<X size={15} color={dk(th, "#C0283A", "fg")} strokeWidth={2.6} />} />
          </View>
        </View>

        {q.data?.allow_self_punch ? (
          <HrCard style={{ padding: SPACING.lg, gap: SPACING.sm }}>
            <View style={st.rowBetween}>
              <View style={st.flex}>
                <AppText weight="extrabold" color={th.s.ink} style={{ fontSize: 15, lineHeight: 22 }}>{tr("wp10.TeacherHr.57")}</AppText>
                <AppText color={th.s.text2} style={{ fontSize: 12, lineHeight: 18 }}>{q.data.punch_schools?.length ? tr("wp10.TeacherHr.58", { p0: q.data.punch_schools.map((s2) => s2.name).join(getLang() === "ar" ? "، " : ", ") }) : tr("wp10.TeacherHr.59")}</AppText>
              </View>
              <HrBadge label={tr("wp10.TeacherHr.60")} tone="mint" />
            </View>
            <Button title={t?.first_in && !t.last_out ? tr("wp10.TeacherHr.61") : tr("wp10.TeacherHr.62")} onPress={() => void punch()} loading={busy} />
            {t?.first_in ? <AppText color={th.s.text2} align="center" style={{ fontSize: 11.5 }}>{tr("wp10.TeacherHr.63", { p0: t12(t.first_in), p1: t.last_out ? tr("wp10.TeacherHr.64", { p0: t12(t.last_out) }) : tr("wp10.TeacherHr.65") })}</AppText> : null}
            <View style={st.locNote}><MapPin size={13} color={th.s.text2} /><AppText color={th.s.text2} style={{ fontSize: 11 }}>{tr("wp10.TeacherHr.66")}</AppText></View>
          </HrCard>
        ) : null}

        <HrSection title={tr("wp10.TeacherHr.67")} />
        {days.length ? (
          <HrCard>
            {days.map((d, i) => {
              const meta = ATT_STATUS_f()[d.status ?? ""] ?? { label: d.status ?? "—", tone: "muted" as Tone };
              const corr = (q.data?.corrections ?? []).find((c) => c.date === d.date && c.status);
              const sub = d.status === "present" || d.status === "late"
                ? tr("wp10.TeacherHr.68", { p0: t12(d.first_in), p1: d.last_out ? tr("wp10.TeacherHr.64", { p0: t12(d.last_out) }) : "", p2: d.status === "late" && d.late_min ? tr("wp10.TeacherHr.69", { p0: d.late_min }) : "" })
                : d.status === "absent" ? tr("wp10.TeacherHr.70") : d.shift ?? "";
              return (
                <React.Fragment key={d.date ?? i}>
                  {i ? <HrDivider /> : null}
                  <HrRow icon={d.status === "present" ? Check : d.status === "late" ? CalendarClock : X} tone={meta.tone}
                    title={d.date ? dayTitle(d.date) : "—"} sub={corr ? tr("wp10.TeacherHr.71", { p0: sub, p1: corr.status === "approved" ? tr("wp10.TeacherHr.72") : corr.status === "rejected" ? tr("wp10.TeacherHr.73") : tr("wp10.TeacherHr.74") }) : sub}
                    end={<HrBadge label={corr?.status === "approved" ? tr("wp10.TeacherHr.75") : meta.label} tone={corr?.status === "approved" ? "blue" : meta.tone} />} />
                </React.Fragment>
              );
            })}
          </HrCard>
        ) : <AppText color={th.s.text2} style={{ fontSize: 12, paddingHorizontal: 6 }}>{tr("wp10.TeacherHr.76")}</AppText>}

        {corr ? <CorrectionForm org={org} today={today} onDone={() => { setCorr(false); q.reload(); }} onClose={() => setCorr(false)} /> : (
          <Button title={tr("wp10.TeacherHr.77")} variant="secondary" onPress={() => setCorr(true)} />
        )}
      </DataState>
    </SubScreen>
  );
}

/** نموذج طلب تصحيح: بصمة بوقت أو عذر، خلال 60 يومًا، والسبب إلزامي. */
function CorrectionForm({ org, today, onDone, onClose }: { org: string; today: string; onDone: () => void; onClose: () => void }) {
  const th = useTheme(); const st = use_st(th);
  const [date, setDate] = useState(today);
  const [kind, setKind] = useState<"punch" | "excuse">("punch");
  const [time, setTime] = useState("");
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
  const TIME_RE = /^([01]?\d|2[0-3]):[0-5]\d$/;
  const valid = DATE_RE.test(date) && date <= today && reason.trim().length > 0 && (kind === "excuse" || TIME_RE.test(time));

  async function submit() {
    setBusy(true); setErr(null);
    try {
      const at = kind === "punch" ? new Date(`${date}T${time}:00+03:00`).toISOString() : null;
      await requestAttCorrection(org, date, kind, at, reason.trim());
      onDone();
    } catch (e) { setErr(errorText(e)); } finally { setBusy(false); }
  }

  return (
    <HrCard style={{ padding: SPACING.lg, gap: SPACING.md }}>
      <AppText weight="extrabold" color={th.s.ink} style={{ fontSize: 15 }}>{tr("wp10.TeacherHr.78")}</AppText>
      {err ? <Notice tone="error">{err}</Notice> : null}
      <View style={st.seg}>
        <AppText onPress={() => setKind("punch")} style={[st.segO, kind === "punch" && st.segOn]}>{tr("wp10.TeacherHr.79")}</AppText>
        <AppText onPress={() => setKind("excuse")} style={[st.segO, kind === "excuse" && st.segOn]}>{tr("wp10.TeacherHr.80")}</AppText>
      </View>
      <DateField label={tr("wp10.TeacherHr.81")} value={date} onChange={setDate} max={today} />
      {kind === "punch" ? <TextField label={tr("wp10.TeacherHr.82")} value={time} onChangeText={setTime} placeholder="07:15" keyboardType="numbers-and-punctuation" ltr /> : null}
      <TextField label={tr("wp10.TeacherHr.83")} value={reason} onChangeText={setReason} placeholder={tr("wp10.TeacherHr.84")} multiline />
      <View style={st.btnRow}>
        <View style={st.flex}><Button title={tr("wp10.TeacherHr.85")} onPress={() => void submit()} loading={busy} disabled={!valid} /></View>
        <Button title={tr("wp10.TeacherHr.86")} variant="secondary" onPress={onClose} />
      </View>
    </HrCard>
  );
}

const AttStat: React.FC<{ n: number; label: string; tone: Tone; icon: React.ReactNode }> = ({ n, label, tone, icon }) => {
  const th = useTheme(); const st = use_st(th);
  return (
  <View style={st.attStat}>
    <View style={[st.attStatIc, { backgroundColor: wellBg(th, tone) }]}>{icon}</View>
    <AppText weight="extrabold" color={th.s.ink} style={{ fontSize: 17, lineHeight: 21 }}>{n}</AppText>
    <AppText color={th.s.text2} style={{ fontSize: 11 }}>{label}</AppText>
  </View>
);
};

const DAY_N_f = () => ([tr("wp10.TeacherHr.87"), tr("wp10.TeacherHr.88"), tr("wp10.TeacherHr.89"), tr("wp10.TeacherHr.90"), tr("wp10.TeacherHr.91"), tr("wp10.TeacherHr.92"), tr("wp10.TeacherHr.93")]);
const dayTitle = (iso: string) => `${DAY_N_f()[new Date(iso + "T00:00:00Z").getUTCDay()]} ${Number(iso.slice(8, 10))} ${monthLabel(iso).split(" ")[0]}`;

const Ring: React.FC<{ pct: number }> = ({ pct }) => {
  const th = useTheme();
  const r = 37; const c = 2 * Math.PI * r; const off = c * (1 - pct / 100);
  return (
    <View style={{ width: 96, height: 96 }}>
      <Svg width={96} height={96} viewBox="0 0 96 96">
        <Circle cx={48} cy={48} r={r} stroke={th.s.onPrimary} strokeWidth={11} fill="none" />
        <Circle cx={48} cy={48} r={r} stroke={th.s.primary} strokeWidth={11} fill="none" strokeLinecap="round" strokeDasharray={`${c}`} strokeDashoffset={off} rotation={-90} origin="48,48" />
      </Svg>
      <View style={[StyleSheet.absoluteFill, { alignItems: "center", justifyContent: "center" }]}>
        <AppText weight="extrabold" color={th.isDark ? th.x.link : th.s.primary} style={{ fontSize: 19, lineHeight: 23 }}>{pct}{tr("wp10.TeacherHr.94")}</AppText>
        <AppText color={th.s.text2} style={{ fontSize: 10 }}>{tr("wp10.TeacherHr.1")}</AppText>
      </View>
    </View>
  );
};

const mk_st = (th: Theme) => StyleSheet.create({
  flex: { flex: 1, minWidth: 0 },
  hero: { backgroundColor: th.s.primary, borderRadius: TR.card, padding: 18, gap: 12, overflow: "hidden", ...TSHADOW.l2 },
  heroC1: { position: "absolute", top: -70, left: -50, width: 170, height: 170, borderRadius: 85, backgroundColor: "rgba(255,255,255,0.07)" },
  heroC2: { position: "absolute", bottom: -70, left: 70, width: 130, height: 130, borderRadius: 65, backgroundColor: "rgba(255,255,255,0.05)" },
  heroRow: { flexDirection: "row", alignItems: "center", gap: SPACING.md },
  heroTx: { flex: 1, minWidth: 0 },
  heroName: { fontSize: 19, lineHeight: 26 },
  heroSub: { fontSize: 12.5, lineHeight: 18 },
  heroBadge: { alignSelf: "flex-start", backgroundColor: th.s.surface, borderRadius: TR.chip, paddingHorizontal: 12, paddingVertical: 3, marginTop: 6 },
  heroBadgeT: { fontSize: 12 },
  heroIc: { width: 56, height: 56, borderRadius: 20, backgroundColor: th.s.surface, alignItems: "center", justifyContent: "center" },
  heroStats: { flexDirection: "row", gap: 10 },
  heroStat: { flex: 1, backgroundColor: th.s.onPrimarySubtle, borderRadius: TR.tile, padding: 10, gap: 3, minWidth: 0 },
  heroStatL: { fontSize: 10.5, lineHeight: 15, color: th.s.onPrimaryMuted },
  heroStatV: { fontSize: 16, lineHeight: 22, color: th.s.onPrimary },
  ackBtn: { backgroundColor: th.s.primary, borderRadius: TR.chip, paddingHorizontal: 14, paddingVertical: 8 },
  tiles: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  tile: { width: "23.5%", flexGrow: 1, backgroundColor: th.s.surface, borderWidth: 1, borderColor: th.s.hairline, borderRadius: 20, paddingVertical: 10, paddingHorizontal: 4, alignItems: "center", gap: 6, ...TSHADOW.l1 },
  tileWell: { width: 36, height: 36, borderRadius: 12, alignItems: "center", justifyContent: "center" },
  tileT: { fontSize: 12, lineHeight: 17 },
  heroL: { backgroundColor: dk(th, "#EAF6F1", "bg"), borderWidth: 1, borderColor: dk(th, "#D6ECE3", "line"), borderRadius: 28, padding: 16, gap: 12, overflow: "hidden", ...TSHADOW.l1 },
  heroLC1: { position: "absolute", top: -60, right: -40, width: 150, height: 150, borderRadius: 75, backgroundColor: dk(th, "#DDF0E8", "bg"), opacity: 0.8 },
  heroLC2: { position: "absolute", bottom: -70, left: 50, width: 130, height: 130, borderRadius: 65, backgroundColor: dk(th, "#DDF0E8", "bg"), opacity: 0.6 },
  heroLRow: { flexDirection: "row", alignItems: "center", gap: SPACING.md },
  heroLLabel: { fontSize: 12.5, lineHeight: 18 },
  heroLValue: { fontSize: 19, lineHeight: 26 },
  heroLSub: { fontSize: 12, lineHeight: 18 },
  attStats: { flexDirection: "row", gap: 8 },
  attStat: { flex: 1, backgroundColor: th.s.surface, borderRadius: 16, padding: 8, alignItems: "center", gap: 4, ...TSHADOW.l1 },
  attStatIc: { width: 28, height: 28, borderRadius: 10, alignItems: "center", justifyContent: "center" },
  rowBetween: { flexDirection: "row", alignItems: "center", gap: SPACING.md },
  locNote: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 4 },
  seg: { backgroundColor: th.s.mint, borderRadius: TR.chip, padding: 4, flexDirection: "row", gap: 4 },
  segO: { flex: 1, textAlign: "center", paddingVertical: 9, paddingHorizontal: 12, borderRadius: TR.chip, fontSize: 13.5, fontWeight: "700", color: th.s.text2, overflow: "hidden" },
  segOn: { backgroundColor: th.s.primary, color: th.s.onPrimary },
  btnRow: { flexDirection: "row", gap: 10, alignItems: "center" },
});
const use_st = (th: Theme) => React.useMemo(() => mk_st(th), [th]);
