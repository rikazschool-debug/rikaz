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
import { T, TR, TSHADOW } from "../../../theme/teacher";
import { SPACING } from "../../../theme/tokens";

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
    { key: "att", icon: FingerprintPattern, tone: "mint", label: "الحضور" },
    { key: "leaves", icon: TreePalm, tone: "blue", label: "الإجازات" },
    { key: "salary", icon: Banknote, tone: "violet", label: "الراتب" },
    { key: "adv", icon: HandCoins, tone: "amber", label: "السلف" },
    { key: "custody", icon: Package, tone: "mint", label: "العهد" },
    { key: "pen", icon: Gavel, tone: "danger", label: "الجزاءات" },
    { key: "contract", icon: FilePenLine, tone: "blue", label: "العقد" },
  ];

  return (
    <SubScreen title="ملفي الوظيفي" eyebrow="بياناتك من الموارد البشرية" onBack={onBack} refreshing={emp.loading} onRefresh={() => { emp.reload(); leaves.reload(); att.reload(); mon.reload(); assets.reload(); }}>
      <DataState loading={emp.loading} error={emp.error} missing={!data} onRetry={emp.reload}>
        {pending ? (
          <Notice tone="warning" title="بانتظار تفعيل الوصول الذاتي">ملفك الوظيفي مربوط بحسابك، وتفعيل عرضه من التطبيق يتم من إدارة الموارد البشرية في مدرستك.</Notice>
        ) : e ? (
          <>
            <View style={st.hero}>
              <View style={st.heroC1} /><View style={st.heroC2} />
              <View style={st.heroRow}>
                <View style={st.heroTx}>
                  <AppText weight="extrabold" color={T.onPrimary} style={st.heroName} numberOfLines={1}>{e.job_title ?? "موظف"}</AppText>
                  <AppText color={T.onPrimaryMuted} style={st.heroSub} numberOfLines={2}>
                    {[e.display_name ?? e.full_name, e.employee_no ? `رقم ${e.employee_no}` : null, e.hire_date ? `بدأ ${dayMonthAr(e.hire_date)}` : null, primary?.department].filter(Boolean).join(" · ")}
                  </AppText>
                  <View style={st.heroBadge}><AppText weight="bold" color={T.primary} style={st.heroBadgeT}>{e.status === "active" ? "نشط" : "نشط"}</AppText></View>
                </View>
                <View style={st.heroIc}><Wallet size={26} color={T.primary} /></View>
              </View>
              <View style={st.heroStats}>
                <View style={st.heroStat}><AppText style={st.heroStatL}>رصيد الإجازات</AppText><AppText style={st.heroStatV} weight="extrabold">{annual?.balance != null ? `${annual.balance} يوم` : "…"}</AppText></View>
                <View style={st.heroStat}><AppText style={st.heroStatL}>حضور {monthLabel(today).split(" ")[0]}</AppText><AppText style={st.heroStatV} weight="extrabold">{att.data ? `${pct}٪` : "…"}</AppText></View>
                <View style={st.heroStat}><AppText style={st.heroStatL}>آخر راتب (ر.س)</AppText><AppText style={st.heroStatV} weight="extrabold">{lastPay ? money(lastPay.net) : "…"}</AppText></View>
              </View>
            </View>

            {pendingAsset ? (
              <>
                <HrSection title="تنبيهات تحتاج إجراء" />
                <HrCard>
                  <HrRow icon={Package} tone="amber" title="تأكيد استلام عهدة" sub={`${pendingAsset.asset ?? "عهدة"}${pendingAsset.handed_at ? ` · سلمت ${dayMonthAr(pendingAsset.handed_at)}` : ""}`}
                    end={<Pressable accessibilityRole="button" accessibilityLabel="تأكيد الاستلام" onPress={() => go({ k: "custody" })} style={st.ackBtn}><AppText weight="bold" color="#fff" style={{ fontSize: 12.5 }}>تأكيد الاستلام</AppText></Pressable>} />
                </HrCard>
              </>
            ) : null}

            <HrSection title="الأقسام" />
            <HrChips active="me" onPick={(k) => { if (k !== "me") go({ k } as HrPage); }} items={[
              { key: "me", label: "بياناتي وتعييناتي" }, { key: "contract", label: "عقودي وإقراراتي" }, { key: "docs", label: "مستنداتي" }, { key: "letters", label: "خطاباتي" },
              { key: "leaves", label: "إجازاتي" }, { key: "perms", label: "استئذاناتي" }, { key: "att", label: "حضوري" }, { key: "salary", label: "قسائمي" }, { key: "adv", label: "سلفي" },
              { key: "custody", label: "عهدي" }, { key: "pen", label: "جزاءاتي" }, { key: "perf", label: "أدائي" }, { key: "ins", label: "تأميني" }, { key: "housing", label: "سكني" },
            ]} />
            <HrTeamSection org={org} onOpen={() => go({ k: "team" })} />
            <HrMe emp={e as unknown as Record<string, unknown>} assignments={((data && "assignments" in data ? data.assignments : undefined) ?? []) as unknown as Record<string, unknown>[]} />
          </>
        ) : null}
      </DataState>
    </SubScreen>
  );
}

