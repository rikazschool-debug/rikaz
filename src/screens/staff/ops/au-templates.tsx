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
import { LibraryBig, OpCheck, OpEmpty, OpPanel } from "./shared";
import { can, DOW, OPS, TPL_RISK, TPL_SCHED, TPL_ST } from "./au-shared";
import { t as tr, useLang } from "../../../i18n";
import { useTheme, type Theme } from "../../../theme/ThemeProvider";
import { fmtDate, fmtNumber, isolate } from "../../../i18n/core";

const dt = (d?: string | null) => d ? fmtDate(d, { calendar: "gregory", dateStyle: "medium", timeStyle: "short" }) : "—";

/** المسار النصي العربي للتعريف — useOutline/Flow في الويب (دوال نقية على السجل). */
function useOutline(orgId: string) {
  const lang = useLang();

  const regQ = useLoad(() => auRegistry(orgId), [orgId]);
  const r = regQ.data;
  return useMemo(() => {
    const vl = new Map<string, string>(((r?.variables ?? []) as Row[]).map((v) => [`${v.event_code}|${v.key}`, v.label]));
    const rl = new Map<string, string>(((r?.recipients ?? []) as Row[]).map((v) => [v.code, v.label]));
    const val = (v: unknown, params: Row[]): string => {
      const s = typeof v === "string" ? v : JSON.stringify(v);
      const m = /^\$[pm]:(\w+)$/.exec(s ?? "");
      if (m) { const p = params.find((x) => x.key === m[1]); return `«${p?.label ?? m[1]}»`; }
      return v === true ? tr("wp2.auTpl.1") : v === false ? tr("wp2.auTpl.2") : s;
    };
    const cond = (ev: string, w: Row, params: Row[]): string => !w ? "" : w.all ? (w.all as Row[]).map((x) => cond(ev, x, params)).join(tr("wp2.auTpl.3")) : w.any ? (w.any as Row[]).map((x) => cond(ev, x, params)).join(tr("wp2.auTpl.4")) : `${vl.get(`${ev}|${w.var}`) ?? w.var} ${OPS[w.op] ?? w.op} ${w.value === undefined ? "" : val(w.value, params)}`;
    const who = (st: Row) => [...((st.recipients ?? []) as string[]).map((c) => rl.get(c) ?? c), ...((st.groups ?? []) as Row[]).map((g) => g.by === "record" ? rl.get(g.code) ?? g.code : g.by === "role" ? rl.get(g.role) ?? g.role : tr("wp2.auTpl.5")), ...(st.to ? [rl.get(st.to) ?? st.to] : [])].join(tr("wp2.wa.67"));
    const steps = (ev: string, list: Row[], params: Row[], depth = 0): { d: number; t: string }[] => list.flatMap((st) => {
      const me2 = (t: string) => ({ d: depth, t });
      switch (st.type) {
        case "notify": return [me2(tr("wp2.auTpl.6", { p0: who(st) || "—", p1: st.title }))];
        case "reminder": return [me2(tr("wp2.auTpl.7", { p0: who(st) || "—", p1: st.title }))];
        case "escalate": return [me2(tr("wp2.auTpl.8", { p0: who(st) || "—", p1: st.title }))];
        case "wait": return [me2(tr("wp2.auTpl.9", { p0: typeof st.minutes === "number" ? tr("wp2.auTpl.62", { p0: Math.round(st.minutes / 1440) }) : val(st.minutes, params) }))];
        case "wait_until": return [me2(tr("wp2.auTpl.10", { p0: cond(ev, st.when, params) })), ...steps(ev, st.timeout ?? [], params, depth + 1).map((x) => ({ ...x, t: tr("wp2.auTpl.11", { p0: x.t }) }))];
        case "if": return [me2(tr("wp2.auTpl.12", { p0: cond(ev, st.when, params) })), ...steps(ev, st.then ?? [], params, depth + 1), ...((st.else ?? []).length ? [{ d: depth, t: tr("wp2.auTpl.13") }, ...steps(ev, st.else ?? [], params, depth + 1)] : [])];
        case "stop": return [me2(tr("wp2.auTpl.14"))];
        case "report": return [me2(tr("wp2.auTpl.15", { p0: st.title, p1: who({ groups: st.share }) || "—", p2: st.notify ? tr("wp2.auTpl.63") : tr("wp2.auTpl.64") }))];
        case "hr_letter": return [me2(tr("wp2.auTpl.16"))];
        case "mt_request": return [me2(tr("wp2.auTpl.17", { p0: st.title }))];
        default: return [me2(st.type)];
      }
    });
    return (t: { event: string; def: Row; params?: Row[] }) => {
      const p = t.params ?? [], s = t.def?.schedule ?? {};
      return { when: [TPL_SCHED[s.type] ?? s.type, s.type === "weekly" ? DOW[s.dow] : s.type === "monthly" ? tr("wp2.auTpl.18", { p0: s.day }) : null, s.at].filter(Boolean).join(" · "),
        mode: t.def?.mode === "batch" ? tr("wp2.auTpl.19") : tr("wp2.auTpl.20"), cond: cond(t.event, t.def?.when, p), steps: steps(t.event, t.def?.steps ?? [], p) };
    };
  }, [r, lang]);
}

