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
import { Block, CheckChips, Hint, MultiPick, SafeText, ToggleRow, dOnly, dt, ltr, useRun } from "./common";

const STATUS: Record<string, string> = { draft: "مسودة", published: "منشور", archived: "مؤرشف" };
const STATUS_TONE: Record<string, StaffTone> = { draft: "amber", published: "mint", archived: "muted" };
const SCOPE: Record<string, string> = { school: "مدرسة", branches: "فروع محددة", org: "المؤسسة" };
const asArr = (v: unknown): string[] => (Array.isArray(v) ? (v as string[]) : []);

function scopeText(c: Row, schools: Row[] | null) {
  const names = asArr(c["target_schools"]).map((id) => schools?.find((s) => s["id"] === id)?.["name"]).filter(Boolean);
  return c["scope"] === "school" ? `مدرسة${names[0] ? `: ${names[0]}` : ""}` : `${SCOPE[c["scope"]] ?? c["scope"]} (${names.length} فرع)`;
}
export function audienceCategories(a: Row): string[] {
  const c: string[] = [];
  if (a["titles"]?.length || a["roles"]?.length) c.push("الموظفون حسب المسمى");
  if (a["family"]?.includes("student")) c.push("الطلاب");
  if (a["family"]?.includes("guardian")) c.push("أولياء الأمور");
  if (a["departments"]?.length) c.push("الأقسام");
  if (a["groups"]?.length) c.push("المجموعات");
  if (a["users"]?.length) c.push("أفراد محددون");
  return c;
}
const rolesText = (r: Row) => String(r["role"] ?? "").split(",").filter(Boolean).map((x) => ROLE_AR[x] ?? x).join("، ");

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
    <SSubPage title="التعاميم" subtitle="التعاميم الموجهة إليك وما تصدره إدارة المدرسة، مع الاطلاع والإقرار." onBack={onBack} refreshing={list.loading} onRefresh={list.reload}>
      {manager ? <StaffActions><StaffBtn title="تعميم جديد" onPress={() => setEditing({})} /></StaffActions> : null}
      <SSearch value={f.q} onChange={(q) => setF({ ...f, q })} placeholder="بحث بالعنوان أو الجهة" label="بحث في التعاميم" />
      <SChips label="الحالة" value={f.status} onChange={(status) => setF({ ...f, status })} items={[{ key: "", label: "كل الحالات" }, ...Object.entries(STATUS).map(([key, label]) => ({ key, label }))]} />
      <SChips label="نوع الاستهداف" value={f.scope} onChange={(scope) => setF({ ...f, scope })} items={[{ key: "", label: "كل النطاقات" }, ...Object.entries(SCOPE).map(([key, label]) => ({ key, label }))]} />
      {(schools.data ?? []).length > 1 ? <SelectField label="الفرع" value={f.branch} onChange={(branch) => setF({ ...f, branch })} options={[{ value: "", label: "كل الفروع" }, ...(schools.data ?? []).map((s) => ({ value: String(s["id"]), label: String(s["name"]) }))]} /> : null}
      <View style={{ flexDirection: "row", gap: 10 }}>
        <View style={{ flex: 1 }}><DateField label="من تاريخ" value={f.from} onChange={(from) => setF({ ...f, from })} placeholder="اختر التاريخ" /></View>
        <View style={{ flex: 1 }}><DateField label="إلى تاريخ" value={f.to} onChange={(to) => setF({ ...f, to })} placeholder="اختر التاريخ" /></View>
      </View>
      {(f.q || f.status || f.scope || f.branch || f.from || f.to) ? <StaffActions><StaffBtn title="مسح التصفية" variant="ghost" onPress={() => setF({ q: "", status: "", scope: "", branch: "", from: "", to: "" })} /></StaffActions> : null}
      {rows.length > 0 ? <Hint>{`${ltr(rows.length)} تعميم`}</Hint> : null}
      {rows.length > 0 ? <StaffActions><StaffBtn title="تصدير" variant="secondary" onPress={() => void exportTable("التعاميم", ["العنوان", "الجهة", "الحالة", "النطاق", "تاريخ النشر", "المستهدفون", "فتحوا"], rows.map((c) => { const r = (c["circular_recipients"] ?? []) as Row[]; return [String(c["title"] ?? ""), String(c["publisher_label"] ?? ""), STATUS[c["status"]] ?? c["status"], SCOPE[c["scope"]] ?? c["scope"], String(c["published_at"] ?? "").slice(0, 10), r.length, r.filter((x) => x["opened_at"]).length]; }))} /></StaffActions> : null}
      {exportNode}
      <StaffList loading={list.loading} error={list.error} rows={rows} emptyTitle={(list.data ?? []).length ? "لا توجد تعاميم مطابقة للتصفية" : "لا توجد تعاميم"} onRetry={list.reload} render={(c) => {
        const mine = ((c["circular_recipients"] ?? []) as Row[]).find((r) => r["user_id"] === me.data);
        const needAck = mine?.["ack_required_version"] && !((c["circular_acks"] ?? []) as Row[]).some((a) => a["user_id"] === me.data && a["version"] >= mine["ack_required_version"]);
        const chips: { label: string; tone?: StaffTone }[] = [{ label: STATUS[c["status"]] ?? c["status"], tone: STATUS_TONE[c["status"]] }];
        if (c["priority"] !== "normal") chips.push({ label: PRIORITY_LABEL[c["priority"]] ?? c["priority"], tone: "danger" });
        if (needAck) chips.push({ label: "إقرار مطلوب", tone: "mint" });
        if (mine && !mine["opened_at"]) chips.push({ label: "غير مفتوح", tone: "blue" });
        return (
          <StaffRow key={c["id"]} icon={Megaphone} tone={c["priority"] === "urgent" ? "danger" : c["priority"] === "important" ? "amber" : "mint"} title={c["title"]} chips={chips} onPress={() => setFocus(c["id"])}
            lines={[`${c["publisher_label"] ?? ""} • ${scopeText(c, schools.data)}`, `${c["requires_ack"] ? `إقرار${c["ack_due"] ? ` حتى ${ltr(c["ack_due"])}` : ""}` : ""}${c["version"] > 1 ? `${c["requires_ack"] ? " • " : ""}الإصدار ${ltr(c["version"])}` : ""}${c["published_at"] ? `${c["requires_ack"] || c["version"] > 1 ? " • " : ""}${dOnly(c["published_at"])}` : ""}`]} />
        );
      }} />
    </SSubPage>
  );
};

