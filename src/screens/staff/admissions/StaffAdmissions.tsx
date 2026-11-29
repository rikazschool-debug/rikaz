/**
 * القبول والتسجيل (للكادر الإداري).
 * مصدر الويب: src/components/admissions/page.tsx (+ shared.ts, search.ts) في smart-school-management.
 * مفاتيح الصلاحية: admissions.view · view_branch (عرض) · create (طلب جديد) · contact (استلام/إسناد لي/تواصل/ملاحظة) · edit (حالة/استكمال)
 *  · decide (قبول/عدم قبول) · assign (إسناد) · transfer (تحويل فرع) · link (ربط بسجل طالب) · export · settings (الإعدادات والربط).
 * تُحسم لكل فرع من ad_me ومن caps داخل ad_get؛ الخادم هو الحكم.
 */
import React, { useEffect, useMemo, useState } from "react";
import { View } from "react-native";
import { BarChart3, ClipboardList, SlidersHorizontal, UserCheck, Users } from "../../../lib/icons";
import { SChips, SPillTabs, SSearch, SSection, SSubPage } from "../../../components/student/SKit";
import { AppText, Notice, TextField } from "../../../components/ui";
import { DataState } from "../../../components/StudentKit";
import { StaffBtn as Button, StaffActions, StaffList, StaffRow, useRunner, type StaffTone } from "../../../components/staff/StaffKit";
import { academicYearOptions, adCreate, adList, adSummary, fetchAdAcademic, fetchAdMe, uuid, type AdMe, type Row, type Sch } from "../../../api/staff-admissions";
import { errorText, useLoad } from "../../../hooks/useLoad";
import { useAuth } from "../../../hooks/useAuth";
import { T } from "../../../theme/teacher";
import { adCanCreate, adCanSettings, adHasAccess, uniqSchools } from "./caps";
import { day, FormSheet, kitStyles, ltr, PickField, StatTile } from "./kit";
import { AdmissionsDetail } from "./AdmissionsDetail";
import { AdmissionsSettings } from "./AdmissionsSettings";
import { STATUS } from "./adLabels";

const tone = (s: string): StaffTone => (s === "accepted" ? "mint" : s === "rejected" || s === "withdrawn" || s === "closed" ? "muted" : s === "new" ? "blue" : s === "incomplete" ? "amber" : "violet");
type Tab = "summary" | "apps" | "settings";
type Flt = { status?: string; assignee?: string; due?: string; pending?: string; linked?: string };

export const StaffAdmissions: React.FC<{ onBack: () => void }> = ({ onBack }) => {
  const { active } = useAuth();
  const org = active?.orgId ?? "";
  const me = useLoad(() => fetchAdMe(org), [org]);
  const [tab, setTab] = useState<Tab>("apps");
  const [flt, setFlt] = useState<Flt>({});
  const [open, setOpen] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);
  const m = me.data;
  const body = (() => {
    if (me.loading && !m) return <DataState loading />;
    if (me.error || !m) return <DataState error onRetry={me.reload} />;
    if (!m.enabled) return <Notice tone="info" title="غير مفعّل لمؤسستك">هذا القسم معلّق من مالك المنصة. بياناته محفوظة، ويعود الوصول عند إعادة تفعيله.</Notice>;
    if (!adHasAccess(m) && !m.owner) return <Notice tone="info" title="ليست لديك صلاحية لهذه الصفحة في السياق الحالي.">بدّل الدور أو المدرسة من حسابي.</Notice>;
    if (open) return <AdmissionsDetail id={open} onBack={() => setOpen(null)} />;
    const tabs = [{ key: "summary" as Tab, label: "الملخص والأعداد" }, { key: "apps" as Tab, label: "الطلاب المحتملون" }, ...(adCanSettings(m) ? [{ key: "settings" as Tab, label: "الإعدادات والربط" }] : [])];
    return (
      <>
        <SPillTabs items={tabs} value={tab} onChange={(t) => { setTab(t); setFlt({}); }} label="أقسام القبول والتسجيل" />
        {tab === "summary" ? <Summary org={org} me={m} go={(f) => { setFlt(f); setTab("apps"); }} />
          : tab === "settings" ? <AdmissionsSettings org={org} />
          : <AppList key={JSON.stringify(flt)} org={org} me={m} flt={flt} clear={() => setFlt({})} onOpen={setOpen} onNew={() => setCreating(true)} />}
        {m && creating ? <NewApp org={org} schools={m.caps!.create} onClose={() => setCreating(false)} onDone={(id) => { setCreating(false); setOpen(id); }} /> : null}
      </>
    );
  })();
  return <SSubPage title={open ? "طلب قبول" : tab === "apps" ? "القبول والتسجيل" : tab === "summary" ? "الملخص والأعداد" : "الإعدادات والربط"} subtitle="طلبات القبول ومتابعتها وقراراتها" onBack={open ? () => setOpen(null) : onBack} refreshing={me.loading} onRefresh={me.reload}>{body}</SSubPage>;
};