function FlowViewText({ o }: { o: { when: string; mode: string; cond: string; steps: { d: number; t: string }[] } }) {
  const th = useTheme();
  useLang();

  return (
    <View style={{ gap: 6 }}>
      <View style={{ borderWidth: 1, borderColor: th.s.primary, borderRadius: 10, padding: 8, backgroundColor: th.s.mint }}>
        <AppText color={th.s.ink} style={{ fontSize: 12.5 }}><AppText weight="bold" color={th.s.ink} style={{ fontSize: 12.5 }}>{tr("wp2.auTpl.67")} </AppText>{o.when} — {o.mode}</AppText>
      </View>
      {o.cond ? (
        <View style={{ borderWidth: 1, borderColor: th.s.hairline, borderRadius: 10, padding: 8 }}>
          <AppText color={th.s.ink} style={{ fontSize: 12.5 }}><AppText weight="bold" color={th.s.ink} style={{ fontSize: 12.5 }}>{tr("wp2.auTpl.68")} </AppText>{o.cond}</AppText>
        </View>
      ) : null}
      {o.steps.map((s, i) => (
        <View key={i} style={{ borderWidth: 1, borderColor: th.s.hairline, borderRadius: 10, padding: 8, marginStart: s.d * 18 }}>
          <AppText color={th.s.ink} style={{ fontSize: 12.5 }}>{s.t}</AppText>
        </View>
      ))}
    </View>
  );
}

