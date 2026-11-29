// Ops (ws/14): automation templates — native mirror of web templates.tsx (TemplatesTab + TemplateDetail + OrgTemplateTools).
// لوحة «سند» (إعداد المسودة بالذكاء الاصطناعي) تستدعي sanadAutomationDraft (server function، ويب فقط) — غير منقولة، تظهر ملاحظة بدلها.
// Permission keys: au_view.center (التبويب) + au_manage.designer (استخدام قالب) + owner (قوالب المجموعة) عبر au_me.
import React, { useMemo, useState } from "react";
import { View } from "react-native";
import { AppText, Notice, TextField } from "../../../components/ui";
import { SBadge, SSearch } from "../../../components/student/SKit";
import { StaffBtn as Button, useRunner } from "../../../components/staff/StaffKit";
import { useChoose } from "../../../components/ChoiceSheet";
import { useLoad } from "../../../hooks/useLoad";
import { auRegistry, auRulesList, auTplList, auTplSave, auTplSetStatus, auTplUse, type AuMe, type Row } from "../../../api/staff-ops";
import { supabase } from "../../../api/client";
import { T } from "../../../theme/teacher";
import { dt, LibraryBig, OpCheck, OpEmpty, OpPanel } from "./shared";
import { can, DOW, OPS, TPL_RISK, TPL_SCHED, TPL_ST } from "./au-shared";

/** المسار النصي العربي للتعريف — useOutline/Flow في الويب (دوال نقية على السجل). */
function useOutline(orgId: string) {
  const regQ = useLoad(() => auRegistry(orgId), [orgId]);
  const r = regQ.data;
  return useMemo(() => {
    const vl = new Map<string, string>(((r?.variables ?? []) as Row[]).map((v) => [`${v.event_code}|${v.key}`, v.label]));
    const rl = new Map<string, string>(((r?.recipients ?? []) as Row[]).map((v) => [v.code, v.label]));
    const val = (v: unknown, params: Row[]): string => {
      const s = typeof v === "string" ? v : JSON.stringify(v);
      const m = /^\$[pm]:(\w+)$/.exec(s ?? "");
      if (m) { const p = params.find((x) => x.key === m[1]); return `«${p?.label ?? m[1]}»`; }
      return v === true ? "نعم" : v === false ? "لا" : s;
    };
    const cond = (ev: string, w: Row, params: Row[]): string => !w ? "" : w.all ? (w.all as Row[]).map((x) => cond(ev, x, params)).join(" و ") : w.any ? (w.any as Row[]).map((x) => cond(ev, x, params)).join(" أو ") : `${vl.get(`${ev}|${w.var}`) ?? w.var} ${OPS[w.op] ?? w.op} ${w.value === undefined ? "" : val(w.value, params)}`;
    const who = (st: Row) => [...((st.recipients ?? []) as string[]).map((c) => rl.get(c) ?? c), ...((st.groups ?? []) as Row[]).map((g) => g.by === "record" ? rl.get(g.code) ?? g.code : g.by === "role" ? rl.get(g.role) ?? g.role : "مستلمون محددون"), ...(st.to ? [rl.get(st.to) ?? st.to] : [])].join("، ");
    const steps = (ev: string, list: Row[], params: Row[], depth = 0): { d: number; t: string }[] => list.flatMap((st) => {
      const me2 = (t: string) => ({ d: depth, t });
      switch (st.type) {
        case "notify": return [me2(`إشعار داخلي إلى ${who(st) || "—"}: «${st.title}»`)];
        case "reminder": return [me2(`تذكير إلى ${who(st) || "—"}: «${st.title}»`)];
        case "escalate": return [me2(`تصعيد إلى ${who(st) || "—"}: «${st.title}»`)];
        case "wait": return [me2(`انتظار ${typeof st.minutes === "number" ? `${Math.round(st.minutes / 1440)} يوم` : val(st.minutes, params)}`)];
        case "wait_until": return [me2(`الانتظار حتى: ${cond(ev, st.when, params)}`), ...steps(ev, st.timeout ?? [], params, depth + 1).map((x) => ({ ...x, t: `عند انتهاء المهلة: ${x.t}` }))];
        case "if": return [me2(`إذا ${cond(ev, st.when, params)}`), ...steps(ev, st.then ?? [], params, depth + 1), ...((st.else ?? []).length ? [{ d: depth, t: "وإلا" }, ...steps(ev, st.else ?? [], params, depth + 1)] : [])];
        case "stop": return [me2("إنهاء المسار")];
        case "report": return [me2(`إنشاء تقرير «${st.title}» ومشاركته مع ${who({ groups: st.share }) || "—"}${st.notify ? " مع إشعار «ملف جاهز»" : " دون إشعار"}`)];
        case "hr_letter": return [me2("إنشاء طلب خطاب بانتظار الاعتماد البشري (لا يُصدر تلقائيًا)")];
        case "mt_request": return [me2(`إنشاء طلب صيانة «${st.title}» وإسناده`)];
        default: return [me2(st.type)];
      }
    });
    return (t: { event: string; def: Row; params?: Row[] }) => {
      const p = t.params ?? [], s = t.def?.schedule ?? {};
      return { when: [TPL_SCHED[s.type] ?? s.type, s.type === "weekly" ? DOW[s.dow] : s.type === "monthly" ? `يوم ${s.day}` : null, s.at].filter(Boolean).join(" · "),
        mode: t.def?.mode === "batch" ? "معالجة مجمّعة للنتائج" : "معالجة كل سجل مستقلًا", cond: cond(t.event, t.def?.when, p), steps: steps(t.event, t.def?.steps ?? [], p) };
    };
  }, [r]);
}