const wellBg = (t: Tone) => (t === "mint" ? T.mint : t === "amber" ? T.amberWash : t === "blue" ? "#E4ECFD" : t === "violet" ? "#EFE7FD" : t === "danger" ? "#FCE4E6" : T.well);
const wellFg = (t: Tone) => (t === "mint" ? T.primary : t === "amber" ? "#B45309" : t === "blue" ? "#2F55C8" : t === "violet" ? "#6D3FD1" : t === "danger" ? "#C0283A" : "#6B7F79");

/* ---------- الحضور ---------- */
const ATT_STATUS: Record<string, { label: string; tone: Tone }> = {
  present: { label: "حاضر", tone: "mint" },
  late: { label: "متأخر", tone: "amber" },
  absent: { label: "غائب", tone: "danger" },
  leave: { label: "إجازة", tone: "blue" },
  off: { label: "عطلة", tone: "muted" },
  holiday: { label: "عطلة", tone: "muted" },
};

export function HrAttendance({ org, onBack }: { org: string; onBack: () => void }) {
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
  const commitment = pct >= 90 ? "التزام ممتاز" : pct >= 75 ? "جيد جدًا" : pct >= 60 ? "جيد" : "يحتاج متابعة";
  const t = useMemo(() => days.find((d) => d.date === today) ?? null, [days, today]);

  async function punch() {
    setBusy(true); setErr(null);
    try {
      const school = q.data?.punch_schools?.[0]?.id;
      if (!school) { setErr("لست معيّنًا في مدرسة تسمح بالبصمة اليوم."); return; }
      // بلا حزمة موقع في التطبيق حاليًا؛ الخادم يرد برسالة عربية واضحة عند غياب الإحداثيات.
      await selfPunch(org, `mob-${Date.now()}`, school, null, null, null, null);
      q.reload();
    } catch (e2) { setErr(errorText(e2)); } finally { setBusy(false); }
  }

  return (
    <SubScreen title="الحضور والانصراف" eyebrow={monthLabel(today)} onBack={onBack} refreshing={q.loading} onRefresh={q.reload}>
      {err ? <Notice tone="error">{err}</Notice> : null}
      <DataState loading={q.loading} error={q.error} empty={q.data?.employee === false} emptyTitle="لا يوجد ملف حضور مرتبط" onRetry={q.reload}>
        <View style={st.heroL}>
          <View style={st.heroLC1} /><View style={st.heroLC2} />
          <View style={st.heroLRow}>
            <View style={st.flex}>
              <AppText color={T.text2} style={st.heroLLabel}>نسبة الحضور هذا الشهر</AppText>
              <AppText weight="extrabold" color={T.ink} style={st.heroLValue}>{commitment}</AppText>
              <AppText color={T.text2} style={st.heroLSub}>{workable} يوم عمل حتى الآن</AppText>
            </View>
            <Ring pct={pct} />
          </View>
          <View style={st.attStats}>
            <AttStat n={present} label="حضور" tone="mint" icon={<Check size={15} color={T.primary} strokeWidth={2.6} />} />
            <AttStat n={late} label="تأخر" tone="amber" icon={<CalendarClock size={15} color="#B45309" />} />
            <AttStat n={absent} label="غياب" tone="danger" icon={<X size={15} color="#C0283A" strokeWidth={2.6} />} />
          </View>
        </View>

        {q.data?.allow_self_punch ? (
          <HrCard style={{ padding: SPACING.lg, gap: SPACING.sm }}>
            <View style={st.rowBetween}>
              <View style={st.flex}>
                <AppText weight="extrabold" color={T.ink} style={{ fontSize: 15, lineHeight: 22 }}>بصمة الحضور بالموقع</AppText>
                <AppText color={T.text2} style={{ fontSize: 12, lineHeight: 18 }}>{q.data.punch_schools?.length ? `داخل نطاق: ${q.data.punch_schools.map((s2) => s2.name).join("، ")}` : "تسجيل الحضور أو الانصراف من موقع المدرسة"}</AppText>
              </View>
              <HrBadge label="متاح" tone="mint" />
            </View>
            <Button title={t?.first_in && !t.last_out ? "تسجيل بصمة الانصراف" : "تسجيل بصمة الحضور"} onPress={() => void punch()} loading={busy} />
            {t?.first_in ? <AppText color={T.text2} align="center" style={{ fontSize: 11.5 }}>{`بصمة اليوم: حضور ${t12(t.first_in)}${t.last_out ? ` · انصراف ${t12(t.last_out)}` : " · لم تسجل الانصراف بعد"}`}</AppText> : null}
            <View style={st.locNote}><MapPin size={13} color={T.text2} /><AppText color={T.text2} style={{ fontSize: 11 }}>يتحقق الخادم من موقعك عند التسجيل</AppText></View>
          </HrCard>
        ) : null}

        <HrSection title="سجل الأيام" />
        {days.length ? (
          <HrCard>
            {days.map((d, i) => {
              const meta = ATT_STATUS[d.status ?? ""] ?? { label: d.status ?? "—", tone: "muted" as Tone };
              const corr = (q.data?.corrections ?? []).find((c) => c.date === d.date && c.status);
              const sub = d.status === "present" || d.status === "late"
                ? `حضور ${t12(d.first_in)}${d.last_out ? ` · انصراف ${t12(d.last_out)}` : ""}${d.status === "late" && d.late_min ? ` · تأخر ${d.late_min} دقيقة` : ""}`
                : d.status === "absent" ? "بدون بصمة" : d.shift ?? "";
              return (
                <React.Fragment key={d.date ?? i}>
                  {i ? <HrDivider /> : null}
                  <HrRow icon={d.status === "present" ? Check : d.status === "late" ? CalendarClock : X} tone={meta.tone}
                    title={d.date ? dayTitle(d.date) : "—"} sub={corr ? `${sub} · تصحيح ${corr.status === "approved" ? "مقبول" : corr.status === "rejected" ? "مرفوض" : "قيد المراجعة"}` : sub}
                    end={<HrBadge label={corr?.status === "approved" ? "مصحح" : meta.label} tone={corr?.status === "approved" ? "blue" : meta.tone} />} />
                </React.Fragment>
              );
            })}
          </HrCard>
        ) : <AppText color={T.text2} style={{ fontSize: 12, paddingHorizontal: 6 }}>لا توجد سجلات هذا الشهر بعد.</AppText>}

        {corr ? <CorrectionForm org={org} today={today} onDone={() => { setCorr(false); q.reload(); }} onClose={() => setCorr(false)} /> : (
          <Button title="طلب تصحيح حضور" variant="secondary" onPress={() => setCorr(true)} />
        )}
      </DataState>
    </SubScreen>
  );
}

