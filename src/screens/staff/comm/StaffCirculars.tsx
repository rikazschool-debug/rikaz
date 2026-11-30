/**
 * التعاميم للكادر الإداري.
 * مصدر الويب: smart-school-management src/routes/_authenticated/app/circulars.tsx + src/components/comm/circulars.tsx (CircularsTab، CircularView، CircularEditor، Stats، Versions، PreviewList).
 * مفاتيح الصلاحيات: circulars.publish (إنشاء مسودة/تعديل/معاينة ونشر/إصدار معدّل/تذكير/أرشفة/إعادة فتح للقائمة، والخادم يعيد التحقق بـ can_manage_circular لكل تعميم)،
 * والعرض والاطلاع والإقرار للمستلمين بلا مفتاح (صلاحية القراءة من RLS).
 */
/**
 * التعاميم للكادر الإداري.
 * مصدر الويب: smart-school-management src/routes/_authenticated/app/circulars.tsx + src/components/comm/circulars.tsx (CircularsTab، CircularView، CircularEditor، Stats، Versions، PreviewList).
 * مفاتيح الصلاحيات: circulars.publish (إنشاء مسودة/تعديل/معاينة ونشر/إصدار معدّل/تذكير/أرشفة/إعادة فتح للقائمة، والخادم يعيد التحقق بـ can_manage_circular لكل تعميم)،
 * والعرض والاطلاع والإقرار للمستلمين بلا مفتاح (صلاحية القراءة من RLS).
 */
import { useExport } from "../../../components/staff/useExport";
import React, { useEffect, useMemo, useState } from "react";
import { Linking, ScrollView, View } from "react-native";
import { CheckCircle2, Megaphone, Paperclip } from "../../../lib/icons";
import { SBadge, SCard, SChips, SSearch, SSection, SSubPage } from "../../../components/student/SKit";
import { AppText, TextField } from "../../../components/ui";
import { DateField } from "../../../components/DateField";
import { SelectField } from "../../../components/SelectField";
import { StaffActions, StaffBtn, StaffList, StaffRow, useStaffAsk, type StaffTone } from "../../../components/staff/StaffKit";
import { pickDocuments, PendingList } from "../../shared/ChatMedia";
import { DataState } from "../../../components/StudentKit";
import { useAuth } from "../../../hooks/useAuth";
import { useLoad } from "../../../hooks/useLoad";
import { useStaffCan } from "../../../hooks/useStaffCan";
import { T } from "../../../theme/teacher";
import {
  ROLE_AR, PRIORITY_LABEL, ackCircular, archiveCircular, attachCircularFile, canManageCircular, circularAudienceOptions, circularDraftPreview, circularStats, circularVersions, fetchCircularFiles, fetchCircularPublisher,
  fetchCirculars, fetchGroupOptions, fetchSchoolsOf, hubDeptPeople, myId, openCircular, previewCircularAudience, publishCircularChecked, reopenCircular, remindCircularAck, reviseCircular, saveCircular, signedFileUrl, staffDirectory, type Row,
} from "../../../api/staff-comm";
import { canPublishCircular } from "./caps";
import { Block, CheckChips, DeptPicker, type DeptRow, Hint, MultiPick, SafeText, ToggleRow, dOnly, dt, ltr, useRun } from "./common";
import { t as tt } from "../../../i18n";
import { lazy } from "../../../i18n/wp7.lazy";

import { useTheme, type Theme } from "../../../theme/ThemeProvider";
import { dk } from "../../../theme/dk";
const STATUS: Record<string, string> = lazy(() => ({ draft: tt("circ.1"), published: tt("circ.2"), archived: tt("circ.3") }));
const STATUS_TONE: Record<string, StaffTone> = { draft: "amber", published: "mint", archived: "muted" };
const SCOPE: Record<string, string> = lazy(() => ({ school: tt("circ.4"), branches: tt("circ.5"), org: tt("circ.6") }));
const asArr = (v: unknown): string[] => (Array.isArray(v) ? (v as string[]) : []);

function scopeText(c: Row, schools: Row[] | null) {
  const names = asArr(c["target_schools"]).map((id) => schools?.find((s) => s["id"] === id)?.["name"]).filter(Boolean);
  return c["scope"] === "school" ? tt("circ.7", { v0: names[0] ? `: ${names[0]}` : "" }) : tt("circ.8", { v0: SCOPE[c["scope"]] ?? c["scope"] ?? "—", length: names.length });
}
export function audienceCategories(a: Row): string[] {
  const c: string[] = [];
  if (a["titles"]?.length || a["roles"]?.length) c.push(tt("circ.9"));
  if (a["family"]?.includes("student")) c.push(tt("circ.10"));
  if (a["family"]?.includes("guardian")) c.push(tt("circ.11"));
  if (a["departments"]?.length) c.push(tt("circ.12"));
  if (a["groups"]?.length) c.push(tt("circ.13"));
  if (a["users"]?.length) c.push(tt("circ.14"));
  return c;
}
const rolesText = (r: Row) => String(r["role"] ?? "").split(",").filter(Boolean).map((x) => ROLE_AR[x] ?? x).join(tt("circ.15"));