function FlowViewText({ o }: { o: { when: string; mode: string; cond: string; steps: { d: number; t: string }[] } }) {
  return (
    <View style={{ gap: 6 }}>
      <View style={{ borderWidth: 1, borderColor: T.primary, borderRadius: 10, padding: 8, backgroundColor: T.mint }}>
        <AppText color={T.ink} style={{ fontSize: 12.5 }}><AppText weight="bold" color={T.ink} style={{ fontSize: 12.5 }}>التوقيت: </AppText>{o.when} — {o.mode}</AppText>
      </View>
      {o.cond ? (
        <View style={{ borderWidth: 1, borderColor: T.hairline, borderRadius: 10, padding: 8 }}>
          <AppText color={T.ink} style={{ fontSize: 12.5 }}><AppText weight="bold" color={T.ink} style={{ fontSize: 12.5 }}>الشرط: </AppText>{o.cond}</AppText>
        </View>
      ) : null}
      {o.steps.map((s, i) => (
        <View key={i} style={{ borderWidth: 1, borderColor: T.hairline, borderRadius: 10, padding: 8, marginStart: s.d * 18 }}>
          <AppText color={T.ink} style={{ fontSize: 12.5 }}>{s.t}</AppText>
        </View>
      ))}
    </View>
  );
}