/** نموذج طلب تصحيح: بصمة بوقت أو عذر، خلال 60 يومًا، والسبب إلزامي. */
function CorrectionForm({ org, today, onDone, onClose }: { org: string; today: string; onDone: () => void; onClose: () => void }) {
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
      <AppText weight="extrabold" color={T.ink} style={{ fontSize: 15 }}>طلب تصحيح</AppText>
      {err ? <Notice tone="error">{err}</Notice> : null}
      <View style={st.seg}>
        <AppText onPress={() => setKind("punch")} style={[st.segO, kind === "punch" && st.segOn]}>بصمة فائتة</AppText>
        <AppText onPress={() => setKind("excuse")} style={[st.segO, kind === "excuse" && st.segOn]}>عذر غياب</AppText>
      </View>
      <DateField label="التاريخ" value={date} onChange={setDate} max={today} />
      {kind === "punch" ? <TextField label="وقت البصمة (24 ساعة)" value={time} onChangeText={setTime} placeholder="07:15" keyboardType="numbers-and-punctuation" ltr /> : null}
      <TextField label="السبب" value={reason} onChangeText={setReason} placeholder="مثال: نسيت تسجيل البصمة صباحًا" multiline />
      <View style={st.btnRow}>
        <View style={st.flex}><Button title="إرسال الطلب" onPress={() => void submit()} loading={busy} disabled={!valid} /></View>
        <Button title="إلغاء" variant="secondary" onPress={onClose} />
      </View>
    </HrCard>
  );
}