const Summary: React.FC<{ org: string; me: AdMe; go: (f: Flt) => void }> = ({ org, me, go }) => {
  const [school, setSchool] = useState("");
  const schools = uniqSchools([me.caps!.view, me.caps!.view_branch, me.caps!.students]);
  const q = useLoad(() => adSummary(org, school || null), [org, school]);
  const d = q.data;
  const st = d?.["students"] as Row | null | undefined;
  const missingCap = Number(st?.["missing_capacity"]) > 0;
  const src = (n: string) => (n === "manual" ? "إضافة يدوية" : n === "wordpress" ? "نموذج الموقع" : n);
  return (
    <>
      {schools.length > 1 ? <PickField label="الفرع" value={school} onChange={setSchool} options={[{ value: "", label: "كل الفروع ضمن نطاقك" }, ...schools.map((s) => ({ value: s.id, label: s.name }))]} /> : null}
      {q.loading && !d ? <DataState loading /> : q.error || !d ? <DataState error onRetry={q.reload} /> : (
        <>
          <View style={kitStyles.grid}>
            <StatTile label="طلبات جديدة" value={Number(d["new"] ?? 0)} onPress={() => go({ status: "new" })} />
            <StatTile label="غير مسندة" value={Number(d["unassigned"] ?? 0)} tone="warn" onPress={() => go({ assignee: "none" })} />
            <StatTile label="المسندة إليّ" value={Number(d["mine"] ?? 0)} onPress={() => go({ assignee: "me" })} />
            <StatTile label="جارٍ المتابعة" value={Number(d["following"] ?? 0)} onPress={() => go({ status: "following" })} />
            <StatTile label="غير مكتملة" value={Number(d["incomplete"] ?? 0)} tone="warn" onPress={() => go({ status: "incomplete" })} />
            <StatTile label="قيد التقييم" value={Number(d["evaluating"] ?? 0)} onPress={() => go({ status: "evaluating" })} />
            <StatTile label="قائمة انتظار" value={Number(d["waitlist"] ?? 0)} onPress={() => go({ status: "waitlist" })} />
            <StatTile label="مقبولة" value={Number(d["accepted"] ?? 0)} onPress={() => go({ status: "accepted" })} />
            <StatTile label="غير مقبولة" value={Number(d["rejected"] ?? 0)} onPress={() => go({ status: "rejected" })} />
            <StatTile label="متابعات مستحقة اليوم" value={Number(d["due"] ?? 0)} tone="warn" onPress={() => go({ due: "due" })} />
            <StatTile label="متابعات متأخرة" value={Number(d["overdue"] ?? 0)} tone="danger" onPress={() => go({ due: "overdue" })} />
            <StatTile label="مرتبطة بسجل طالب" value={Number(d["linked"] ?? 0)} onPress={() => go({ linked: "1" })} />
            {me.org_level ? <StatTile label="بانتظار تحديد الفرع" value={Number(d["pending_branch"] ?? 0)} tone="warn" onPress={() => go({ pending: "1" })} /> : null}
          </View>
          {(["by_branch", "by_stage", "by_source"] as const).map((k) => (
            <View key={k} style={{ gap: 6 }}>
              <SSection title={{ by_branch: "حسب الفرع", by_stage: "حسب المرحلة", by_source: "حسب المصدر" }[k]} />
              <StaffRow icon={k === "by_branch" ? Users : k === "by_stage" ? ClipboardList : BarChart3} title={{ by_branch: "حسب الفرع", by_stage: "حسب المرحلة", by_source: "حسب المصدر" }[k]}
                lines={((d[k] as Row[] | undefined) ?? []).length ? ((d[k] as Row[]) ?? []).map((r) => `${k === "by_source" ? src(String(r["name"])) : r["name"]}: ${ltr(r["n"])}`) : ["لا طلبات بعد."]} />
            </View>
          ))}
          <SSection title="أزمنة المعالجة" />
          <StaffRow icon={UserCheck} tone="blue" title="أزمنة المعالجة" lines={[`متوسط زمن الاستلام: ${ltr(d["avg_take_h"] ?? "—")} ساعة`, `أول تواصل: ${ltr(d["avg_contact_h"] ?? "—")} ساعة`, `الوصول للقرار: ${ltr(d["avg_decide_d"] ?? "—")} يوم`]} />
          {st ? (
            <>
              <SSection title="إجمالي المدرسة وسعة الشعب" />
              <AppText color="#6B7F79" style={{ fontSize: 12, lineHeight: 18 }}>عدد الطلبات ليس عدد الطلاب: الطلب المقبول لا يُحسب طالبًا ولا يُخصم من السعة.</AppText>
              <View style={kitStyles.grid}>
                <StatTile label="طالب مسجل" value={Number(st["total"] ?? 0)} />
                <StatTile label="مقيدون في العام الحالي" value={Number(st["enrolled"] ?? 0)} />
                <StatTile label="سعة الشعب" value={missingCap ? "غير مكتملة" : Number(st["capacity"] ?? 0)} hint={missingCap ? `${st["missing_capacity"]} شعبة بلا سعة` : undefined} />
                <StatTile label="المتبقي" value={missingCap ? "—" : Math.max(0, Number(st["capacity"]) - Number(st["enrolled"]))} />
              </View>
            </>
          ) : null}
        </>
      )}
    </>
  );
};