export const StaffCirculars: React.FC<{ onBack: () => void }> = ({ onBack }) => {
  const { active, perms } = useAuth();
  const cap = useStaffCan();
  const school = active?.schoolId ?? "";
  const manager = canPublishCircular(cap.role, perms);
  const [focus, setFocus] = useState<string | null>(null);
  const [editing, setEditing] = useState<Row | null>(null);
  const [f, setF] = useState({ q: "", status: "", scope: "", branch: "", from: "", to: "" });
  const { exportTable, node: exportNode } = useExport();
  const list = useLoad(() => fetchCirculars(school), [school]);
  const me = useLoad(() => myId(), []);
  const schools = useLoad(() => (active?.orgId ? fetchSchoolsOf(active.orgId) : Promise.resolve([])), [active?.orgId]);
  const rows = useMemo(() => (list.data ?? []).filter((c) => (!f.q || `${c["title"]} ${c["publisher_label"]}`.includes(f.q)) && (!f.status || c["status"] === f.status) && (!f.scope || c["scope"] === f.scope)
    && (!f.branch || asArr(c["target_schools"]).includes(f.branch)) && (!f.from || (c["published_at"] ?? c["created_at"]) >= f.from) && (!f.to || String(c["published_at"] ?? c["created_at"]).slice(0, 10) <= f.to)), [list.data, f]);

  if (editing) return <CircularEditor initial={editing} onBack={() => setEditing(null)} onDone={() => { setEditing(null); list.reload(); }} />;
  const current = focus ? (list.data ?? []).find((c) => c["id"] === focus) : undefined;
  if (current) return <CircularView c={current} me={me.data} schoolManager={manager} onBack={() => setFocus(null)} onChanged={list.reload} onEdit={() => setEditing(current)} />;

  return (
    <SSubPage title={tt("circ.16")} subtitle={tt("circ.17")} onBack={onBack} refreshing={list.loading} onRefresh={list.reload}>
      {manager ? <StaffActions><StaffBtn title={tt("circ.18")} onPress={() => setEditing({})} /></StaffActions> : null}
      <SSearch value={f.q} onChange={(q) => setF({ ...f, q })} placeholder={tt("circ.19")} label={tt("circ.20")} />
      <SChips label={tt("circ.21")} value={f.status} onChange={(status) => setF({ ...f, status })} items={[{ key: "", label: tt("circ.22") }, ...Object.entries(STATUS).map(([key, label]) => ({ key, label }))]} />
      <SChips label={tt("circ.23")} value={f.scope} onChange={(scope) => setF({ ...f, scope })} items={[{ key: "", label: tt("circ.24") }, ...Object.entries(SCOPE).map(([key, label]) => ({ key, label }))]} />
      {(schools.data ?? []).length > 1 ? <SelectField label={tt("circ.25")} value={f.branch} onChange={(branch) => setF({ ...f, branch })} options={[{ value: "", label: tt("circ.26") }, ...(schools.data ?? []).map((s) => ({ value: String(s["id"]), label: String(s["name"]) }))]} /> : null}
      <View style={{ flexDirection: "row", gap: 10 }}>
        <View style={{ flex: 1 }}><DateField label={tt("circ.27")} value={f.from} onChange={(from) => setF({ ...f, from })} placeholder={tt("circ.28")} /></View>
        <View style={{ flex: 1 }}><DateField label={tt("circ.29")} value={f.to} onChange={(to) => setF({ ...f, to })} placeholder={tt("circ.28")} /></View>
      </View>
      {(f.q || f.status || f.scope || f.branch || f.from || f.to) ? <StaffActions><StaffBtn title={tt("circ.30")} variant="ghost" onPress={() => setF({ q: "", status: "", scope: "", branch: "", from: "", to: "" })} /></StaffActions> : null}
      {rows.length > 0 ? <Hint>{tt("circ.31", { v0: ltr(rows.length) })}</Hint> : null}
      {rows.length > 0 ? <StaffActions><StaffBtn title={tt("circ.32")} variant="secondary" onPress={() => void exportTable(tt("circ.16"), [tt("circ.33"), tt("circ.34"), tt("circ.21"), tt("circ.35"), tt("circ.36"), tt("circ.37"), tt("circ.38")], rows.map((c) => { const r = (c["circular_recipients"] ?? []) as Row[]; return [String(c["title"] ?? ""), String(c["publisher_label"] ?? ""), STATUS[c["status"]] ?? c["status"], SCOPE[c["scope"]] ?? c["scope"], String(c["published_at"] ?? "").slice(0, 10), r.length, r.filter((x) => x["opened_at"]).length]; }))} /></StaffActions> : null}
      {exportNode}
      <StaffList loading={list.loading} error={list.error} rows={rows} emptyTitle={(list.data ?? []).length ? tt("circ.39") : tt("circ.40")} onRetry={list.reload} render={(c) => {
        const mine = ((c["circular_recipients"] ?? []) as Row[]).find((r) => r["user_id"] === me.data);
        const needAck = mine?.["ack_required_version"] && !((c["circular_acks"] ?? []) as Row[]).some((a) => a["user_id"] === me.data && a["version"] >= mine["ack_required_version"]);
        const chips: { label: string; tone?: StaffTone }[] = [{ label: STATUS[c["status"]] ?? c["status"], tone: STATUS_TONE[c["status"]] }];
        if (c["priority"] !== "normal") chips.push({ label: PRIORITY_LABEL[c["priority"]] ?? c["priority"], tone: "danger" });
        if (needAck) chips.push({ label: tt("circ.41"), tone: "mint" });
        if (mine && !mine["opened_at"]) chips.push({ label: tt("circ.42"), tone: "blue" });
        return (
          <StaffRow key={c["id"]} icon={Megaphone} tone={c["priority"] === "urgent" ? "danger" : c["priority"] === "important" ? "amber" : "mint"} title={c["title"]} chips={chips} onPress={() => setFocus(c["id"])}
            lines={[`${c["publisher_label"] ?? ""} • ${scopeText(c, schools.data)}`, `${c["requires_ack"] ? tt("circ.44", { v0: c["ack_due"] ? tt("circ.43", { v0: ltr(c["ack_due"]) }) : "" }) : ""}${c["version"] > 1 ? tt("circ.45", { v0: c["requires_ack"] ? " • " : "", v1: ltr(c["version"]) }) : ""}${c["published_at"] ? `${c["requires_ack"] || c["version"] > 1 ? " • " : ""}${dOnly(c["published_at"])}` : ""}`]} />
        );
      }} />
    </SSubPage>
  );
};