const AttStat: React.FC<{ n: number; label: string; tone: Tone; icon: React.ReactNode }> = ({ n, label, tone, icon }) => (
  <View style={st.attStat}>
    <View style={[st.attStatIc, { backgroundColor: wellBg(tone) }]}>{icon}</View>
    <AppText weight="extrabold" color={T.ink} style={{ fontSize: 17, lineHeight: 21 }}>{n}</AppText>
    <AppText color={T.text2} style={{ fontSize: 11 }}>{label}</AppText>
  </View>
);

const DAY_N = ["الأحد", "الإثنين", "الثلاثاء", "الأربعاء", "الخميس", "الجمعة", "السبت"];
const dayTitle = (iso: string) => `${DAY_N[new Date(iso + "T00:00:00Z").getUTCDay()]} ${Number(iso.slice(8, 10))} ${monthLabel(iso).split(" ")[0]}`;

const Ring: React.FC<{ pct: number }> = ({ pct }) => {
  const r = 37; const c = 2 * Math.PI * r; const off = c * (1 - pct / 100);
  return (
    <View style={{ width: 96, height: 96 }}>
      <Svg width={96} height={96} viewBox="0 0 96 96">
        <Circle cx={48} cy={48} r={r} stroke="#FFFFFF" strokeWidth={11} fill="none" />
        <Circle cx={48} cy={48} r={r} stroke={T.primary} strokeWidth={11} fill="none" strokeLinecap="round" strokeDasharray={`${c}`} strokeDashoffset={off} rotation={-90} origin="48,48" />
      </Svg>
      <View style={[StyleSheet.absoluteFill, { alignItems: "center", justifyContent: "center" }]}>
        <AppText weight="extrabold" color={T.primary} style={{ fontSize: 19, lineHeight: 23 }}>{pct}٪</AppText>
        <AppText color={T.text2} style={{ fontSize: 10 }}>الحضور</AppText>
      </View>
    </View>
  );
};

