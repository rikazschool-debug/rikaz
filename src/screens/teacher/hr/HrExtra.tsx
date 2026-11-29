import React from "react";
import { Pressable, ScrollView, StyleSheet, View } from "react-native";
import { FileText, Gavel, HeartHandshake, House, Mail, UserRound } from "../../../lib/icons";
import { AppText } from "../../../components/ui";
import { DataState, SubScreen } from "../../../components/teacher/TInner";
import { useLoad } from "../../../hooks/useLoad";
import { supabase } from "../../../api/client";
import { HrBadge, HrCard, HrDivider, HrRow, HrSection, money, type Tone } from "./HrKit";
import { T } from "../../../theme/teacher";

const call = async <R,>(fn: string, args: Record<string, unknown>): Promise<R> => {
  const r = await supabase.rpc(fn as never, args as never);
  if (r.error) throw r.error;
  return r.data as R;
};

/** شريط التبويبات الأفقي بنفس ترتيب صفحة «خدماتي الوظيفية» في المنصة. */
export const HrChips: React.FC<{ items: { key: string; label: string }[]; active: string; onPick: (k: string) => void }> = ({ items, active, onPick }) => (
  <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={x.chips}>
    {items.map((it) => (
      <Pressable key={it.key} accessibilityRole="button" accessibilityState={{ selected: active === it.key }} onPress={() => onPick(it.key)} style={[x.chip, active === it.key && x.chipOn]}>
        <AppText weight="bold" color={active === it.key ? "#FFFFFF" : "#34544C"} style={x.chipT}>{it.label}</AppText>
      </Pressable>
    ))}
  </ScrollView>
);

const GENDER: Record<string, string> = { male: "ذكر", female: "أنثى" };
const STATUS: Record<string, string> = { active: "على رأس العمل", suspended: "موقوف مؤقتًا", ended: "انتهت الخدمة", archived: "في الأرشيف" };
type Rec = Record<string, unknown>;
const str = (v: unknown) => (v == null || v === "" ? "—" : String(v));

/** بياناتي وتعييناتي والعنوان (قراءة فقط). */
export const HrMe: React.FC<{ emp: Rec; assignments: Rec[] }> = ({ emp, assignments }) => {
  const addr = useLoad(() => call<{ address: Rec | null }>("hr_address_get", { _emp: emp.id }), [String(emp.id)]);
  const fields: [string, string][] = [
    ["الاسم", str(emp.full_name)], ["الرقم الوظيفي", str(emp.employee_no)], ["المسمى الوظيفي", str(emp.job_title)], ["الحالة", STATUS[String(emp.status)] ?? str(emp.status)],
    ["الجنس", GENDER[String(emp.gender)] ?? "—"], ["البريد الوظيفي", str(emp.email)], ["الجوال", str(emp.phone)], ["تاريخ المباشرة", str(emp.hire_date)],
    ["رقم الهوية", str(emp.national_id)], ["الجنسية", str(emp.nationality)], ["تاريخ الميلاد", str(emp.birth_date)],
  ];
  const a = addr.data?.address;
  const AF: [string, string][] = [["المدينة", "city"], ["الحي", "district"], ["الشارع", "street"], ["رقم المبنى", "building"], ["الرمز البريدي", "postal_code"], ["تفاصيل إضافية", "details"]];
  return (
    <>
      <HrSection title="بياناتي" />
      <HrCard>
        {fields.map(([k, v], i) => (
          <React.Fragment key={k}>{i ? <HrDivider /> : null}
            <View style={x.kv}><AppText color={T.text2} style={x.k}>{k}</AppText><AppText weight="bold" color={T.ink} style={x.v}>{v}</AppText></View></React.Fragment>
        ))}
      </HrCard>
      <HrSection title="العنوان" />
      <HrCard>
        {addr.data && a ? AF.filter(([, f]) => a[f]).map(([k, f], i) => (
          <React.Fragment key={f}>{i ? <HrDivider /> : null}
            <View style={x.kv}><AppText color={T.text2} style={x.k}>{k}</AppText><AppText weight="bold" color={T.ink} style={x.v}>{str(a[f])}</AppText></View></React.Fragment>
        )) : <AppText color={T.text2} style={x.empty}>{addr.loading ? "…" : "لا يوجد عنوان مسجل."}</AppText>}
      </HrCard>
      <HrSection title="تعييناتي" />
      <HrCard>
        {assignments.length ? assignments.map((s, i) => (
          <React.Fragment key={i}>{i ? <HrDivider /> : null}
            <HrRow icon={UserRound} tone={s.active === false ? "muted" : "mint"} title={`${str(s.school)}${s.active === false ? " (منتهٍ)" : ""}`}
              sub={[s.job_title, s.department, s.manager ? `المدير المباشر: ${s.manager}` : null, `${str(s.start_date)} ← ${s.end_date ? str(s.end_date) : "مستمر"}`].filter(Boolean).join(" · ")} /></React.Fragment>
        )) : <AppText color={T.text2} style={x.empty}>لا توجد تعيينات.</AppText>}
      </HrCard>
    </>
  );
};