/* ---------------------------------------------------------------- عرض تعميم */
const CircularView: React.FC<{ c: Row; me: string | null | undefined; schoolManager: boolean; onBack: () => void; onChanged: () => void; onEdit: () => void }> = ({ c, me, schoolManager, onBack, onChanged, onEdit }) => { const th = useTheme(); const T = th.s; 
  const id = c["id"] as string;
  const perm = useLoad(() => canManageCircular(id), [id]);
  const manager = !!perm.data;
  const actual = useLoad(() => (manager && c["status"] !== "draft" ? fetchCircularPublisher(id, c["version"]) : Promise.resolve(null)), [id, c["version"], manager]);
  const files = useLoad(() => fetchCircularFiles(id), [id]);
  const ask = useStaffAsk();
  const { busy, run, node } = useRun();
  const mine = (c["circular_recipients"] as Row[]).find((r) => r["user_id"] === me);
  const acked = mine?.["ack_required_version"] ? (c["circular_acks"] as Row[]).find((a) => a["user_id"] === me && a["version"] >= mine["ack_required_version"]) : null;
  const [pub, setPub] = useState<{ fp: string; rows: Row[] } | null>(null);
  const [rev, setRev] = useState<{ title: string; body: string; ack: boolean } | null>(null);
  useEffect(() => { if (mine && !mine["opened_at"] && c["status"] !== "draft") void openCircular(id).then(onChanged, () => undefined); }, [id]); // eslint-disable-line react-hooks/exhaustive-deps
  const openFile = async (f: Row) => { const u = await signedFileUrl(f["storage_path"], f["name"]); if (u) void Linking.openURL(u); };

  return (
    <SSubPage title={c["title"]} subtitle={`${c["publisher_label"] ?? ""}${actual.data ? tt("circ.46", { data: actual.data }) : ""}`} onBack={onBack}>
      {node}
      <SCard>
        <View style={{ gap: 10 }}>
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
            <SBadge label={STATUS[c["status"]] ?? c["status"]} tone={STATUS_TONE[c["status"]] ?? "muted"} />
            <SBadge label={PRIORITY_LABEL[c["priority"]] ?? c["priority"]} tone={c["priority"] === "urgent" ? "danger" : c["priority"] === "important" ? "amber" : "muted"} />
            <SBadge label={tt("circ.47", { v0: c["version"] || "—" })} tone="blue" />
            {c["ack_due"] ? <SBadge label={tt("circ.48", { v0: c["ack_due"] })} tone="amber" /> : null}
          </View>
          {mine && c["version"] > (mine["first_version"] ?? 1) ? <AppText color={T.text2} style={{ fontSize: 12, lineHeight: 18 }}>{tt("circ.50", { v0: ltr(c["version"]), v1: acked ? "" : mine["ack_required_version"] === c["version"] ? tt("circ.49") : "" })}</AppText> : null}
          <SafeText text={String(c["body"] ?? "")} />
          {(files.data ?? []).length > 0 ? (
            <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
              {(files.data ?? []).map((x) => <StaffBtn key={x["id"]} title={`${x["name"]}`} variant="secondary" onPress={() => void openFile(x)} />)}
            </View>
          ) : null}
        </View>
      </SCard>
      {mine?.["ack_required_version"] && c["status"] === "published" ? (acked ? (
        <SCard><View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}><CheckCircle2 size={18} color={(th.isDark ? th.x.link : "#0F5145")} /><AppText weight="bold" color={(th.isDark ? th.x.link : "#0F5145")} style={{ fontSize: 13.5 }}>{tt("circ.51", { v0: ltr(acked["version"]) })}</AppText></View></SCard>
      ) : (
        <SCard>
          <View style={{ gap: 10 }}>
            <AppText color={T.ink} style={{ fontSize: 13, lineHeight: 20 }}>{tt("circ.52", { v0: ltr(c["version"]) })}</AppText>
            <StaffActions><StaffBtn title={tt("circ.53")} disabled={busy} onPress={() => void run(() => ackCircular(id), tt("circ.54"), onChanged)} /></StaffActions>
          </View>
        </SCard>
      )) : null}

      {manager ? (
        <>
          <SSection title={tt("circ.55")} />
          <StaffActions>
            {c["status"] === "draft" ? <StaffBtn title={tt("circ.56")} variant="secondary" onPress={onEdit} /> : null}
            {c["status"] === "draft" ? <StaffBtn title={busy ? tt("circ.57") : tt("circ.58")} disabled={busy} onPress={() => void run(async () => { setPub(await circularDraftPreview(id)); }, tt("circ.59"))} /> : null}
            {c["status"] === "published" ? <StaffBtn title={tt("circ.60")} variant="secondary" onPress={() => setRev({ title: c["title"], body: c["body"], ack: !!c["requires_ack"] })} /> : null}
            {c["status"] === "published" && c["requires_ack"] ? <StaffBtn title={tt("circ.61")} variant="secondary" disabled={busy} onPress={() => void run(() => remindCircularAck(id), (n) => tt("circ.62", { n }))} /> : null}
            {c["status"] === "archived" ? <StaffBtn title={tt("circ.63")} variant="secondary" disabled={busy} onPress={() => void run(() => reopenCircular(id), tt("circ.64"), onChanged)} /> : null}
            {c["status"] === "published" ? <StaffBtn title={tt("circ.65")} variant="ghost" disabled={busy} onPress={async () => { if (await ask.confirm(tt("circ.66"), tt("circ.67"), tt("circ.65"))) await run(() => archiveCircular(id), tt("circ.68"), onChanged); }} /> : null}
          </StaffActions>
          {pub && c["status"] === "draft" ? (
            <Block title={tt("circ.69")}>
              <PreviewList rows={pub.rows} categories={audienceCategories((c["audience"] ?? {}) as Row)} />
              <StaffActions>
                <StaffBtn title={busy ? tt("circ.70") : tt("circ.71")} disabled={busy || !pub.rows.some((r) => r["included"])} onPress={async () => {
                  const ok = await run(() => publishCircularChecked(id, pub.fp), (n) => tt("circ.72", { n }), () => { setPub(null); onChanged(); });
                  if (!ok) setPub(null);
                }} />
                <StaffBtn title={tt("circ.73")} variant="ghost" onPress={() => setPub(null)} />
              </StaffActions>
            </Block>
          ) : null}
          {rev ? (
            <Block title={tt("circ.60")} hint={tt("circ.74")}>
              <TextField label={tt("circ.33")} value={rev.title} onChangeText={(title) => setRev({ ...rev, title })} />
              <TextField label={tt("circ.75")} value={rev.body} onChangeText={(body) => setRev({ ...rev, body })} multiline />
              <ToggleRow label={tt("circ.76")} on={rev.ack} onChange={(ack) => setRev({ ...rev, ack })} />
              <StaffActions>
                <StaffBtn title={tt("circ.77")} disabled={busy} onPress={() => void run(() => reviseCircular(id, rev.title, rev.body, rev.ack), (n) => tt("circ.78", { n }), () => { setRev(null); onChanged(); })} />
                <StaffBtn title={tt("circ.73")} variant="ghost" onPress={() => setRev(null)} />
              </StaffActions>
            </Block>
          ) : null}
          {c["status"] !== "draft" ? <Versions id={id} /> : null}
        </>
      ) : null}
      {(manager || schoolManager) && c["status"] !== "draft" ? <Stats id={id} title={c["title"]} /> : null}
      {ask.node}
    </SSubPage>
  );
};