const st = StyleSheet.create({
  flex: { flex: 1, minWidth: 0 },
  hero: { backgroundColor: T.primary, borderRadius: TR.card, padding: 18, gap: 12, overflow: "hidden", ...TSHADOW.l2 },
  heroC1: { position: "absolute", top: -70, left: -50, width: 170, height: 170, borderRadius: 85, backgroundColor: "rgba(255,255,255,0.07)" },
  heroC2: { position: "absolute", bottom: -70, left: 70, width: 130, height: 130, borderRadius: 65, backgroundColor: "rgba(255,255,255,0.05)" },
  heroRow: { flexDirection: "row", alignItems: "center", gap: SPACING.md },
  heroTx: { flex: 1, minWidth: 0 },
  heroName: { fontSize: 19, lineHeight: 26 },
  heroSub: { fontSize: 12.5, lineHeight: 18 },
  heroBadge: { alignSelf: "flex-start", backgroundColor: "#fff", borderRadius: TR.chip, paddingHorizontal: 12, paddingVertical: 3, marginTop: 6 },
  heroBadgeT: { fontSize: 12 },
  heroIc: { width: 56, height: 56, borderRadius: 20, backgroundColor: "#fff", alignItems: "center", justifyContent: "center" },
  heroStats: { flexDirection: "row", gap: 10 },
  heroStat: { flex: 1, backgroundColor: T.onPrimarySubtle, borderRadius: TR.tile, padding: 10, gap: 3, minWidth: 0 },
  heroStatL: { fontSize: 10.5, lineHeight: 15, color: T.onPrimaryMuted },
  heroStatV: { fontSize: 16, lineHeight: 22, color: "#fff" },
  ackBtn: { backgroundColor: T.primary, borderRadius: TR.chip, paddingHorizontal: 14, paddingVertical: 8 },
  tiles: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  tile: { width: "23.5%", flexGrow: 1, backgroundColor: T.surface, borderWidth: 1, borderColor: T.hairline, borderRadius: 20, paddingVertical: 10, paddingHorizontal: 4, alignItems: "center", gap: 6, ...TSHADOW.l1 },
  tileWell: { width: 36, height: 36, borderRadius: 12, alignItems: "center", justifyContent: "center" },
  tileT: { fontSize: 12, lineHeight: 17 },
  heroL: { backgroundColor: "#EAF6F1", borderWidth: 1, borderColor: "#D6ECE3", borderRadius: 28, padding: 16, gap: 12, overflow: "hidden", ...TSHADOW.l1 },
  heroLC1: { position: "absolute", top: -60, right: -40, width: 150, height: 150, borderRadius: 75, backgroundColor: "#DDF0E8", opacity: 0.8 },
  heroLC2: { position: "absolute", bottom: -70, left: 50, width: 130, height: 130, borderRadius: 65, backgroundColor: "#DDF0E8", opacity: 0.6 },
  heroLRow: { flexDirection: "row", alignItems: "center", gap: SPACING.md },
  heroLLabel: { fontSize: 12.5, lineHeight: 18 },
  heroLValue: { fontSize: 19, lineHeight: 26 },
  heroLSub: { fontSize: 12, lineHeight: 18 },
  attStats: { flexDirection: "row", gap: 8 },
  attStat: { flex: 1, backgroundColor: "#fff", borderRadius: 16, padding: 8, alignItems: "center", gap: 4, ...TSHADOW.l1 },
  attStatIc: { width: 28, height: 28, borderRadius: 10, alignItems: "center", justifyContent: "center" },
  rowBetween: { flexDirection: "row", alignItems: "center", gap: SPACING.md },
  locNote: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 4 },
  seg: { backgroundColor: T.mint, borderRadius: TR.chip, padding: 4, flexDirection: "row", gap: 4 },
  segO: { flex: 1, textAlign: "center", paddingVertical: 9, paddingHorizontal: 12, borderRadius: TR.chip, fontSize: 13.5, fontWeight: "700", color: T.text2, overflow: "hidden" },
  segOn: { backgroundColor: T.primary, color: "#fff" },
  btnRow: { flexDirection: "row", gap: 10, alignItems: "center" },
});
