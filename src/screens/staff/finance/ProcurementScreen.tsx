import React, { useState } from "react";
import { AppText, Notice } from "../../../components/ui";
import { SPillTabs, SSubPage, SChips } from "../../../components/student/SKit";
import { StaffBtn as Button, StaffActions } from "../../../components/staff/StaffKit";

import { useAuth } from "../../../hooks/useAuth";
import { useLoad } from "../../../hooks/useLoad";
import { fetchPcMe, type Row } from "../../../api/staff-finance";
import { SCOPE_LABEL, pcCaps, sar } from "./shared";
import { Callout } from "./ui";
import { CustodyList, ExpenseList, NeedList, RequestList, TasksBlock, type Open } from "./ProcurementLists";
import { CustodyDetail, ExpenseDetail, NeedDetail, RequestDetail } from "./ProcurementDetails";
import { ExpenseBatch } from "./ProcurementBatch";
import { CustodyForm, ExpenseForm, NeedForm, RequestForm } from "./ProcurementForms";
import { BranchOverview, ReportsBlock, SettingsBlock, SummaryBlock } from "./ProcurementTabs";

import { translate as tx } from "../../../i18n/core";
import { useTheme } from "../../../theme/ThemeProvider";
type Tab = "summary" | "needs" | "custodies" | "expenses" | "invoices" | "requests" | "reports" | "archive" | "settings";
const TABS: Record<Tab, string> = { get summary() { return tx("fin.472"); }, get needs() { return tx("fin.473"); }, get custodies() { return tx("fin.474"); }, get expenses() { return tx("fin.475"); }, get invoices() { return tx("fin.476"); }, get requests() { return tx("fin.477"); }, get reports() { return tx("fin.478"); }, get archive() { return tx("fin.479"); }, get settings() { return tx("fin.480"); } };
type Kind = "custody" | "expense" | "request" | "need";
type View = { t: "detail"; kind: Kind; id: string } | { t: "form"; kind: Kind; rec?: Row; reqInit?: Row; custody?: string; need?: string; corrects?: Row } | null;/**
 * العهد والمشتريات (ws/13). مصدر الويب: routes/_authenticated/app/procurement.tsx.
 * الصلاحيات كلها من pc_me ومن أعلام can لكل سجل؛ لا نخمّن شيئًا محليًا.
 */

/**
 * العهد والمشتريات (ws/13). مصدر الويب: routes/_authenticated/app/procurement.tsx.
 * الصلاحيات كلها من pc_me ومن أعلام can لكل سجل؛ لا نخمّن شيئًا محليًا.
 */