const Versions: React.FC<{ id: string }> = ({ id }) => { const th = useTheme(); const T = th.s; 
  const q = useLoad(() => circularVersions(id), [id]);
  const [open, setOpen] = useState(false);
  if (!q.data || q.data.length < 2) return null;
  return (
    <Block title={tt("circ.79", { v0: ltr(q.data.length) })}>
      <StaffActions><StaffBtn title={open ? tt("circ.80") : tt("circ.81")} variant="secondary" onPress={() => setOpen(!open)} /></StaffActions>
      {open ? q.data.map((v) => (
        <SCard key={v["version"]}><View style={{ gap: 4 }}>
          <AppText weight="bold" color={T.ink} style={{ fontSize: 13 }}>{tt("circ.82", { v0: ltr(v["version"]), v1: dt(v["published_at"]), v2: v["publisher_label"] ? ` — ${v["publisher_label"]}` : "" })}</AppText>
          <AppText weight="bold" color={T.ink} style={{ fontSize: 13.5 }}>{v["title"]}</AppText>
          <AppText color={T.text2} style={{ fontSize: 12.5, lineHeight: 19 }}>{v["body"]}</AppText>
        </View></SCard>
      )) : null}
    </Block>
  );
};

const Stats: React.FC<{ id: string; title: string }> = ({ id, title }) => { const th = useTheme(); const T = th.s; 
  const q = useLoad(() => circularStats(id), [id]);
  const [f, setF] = useState({ branch: "", role: "", version: "" });
  const [gone, setGone] = useState(false);
  const { exportTable, node: exportNode } = useExport();
  if (q.loading && !q.data) return <DataState loading />;
  if (q.error) return <DataState error onRetry={q.reload} />;
  const all = q.data ?? [];
  const branches = [...new Map(all.map((r) => [r["school_id"], r["school_name"]])).entries()];
  const rolesSet = [...new Set(all.flatMap((r) => String(r["role"] ?? "").split(",").filter(Boolean)))];
  const filtered = all.filter((r) => (!f.branch || r["school_id"] === f.branch) && (!f.role || String(r["role"] ?? "").split(",").includes(f.role)) && (!f.version || String(r["acked_version"] ?? "") === f.version));
  const rows = filtered.filter((r) => r["eligible"]);
  const goneRows = filtered.filter((r) => !r["eligible"]);
  const opened = rows.filter((r) => r["opened_at"]).length;
  const need = rows.filter((r) => r["ack_required_version"]);
  const ackedN = need.filter((r) => r["acked_version"] != null && r["acked_version"] >= r["ack_required_version"]).length;
  const ackText = (r: Row) => !r["ack_required_version"] ? tt("circ.83") : r["acked_at"] ? tt("circ.85", { v0: dt(r["acked_at"]), v1: ltr(r["acked_version"]), v2: r["acked_version"] < r["ack_required_version"] ? tt("circ.84") : "" }) : tt("circ.86");
  const exportCsv = () => {
    void exportTable(tt("circ.87", { title }), [tt("circ.88"), tt("circ.25"), tt("circ.89"), tt("circ.90"), tt("circ.91"), tt("circ.92"), tt("circ.93")],
      filtered.map((r) => [String(r["full_name"] ?? ""), String(r["school_name"] ?? ""), String(r["role"] ?? ""), r["eligible"] ? tt("circ.94") : tt("circ.95"), r["added_reason"] === "manual" ? tt("circ.96") : tt("circ.97"), String(r["opened_at"] ?? ""), ackText(r)]));
  };
  return (
    <Block title={tt("circ.100", { v0: ltr(rows.length), v1: ltr(opened), v2: need.length ? tt("circ.98", { v0: ltr(ackedN), v1: ltr(need.length - ackedN) }) : "", v3: goneRows.length ? tt("circ.99", { v0: ltr(goneRows.length) }) : "" })}>
      {branches.length > 1 ? <SelectField label={tt("circ.101")} value={f.branch} onChange={(branch) => setF({ ...f, branch })} options={[{ value: "", label: tt("circ.26") }, ...branches.map(([k, n]) => ({ value: String(k), label: String(n) }))]} /> : null}
      <SelectField label={tt("circ.102")} value={f.role} onChange={(role) => setF({ ...f, role })} options={[{ value: "", label: tt("circ.103") }, ...rolesSet.map((r) => ({ value: r, label: ROLE_AR[r] ?? r }))]} />
      <SelectField label={tt("circ.104")} value={f.version} onChange={(version) => setF({ ...f, version })} options={[{ value: "", label: tt("circ.105") }, ...[...new Set(all.map((r) => r["acked_version"]).filter((x) => x != null))].map((v) => ({ value: String(v), label: tt("circ.106", { v }) }))]} />
      <StaffActions><StaffBtn title={tt("circ.32")} variant="secondary" onPress={exportCsv} /></StaffActions>
      {rows.map((r) => (
        <SCard key={r["user_id"]}><View style={{ gap: 2 }}>
          <AppText weight="bold" color={T.ink} style={{ fontSize: 13.5 }}>{`${r["full_name"]}${r["added_reason"] === "manual" ? tt("circ.107") : ""}`}</AppText>
          <AppText color={T.text2} style={{ fontSize: 12, lineHeight: 18 }}>{`${r["school_name"]} • ${rolesText(r)}`}</AppText>
          <AppText color={T.text2} style={{ fontSize: 12, lineHeight: 18 }}>{tt("circ.108", { v0: r["opened_at"] ? dt(r["opened_at"]) : "—", v1: ackText(r) })}</AppText>
        </View></SCard>
      ))}
      {goneRows.length > 0 ? (
        <>
          <StaffActions><StaffBtn title={tt("circ.109", { length: goneRows.length })} variant="ghost" onPress={() => setGone(!gone)} /></StaffActions>
          {gone ? goneRows.map((r) => <Hint key={r["user_id"]}>{`${r["full_name"]} — ${r["school_name"]} — ${ackText(r)}`}</Hint>) : null}
        </>
      ) : null}
      {exportNode}
    </Block>
  );
};