type ListProps = { org: string; onBack: () => void };
const Shell: React.FC<{ title: string; eyebrow: string; onBack: () => void; q: { loading: boolean; error: unknown; reload: () => void }; empty: boolean; emptyTitle: string; children: React.ReactNode }> = ({ title, eyebrow, onBack, q, empty, emptyTitle, children }) => (
  <SubScreen title={title} eyebrow={eyebrow} onBack={onBack} refreshing={q.loading} onRefresh={q.reload}>
    <DataState loading={q.loading} error={q.error as never} empty={empty} emptyTitle={emptyTitle} onRetry={q.reload}>{children}</DataState>
  </SubScreen>
);

const DOC_ST: Record<string, [string, Tone]> = { accepted: ["مقبول", "mint"], under_review: ["قيد المراجعة", "amber"], missing: ["ناقص", "danger"], rejected: ["مرفوض", "danger"], expired: ["منتهٍ", "danger"] };
export const HrDocs: React.FC<ListProps> = ({ org, onBack }) => {
  const q = useLoad(() => call<{ employee: boolean; documents?: Rec[]; missing?: Rec[] }>("hr_my_documents", { _org: org }), [org]);
  const docs = q.data?.documents ?? []; const miss = q.data?.missing ?? [];
  return (
    <Shell title="مستنداتي" eyebrow="مستنداتك كما سجلتها الموارد البشرية" onBack={onBack} q={q} empty={!docs.length && !miss.length} emptyTitle="لا توجد مستندات بعد">
      {miss.length ? <><HrSection title="ما ينقصني" /><HrCard>{miss.map((m, i) => (
        <React.Fragment key={String(m.type_id)}>{i ? <HrDivider /> : null}<HrRow icon={FileText} tone="amber" title={str(m.type)} sub={m.employee_upload ? "الرفع من المنصة (الويب)" : "تتولاه الموارد البشرية"} /></React.Fragment>))}</HrCard></> : null}
      {docs.length ? <><HrSection title="مستنداتي" /><HrCard>{docs.map((d, i) => { const s = DOC_ST[String(d.status)] ?? [str(d.status), "muted" as Tone];
        const cur = d.current as Rec | undefined; return (
        <React.Fragment key={String(d.id)}>{i ? <HrDivider /> : null}<HrRow icon={FileText} tone={s[1]} title={str(d.type)} sub={cur?.expires_on ? `ينتهي ${cur.expires_on}` : undefined} end={<HrBadge label={s[0]} tone={s[1]} />} /></React.Fragment>); })}</HrCard></> : null}
    </Shell>
  );
};