export function AuTemplatesPanel({ orgId, me, openDesigner }: { orgId: string; me: AuMe; openDesigner: () => void }) {
  const th = useTheme();
  useLang();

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
      {canUse ? <AppText variant="micro" color={th.s.text2}>{tr("wp2.auTpl.69")}</AppText> : null}
      <SSearch value={q} onChange={setQ} placeholder={tr("wp2.auTpl.21")} label={tr("wp2.auTpl.22")} />
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
        <Button title={tr("wp2.auTpl.23", { p0: cat || tr("wp2.auTpl.25") })} variant="secondary" onPress={() =>
          choose(tr("wp2.auTpl.24"), [tr("wp2.auTpl.25"), ...cats], (l) => setCat(l === tr("wp2.auTpl.25") ? "" : l), undefined, cat || tr("wp2.auTpl.25"))} />
        <Button title={tr("wp2.auTpl.26", { p0: { "": tr("wp2.auTpl.65"), platform: tr("wp2.auTpl.29"), org: tr("wp2.auTpl.30") }[scope] ?? "" })} variant="secondary" onPress={() =>
          choose(tr("wp2.auTpl.27"), [tr("wp2.auTpl.28"), tr("wp2.auTpl.29"), tr("wp2.auTpl.30")], (l) => setScope({ [tr("wp2.auTpl.28")]: "", [tr("wp2.auTpl.29")]: "platform", [tr("wp2.auTpl.30")]: "org" }[l] ?? ""), undefined, tr("wp2.auTpl.28"))} />
      </View>
      {listQ.loading && !listQ.data ? <AppText color={th.s.text2} align="center" style={{ paddingVertical: 16 }}>{tr("wp2.wa.88")}</AppText>
        : listQ.error ? <Notice tone="error">{tr("wp2.auTpl.70")}</Notice>
        : !shown.length ? <OpEmpty title={tr("wp2.auTpl.31")} hint={tr("wp2.auTpl.32")} /> : (
        <View style={{ gap: 10 }}>
          {shown.map((t) => (
            <View key={t.id} style={{ backgroundColor: th.s.surface, borderRadius: 16, borderWidth: 1, borderColor: open === t.id ? th.s.primary : th.s.hairline, padding: 12, gap: 6 }}>
              <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 4 }}>
                <SBadge label={t.category} tone="muted" />
                {TPL_RISK[t.risk] ? <SBadge label={TPL_RISK[t.risk]!} tone={t.risk === "high" ? "danger" : t.risk === "medium" ? "amber" : "mint"} /> : null}
                {t.scope === "org" && TPL_ST[t.status] ? <SBadge label={TPL_ST[t.status]!} tone={t.status === "ready" ? "mint" : "muted"} /> : null}
              </View>
              <AppText weight="bold" color={th.s.ink} style={{ fontSize: 14 }}>{t.name}</AppText>
              <AppText variant="micro" color={th.s.text2} numberOfLines={3}>{t.description}</AppText>
              <AppText variant="micro" color={th.s.text2}>{tr("wp2.extra.23", { p0: t.event_label, p1: t.version, p2: t.used ? tr("wp2.auTpl.33", { p0: t.used }) : "" })}</AppText>
              <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 8 }}>
                {t.problem ? <AppText variant="micro" color={th.s.amberText}>{tr("wp2.auTpl.71")}</AppText> : <AppText variant="micro" color={th.x.link}>{tr("wp2.auTpl.72")}</AppText>}
                <Button title={open === t.id ? tr("wp2.auTpl.34") : tr("wp2.auTpl.35")} variant={open === t.id ? "primary" : "secondary"} onPress={() => setOpen(open === t.id ? null : t.id)} />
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
  const th = useTheme();
  useLang();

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
  }, tr("wp2.auTpl.36"), () => { onChanged(); openDesigner(); });
  const setStatus = (s: string) => void runner.run(() => auTplSetStatus(t.id, s), tr("wp2.auTpl.37"), onChanged);

  return (
    <OpPanel title={tr("wp2.auTpl.38", { p0: t.name })}>
      <View style={{ gap: 10 }}>
        <AppText color={th.s.text2} style={{ fontSize: 12.5 }}>{t.goal ? tr("wp2.auTpl.39", { p0: t.goal }) : t.description}</AppText>
        <FlowViewText o={outline({ event: t.event, def: t.def, params: t.params })} />
        {(t.changelog?.length ?? 0) > 0 ? (
          <View style={{ gap: 3 }}>
            <AppText weight="bold" color={th.s.ink} style={{ fontSize: 12.5 }}>{tr("wp2.auTpl.73")}</AppText>
            {(t.changelog as Row[]).map((c) => <AppText key={c.v} variant="micro" color={th.s.text2}>{tr("wp2.extra.24", { p0: c.v, p1: c.note ?? "—", p2: dt(c.at) })}</AppText>)}
          </View>
        ) : null}
        <AppText weight="bold" color={th.s.ink} style={{ fontSize: 13 }}>{tr("wp2.auTpl.74")}</AppText>
        {t.problem ? <Notice tone="error">{t.problem}</Notice> : null}
        <TextField label={tr("wp2.auTpl.40")} value={name} onChangeText={setName} />
        {params.map((p) => isChoice(p) ? (
          <Button key={p.key} title={`${p.label}: ${choices(p).find((l) => l.id === vals[p.key])?.name ?? tr("wp2.auTpl.41")}`} variant="secondary" onPress={() =>
            choose(p.label, choices(p).map((l) => l.name), (n) => setVals({ ...vals, [p.key]: choices(p).find((l) => l.name === n)?.id ?? "" }), undefined, choices(p).find((l) => l.id === vals[p.key])?.name)} />
        ) : (
          <TextField key={p.key} label={tr("wp2.auTpl.42", { p0: p.label, p1: p.unit ? ` (${p.unit})` : "", p2: p.min, p3: p.max })} value={vals[p.key] ?? ""} onChangeText={(v) => setVals({ ...vals, [p.key]: v })} keyboardType="numeric" ltr />
        ))}
        <Button title={tr("wp2.auRul.40", { p0: (schoolsQ.data ?? []).find((s) => s.id === school)?.name ?? tr("wp2.auTpl.44") })} variant="secondary" onPress={() =>
          choose(tr("wp2.auTpl.43"), [tr("wp2.auTpl.44"), ...((schoolsQ.data ?? []).filter((s) => s.is_active).map((s) => s.name))], (n) => setSchool((schoolsQ.data ?? []).find((s) => s.name === n)?.id ?? ""), undefined, undefined)} />
        <AppText variant="micro" color={th.s.text2}>{tr("wp2.auTpl.75")}</AppText>
        {runner.node}
        {canUse ? (
          <Button title={tr("wp2.auTpl.45")} disabled={runner.busy || (!!t.problem && !params.some(isChoice))} onPress={use} />
        ) : <AppText variant="micro" color={th.s.text2}>{tr("wp2.auTpl.76")}</AppText>}
        {me.owner && t.scope === "org" ? (
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
            {t.status !== "ready" ? <Button title={tr("wp2.auTpl.46")} variant="secondary" disabled={runner.busy} onPress={() => setStatus("ready")} /> : null}
            {t.status === "ready" ? <Button title={tr("wp2.auTpl.47")} variant="secondary" disabled={runner.busy} onPress={() => setStatus("draft")} /> : null}
            <Button title={tr("wp2.auRul.30")} variant="ghost" disabled={runner.busy} onPress={() => setStatus("archived")} />
          </View>
        ) : null}
      </View>
      {chooseNode}
    </OpPanel>
  );
}