export function AuTemplatesPanel({ orgId, me, openDesigner }: { orgId: string; me: AuMe; openDesigner: () => void }) {
  const [q, setQ] = useState(""); const [cat, setCat] = useState(""); const [scope, setScope] = useState(""); const [open, setOpen] = useState<string | null>(null);
  const [choose, chooseNode] = useChoose();
  const listQ = useLoad(() => auTplList(orgId), [orgId]);
  const canUse = can(me, "au_manage.designer");
  const all = listQ.data ?? [];
  const cats = [...new Set(all.map((t) => t.category as string))].sort();
  const shown = all.filter((t) => (!cat || t.category === cat) && (!scope || t.scope === scope) && (!q.trim() || `${t.name} ${t.description} ${t.event_label}`.includes(q.trim())));
  const sel = all.find((t) => t.id === open);

  return (
    <View style={{ gap: 12 }}>
      {canUse ? <AppText variant="micro" color={T.text2}>إعداد مسودة بمساعدة «سند» (الذكاء الاصطناعي) متاح على منصة الويب.</AppText> : null}
      <SSearch value={q} onChange={setQ} placeholder="ابحث باسم القالب أو هدفه…" label="بحث في القوالب" />
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
        <Button title={`التصنيف: ${cat || "كل التصنيفات"}`} variant="secondary" onPress={() =>
          choose("التصنيف", ["كل التصنيفات", ...cats], (l) => setCat(l === "كل التصنيفات" ? "" : l), undefined, cat || "كل التصنيفات")} />
        <Button title={`المصدر: ${{ "": "المنصة والمجموعة", platform: "قوالب ركاز الجاهزة", org: "قوالب المجموعة" }[scope]}`} variant="secondary" onPress={() =>
          choose("المصدر", ["قوالب المنصة والمجموعة", "قوالب ركاز الجاهزة", "قوالب المجموعة"], (l) => setScope({ "قوالب المنصة والمجموعة": "", "قوالب ركاز الجاهزة": "platform", "قوالب المجموعة": "org" }[l] ?? ""), undefined, "قوالب المنصة والمجموعة")} />
      </View>
      {listQ.loading && !listQ.data ? <AppText color={T.text2} align="center" style={{ paddingVertical: 16 }}>جارٍ التحميل…</AppText>
        : listQ.error ? <Notice tone="error">تعذّر تحميل القوالب</Notice>
        : !shown.length ? <OpEmpty title="لا توجد قوالب مطابقة" hint="غيّر البحث أو التصنيف؛ تظهر لك قوالب الأقسام المخوّل بها فقط." /> : (
        <View style={{ gap: 10 }}>
          {shown.map((t) => (
            <View key={t.id} style={{ backgroundColor: "#FFFFFF", borderRadius: 16, borderWidth: 1, borderColor: open === t.id ? T.primary : T.hairline, padding: 12, gap: 6 }}>
              <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 4 }}>
                <SBadge label={t.category} tone="muted" />
                {TPL_RISK[t.risk] ? <SBadge label={TPL_RISK[t.risk]!} tone={t.risk === "high" ? "danger" : t.risk === "medium" ? "amber" : "mint"} /> : null}
                {t.scope === "org" && TPL_ST[t.status] ? <SBadge label={TPL_ST[t.status]!} tone={t.status === "ready" ? "mint" : "muted"} /> : null}
              </View>
              <AppText weight="bold" color={T.ink} style={{ fontSize: 14 }}>{t.name}</AppText>
              <AppText variant="micro" color={T.text2} numberOfLines={3}>{t.description}</AppText>
              <AppText variant="micro" color={T.text2}>المصدر: {t.event_label} · الإصدار: {t.version}{t.used ? ` · استُخدم ${t.used} مرة` : ""}</AppText>
              <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 8 }}>
                {t.problem ? <AppText variant="micro" color={T.amberText}>يحتاج إعدادًا</AppText> : <AppText variant="micro" color={T.primary}>جاهز للاستخدام</AppText>}
                <Button title={open === t.id ? "إخفاء المعاينة" : "معاينة"} variant={open === t.id ? "primary" : "secondary"} onPress={() => setOpen(open === t.id ? null : t.id)} />
              </View>
            </View>
          ))}
        </View>
      )}
      {sel ? <TemplateDetail orgId={orgId} t={sel} me={me} canUse={canUse} openDesigner={openDesigner} onChanged={() => listQ.reload()} /> : null}
      {me.owner ? <OrgTemplateTools orgId={orgId} onChanged={() => listQ.reload()} /> : null}
      {chooseNode}
    </View>
  );
}

