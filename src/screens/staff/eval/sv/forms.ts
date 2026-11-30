// مكتبة النماذج: دوال نقية. مصدر الويب: supervision/forms-model.ts
import type { SvField, SvForm, SvSpec } from "./model";
import { tr } from "../../../../i18n/tr";
import { lazy } from "../../../../i18n/lazyobj";
export const DOMAINS: Record<string, string> = lazy(() => ({ teaching: tr("wp5.forms.1"), planning: tr("wp5.forms.2"), pd: tr("wp5.forms.3"), outcomes: tr("wp5.forms.4"), meetings: tr("wp5.forms.5"), reports: tr("wp5.forms.6") }));
const KIND: Record<string, { domain: string; purpose: string }> = lazy(() => ({
  observation: { domain: "teaching", purpose: tr("wp5.forms.7") }, review: { domain: "teaching", purpose: tr("wp5.forms.8") }, ack: { domain: "teaching", purpose: tr("wp5.forms.9") },
  plan: { domain: "planning", purpose: tr("wp5.forms.10") }, followup: { domain: "planning", purpose: tr("wp5.forms.11") }, action: { domain: "planning", purpose: tr("wp5.forms.11") },
  need: { domain: "pd", purpose: tr("wp5.forms.12") }, pd_plan: { domain: "pd", purpose: tr("wp5.forms.10") }, program: { domain: "pd", purpose: tr("wp5.forms.13") }, program_eval: { domain: "pd", purpose: tr("wp5.forms.14") },
  trainer_eval: { domain: "pd", purpose: tr("wp5.forms.14") }, impact: { domain: "pd", purpose: tr("wp5.forms.15") }, portfolio: { domain: "pd", purpose: tr("wp5.forms.16") },
  analysis: { domain: "outcomes", purpose: tr("wp5.forms.17") }, minutes: { domain: "meetings", purpose: tr("wp5.forms.18") }, bulletin: { domain: "meetings", purpose: tr("wp5.forms.19") }, report: { domain: "reports", purpose: tr("wp5.forms.20") },
}));
export const formDomain = (k: string) => KIND[k]?.domain ?? "reports";
export const formPurpose = (k: string) => KIND[k]?.purpose ?? tr("wp5.forms.21");
export const PURPOSES = [...new Set(Object.values(KIND).map((k) => k.purpose))];
export type Approval = "adopted" | "template" | "pending" | "branch";
export const APPROVAL: Record<Approval, string> = lazy(() => ({ adopted: tr("wp5.forms.22"), template: tr("wp5.forms.23"), pending: tr("wp5.forms.24"), branch: tr("wp5.forms.25") }));
export type FormCard = { key: string; main: SvForm; versions: SvForm[]; pending: SvForm[]; template: SvForm | undefined; newerTemplate: SvForm | undefined; approval: Approval };
export function formCards(all: SvForm[]): FormCard[] {
  const by = new Map<string, SvForm[]>(); for (const f of all) by.set(f.key, [...(by.get(f.key) ?? []), f]);
  return [...by.entries()].map(([key, vs]) => {
    const sorted = [...vs].sort((a, b) => b.version - a.version);
    const template = sorted.find((v) => !v.org_id && v.status === "published");
    const orgPub = sorted.find((v) => v.org_id && !v.school_id && v.status === "published");
    const pending = sorted.filter((v) => v.org_id && (v.status === "draft" || v.status === "review"));
    const main = orgPub ?? sorted.find((v) => v.org_id && v.school_id && v.status === "published") ?? template ?? sorted[0]!;
    const basedOn = orgPub ? vs.find((v) => v.id === orgPub.based_on) : undefined;
    const newerTemplate = orgPub && template && template.id !== orgPub.based_on && (!basedOn || basedOn.org_id || template.version > basedOn.version) ? template : undefined;
    const approval: Approval = orgPub ? "adopted" : main.org_id && main.school_id ? "branch" : pending.length ? "pending" : "template";
    return { key, main, versions: sorted, pending, template, newerTemplate, approval };
  }).sort((a, b) => a.main.title.localeCompare(b.main.title, "ar"));
}
export type FormFilter = { q: string; domain: string; purpose: string; approval: string };
export function filterCards(cards: FormCard[], f: FormFilter): FormCard[] {
  const q = f.q.trim().toLowerCase();
  return cards.filter((c) => (!f.domain || formDomain(c.main.kind) === f.domain) && (!f.purpose || formPurpose(c.main.kind) === f.purpose)
    && (!f.approval || c.approval === f.approval || (f.approval === "pending" && c.pending.length > 0)) && (!q || `${c.main.title} ${c.main.purpose}`.toLowerCase().includes(q)));
}
export const canUse = (f: SvForm) => !!f.org_id && f.status === "published" && !f.spec.embedded;
export type Change = { kind: "added" | "removed" | "changed"; where: string; detail: string };
const flat = (s: SvSpec) => { const m = new Map<string, { f: SvField; sec: string }>(); for (const sec of s.sections ?? []) for (const f of sec.fields ?? []) m.set(f.key, { f, sec: sec.title }); return m; };
const TYPE: Record<string, string> = lazy(() => ({ text: tr("wp5.forms.26"), textarea: tr("wp5.forms.27"), date: tr("wp5.forms.28"), datetime: tr("wp5.forms.29"), number: tr("wp5.forms.30"), select: tr("wp5.forms.31"), goals: tr("wp5.forms.32"), actions: tr("wp5.forms.33"), recs: tr("wp5.forms.34"), list: tr("wp5.forms.35"), indicators: tr("wp5.forms.36") }));
export const fieldType = (t: string) => TYPE[t] ?? t;
const list = (a?: string[]) => (a ?? []).join(tr("wp5.forms.37")) || "—";
const cond = (f: SvField) => (f.when ? `${f.when.field} = ${f.when.in ? f.when.in.join(tr("wp5.forms.38")) : f.when.eq}` : tr("wp5.forms.39"));
export function diffSpecs(a: SvSpec, b: SvSpec): Change[] {
  const out: Change[] = []; const A = flat(a), B = flat(b);
  const secA = (a.sections ?? []).map((s) => s.title), secB = (b.sections ?? []).map((s) => s.title);
  for (const t of secB) if (!secA.includes(t)) out.push({ kind: "added", where: tr("wp5.forms.40", { t }), detail: tr("wp5.forms.41") });
  for (const t of secA) if (!secB.includes(t)) out.push({ kind: "removed", where: tr("wp5.forms.40", { t }), detail: tr("wp5.forms.42") });
  for (const [k, { f, sec }] of B) {
    const o = A.get(k);
    if (!o) { out.push({ kind: "added", where: f.label, detail: tr("wp5.forms.45", { v0: fieldType(f.type), sec, v2: f.required ? tr("wp5.forms.43") : "", v3: f.private ? tr("wp5.forms.44") : "" }) }); continue; }
    const p = o.f; const d: string[] = [];
    if (p.label !== f.label) d.push(tr("wp5.forms.46", { label: p.label, label2: f.label }));
    if (p.type !== f.type) d.push(tr("wp5.forms.47", { v0: fieldType(p.type), v1: fieldType(f.type) }));
    if (!!p.required !== !!f.required) d.push(f.required ? tr("wp5.forms.48") : tr("wp5.forms.49"));
    if (o.sec !== sec) d.push(tr("wp5.forms.50", { sec: o.sec, sec2: sec }));
    if (cond(p) !== cond(f)) d.push(tr("wp5.forms.51", { v0: cond(p), v1: cond(f) }));
    if (list(p.options) !== list(f.options)) d.push(tr("wp5.forms.52", { v0: list(p.options), v1: list(f.options) }));
    if (list(p.levels) !== list(f.levels)) d.push(tr("wp5.forms.53", { v0: list(p.levels), v1: list(f.levels) }));
    for (const it of f.items ?? []) { const x = (p.items ?? []).find((y) => y.code === it.code); if (!x) d.push(tr("wp5.forms.54", { label: it.label })); else if (x.label !== it.label) d.push(tr("wp5.forms.55", { label: x.label, label2: it.label })); }
    for (const it of p.items ?? []) if (!(f.items ?? []).some((y) => y.code === it.code)) d.push(tr("wp5.forms.56", { label: it.label }));
    if ((p.evidence ?? "") !== (f.evidence ?? "")) d.push(f.evidence === "required" ? tr("wp5.forms.57") : f.evidence ? tr("wp5.forms.58") : tr("wp5.forms.59"));
    if (!!p.private !== !!f.private) d.push(f.private ? tr("wp5.forms.60") : tr("wp5.forms.61"));
    if ((p.help ?? "") !== (f.help ?? "")) d.push(tr("wp5.forms.62"));
    if (d.length) out.push({ kind: "changed", where: f.label, detail: d.join(tr("wp5.forms.63")) });
  }
  for (const [k, { f }] of A) if (!B.has(k)) out.push({ kind: "removed", where: f.label, detail: tr("wp5.forms.64") });
  return out;
}