const L_ST: Record<string, string> = { requested: "بانتظار المراجعة", approved: "معتمد بانتظار الإصدار", returned: "أُعيد للتعديل", rejected: "مرفوض", issued: "صادر", cancelled: "ملغى", superseded: "استُبدل بتصحيح" };
export const HrLetters: React.FC<ListProps> = ({ org, onBack }) => {
  const q = useLoad(() => call<Rec[]>("hr_letter_mine", { _org: org }).then((r) => r ?? []), [org]);
  const rows = q.data ?? [];
  return (
    <Shell title="خطاباتي" eyebrow="الخطابات المطلوبة والصادرة لك" onBack={onBack} q={q} empty={!rows.length} emptyTitle="لا توجد خطابات">
      <HrCard>{rows.map((r, i) => (
        <React.Fragment key={String(r.id)}>{i ? <HrDivider /> : null}
          <HrRow icon={Mail} tone={r.status === "issued" ? "mint" : r.status === "rejected" ? "danger" : "amber"} title={str(r.template)}
            sub={[r.ref_no ? `رقم ${r.ref_no}` : null, r.addressee ? `إلى ${r.addressee}` : null, String(r.requested_at ?? "").slice(0, 10)].filter(Boolean).join(" · ")}
            end={<HrBadge label={L_ST[String(r.status)] ?? str(r.status)} tone={r.status === "issued" ? "mint" : r.status === "rejected" ? "danger" : "amber"} />} /></React.Fragment>))}</HrCard>
      <AppText color={T.text2} style={x.note}>طلب خطاب جديد ومعاينته من المنصة (الويب).</AppText>
    </Shell>
  );
};

const PM_ST: Record<string, [string, Tone]> = { pending_manager: ["بانتظار المدير المباشر", "amber"], pending_hr: ["بانتظار الموارد البشرية", "amber"], approved: ["معتمد", "mint"], rejected: ["مرفوض", "danger"], cancelled: ["ملغى", "muted"] };
export const HrPermissions: React.FC<ListProps> = ({ org, onBack }) => {
  const q = useLoad(() => call<{ active: boolean; items: Rec[] }>("hr_perm_my", { _org: org }), [org]);
  const rows = q.data?.items ?? [];
  return (
    <Shell title="استئذاناتي" eyebrow="تأخر، خروج مبكر، مهمة رسمية، غياب بعذر" onBack={onBack} q={q} empty={!rows.length} emptyTitle="لا توجد طلبات استئذان">
      <HrCard>{rows.map((r, i) => { const s = PM_ST[String(r.status)] ?? [str(r.status), "muted" as Tone]; return (
        <React.Fragment key={String(r.id)}>{i ? <HrDivider /> : null}
          <HrRow icon={Gavel} tone={s[1]} title={str(r.kind_label)} sub={[`${str(r.date_from)}${r.date_to ? ` ← ${r.date_to}` : ""}`, r.time_from ? `${String(r.time_from).slice(0, 5)}${r.time_to ? `–${String(r.time_to).slice(0, 5)}` : ""}` : null, r.reason].filter(Boolean).join(" · ")}
            end={<HrBadge label={s[0]} tone={s[1]} />} /></React.Fragment>); })}</HrCard>
      <AppText color={T.text2} style={x.note}>تقديم طلب استئذان جديد من المنصة (الويب).</AppText>
    </Shell>
  );
};

export const HrPerformance: React.FC<ListProps> = ({ org, onBack }) => {
  const q = useLoad(() => call<{ enabled: boolean; items: Rec[] }>("hr_pf_my", { _org: org }), [org]);
  const off = q.data && !q.data.enabled; const rows = q.data?.items ?? [];
  return (
    <Shell title="أدائي" eyebrow="نتائج التقييم المنشورة لك" onBack={onBack} q={q} empty={!!off || !rows.length} emptyTitle={off ? "تقييم الأداء غير مفعّل في مؤسستك" : "لا توجد نتيجة منشورة لك"}>
      {rows.map((r) => { const crit = (r.criteria as { key: string; label: string; max: number }[] | undefined) ?? []; const sc = (r.scores as Record<string, number> | null) ?? {}; return (
        <View key={String(r.id)} style={{ gap: 8 }}>
          <HrSection title={`${str(r.cycle)}: ${r.total ?? "—"} / 100`} note={`${str(r.period_start)} ← ${str(r.period_end)}`} />
          <HrCard>{crit.map((c, i) => <React.Fragment key={c.key}>{i ? <HrDivider /> : null}<View style={x.kv}><AppText color={T.ink} style={x.k}>{c.label}</AppText><AppText weight="bold" color={T.ink} style={x.v}>{sc[c.key] != null ? `${sc[c.key]} / ${c.max}` : "—"}</AppText></View></React.Fragment>)}
            {r.comments ? <AppText color={T.text2} style={x.empty}>{String(r.comments)}</AppText> : null}</HrCard>
          {r.status === "published" ? <AppText color={T.text2} style={x.note}>الإقرار بالنتيجة أو الاعتراض من المنصة (الويب).</AppText> : <AppText color={T.text2} style={x.note}>{r.status === "acknowledged" ? "أقررت بالنتيجة." : r.status === "objected" ? "الاعتراض قيد البت." : ""}</AppText>}
        </View>); })}
    </Shell>
  );
};