/** قوالب المجموعة: حفظ قاعدة كقالب — OrgTemplateTools في الويب (مدير النظام). */
function OrgTemplateTools({ orgId, onChanged }: { orgId: string; onChanged: () => void }) {
  const th = useTheme();
  useLang();

  const runner = useRunner();
  const [choose, chooseNode] = useChoose();
  const rulesQ = useLoad(() => auRulesList(orgId, {}, 100, 0), [orgId]);
  const tplsQ = useLoad(() => auTplList(orgId), [orgId]);
  const [rule, setRule] = useState(""); const [target, setTarget] = useState(""); const [name, setName] = useState(""); const [desc, setDesc] = useState(""); const [cat, setCat] = useState(""); const [note, setNote] = useState("");
  const orgT = (tplsQ.data ?? []).filter((t) => t.scope === "org");
  const rules = (rulesQ.data?.rows ?? []) as Row[];

  const save = () => void runner.run(() => auTplSave(orgId, { id: target || null, rule, name, description: desc, category: cat, note: note || null }),
    target ? tr("wp2.auTpl.48") : tr("wp2.auTpl.49"), () => { setNote(""); onChanged(); });

  return (
    <OpPanel title={tr("wp2.auTpl.50")}>
      <View style={{ gap: 8 }}>
        <Button title={tr("wp2.auTpl.51", { p0: rules.find((r) => r.id === rule)?.name ?? tr("wp2.auTpl.66") })} variant="secondary" onPress={() =>
          choose(tr("wp2.auTpl.52"), rules.map((r) => r.name), (n) => { const r = rules.find((x) => x.name === n); setRule(r?.id ?? ""); if (r && !name) { setName(r.name); setDesc(r.description ?? ""); } }, undefined, undefined)} />
        <Button title={tr("wp2.auTpl.53", { p0: orgT.find((t) => t.id === target)?.name ?? tr("wp2.auTpl.55") })} variant="secondary" onPress={() =>
          choose(tr("wp2.auTpl.54"), [tr("wp2.auTpl.55"), ...orgT.map((t) => tr("wp2.auTpl.56", { p0: t.name }))], (n) => setTarget(orgT.find((t) => tr("wp2.auTpl.56", { p0: t.name }) === n)?.id ?? ""), undefined, undefined)} />
        <TextField label={tr("wp2.auTpl.57")} value={name} onChangeText={setName} />
        <TextField label={tr("wp2.auTpl.58")} value={cat} onChangeText={setCat} />
        <TextField label={tr("wp2.auTpl.59")} value={desc} onChangeText={setDesc} multiline />
        <TextField label={tr("wp2.auTpl.60")} value={note} onChangeText={setNote} />
        {runner.node}
        <Button title={tr("wp2.auTpl.61")} disabled={runner.busy || !rule || name.trim().length < 3 || desc.trim().length < 5 || cat.trim().length < 2} onPress={save} />
        <AppText variant="micro" color={th.s.text2}>{tr("wp2.auTpl.77")}</AppText>
      </View>
      {chooseNode}
    </OpPanel>
  );
}

export { LibraryBig as AuTemplatesIcon, OpCheck as AuTplCheck };