export const ProcurementScreen: React.FC<{ onBack: () => void; initialTab?: string; initialBatch?: boolean; initialDetail?: { kind: "custody" | "expense" | "request" | "need"; id: string } }> = ({ onBack, initialTab, initialBatch, initialDetail }) => { const thm = useTheme();
  const { active } = useAuth();
  const org = active?.orgId ?? "";
  const meQ = useLoad(() => fetchPcMe(org), [org]);
  const [tabSel, setTab] = useState<Tab>((initialTab as Tab) || "summary");
  const [view, setView] = useState<View>(initialDetail ? { t: "detail", ...initialDetail } : null);
  const [batch, setBatch] = useState(initialBatch ?? false);
  const [tick, setTick] = useState(0);
  const bump = () => setTick((x) => x + 1);
  const me = meQ.data;
  const shell = (body: React.ReactNode, sub?: string) => (
    <SSubPage title={tx("fin.481")} subtitle={sub ?? tx("fin.482")} onBack={view ? () => setView(null) : batch ? () => setBatch(false) : onBack} refreshing={meQ.loading} onRefresh={() => { meQ.reload(); bump(); }}>{body}</SSubPage>
  );
  if (!org) return shell(<Notice tone="warning">{tx("fin.467")}</Notice>);
  if (meQ.loading && !me) return shell(<AppText color={thm.x.subtitle}>{tx("fin.64")}</AppText>);
  if (meQ.error || !me) return shell(<><Notice tone="error">{tx("fin.468")}</Notice><Button title={tx("fin.417")} onPress={meQ.reload} /></>);
  if (!me.enabled) return shell(<Callout>{tx("fin.469")}</Callout>);
  const caps = pcCaps(me, active?.role ?? "");
  if (!caps.view && !caps.needsOnly) return shell(<Callout>{tx("fin.470")}</Callout>);
  const tabs = (Object.keys(TABS) as Tab[]).filter((t) => (caps.needsOnly ? t === "needs" : t === "settings" ? caps.settings : true));
  const tab = tabs.includes(tabSel) ? tabSel : tabs[0]!;
  const canCreate = me.create_schools.length > 0 && !!me.caps.create;
  const open: Open = (kind, id) => setView({ t: "detail", kind, id });
  const add = (kind: Kind) => setView({ t: "form", kind });
  const done = (kind: Kind) => (id: string) => { bump(); setView({ t: "detail", kind, id }); };
  const common = { me, org, newRequest: (kind: string, custody: string) => setView({ t: "form", kind: "request", reqInit: { kind, custody_id: custody } }), back: () => setView(null), open, reload: bump, edit: (kind: Kind, rec: Row) => setView({ t: "form", kind, rec }), newExpense: (o?: { custody?: string; need?: string; corrects?: Row }) => setView({ t: "form", kind: "expense", ...(o ?? {}) }) };
  const capLabels: [string, string][] = [["view", tx("fin.483")], ["create", tx("fin.484")], ["review", tx("fin.485")], ["approve", tx("fin.77")], ["disburse", tx("fin.82")], ["settings", tx("fin.486")]];
  const capsNote = capLabels.filter(([k]) => me.caps[k as keyof typeof me.caps]).map(([k, l]) => `${l}: ${SCOPE_LABEL[me.caps[k as keyof typeof me.caps]!]}`);
  if (batch && !view) return shell(<ExpenseBatch org={org} me={me} onCancel={() => setBatch(false)} onDone={() => { setBatch(false); bump(); }} />);
  if (view?.t === "form") {
    const fp = { org, me, onCancel: () => setView(null), onDone: done(view.kind) };
    return shell(view.kind === "custody" ? <CustodyForm {...fp} initial={view.rec} /> : view.kind === "expense" ? <ExpenseForm {...fp} initial={view.rec} {...(view.custody ? { custodyId: view.custody } : {})} {...(view.need ? { needId: view.need } : {})} {...(view.corrects ? { corrects: view.corrects } : {})} />
      : view.kind === "request" ? <RequestForm {...fp} initial={view.rec ?? view.reqInit} /> : <NeedForm {...fp} initial={view.rec} />);
  }
  if (view?.t === "detail") {
    const p = { ...common, id: view.id, key: `${view.id}-${tick}` };
    return shell(view.kind === "custody" ? <CustodyDetail {...p} /> : view.kind === "expense" ? <ExpenseDetail {...p} /> : view.kind === "request" ? <RequestDetail {...p} /> : <NeedDetail {...p} />);
  }
  return shell(
    <>
      {!caps.needsOnly ? <Callout>{tx("fin.471")}{capsNote.length ? capsNote.join(" · ") : tx("fin.487")}{me.caps.approve && me.limit != null ? tx("fin.488", { limit: sar(me.limit) }) : ""}</Callout> : null}
      {tabs.length > 1 ? <SChips items={tabs.map((t) => ({ key: t, label: TABS[t] }))} value={tab} onChange={setTab} label={tx("fin.489")} /> : null}
      {tab === "summary" ? <>{caps.viewOrg ? <BranchOverview org={org} /> : null}<TasksBlock key={tick} org={org} open={open} /><SummaryBlock org={org} me={me} /></> : null}
      {tab === "needs" ? <NeedList key={tick} org={org} open={open} add={add} /> : null}
      {tab === "custodies" ? <CustodyList key={tick} org={org} me={me} canCreate={canCreate} open={open} add={add} /> : null}
      {tab === "expenses" ? (canCreate && !me.is_owner
        ? <><StaffActions><Button title={tx("fin.311")} onPress={() => add("expense")} /><Button title={tx("fin.490")} variant="secondary" onPress={() => setBatch(true)} /></StaffActions><ExpenseList key={tick} org={org} canCreate={false} open={open} add={add} categories={me.categories} canExport={!!me.caps.export} /></>
        : <ExpenseList key={tick} org={org} canCreate={false} open={open} add={add} categories={me.categories} canExport={!!me.caps.export} />) : null}
      {tab === "invoices" ? <ExpenseList key={tick} org={org} canCreate={false} open={open} add={add} categories={me.categories} canExport={!!me.caps.export} /> : null}
      {tab === "requests" ? <RequestList key={tick} org={org} canCreate={canCreate} open={open} add={add} /> : null}
      {tab === "reports" ? <ReportsBlock org={org} me={me} /> : null}
      {tab === "archive" ? <CustodyList key={tick} org={org} me={me} canCreate={false} open={open} add={add} closed /> : null}
      {tab === "settings" ? <SettingsBlock org={org} me={me} reload={() => { meQ.reload(); bump(); }} /> : null}
    </>,
  );
};