function TemplateDetail({ orgId, t, me, canUse, openDesigner, onChanged }: { orgId: string; t: Row; me: AuMe; canUse: boolean; openDesigner: () => void; onChanged: () => void }) {
  const outline = useOutline(orgId);
  const runner = useRunner();
  const [choose, chooseNode] = useChoose();
  const schoolsQ = useLoad(async () => {
    const r = await supabase.from("schools").select("id,name,is_active").eq("org_id", orgId).order("name");
    if (r.error) throw r.error;
    return (r.data ?? []) as { id: string; name: string; is_active: boolean }[];
  }, [orgId]);
  const params = (t.params ?? []) as Row[];
  const isChoice = (p: Row) => p.type === "letter_template" || p.type === "mt_category";
  const choices = (p: Row): Row[] => (t.choices?.[p.key] ?? (p.type === "letter_template" ? t.letters : null) ?? []) as Row[];
  const [vals, setVals] = useState<Record<string, string>>(() => Object.fromEntries(params.map((p) => [p.key, isChoice(p) ? (choices(p)[0]?.id ?? "") : String(p.default ?? "")])));
  const [name, setName] = useState(t.name as string); const [school, setSchool] = useState("");

  const use = () => void runner.run(async () => {
    const v = Object.fromEntries(params.map((p) => [p.key, isChoice(p) ? vals[p.key] : Number(vals[p.key])]));
    await auTplUse(orgId, t.id, name, school ? [school] : null, v);
  }, "أُنشئت مسودة مستقلة غير مفعّلة؛ راجعها في المصمم على منصة الويب ثم حاكها", () => { onChanged(); openDesigner(); });
  const setStatus = (s: string) => void runner.run(() => auTplSetStatus(t.id, s), "تم تحديث حالة القالب", onChanged);

  return (
    <OpPanel title={`تفاصيل: ${t.name}`}>
      <View style={{ gap: 10 }}>
        <AppText color={T.text2} style={{ fontSize: 12.5 }}>{t.goal ? `الهدف: ${t.goal}` : t.description}</AppText>
        <FlowViewText o={outline({ event: t.event, def: t.def, params: t.params })} />
        {(t.changelog?.length ?? 0) > 0 ? (
          <View style={{ gap: 3 }}>
            <AppText weight="bold" color={T.ink} style={{ fontSize: 12.5 }}>سجل التحديثات</AppText>
            {(t.changelog as Row[]).map((c) => <AppText key={c.v} variant="micro" color={T.text2}>الإصدار {c.v} — {c.note ?? "—"} ({dt(c.at)})</AppText>)}
          </View>
        ) : null}
        <AppText weight="bold" color={T.ink} style={{ fontSize: 13 }}>تخصيص القالب</AppText>
        {t.problem ? <Notice tone="error">{t.problem}</Notice> : null}
        <TextField label="اسم القاعدة" value={name} onChangeText={setName} />
        {params.map((p) => isChoice(p) ? (
          <Button key={p.key} title={`${p.label}: ${choices(p).find((l) => l.id === vals[p.key])?.name ?? "اختر…"}`} variant="secondary" onPress={() =>
            choose(p.label, choices(p).map((l) => l.name), (n) => setVals({ ...vals, [p.key]: choices(p).find((l) => l.name === n)?.id ?? "" }), undefined, choices(p).find((l) => l.id === vals[p.key])?.name)} />
        ) : (
          <TextField key={p.key} label={`${p.label}${p.unit ? ` (${p.unit})` : ""} — من ${p.min} إلى ${p.max}`} value={vals[p.key] ?? ""} onChangeText={(v) => setVals({ ...vals, [p.key]: v })} keyboardType="numeric" ltr />
        ))}
        <Button title={`النطاق: ${(schoolsQ.data ?? []).find((s) => s.id === school)?.name ?? "كل المدارس المتاحة لي"}`} variant="secondary" onPress={() =>
          choose("النطاق", ["كل المدارس المتاحة لي", ...((schoolsQ.data ?? []).filter((s) => s.is_active).map((s) => s.name))], (n) => setSchool((schoolsQ.data ?? []).find((s) => s.name === n)?.id ?? ""), undefined, undefined)} />
        <AppText variant="micro" color={T.text2}>مستوى المخاطر المعروض محسوب لكل المدارس، ويُعاد حسابه حسب النطاق عند الحفظ. ينشئ القالب قاعدة مستقلة كمسودة غير مفعّلة. القنوات داخلية فقط، ويمكن إضافة قالب واتساب معتمد لاحقًا من المصمم. التحقق والمحاكاة والاعتماد والتفعيل تبقى خطوات منفصلة.</AppText>
        {runner.node}
        {canUse ? (
          <Button title="استخدام القالب وإنشاء مسودة" disabled={runner.busy || (!!t.problem && !params.some(isChoice))} onPress={use} />
        ) : <AppText variant="micro" color={T.text2}>لإنشاء مسودة تحتاج صلاحية المصمم وتفويضًا ساريًا.</AppText>}
        {me.owner && t.scope === "org" ? (
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
            {t.status !== "ready" ? <Button title="اعتماد القالب" variant="secondary" disabled={runner.busy} onPress={() => setStatus("ready")} /> : null}
            {t.status === "ready" ? <Button title="إرجاع لمسودة" variant="secondary" disabled={runner.busy} onPress={() => setStatus("draft")} /> : null}
            <Button title="أرشفة" variant="ghost" disabled={runner.busy} onPress={() => setStatus("archived")} />
          </View>
        ) : null}
      </View>
      {chooseNode}
    </OpPanel>
  );
}