const PreviewList: React.FC<{ rows: Row[]; categories?: string[] }> = ({ rows, categories = [] }) => { const th = useTheme(); const T = th.s; 
  const inc = rows.filter((r) => r["included"]);
  const exc = rows.filter((r) => !r["included"]);
  const counts = new Map<string, number>();
  for (const r of inc) counts.set(r["school_name"], (counts.get(r["school_name"]) ?? 0) + 1);
  const byBranch = [...counts];
  const [showExc, setShowExc] = useState(false);
  return (
    <View style={{ gap: 8 }}>
      {categories.length > 1 ? (
        <View style={{ borderWidth: 1, borderColor: dk(th, "#E9C98A", "line"), backgroundColor: dk(th, "#FFF6E3", "bg"), borderRadius: 12, padding: 10 }}>
          <AppText color={dk(th, "#9A5B0A", "fg")} style={{ fontSize: 12, lineHeight: 18 }}>{tt("circ.110", { v0: categories.join(tt("circ.15")) })}</AppText>
        </View>
      ) : null}
      <AppText weight="bold" color={T.ink} style={{ fontSize: 13.5 }}>{tt("circ.111", { v0: ltr(inc.length), v1: byBranch.length > 1 ? ` — ${byBranch.map(([n, c]) => `${n}: ${ltr(c)}`).join(tt("circ.15"))}` : "" })}</AppText>
      {inc.length > 0 ? (
        <View style={{ borderWidth: 1, borderColor: dk(th, "#DCE8E3", "line"), borderRadius: 12, maxHeight: 260, overflow: "hidden" }}>
          <ScrollView nestedScrollEnabled style={{ padding: 10 }} contentContainerStyle={{ gap: 6, paddingBottom: 18 }}>
            {inc.map((r) => <Hint key={r["user_id"]}>{`${r["full_name"]} — ${r["school_name"]} — ${rolesText(r)}${r["reason"] ? ` (${r["reason"]})` : ""}`}</Hint>)}
          </ScrollView>
        </View>
      ) : <Hint>{tt("circ.112")}</Hint>}
      {exc.length > 0 ? (
        <>
          <StaffActions><StaffBtn title={tt("circ.113", { v0: ltr(exc.length) })} variant="ghost" onPress={() => setShowExc(!showExc)} /></StaffActions>
          {showExc ? exc.map((r) => <Hint key={r["user_id"]}>{`${r["full_name"]} — ${r["school_name"]}: ${r["reason"]}`}</Hint>) : null}
        </>
      ) : null}
    </View>
  );
};