/* ---------------------------------------------------------------- عرض تعميم */
const CircularView: React.FC<{ c: Row; me: string | null | undefined; schoolManager: boolean; onBack: () => void; onChanged: () => void; onEdit: () => void }> = ({ c, me, schoolManager, onBack, onChanged, onEdit }) => {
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
    <SSubPage title={c["title"]} subtitle={`${c["publisher_label"] ?? ""}${actual.data ? ` (نشره: ${actual.data})` : ""}`} onBack={onBack}>
      {node}
      <SCard>
        <View style={{ gap: 10 }}>
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
            <SBadge label={STATUS[c["status"]] ?? c["status"]} tone={STATUS_TONE[c["status"]] ?? "muted"} />
            <SBadge label={PRIORITY_LABEL[c["priority"]] ?? c["priority"]} tone={c["priority"] === "urgent" ? "danger" : c["priority"] === "important" ? "amber" : "muted"} />
            <SBadge label={`الإصدار ${c["version"] || "—"}`} tone="blue" />
            {c["ack_due"] ? <SBadge label={`موعد الإقرار ${c["ack_due"]}`} tone="amber" /> : null}
          </View>
          {mine && c["version"] > (mine["first_version"] ?? 1) ? <AppText color={T.text2} style={{ fontSize: 12, lineHeight: 18 }}>{`تغيّر محتوى هذا التعميم منذ استلامك له (الإصدار الحالي ${ltr(c["version"])}).${acked ? "" : mine["ack_required_version"] === c["version"] ? " هذا الإصدار يتطلب إقرارًا جديدًا." : ""}`}</AppText> : null}
          <SafeText text={String(c["body"] ?? "")} />
          {(files.data ?? []).length > 0 ? (
            <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
              {(files.data ?? []).map((x) => <StaffBtn key={x["id"]} title={`${x["name"]}`} variant="secondary" onPress={() => void openFile(x)} />)}
            </View>
          ) : null}
        </View>
      </SCard>
      {mine?.["ack_required_version"] && c["status"] === "published" ? (acked ? (
        <SCard><View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}><CheckCircle2 size={18} color="#0F5145" /><AppText weight="bold" color="#0F5145" style={{ fontSize: 13.5 }}>{`أقررت بالاطلاع على الإصدار ${ltr(acked["version"])}`}</AppText></View></SCard>
      ) : (
        <SCard>
          <View style={{ gap: 10 }}>
            <AppText color={T.ink} style={{ fontSize: 13, lineHeight: 20 }}>{`فتح التعميم لا يُعد إقرارًا. اضغط للإقرار بالاطلاع على الإصدار ${ltr(c["version"])}.`}</AppText>
            <StaffActions><StaffBtn title="أقر بالاطلاع" disabled={busy} onPress={() => void run(() => ackCircular(id), "سُجّل إقرارك", onChanged)} /></StaffActions>
          </View>
        </SCard>
      )) : null}

      {manager ? (
        <>
          <SSection title="إدارة التعميم" />
          <StaffActions>
            {c["status"] === "draft" ? <StaffBtn title="تعديل المسودة" variant="secondary" onPress={onEdit} /> : null}
            {c["status"] === "draft" ? <StaffBtn title={busy ? "جارٍ التحضير…" : "معاينة المستلمين والنشر"} disabled={busy} onPress={() => void run(async () => { setPub(await circularDraftPreview(id)); }, "جاهزة المعاينة")} /> : null}
            {c["status"] === "published" ? <StaffBtn title="إصدار معدّل" variant="secondary" onPress={() => setRev({ title: c["title"], body: c["body"], ack: !!c["requires_ack"] })} /> : null}
            {c["status"] === "published" && c["requires_ack"] ? <StaffBtn title="تذكير غير المقرّين" variant="secondary" disabled={busy} onPress={() => void run(() => remindCircularAck(id), (n) => `أُرسل تذكير إلى ${n} (مرة واحدة يوميًا)`)} /> : null}
            {c["status"] === "archived" ? <StaffBtn title="إعادة الفتح" variant="secondary" disabled={busy} onPress={() => void run(() => reopenCircular(id), "أُعيد فتح التعميم؛ الموعد والإقرارات كما هي ولم تُرسل تنبيهات", onChanged)} /> : null}
            {c["status"] === "published" ? <StaffBtn title="أرشفة" variant="ghost" disabled={busy} onPress={async () => { if (await ask.confirm("أرشفة التعميم", "الأرشفة توقف الإقرار والتذكير وتحفظ السجل. متابعة؟", "أرشفة")) await run(() => archiveCircular(id), "أُرشف التعميم", onChanged); }} /> : null}
          </StaffActions>
          {pub && c["status"] === "draft" ? (
            <Block title="معاينة المستلمين قبل النشر">
              <PreviewList rows={pub.rows} categories={audienceCategories((c["audience"] ?? {}) as Row)} />
              <StaffActions>
                <StaffBtn title={busy ? "جارٍ النشر…" : "تأكيد النشر لهؤلاء"} disabled={busy || !pub.rows.some((r) => r["included"])} onPress={async () => {
                  const ok = await run(() => publishCircularChecked(id, pub.fp), (n) => `نُشر إلى ${n} مستلم`, () => { setPub(null); onChanged(); });
                  if (!ok) setPub(null);
                }} />
                <StaffBtn title="إلغاء" variant="ghost" onPress={() => setPub(null)} />
              </StaffActions>
            </Block>
          ) : null}
          {rev ? (
            <Block title="إصدار معدّل" hint="التعديل الجوهري ينشئ إصدارًا جديدًا لنفس المستلمين، ويُحفظ النص السابق كما أُقرّ به.">
              <TextField label="العنوان" value={rev.title} onChangeText={(title) => setRev({ ...rev, title })} />
              <TextField label="المحتوى" value={rev.body} onChangeText={(body) => setRev({ ...rev, body })} multiline />
              <ToggleRow label="يتطلب إقرارًا جديدًا على هذا الإصدار" on={rev.ack} onChange={(ack) => setRev({ ...rev, ack })} />
              <StaffActions>
                <StaffBtn title="نشر الإصدار" disabled={busy} onPress={() => void run(() => reviseCircular(id, rev.title, rev.body, rev.ack), (n) => `نُشر الإصدار ${n}؛ النص السابق محفوظ`, () => { setRev(null); onChanged(); })} />
                <StaffBtn title="إلغاء" variant="ghost" onPress={() => setRev(null)} />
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

const Versions: React.FC<{ id: string }> = ({ id }) => {
  const q = useLoad(() => circularVersions(id), [id]);
  const [open, setOpen] = useState(false);
  if (!q.data || q.data.length < 2) return null;
  return (
    <Block title={`الإصدارات السابقة (${ltr(q.data.length)})`}>
      <StaffActions><StaffBtn title={open ? "إخفاء" : "عرض"} variant="secondary" onPress={() => setOpen(!open)} /></StaffActions>
      {open ? q.data.map((v) => (
        <SCard key={v["version"]}><View style={{ gap: 4 }}>
          <AppText weight="bold" color={T.ink} style={{ fontSize: 13 }}>{`الإصدار ${ltr(v["version"])} — ${dt(v["published_at"])}${v["publisher_label"] ? ` — ${v["publisher_label"]}` : ""}`}</AppText>
          <AppText weight="bold" color={T.ink} style={{ fontSize: 13.5 }}>{v["title"]}</AppText>
          <AppText color={T.text2} style={{ fontSize: 12.5, lineHeight: 19 }}>{v["body"]}</AppText>
        </View></SCard>
      )) : null}
    </Block>
  );
};

const Stats: React.FC<{ id: string; title: string }> = ({ id, title }) => {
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
  const ackText = (r: Row) => !r["ack_required_version"] ? "غير مطلوب" : r["acked_at"] ? `${dt(r["acked_at"])} (إ${ltr(r["acked_version"])})${r["acked_version"] < r["ack_required_version"] ? " — إصدار أقدم" : ""}` : "لم يقر";
  const exportCsv = () => {
    void exportTable(`تقرير-${title}`, ["الاسم", "الفرع", "الدور", "مؤهل حاليًا", "طريقة الإضافة", "الفتح", "الإقرار"],
      filtered.map((r) => [String(r["full_name"] ?? ""), String(r["school_name"] ?? ""), String(r["role"] ?? ""), r["eligible"] ? "نعم" : "لا", r["added_reason"] === "manual" ? "إضافة لاحقة" : "عند النشر", String(r["opened_at"] ?? ""), ackText(r)]));
  };
  return (
    <Block title={`المستهدفون المؤهلون: ${ltr(rows.length)} • شاهدوا: ${ltr(opened)}${need.length ? ` • أقروا: ${ltr(ackedN)} • لم يقروا: ${ltr(need.length - ackedN)}` : ""}${goneRows.length ? ` • زالت أهليتهم: ${ltr(goneRows.length)}` : ""}`}>
      {branches.length > 1 ? <SelectField label="تصفية حسب الفرع" value={f.branch} onChange={(branch) => setF({ ...f, branch })} options={[{ value: "", label: "كل الفروع" }, ...branches.map(([k, n]) => ({ value: String(k), label: String(n) }))]} /> : null}
      <SelectField label="تصفية حسب الدور" value={f.role} onChange={(role) => setF({ ...f, role })} options={[{ value: "", label: "كل الأدوار" }, ...rolesSet.map((r) => ({ value: r, label: ROLE_AR[r] ?? r }))]} />
      <SelectField label="تصفية حسب الإصدار المُقر به" value={f.version} onChange={(version) => setF({ ...f, version })} options={[{ value: "", label: "كل الإصدارات" }, ...[...new Set(all.map((r) => r["acked_version"]).filter((x) => x != null))].map((v) => ({ value: String(v), label: `الإصدار ${v}` }))]} />
      <StaffActions><StaffBtn title="تصدير" variant="secondary" onPress={exportCsv} /></StaffActions>
      {rows.map((r) => (
        <SCard key={r["user_id"]}><View style={{ gap: 2 }}>
          <AppText weight="bold" color={T.ink} style={{ fontSize: 13.5 }}>{`${r["full_name"]}${r["added_reason"] === "manual" ? " (أضيف لاحقًا)" : ""}`}</AppText>
          <AppText color={T.text2} style={{ fontSize: 12, lineHeight: 18 }}>{`${r["school_name"]} • ${rolesText(r)}`}</AppText>
          <AppText color={T.text2} style={{ fontSize: 12, lineHeight: 18 }}>{`الفتح: ${r["opened_at"] ? dt(r["opened_at"]) : "—"} • الإقرار: ${ackText(r)}`}</AppText>
        </View></SCard>
      ))}
      {goneRows.length > 0 ? (
        <>
          <StaffActions><StaffBtn title={`زالت أهليتهم (${goneRows.length}) — خارج نسبة المتابعة ولا يُذكَّرون`} variant="ghost" onPress={() => setGone(!gone)} /></StaffActions>
          {gone ? goneRows.map((r) => <Hint key={r["user_id"]}>{`${r["full_name"]} — ${r["school_name"]} — ${ackText(r)}`}</Hint>) : null}
        </>
      ) : null}
      {exportNode}
    </Block>
  );
};

const PreviewList: React.FC<{ rows: Row[]; categories?: string[] }> = ({ rows, categories = [] }) => {
  const inc = rows.filter((r) => r["included"]);
  const exc = rows.filter((r) => !r["included"]);
  const counts = new Map<string, number>();
  for (const r of inc) counts.set(r["school_name"], (counts.get(r["school_name"]) ?? 0) + 1);
  const byBranch = [...counts];
  const [showExc, setShowExc] = useState(false);
  return (
    <View style={{ gap: 8 }}>
      {categories.length > 1 ? (
        <View style={{ borderWidth: 1, borderColor: "#E9C98A", backgroundColor: "#FFF6E3", borderRadius: 12, padding: 10 }}>
          <AppText color="#9A5B0A" style={{ fontSize: 12, lineHeight: 18 }}>{`التعميم موجّه إلى أكثر من فئة: ${categories.join("، ")}. جُمع المستلمون من كل الاختيارات ويصل لكل شخص مرة واحدة.`}</AppText>
        </View>
      ) : null}
      <AppText weight="bold" color={T.ink} style={{ fontSize: 13.5 }}>{`سيصل إلى ${ltr(inc.length)} مستلم${byBranch.length > 1 ? ` — ${byBranch.map(([n, c]) => `${n}: ${ltr(c)}`).join("، ")}` : ""}`}</AppText>
      {inc.length > 0 ? (
        <View style={{ borderWidth: 1, borderColor: "#DCE8E3", borderRadius: 12, maxHeight: 260, overflow: "hidden" }}>
          <ScrollView nestedScrollEnabled style={{ padding: 10 }} contentContainerStyle={{ gap: 6, paddingBottom: 18 }}>
            {inc.map((r) => <Hint key={r["user_id"]}>{`${r["full_name"]} — ${r["school_name"]} — ${rolesText(r)}${r["reason"] ? ` (${r["reason"]})` : ""}`}</Hint>)}
          </ScrollView>
        </View>
      ) : <Hint>لا يوجد مستلمون مؤهلون.</Hint>}
      {exc.length > 0 ? (
        <>
          <StaffActions><StaffBtn title={`مستبعدون (${ltr(exc.length)})`} variant="ghost" onPress={() => setShowExc(!showExc)} /></StaffActions>
          {showExc ? exc.map((r) => <Hint key={r["user_id"]}>{`${r["full_name"]} — ${r["school_name"]}: ${r["reason"]}`}</Hint>) : null}
        </>
      ) : null}
    </View>
  );
};

/* ---------------------------------------------------------------- محرر المسودة */
const CircularEditor: React.FC<{ initial: Row; onBack: () => void; onDone: () => void }> = ({ initial, onBack, onDone }) => {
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
  const schoolName = (sid: string) => (schools.data ?? []).find((x) => x["id"] === sid)?.["name"] ?? (sid === ctxSchool ? active?.schoolName : null) ?? "فرع";
  const titleCount = new Map<string, number>();
  for (const g of groupOpts.data ?? []) titleCount.set(g["title"], (titleCount.get(g["title"]) ?? 0) + 1);
  const staleGroups = groups.filter((g) => groupOpts.data && !groupOpts.data.some((x) => x["id"] === g));
  const audience = { roles, titles, family, stages: family.length ? stages : [], grades: family.length ? grades : [], sections: family.length ? sections : [], departments: depts, groups, users };
  const categories = audienceCategories(audience);
  const draft = () => ({ id, school: home, title: v.title, body: v.body, priority: v.priority, requires_ack: v.requires_ack, ack_due: v.ack_due || null, audience, scope, schools: scope === "branches" ? targets : null });
  const reset = () => setPreview(null);
  const deptItems = (depData.data ?? []).map((d) => ({ id: String(d["id"]), label: `${d["name"]} — ${d["school_name"]}`, sub: `${(d["people"] ?? []).length} شخص` }));
  const stageItems = (opts.data?.stages ?? []).map((x) => ({ id: String(x["id"]), label: `${deptSchools.length > 1 ? `${schoolName(x["school_id"])} · ` : ""}${x["name"]}` }));
  const gradeItems = (opts.data?.grades ?? []).map((g) => ({ id: String(g["id"]), label: String(g["name"]) }));
  const sectionItems = (opts.data?.sections ?? []).map((s) => ({ id: String(s["id"]), label: `شعبة ${s["name"]}` }));
  const save = async () => {
    const r = await run(async () => { const nid = await saveCircular(draft()); setId(nid); for (const p of pending) await attachCircularFile(nid, p); setPending([]); files.reload(); }, "حُفظت المسودة");
    return r;
  };

  return (
    <SSubPage title={id ? "تعديل مسودة تعميم" : "تعميم جديد"} onBack={onBack}>
      {node}
      <Block>
        <TextField label="العنوان" value={v.title} onChangeText={(title) => setV({ ...v, title })} />
        <TextField label="المحتوى" value={v.body} onChangeText={(body) => setV({ ...v, body })} multiline />
        <TextField label="الجهة الناشرة" value={scope === "school" ? `إدارة المدرسة — ${schoolName(home)}` : `إدارة المؤسسة — ${active?.orgName ?? ""}`} editable={false} hint="تُحدَّد تلقائيًا من النطاق، ولا يمكن النشر باسم جهة أخرى." />
        <SelectField label="الأولوية" value={v.priority} onChange={(priority) => setV({ ...v, priority })} options={Object.entries(PRIORITY_LABEL).map(([value, label]) => ({ value, label }))} />
        <ToggleRow label="يتطلب إقرار اطلاع" on={v.requires_ack} onChange={(requires_ack) => setV({ ...v, requires_ack })} />
        {v.requires_ack ? <DateField label="موعد الإقرار" value={v.ack_due} onChange={(ack_due) => setV({ ...v, ack_due })} placeholder="اختر التاريخ" min={new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Riyadh" }).format(new Date())} /> : null}
      </Block>
      <Block title="النطاق والفروع">
        {isOwner ? (
          <>
            {Object.entries(SCOPE).map(([k]) => <ToggleRow key={k} radio label={k === "school" ? "هذه المدرسة فقط" : k === "org" ? "جميع الفروع" : "عدة مدارس وفروع"} on={scope === k} onChange={() => { setScope(k); reset(); }} />)}
            {scope === "branches" ? <MultiPick label="الفروع" items={(schools.data ?? []).map((s) => ({ id: String(s["id"]), label: String(s["name"]) }))} value={targets} onChange={(t) => { setTargets(t); reset(); }} /> : null}
          </>
        ) : <Hint>النشر داخل مدرستك فقط. النشر على عدة فروع لمالك المؤسسة.</Hint>}
      </Block>
      <Block title="الجمهور (يُتحقق منه في الخادم ويُحفظ عند النشر)" hint={`كيف يُجمع الجمهور: يُختار الفرع أولًا، ثم داخل كل فرع يُضم كل من يطابق أيًّا من الاختيارات (مسمى وظيفي أو طلاب/أولياء أمور أو قسم أو مجموعة أو فرد). من يملك أكثر من عضوية يُحسب مرة واحدة، والعضويات غير المفعّلة تُستبعد.${scope !== "school" ? " الأقسام والمجموعات والأفراد من كل الفروع المختارة." : ""}`}>
        {opts.loading && !opts.data ? <Hint>جارٍ تحميل المسميات…</Hint> : !(opts.data?.titles ?? []).length ? <Hint>لا توجد مسميات مسجلة.</Hint> : (
          <MultiPick label={`الموظفون حسب المسمى الوظيفي في ${scope === "school" ? "الفرع" : "الفروع المحددة"}`} items={(opts.data?.titles ?? []).map((t) => ({ id: String(t["title"]), label: String(t["title"]), sub: `(${t["count"]})` }))} value={titles} onChange={(x) => { setTitles(x); reset(); }} />
        )}
        {roles.length > 0 ? (
          <View style={{ gap: 4 }}>
            <Hint>{`أدوار محفوظة سابقًا في المسودة: ${roles.map((r) => ROLE_AR[r] ?? r).join("، ")}`}</Hint>
            <StaffActions><StaffBtn title="إزالة" variant="secondary" onPress={() => setRoles([])} /></StaffActions>
          </View>
        ) : null}
        <AppText weight="bold" color={T.ink} style={{ fontSize: 13.5 }}>الطلاب وأولياء الأمور (لا يُضافون إلا باختيارهم)</AppText>
        <CheckChips items={[{ key: "student", label: "الطلاب" }, { key: "guardian", label: "أولياء الأمور" }]} value={family} onChange={(x) => { setFamily(x); reset(); }} />
        {family.length > 0 ? (
          <>
            <Hint>{`دون اختيار مرحلة أو صف أو شعبة يُستهدف كل طلاب الفروع المحددة${family.includes("guardian") ? " وأولياء أمورهم الموثقين" : ""}.`}</Hint>
            {stageItems.length ? <MultiPick label="المراحل" items={stageItems} value={stages} onChange={(x) => { setStages(x); reset(); }} /> : null}
            {gradeItems.length ? <MultiPick label="الصفوف" items={gradeItems} value={grades} onChange={(x) => { setGrades(x); reset(); }} /> : null}
            {sectionItems.length ? <MultiPick label="الشعب" items={sectionItems} value={sections} onChange={(x) => { setSections(x); reset(); }} /> : null}
          </>
        ) : null}
        {deptSchools.length ? <MultiPick label="الأقسام والأشخاص المرتبطون بها" items={deptItems} value={depts} onChange={(x) => { setDepts(x); reset(); }} emptyText="لا توجد أقسام في الفروع المختارة." loading={depData.loading && !depData.data} /> : null}
        {(groupOpts.data ?? []).length > 0 ? (
          <>
            <MultiPick label="المجموعات (الطلاب لا يستلمون التعاميم الإدارية)" items={(groupOpts.data ?? []).map((g) => ({ id: String(g["id"]), label: `${g["title"]}${g["group_type"] === "course" ? " · مقرر" : ""}`, sub: (titleCount.get(g["title"]) ?? 0) > 1 || deptSchools.length > 1 ? String(schoolName(g["school_id"])) : undefined }))} value={groups} onChange={(x) => { setGroups(x); reset(); }} />
            {staleGroups.length > 0 ? <Hint>{`${ltr(staleGroups.length)} مجموعة مختارة خارج الفروع الحالية ولن تُحتسب.`}</Hint> : null}
          </>
        ) : null}
        <MultiPick label={`أفراد محددون (${users.length})`} items={(dir.data ?? []).map((r) => ({ id: String(r["user_id"]), label: String(r["full_name"]), sub: `${ROLE_AR[r["role"]] ?? r["role"]}${r["department"] ? ` • ${r["department"]}` : ""}${scope !== "school" && r["school_name"] ? ` • ${r["school_name"]}` : ""}` }))} value={users} onChange={(x) => { setUsers(x); reset(); }} loading={dir.loading && !dir.data} emptyText="لا يوجد مستخدمون مطابقون ضمن النطاق" />
        <StaffActions>
          <StaffBtn title="معاينة المستلمين" variant="secondary" disabled={busy} onPress={() => void run(async () => { setPreview(await previewCircularAudience(home, audience, scope, scope === "branches" ? targets : null)); }, "جاهزة المعاينة")} />
        </StaffActions>
        {preview ? <PreviewList rows={preview} categories={categories} /> : null}
      </Block>
      <Block title="المرفقات" hint={id ? undefined : "بعد الحفظ يمكنك إرفاق الملفات، ثم فتح المسودة من القائمة لنشرها. الملفات المختارة الآن تُرفع عند الحفظ."}>
        {(files.data ?? []).length > 0 ? <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>{(files.data ?? []).map((x) => <SBadge key={x["id"]} label={x["name"]} tone="muted" icon={Paperclip} />)}</View> : null}
        <PendingList items={pending} onRemove={(k) => setPending(pending.filter((p) => p.key !== k))} />
        <StaffActions><StaffBtn title="إرفاق ملف" variant="secondary" disabled={busy} onPress={async () => { const fs = await pickDocuments(); if (fs.length) setPending([...pending, ...fs]); }} /></StaffActions>
      </Block>
      <StaffActions>
        <StaffBtn title={busy ? "جارٍ الحفظ…" : "حفظ كمسودة"} disabled={busy || v.title.trim().length < 1} onPress={() => void save()} />
        <StaffBtn title="إغلاق" variant="ghost" onPress={() => (id ? onDone() : onBack())} />
      </StaffActions>
    </SSubPage>
  );
};