const AppList: React.FC<{ org: string; me: AdMe; flt: Flt; clear: () => void; onOpen: (id: string) => void; onNew: () => void }> = ({ org, me, flt, clear, onOpen, onNew }) => {
  const [q, setQ] = useState("");
  const [dq, setDq] = useState("");
  const [status, setStatus] = useState(flt.status ?? "");
  const [school, setSchool] = useState("");
  const [page, setPage] = useState(1);
  const schools = uniqSchools([me.caps!.view, me.caps!.view_branch]);
  useEffect(() => { const t = setTimeout(() => { setDq(q.trim()); setPage(1); }, 300); return () => clearTimeout(t); }, [q]);
  const f: Row = useMemo(() => ({ ...(dq ? { q: dq } : {}), ...(status ? { status } : {}), ...(school ? { school } : {}), ...(flt.assignee ? { assignee: flt.assignee } : {}), ...(flt.due ? { due: flt.due } : {}), ...(flt.pending ? { pending: "1" } : {}), ...(flt.linked ? { linked: flt.linked } : {}) }), [dq, status, school, flt]);
  const list = useLoad(() => adList(org, f, 25, (page - 1) * 25), [org, JSON.stringify(f), page]);
  const chips = [flt.assignee === "me" && "المسندة إليّ", flt.assignee === "none" && "غير مسندة", flt.due === "due" && "متابعات مستحقة", flt.due === "overdue" && "متابعات متأخرة", flt.pending && "بانتظار تحديد الفرع", flt.linked === "1" && "مرتبطة بطالب"].filter(Boolean) as string[];
  const total = list.data?.total ?? 0;
  return (
    <>
      {adCanCreate(me) ? <StaffActions><Button title="طلب جديد" onPress={onNew} /></StaffActions> : null}
      <SSearch value={q} onChange={setQ} placeholder="الاسم أو الجوال أو رقم الطلب" label="بحث في الطلبات" />
      <SChips label="الحالة" value={status || "all"} onChange={(v) => { setStatus(v === "all" ? "" : v); setPage(1); }}
        items={[{ key: "all", label: "الكل" }, { key: "open", label: "المفتوحة" }, ...Object.entries(STATUS).map(([k, v]) => ({ key: k, label: v }))]} />
      {schools.length > 1 ? <PickField label="الفرع" value={school} onChange={(v) => { setSchool(v); setPage(1); }} options={[{ value: "", label: "الكل" }, ...schools.map((s) => ({ value: s.id, label: s.name }))]} /> : null}
      {chips.length ? <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8, alignItems: "center" }}>{chips.map((c) => <AppText key={c} weight="bold" color="#0F5145" style={{ fontSize: 12 }}>{c}</AppText>)}<Button title="إزالة" variant="ghost" onPress={clear} /></View> : null}
      <AppText color="#6B7F79" style={{ fontSize: 12, lineHeight: 18 }}>{`${ltr(total)} طلب · الطلبات المعروضة هي المسندة إليك أو ضمن فروعك فقط.`}</AppText>
      <StaffList loading={list.loading} error={list.error} rows={list.data?.rows} emptyTitle="لا طلبات مطابقة" onRetry={list.reload} render={(r) => {
        const overdue = !!r["overdue"];
        return (
          <StaffRow key={r["id"]} icon={ClipboardList} tone={tone(r["status"])} title={`${r["student_name"]}${r["student_id"] ? " · مرتبط" : ""}`} onPress={() => onOpen(r["id"])}
            chips={[{ label: STATUS[r["status"]] ?? r["status"], tone: tone(r["status"]) }, ...(overdue ? [{ label: "متابعة متأخرة", tone: "danger" as StaffTone }] : [])]}
            lines={[`رقم الطلب: ${ltr(r["ref"])}`, `${r["guardian_name"] ?? "—"} · ${ltr(r["guardian_phone"])}`, `${r["school_name"] ?? "بانتظار تحديد الفرع"} · ${r["stage"] ?? "غير محدد"}`, `المسؤول: ${r["assignee_name"] ?? "غير مسند"} · المتابعة: ${ltr(day(r["next_follow"]))}`]} />
        );
      }} />
      {total > 25 ? (
        <StaffActions>
          <Button title="السابق" variant="secondary" disabled={page <= 1} onPress={() => setPage(page - 1)} />
          <AppText color={T.text2} style={{ fontSize: 12.5 }}>{`صفحة ${ltr(page)} من ${ltr(Math.ceil(total / 25))}`}</AppText>
          <Button title="التالي" variant="secondary" disabled={page >= Math.ceil(total / 25)} onPress={() => setPage(page + 1)} />
        </StaffActions>
      ) : null}
    </>
  );
};