/** قوالب المجموعة: حفظ قاعدة كقالب — OrgTemplateTools في الويب (مدير النظام). */
function OrgTemplateTools({ orgId, onChanged }: { orgId: string; onChanged: () => void }) {
  const runner = useRunner();
  const [choose, chooseNode] = useChoose();
  const rulesQ = useLoad(() => auRulesList(orgId, {}, 100, 0), [orgId]);
  const tplsQ = useLoad(() => auTplList(orgId), [orgId]);
  const [rule, setRule] = useState(""); const [target, setTarget] = useState(""); const [name, setName] = useState(""); const [desc, setDesc] = useState(""); const [cat, setCat] = useState(""); const [note, setNote] = useState("");
  const orgT = (tplsQ.data ?? []).filter((t) => t.scope === "org");
  const rules = (rulesQ.data?.rows ?? []) as Row[];

  const save = () => void runner.run(() => auTplSave(orgId, { id: target || null, rule, name, description: desc, category: cat, note: note || null }),
    target ? "صدر إصدار جديد من القالب بانتظار الاعتماد" : "حُفظ قالب المجموعة كمسودة", () => { setNote(""); onChanged(); });

  return (
    <OpPanel title="قوالب المجموعة: حفظ قاعدة كقالب">
      <View style={{ gap: 8 }}>
        <Button title={`القاعدة المصدر: ${rules.find((r) => r.id === rule)?.name ?? "اختر القاعدة المصدر…"}`} variant="secondary" onPress={() =>
          choose("القاعدة المصدر", rules.map((r) => r.name), (n) => { const r = rules.find((x) => x.name === n); setRule(r?.id ?? ""); if (r && !name) { setName(r.name); setDesc(r.description ?? ""); } }, undefined, undefined)} />
        <Button title={`القالب: ${orgT.find((t) => t.id === target)?.name ?? "قالب جديد"}`} variant="secondary" onPress={() =>
          choose("القالب", ["قالب جديد", ...orgT.map((t) => `إصدار جديد من: ${t.name}`)], (n) => setTarget(orgT.find((t) => `إصدار جديد من: ${t.name}` === n)?.id ?? ""), undefined, undefined)} />
        <TextField label="اسم القالب" value={name} onChangeText={setName} />
        <TextField label="التصنيف (مثال: المالية والمحاسبة)" value={cat} onChangeText={setCat} />
        <TextField label="وصف القالب" value={desc} onChangeText={setDesc} multiline />
        <TextField label="ملاحظة الإصدار (اختياري)" value={note} onChangeText={setNote} />
        {runner.node}
        <Button title="حفظ كقالب للمجموعة" disabled={runner.busy || !rule || name.trim().length < 3 || desc.trim().length < 5 || cat.trim().length < 2} onPress={save} />
        <AppText variant="micro" color={T.text2}>يُحفظ القالب كمسودة، ولا يظهر للاستخدام إلا بعد اعتمادك. كل حفظ جديد يصدر إصدارًا مرقّمًا ويُبقي الإصدارات السابقة في السجل.</AppText>
      </View>
      {chooseNode}
    </OpPanel>
  );
}

export { LibraryBig as AuTemplatesIcon, OpCheck as AuTplCheck };