/* ---------------------------------------------------------------- محرر المسودة */
const CircularEditor: React.FC<{ initial: Row; onBack: () => void; onDone: () => void }> = ({ initial, onBack, onDone }) => { const th = useTheme(); const T = th.s; 
  const { active } = useAuth();
  const ctxSchool = active?.schoolId ?? "";
  const isOwner = active?.role === "org_owner";
  const a = (initial["audience"] ?? {}) as Row;
  const [v, setV] = useState({ title: String(initial["title"] ?? ""), body: String(initial["body"] ?? ""), priority: String(initial["priority"] ?? "normal"), requires_ack: !!initial["requires_ack"], ack_due: String(initial["ack_due"] ?? "") });
  const [roles, setRoles] = useState<string[]>(asArr(a["roles"]));
  const [depts, setDepts] = useState<string[]>(asArr(a["departments"]));
  const [groups, setGroups] = useState<string[]>(asArr(a["groups"]));
  const [users, setUsers] = useState<string[]>(asArr(a["users"]));
  const [titles, setTitles] = useState<string[]>(asArr(a["titles"]));
  const [family, setFamily] = useState<string[]>(asArr(a["family"]));
  const [stages, setStages] = useState<string[]>(asArr(a["stages"]));
  const [grades, setGrades] = useState<string[]>(asArr(a["grades"]));
  const [sections, setSections] = useState<string[]>(asArr(a["sections"]));
  const [id, setId] = useState<string | null>(initial["id"] ?? null);
  const [preview, setPreview] = useState<Row[] | null>(null);
  const [scope, setScope] = useState<string>(initial["scope"] ?? "school");
  const home = String(initial["school_id"] ?? ctxSchool);
  const [targets, setTargets] = useState<string[]>(initial["scope"] === "branches" ? asArr(initial["target_schools"]) : []);
  const [pending, setPending] = useState<Awaited<ReturnType<typeof pickDocuments>>>([]);
  const schools = useLoad(() => (active?.orgId ? fetchSchoolsOf(active.orgId) : Promise.resolve([])), [active?.orgId]);
  const deptSchools = scope === "school" ? [home] : scope === "branches" ? targets : (schools.data ?? []).map((x) => x["id"] as string);
  const key = deptSchools.join(",");
  const groupOpts = useLoad(() => (deptSchools.length ? fetchGroupOptions(deptSchools) : Promise.resolve([])), [key]);
  const opts = useLoad(() => (deptSchools.length ? circularAudienceOptions(deptSchools) : Promise.resolve(null)), [key]);
  const depData = useLoad(() => (active?.orgId && deptSchools.length ? hubDeptPeople(active.orgId, deptSchools) : Promise.resolve([])), [key, active?.orgId]);
  const dir = useLoad(() => staffDirectory(scope === "school" ? home : null, active?.orgId ?? null), [scope, home, active?.orgId]);
  const files = useLoad(() => (id ? fetchCircularFiles(id) : Promise.resolve([])), [id]);
  const { busy, run, node } = useRun();
  const schoolName = (sid: string) => (schools.data ?? []).find((x) => x["id"] === sid)?.["name"] ?? (sid === ctxSchool ? active?.schoolName : null) ?? tt("circ.114");
  const titleCount = new Map<string, number>();
  for (const g of groupOpts.data ?? []) titleCount.set(g["title"], (titleCount.get(g["title"]) ?? 0) + 1);
  const staleGroups = groups.filter((g) => groupOpts.data && !groupOpts.data.some((x) => x["id"] === g));
  const audience = { roles, titles, family, stages: family.length ? stages : [], grades: family.length ? grades : [], sections: family.length ? sections : [], departments: depts, groups, users };
  const categories = audienceCategories(audience);
  const draft = () => ({ id, school: home, title: v.title, body: v.body, priority: v.priority, requires_ack: v.requires_ack, ack_due: v.ack_due || null, audience, scope, schools: scope === "branches" ? targets : null });
  const reset = () => setPreview(null);
  const stageItems = (opts.data?.stages ?? []).map((x) => ({ id: String(x["id"]), label: `${deptSchools.length > 1 ? `${schoolName(x["school_id"])} · ` : ""}${x["name"]}` }));
  const gradeItems = (opts.data?.grades ?? []).map((g) => ({ id: String(g["id"]), label: String(g["name"]) }));
  const sectionItems = (opts.data?.sections ?? []).map((s) => ({ id: String(s["id"]), label: tt("circ.115", { v0: s["name"] }) }));
  const save = async () => {
    const r = await run(async () => { const nid = await saveCircular(draft()); setId(nid); for (const p of pending) await attachCircularFile(nid, p); setPending([]); files.reload(); }, tt("circ.116"));
    return r;
  };

  return (
    <SSubPage title={id ? tt("circ.117") : tt("circ.18")} onBack={onBack}>
      {node}
      <Block>
        <TextField label={tt("circ.33")} value={v.title} onChangeText={(title) => setV({ ...v, title })} />
        <TextField label={tt("circ.75")} value={v.body} onChangeText={(body) => setV({ ...v, body })} multiline />
        <TextField label={tt("circ.118")} value={scope === "school" ? tt("circ.119", { v0: schoolName(home) }) : tt("circ.120", { v0: active?.orgName ?? "" })} editable={false} hint={tt("circ.121")} />
        <SelectField label={tt("circ.122")} value={v.priority} onChange={(priority) => setV({ ...v, priority })} options={Object.entries(PRIORITY_LABEL).map(([value, label]) => ({ value, label }))} />
        <ToggleRow label={tt("circ.123")} on={v.requires_ack} onChange={(requires_ack) => setV({ ...v, requires_ack })} />
        {v.requires_ack ? <DateField label={tt("circ.124")} value={v.ack_due} onChange={(ack_due) => setV({ ...v, ack_due })} placeholder={tt("circ.28")} min={new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Riyadh" }).format(new Date())} /> : null}
      </Block>
      <Block title={tt("circ.125")}>
        {isOwner ? (
          <>
            {Object.entries(SCOPE).map(([k]) => <ToggleRow key={k} radio label={k === "school" ? tt("circ.126") : k === "org" ? tt("circ.127") : tt("circ.128")} on={scope === k} onChange={() => { setScope(k); reset(); }} />)}
            {scope === "branches" ? <MultiPick label={tt("circ.129")} items={(schools.data ?? []).map((s) => ({ id: String(s["id"]), label: String(s["name"]) }))} value={targets} onChange={(t) => { setTargets(t); reset(); }} /> : null}
          </>
        ) : <Hint>{tt("circ.130")}</Hint>}
      </Block>
      <Block title={tt("circ.131")} hint={tt("circ.133", { v0: scope !== "school" ? tt("circ.132") : "" })}>
        {opts.loading && !opts.data ? <Hint>{tt("circ.134")}</Hint> : !(opts.data?.titles ?? []).length ? <Hint>{tt("circ.135")}</Hint> : (
          <MultiPick label={tt("circ.137", { v0: scope === "school" ? tt("circ.25") : tt("circ.136") })} items={(opts.data?.titles ?? []).map((t) => ({ id: String(t["title"]), label: String(t["title"]), sub: `(${t["count"]})` }))} value={titles} onChange={(x) => { setTitles(x); reset(); }} />
        )}
        {roles.length > 0 ? (
          <View style={{ gap: 4 }}>
            <Hint>{tt("circ.138", { v0: roles.map((r) => ROLE_AR[r] ?? r).join(tt("circ.15")) })}</Hint>
            <StaffActions><StaffBtn title={tt("circ.139")} variant="secondary" onPress={() => setRoles([])} /></StaffActions>
          </View>
        ) : null}
        <AppText weight="bold" color={T.ink} style={{ fontSize: 13.5 }}>{tt("circ.140")}</AppText>
        <CheckChips items={[{ key: "student", label: tt("circ.10") }, { key: "guardian", label: tt("circ.11") }]} value={family} onChange={(x) => { setFamily(x); reset(); }} />
        {family.length > 0 ? (
          <>
            <Hint>{tt("circ.142", { v0: family.includes("guardian") ? tt("circ.141") : "" })}</Hint>
            {stageItems.length ? <MultiPick label={tt("circ.143")} items={stageItems} value={stages} onChange={(x) => { setStages(x); reset(); }} /> : null}
            {gradeItems.length ? <MultiPick label={tt("circ.144")} items={gradeItems} value={grades} onChange={(x) => { setGrades(x); reset(); }} /> : null}
            {sectionItems.length ? <MultiPick label={tt("circ.145")} items={sectionItems} value={sections} onChange={(x) => { setSections(x); reset(); }} /> : null}
          </>
        ) : null}
        {deptSchools.length ? <DeptPicker rows={depData.loading && !depData.data ? null : ((depData.data ?? []) as unknown as DeptRow[])} loading={depData.loading && !depData.data} roleLabel={(r) => ROLE_AR[r] ?? r} value={depts} onChange={(x) => { setDepts(x); reset(); }} /> : null}
        {(groupOpts.data ?? []).length > 0 ? (
          <>
            <MultiPick label={tt("circ.146")} items={(groupOpts.data ?? []).map((g) => ({ id: String(g["id"]), label: `${g["title"]}${g["group_type"] === "course" ? tt("circ.147") : ""}`, sub: (titleCount.get(g["title"]) ?? 0) > 1 || deptSchools.length > 1 ? String(schoolName(g["school_id"])) : undefined }))} value={groups} onChange={(x) => { setGroups(x); reset(); }} />
            {staleGroups.length > 0 ? <Hint>{tt("circ.148", { v0: ltr(staleGroups.length) })}</Hint> : null}
          </>
        ) : null}
        <MultiPick label={tt("circ.149", { length: users.length })} items={(dir.data ?? []).map((r) => ({ id: String(r["user_id"]), label: String(r["full_name"]), sub: `${ROLE_AR[r["role"]] ?? r["role"]}${r["department"] ? ` • ${r["department"]}` : ""}${scope !== "school" && r["school_name"] ? ` • ${r["school_name"]}` : ""}` }))} value={users} onChange={(x) => { setUsers(x); reset(); }} loading={dir.loading && !dir.data} emptyText={tt("circ.150")} />
        <StaffActions>
          <StaffBtn title={tt("circ.151")} variant="secondary" disabled={busy} onPress={() => void run(async () => { setPreview(await previewCircularAudience(home, audience, scope, scope === "branches" ? targets : null)); }, tt("circ.59"))} />
        </StaffActions>
        {preview ? <PreviewList rows={preview} categories={categories} /> : null}
      </Block>
      <Block title={tt("circ.152")} hint={id ? undefined : tt("circ.153")}>
        {(files.data ?? []).length > 0 ? <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>{(files.data ?? []).map((x) => <SBadge key={x["id"]} label={x["name"]} tone="muted" icon={Paperclip} />)}</View> : null}
        <PendingList items={pending} onRemove={(k) => setPending(pending.filter((p) => p.key !== k))} />
        <StaffActions><StaffBtn title={tt("circ.154")} variant="secondary" disabled={busy} onPress={async () => { const fs = await pickDocuments(); if (fs.length) setPending([...pending, ...fs]); }} /></StaffActions>
      </Block>
      <StaffActions>
        <StaffBtn title={busy ? tt("circ.155") : tt("circ.156")} disabled={busy || v.title.trim().length < 1} onPress={() => void save()} />
        <StaffBtn title={tt("circ.157")} variant="ghost" onPress={() => (id ? onDone() : onBack())} />
      </StaffActions>
    </SSubPage>
  );
};