const NewApp: React.FC<{ org: string; schools: Sch[]; onClose: () => void; onDone: (id: string) => void }> = ({ org, schools, onClose, onDone }) => {
  const [key] = useState(() => uuid());
  const [d, setD] = useState<Record<string, string>>({ school: schools[0]?.id ?? "" });
  const school = d["school"] ?? "";
  const ac = useLoad(() => (school ? fetchAdAcademic(school) : Promise.resolve(null)), [school]);
  const { busy, run, node } = useRunner();
  const a = ac.data;
  const years = a ? academicYearOptions(a.currentYear) : [];
  const stageId = a?.stages.find((x) => x["name"] === d["stage"])?.["id"];
  const grades = (a?.grades ?? []).filter((g) => !stageId || g["stage_id"] === stageId);
  const year = d["year_label"] ?? years[0] ?? "";
  const set = (k: string) => (v: string) => setD((p) => ({ ...p, [k]: v }));
  const save = () => run(async () => {
    const { school: s, ...rest } = d;
    const body: Row = { ...rest, ...(year ? { year_label: year } : {}) };
    Object.keys(body).forEach((k) => { if (body[k] === "") delete body[k]; });
    const id = await adCreate(org, s ?? "", body, key);
    onDone(id);
  }, "أُضيف الطلب");
  return (
    <FormSheet visible title="طلب قبول جديد (إضافة يدوية)" onClose={onClose}>
      {node}
      <PickField label="الفرع" value={school} options={schools.map((s) => ({ value: s.id, label: s.name }))} onChange={(v) => setD({ school: v })} />
      <TextField label="اسم الطالب *" value={d["student_name"] ?? ""} onChangeText={set("student_name")} />
      <TextField label="اسم ولي الأمر" value={d["guardian_name"] ?? ""} onChangeText={set("guardian_name")} />
      <TextField label="جوال ولي الأمر *" value={d["guardian_phone"] ?? ""} onChangeText={set("guardian_phone")} keyboardType="phone-pad" ltr placeholder="05xxxxxxxx" />
      <TextField label="البريد الإلكتروني" value={d["email"] ?? ""} onChangeText={set("email")} keyboardType="email-address" autoCapitalize="none" ltr />
      <PickField label="المرحلة" value={d["stage"] ?? ""} disabled={!a} onChange={(v) => setD((p) => { const n: Record<string, string> = { ...p, stage: v }; delete n["grade"]; return n; })}
        placeholder={ac.loading ? "جارٍ التحميل…" : a?.stages.length ? "— اختر المرحلة —" : "لا توجد مراحل مفعّلة في الهيكل الأكاديمي"} options={(a?.stages ?? []).map((x) => ({ value: x["name"], label: x["name"] }))} />
      <PickField label="الصف" value={d["grade"] ?? ""} disabled={!a || !d["stage"]} onChange={set("grade")}
        placeholder={!d["stage"] ? "اختر المرحلة أولًا" : grades.length ? "— غير محدد —" : "لا توجد صفوف مفعّلة لهذه المرحلة"} options={grades.map((g) => ({ value: g["name"], label: g["name"] }))} />
      <PickField label="العام الدراسي" value={year} disabled={!years.length} onChange={set("year_label")} placeholder="لا يوجد عام دراسي في الهيكل الأكاديمي" options={years.map((y, i) => ({ value: y, label: `${y}${i === 0 ? " (الحالي)" : ""}` }))} />
      {ac.error ? <Notice tone="error">{errorText(null)}</Notice> : null}
      <TextField label="ملاحظات" value={d["notes"] ?? ""} onChangeText={set("notes")} multiline />
      <AppText color="#6B7F79" style={{ fontSize: 12, lineHeight: 18 }}>المراحل والصفوف والعام الدراسي من الهيكل الأكاديمي للفرع المختار. لا يُنشأ سجل طالب أو حساب أو حجز مقعد من هذا الطلب.</AppText>
      <StaffActions><Button title="حفظ الطلب" disabled={busy} onPress={save} /><Button title="إلغاء" variant="secondary" onPress={onClose} /></StaffActions>
    </FormSheet>
  );
};