const REL: Record<string, string> = { spouse: "زوج/زوجة", son: "ابن", daughter: "ابنة", father: "أب", mother: "أم", other: "أخرى" };
const IN_ST: Record<string, string> = { active: "سارية", expiring: "تقترب من الانتهاء", pending: "لم تبدأ", expired: "انتهت الوثيقة", ended: "منتهية" };
export const HrInsurance: React.FC<ListProps> = ({ org, onBack }) => {
  const q = useLoad(() => call<{ enabled: boolean; items: Rec[] }>("hr_in_my", { _org: org }), [org]);
  const off = q.data && !q.data.enabled; const rows = q.data?.items ?? [];
  return (
    <Shell title="تأميني الطبي" eyebrow="تغطيتك وتغطية تابعيك" onBack={onBack} q={q} empty={!!off || !rows.length} emptyTitle={off ? "التأمين الطبي غير مفعّل في مؤسستك" : "لا توجد تغطية مسجلة لك"}>
      <HrCard>{rows.map((m, i) => (
        <React.Fragment key={String(m.id)}>{i ? <HrDivider /> : null}
          <HrRow icon={HeartHandshake} tone={m.status === "active" ? "mint" : "muted"} title={m.kind === "employee" ? "أنا" : `${str(m.dep_name)} (${REL[String(m.dep_relation)] ?? ""})`}
            sub={[`${str(m.company)} · فئة ${str(m.class)}`, m.coverage, m.annual_limit ? `الحد السنوي ${money(Number(m.annual_limit))}` : null, `${str(m.start_date)} ← ${str(m.end_date)}`].filter(Boolean).join(" · ")}
            end={<HrBadge label={IN_ST[String(m.status)] ?? str(m.status)} tone={m.status === "active" ? "mint" : "muted"} />} /></React.Fragment>))}</HrCard>
    </Shell>
  );
};

export const HrHousing: React.FC<ListProps> = ({ org, onBack }) => {
  const q = useLoad(() => call<{ enabled: boolean; stays: Rec[] }>("hr_hs_my", { _org: org }), [org]);
  const off = q.data && !q.data.enabled; const rows = q.data?.stays ?? [];
  return (
    <Shell title="سكني" eyebrow="بيانات تسكينك" onBack={onBack} q={q} empty={!!off || !rows.length} emptyTitle={off ? "خدمة السكن غير مفعّلة في مؤسستك" : "لا يوجد تسكين مسجل لك"}>
      <HrCard>{rows.map((s, i) => (
        <React.Fragment key={i}>{i ? <HrDivider /> : null}
          <HrRow icon={House} tone={s.end_date ? "muted" : "mint"} title={`${str(s.property)} — وحدة ${str(s.unit)}`}
            sub={[s.address, `من ${str(s.start_date)}${s.end_date ? ` إلى ${s.end_date}` : ""}`].filter(Boolean).join(" · ")}
            end={<HrBadge label={s.end_date ? (s.end_kind === "moved" ? "نُقلت" : "أُخليت") : "ساري"} tone={s.end_date ? "muted" : "mint"} />} /></React.Fragment>))}</HrCard>
    </Shell>
  );
};

const x = StyleSheet.create({
  chips: { gap: 6, paddingVertical: 2 },
  chip: { minHeight: 40, paddingHorizontal: 14, borderRadius: 12, backgroundColor: "#E8F3EE", justifyContent: "center" },
  chipOn: { backgroundColor: "#0F5145" },
  chipT: { fontSize: 12.5 },
  kv: { flexDirection: "row", justifyContent: "space-between", gap: 12, paddingHorizontal: 16, paddingVertical: 11 },
  k: { fontSize: 12.5 },
  v: { fontSize: 13.5, flexShrink: 1, textAlign: "left" },
  empty: { padding: 16, fontSize: 13, textAlign: "center" },
  note: { fontSize: 12, textAlign: "center" },
});
