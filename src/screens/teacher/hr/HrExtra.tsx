import React, { useState } from "react";
import { Pressable, ScrollView, StyleSheet, View } from "react-native";
import { FileText, Gavel, HeartHandshake, House, Mail, UserRound } from "../../../lib/icons";
import { AppText } from "../../../components/ui";
import { Button, DataState, SubScreen, TextField } from "../../../components/teacher/TInner";
import { DateField } from "../../../components/DateField";
import { TimeField } from "../../../components/TimeField";
import { SelectField } from "../../../components/SelectField";
import { Notice } from "../../../components/ui";
import { errorText, useLoad } from "../../../hooks/useLoad";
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

/** بياناتي وتعييناتي والعنوان (التعديل بصلاحية الخادم can_edit). */
export const HrMe: React.FC<{ emp: Rec; assignments: Rec[] }> = ({ emp, assignments }) => {
  const addr = useLoad(() => call<{ address: Rec | null; can_edit?: boolean }>("hr_address_get", { _emp: emp.id }), [String(emp.id)]);
  const [f, setF] = useState<Record<string, string> | null>(null);
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [done, setDone] = useState<string | null>(null);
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
        {addr.data && a ? (a.masked ? (
          <View style={x.kv}><AppText color={T.text2} style={x.k}>المدينة</AppText><AppText weight="bold" color={T.ink} style={x.v}>{str(a.city)}</AppText></View>
        ) : AF.filter(([, f]) => a[f]).map(([k, f], i) => (
          <React.Fragment key={f}>{i ? <HrDivider /> : null}
            <View style={x.kv}><AppText color={T.text2} style={x.k}>{k}</AppText><AppText weight="bold" color={T.ink} style={x.v}>{str(a[f])}</AppText></View></React.Fragment>
        ))) : <AppText color={T.text2} style={x.empty}>{addr.loading ? "…" : "لا يوجد عنوان مسجّل."}</AppText>}
        {a?.masked ? <AppText color={T.text2} style={x.note}>(التفاصيل محجوبة لصلاحيتك)</AppText> : null}
      </HrCard>
      {addr.data?.can_edit && !f ? <Button title={a ? "تعديل العنوان" : "إضافة عنوان"} variant="secondary" onPress={() => { setF(Object.fromEntries(AF.map(([, k]) => [k, a && a[k] != null ? String(a[k]) : ""]))); setReason(""); setErr(null); }} /> : null}
      {f ? (
        <HrCard style={{ padding: 14, gap: 10 }}>
          {err ? <Notice tone="error">{err}</Notice> : null}
          {AF.map(([k, key]) => <TextField key={key} label={k} value={f[key] ?? ""} onChangeText={(v) => setF({ ...f, [key]: v })} keyboardType={key === "postal_code" || key === "building" ? "numbers-and-punctuation" : "default"} multiline={key === "details"} />)}
          {a ? <TextField label="سبب تعديل العنوان" value={reason} onChangeText={setReason} placeholder="سبب التعديل (مطلوب)" /> : null}
          <AppText color={T.text2} style={x.note}>العنوان اختياري ويُستخدم للتواصل الرسمي فقط. لا يراه إلا من له صلاحية البيانات الحساسة؛ يرى غيرهم المدينة فقط. يُسجَّل في السجل أي الحقول تغيّرت دون قيمها.</AppText>
          <Button title="حفظ" loading={busy} disabled={!!a && !reason.trim()} onPress={async () => {
            setBusy(true); setErr(null);
            try { await call("hr_address_save", { _emp: emp.id, _p: f, _reason: a ? reason.trim() : null }); setF(null); setDone("حُفظ العنوان"); addr.reload(); } catch (e) { setErr(errorText(e)); } finally { setBusy(false); }
          }} />
          <Button title="إلغاء" variant="secondary" onPress={() => setF(null)} />
        </HrCard>
      ) : null}
      {done ? <Notice tone="success">{done}</Notice> : null}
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
const PM_KIND: { value: string; label: string }[] = [{ value: "late_arrival", label: "تأخر صباحي" }, { value: "early_exit", label: "خروج مبكر" }, { value: "out_return", label: "خروج وعودة" }, { value: "mission", label: "مهمة رسمية" }, { value: "absence", label: "غياب بعذر" }];
const mins = (m: unknown) => (m == null ? "" : Number(m) >= 60 ? `${Math.floor(Number(m) / 60)} س ${Number(m) % 60 ? `${Number(m) % 60} د` : ""}` : `${m} د`);
const hhmm = (t: unknown) => (t ? `\u2066${String(t).slice(0, 5)}\u2069` : "");
const dd = (d: unknown) => `\u2066${str(d)}\u2069`;
const pmWhen = (r: Rec): string => {
  const d1 = dd(r.date_from); const d2 = r.date_to && r.date_to !== r.date_from ? dd(r.date_to) : "";
  if (r.kind === "absence") return d2 ? `${d1} ← ${d2}` : d1;
  if (r.kind === "mission") return `${d1} ${hhmm(r.time_from)} ← ${d2 ? `${d2} ` : ""}${hhmm(r.time_to)}`;
  if (r.kind === "early_exit") return `${d1} · من ${hhmm(r.time_from)}`;
  return `${d1} · ${hhmm(r.time_from)} ← ${hhmm(r.time_to)}`;
};
export const HrPermissions: React.FC<ListProps> = ({ org, onBack }) => {
  const q = useLoad(() => call<{ active: boolean; items: Rec[] }>("hr_perm_my", { _org: org }), [org]);
  const blank = { kind: "late_arrival", date_from: "", date_to: "", time_from: "", time_to: "", reason: "" };
  const [f, setF] = useState<typeof blank | null>(null);
  const [cid, setCid] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [ok, setOk] = useState<string | null>(null);
  const rows = q.data?.items ?? [];
  const k = f?.kind;
  const send = async () => {
    if (!f) return;
    setBusy(true); setErr(null); setOk(null);
    try { await call("hr_perm_request", { _org: org, _p: Object.fromEntries(Object.entries(f).filter(([, v]) => v !== "")) }); setF(null); setOk("أُرسل الطلب إلى مديرك المباشر"); q.reload(); } catch (e) { setErr(errorText(e)); } finally { setBusy(false); }
  };
  const cancel = async (r: Rec) => {
    setBusy(true); setErr(null); setOk(null);
    try { await call("hr_perm_cancel", { _id: r.id, _rev: r.rev }); setOk("أُلغي الطلب"); } catch (e) { setErr(errorText(e)); } finally { setBusy(false); setCid(null); q.reload(); }
  };
  const off = !!q.data && !q.data.active;
  return (
    <Shell title="استئذاناتي" eyebrow="تأخر، خروج مبكر، مهمة رسمية، غياب بعذر" onBack={onBack} q={q} empty={off} emptyTitle="لا يوجد ملف وظيفي نشط لك">
      <AppText color={T.text2} style={x.note}>يوافق مديرك المباشر ثم تعتمد الموارد البشرية. لا أثر ماليًا للاستئذان هنا.</AppText>
      {err ? <Notice tone="error">{err}</Notice> : null}
      {ok ? <Notice tone="success">{ok}</Notice> : null}
      {!f ? <Button title="طلب استئذان" onPress={() => { setF(blank); setErr(null); setOk(null); }} /> : (
        <HrCard style={{ padding: 14, gap: 10 }}>
          <SelectField label="النوع" value={f.kind} options={PM_KIND} onChange={(v) => setF({ ...f, kind: v })} />
          <DateField label={k === "absence" || k === "mission" ? "من تاريخ" : "التاريخ"} value={f.date_from} onChange={(v) => setF({ ...f, date_from: v })} />
          {k !== "absence" ? <TimeField label={k === "early_exit" ? "ساعة الخروج" : "من الساعة"} value={f.time_from} onChange={(v) => setF({ ...f, time_from: v })} /> : null}
          {k === "absence" || k === "mission" ? <DateField label={`إلى تاريخ${k === "absence" ? " (اختياري)" : ""}`} value={f.date_to} min={f.date_from || undefined} onChange={(v) => setF({ ...f, date_to: v })} /> : null}
          {k !== "absence" && k !== "early_exit" ? <TimeField label={k === "late_arrival" ? "ساعة الوصول" : k === "out_return" ? "ساعة العودة" : "إلى الساعة"} value={f.time_to} onChange={(v) => setF({ ...f, time_to: v })} /> : null}
          <TextField label="السبب" value={f.reason} onChangeText={(v) => setF({ ...f, reason: v })} />
          <Button title="إرسال" loading={busy} disabled={!f.date_from || f.reason.trim().length < 3} onPress={() => void send()} />
          <Button title="إلغاء" variant="secondary" onPress={() => setF(null)} />
        </HrCard>
      )}
      {!rows.length ? <AppText color={T.text2} style={x.empty}>لا توجد طلبات استئذان</AppText> : (
        <HrCard>{rows.map((r, i) => { const s = PM_ST[String(r.status)] ?? [str(r.status), "muted" as Tone]; const can = (r.can as { cancel?: boolean } | undefined)?.cancel; return (
          <React.Fragment key={String(r.id)}>{i ? <HrDivider /> : null}
            <HrRow icon={Gavel} tone={s[1]} title={str(r.kind_label)} subLines={8}
              sub={[pmWhen(r) + (r.minutes != null ? ` · ${mins(r.minutes)}` : ""), r.school, r.reason, r.manager_by || r.hr_by ? [r.manager_by && `المدير: ${r.manager_by}`, r.hr_by && `الموارد البشرية: ${r.hr_by}`].filter(Boolean).join(" · ") : null, r.decision_reason ? `السبب: ${r.decision_reason}` : null].filter(Boolean).join("\n")}
              end={<HrBadge label={s[0]} tone={s[1]} />} />
            {can ? (cid === String(r.id) ? (
              <View style={{ paddingHorizontal: 16, paddingBottom: 12, gap: 8 }}>
                <AppText color={T.ink} style={x.k}>إلغاء طلب الاستئذان؟</AppText>
                <Button title="إلغاء الطلب" variant="destructive" loading={busy} onPress={() => void cancel(r)} />
                <Button title="تراجع" variant="secondary" onPress={() => setCid(null)} />
              </View>
            ) : <View style={{ paddingHorizontal: 16, paddingBottom: 12 }}><Button title="إلغاء الطلب" variant="secondary" onPress={() => setCid(String(r.id))} /></View>) : null}
          </React.Fragment>); })}</HrCard>
      )}
    </Shell>
  );
};

export const HrPerformance: React.FC<ListProps> = ({ org, onBack }) => {
  const q = useLoad(() => call<{ enabled: boolean; items: Rec[] }>("hr_pf_my", { _org: org }), [org]);
  const off = q.data && !q.data.enabled; const rows = q.data?.items ?? [];
  const [obj, setObj] = useState<{ id: string; text: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [ok, setOk] = useState<string | null>(null);
  const respond = async (id: string, ack: boolean, text: string | null) => {
    setBusy(true); setErr(null); setOk(null);
    try { await call("hr_pf_respond", { _id: id, _ack: ack, _text: text }); setOk(ack ? "سُجّل إقرارك" : "أُرسل اعتراضك"); setObj(null); q.reload(); } catch (e) { setErr(errorText(e)); } finally { setBusy(false); }
  };
  return (
    <Shell title="أدائي" eyebrow="نتائج التقييم المنشورة لك" onBack={onBack} q={q} empty={!!off || !rows.length} emptyTitle={off ? "تقييم الأداء الوظيفي غير مفعّل في مؤسستك" : "لا توجد نتيجة منشورة لك"}>
      {err ? <Notice tone="error">{err}</Notice> : null}
      {ok ? <Notice tone="success">{ok}</Notice> : null}
      {rows.map((r) => { const crit = (r.criteria as { key: string; label: string; max: number }[] | undefined) ?? []; const sc = (r.scores as Record<string, number> | null) ?? {}; const id = String(r.id); return (
        <View key={id} style={{ gap: 8 }}>
          <HrSection title={`${str(r.cycle)}: ${r.total ?? "—"} / 100`} note={`${str(r.period_start)} ← ${str(r.period_end)}${r.published_at ? ` · نُشرت ${new Date(String(r.published_at)).toLocaleDateString("ar-SA-u-nu-latn")}` : ""}`} />
          <HrCard>{crit.map((c, i) => <React.Fragment key={c.key}>{i ? <HrDivider /> : null}<View style={x.kv}><AppText color={T.ink} style={x.k}>{c.label}</AppText><AppText weight="bold" color={T.ink} style={x.v}>{sc[c.key] != null ? `${sc[c.key]} / ${c.max}` : "—"}</AppText></View></React.Fragment>)}
            {r.comments ? <AppText color={T.text2} style={x.empty}>{String(r.comments)}</AppText> : null}</HrCard>
          {r.status === "acknowledged" ? <AppText color={T.ink} style={x.note}>أقررت بالنتيجة.</AppText> : null}
          {r.objection ? <AppText color={T.ink} style={x.note}>{`اعتراضك: ${String(r.objection)}`}</AppText> : null}
          {r.status === "objected" ? <AppText color={T.text2} style={x.note}>الاعتراض قيد البت.</AppText> : null}
          {r.resolution ? <AppText color={T.ink} style={x.note}>{`نتيجة الاعتراض: ${r.resolution === "amended" ? `عُدّلت النتيجة إلى ${str(r.final_total)}` : "ثُبّتت النتيجة"} — ${str(r.resolution_note)}`}</AppText> : null}
          {r.status === "published" ? (obj?.id === id ? (
            <HrCard style={{ padding: 14, gap: 10 }}>
              <TextField label="أسباب الاعتراض" value={obj.text} onChangeText={(v) => setObj({ ...obj, text: v })} multiline />
              <Button title="إرسال الاعتراض" loading={busy} onPress={() => void respond(id, false, obj.text)} />
              <Button title="إلغاء" variant="secondary" onPress={() => setObj(null)} />
            </HrCard>
          ) : (
            <View style={{ gap: 8 }}>
              <Button title="إقرار بالنتيجة" loading={busy} onPress={() => void respond(id, true, null)} />
              <Button title="اعتراض" variant="secondary" onPress={() => setObj({ id, text: "" })} />
            </View>
          )) : null}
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
