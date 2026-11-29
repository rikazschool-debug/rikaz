/**
 * إدارة المجموعات: قائمة المجموعات ولوحتها، معالج الإنشاء (5 خطوات)، البلاغات، إعدادات التواصل.
 * مصدر الويب: src/components/comm/manage.tsx (ManageTab، GroupsList، GroupWizard، CommSettings، Reports).
 * المفاتيح: comm_manage للدخول والعرض؛ groups.create لتبويب «إنشاء مجموعة» (مالك المؤسسة دائمًا؛ مدير المدرسة افتراضيًا قبل تحميل المفاتيح).
 * البلاغات: القرار يتحقق منه الخادم (decide_report). إعدادات التواصل: الحفظ لمالك المؤسسة فقط في الويب، وهنا للعرض (خارج النطاق).
 */
import React, { useState } from "react";
import { View } from "react-native";
import { UsersRound } from "../../../lib/icons";
import { SChips, SSubPage } from "../../../components/student/SKit";
import { AppText, TextField } from "../../../components/ui";
import { DateField } from "../../../components/DateField";
import { SelectField } from "../../../components/SelectField";
import { StaffActions, StaffBtn, StaffList, StaffRow, useStaffAsk, type StaffTone } from "../../../components/staff/StaffKit";
import { useAuth } from "../../../hooks/useAuth";
import { useLoad } from "../../../hooks/useLoad";
import { useStaffCan } from "../../../hooks/useStaffCan";
import { GROUP_TYPE_LABEL, ROLE_AR, createGroup, decideReport, fetchAdminGroups, fetchCommSettings, fetchDerivedTeachers, fetchOptions, fetchReports, newClientKey, reportDetail, type Row } from "../../../api/staff-comm";
import { canCreateGroup } from "./caps";
import { Block, Hint, ToggleRow, ViewOnly, dt, ltr, useRun } from "./common";
import { PeoplePick, usePeopleNames } from "./PeoplePick";
import { GroupPanel } from "./GroupPanel";

type View_ = "groups" | "new" | "reports" | "settings";

export const StaffGroupsManage: React.FC<{ onBack: () => void }> = ({ onBack }) => {
  const { perms } = useAuth();
  const cap = useStaffCan();
  const canNew = canCreateGroup(cap.role, perms);
  const [view, setView] = useState<View_>("groups");
  const items = [{ key: "groups", label: "المجموعات" }, ...(canNew ? [{ key: "new", label: "إنشاء مجموعة" }] : []), { key: "reports", label: "البلاغات" }, { key: "settings", label: "إعدادات التواصل" }];
  return (
    <SSubPage title="إدارة المجموعات" subtitle="إنشاء المجموعات وأعضاؤها وإعدادات التواصل." onBack={onBack}>
      <SChips label="القسم" value={view} onChange={(v) => setView(v as View_)} items={items} />
      {view === "groups" ? <GroupsList canNew={canNew} /> : null}
      {view === "new" && canNew ? <GroupWizard onDone={() => setView("groups")} /> : null}
      {view === "reports" ? <Reports /> : null}
      {view === "settings" ? <CommSettings /> : null}
    </SSubPage>
  );
};

const GroupsList: React.FC<{ canNew: boolean }> = ({ canNew }) => {
  const { active } = useAuth();
  const [open, setOpen] = useState<string | null>(null);
  const q = useLoad(() => fetchAdminGroups(active?.schoolId ?? "", active?.orgId ?? null), [active?.schoolId, active?.orgId]);
  return (
    <View style={{ gap: 10 }}>
      <Hint>تظهر لك هنا بيانات المجموعات وأعضاؤها للإدارة. محتوى الرسائل لا يظهر إلا إذا كنت عضوًا فيها.</Hint>
      <StaffList loading={q.loading} error={q.error} rows={q.data} emptyTitle={canNew ? "لا توجد مجموعات بعد. أنشئ لجنة أو فريق عمل من «إنشاء مجموعة»." : "لا توجد مجموعات بعد. إنشاء المجموعات لمالك المؤسسة أو مدير المدرسة."} onRetry={q.reload} render={(g: Row) => (
        <View key={g["id"]} style={{ gap: 8 }}>
          <StaffRow icon={UsersRound} title={g["title"]} onPress={() => setOpen(open === g["id"] ? null : g["id"])} chips={[{ label: g["status"] === "archived" ? "مؤرشفة" : "نشطة", tone: g["status"] === "archived" ? "muted" : "mint" }]}
            lines={[`${GROUP_TYPE_LABEL[g["group_type"]] ?? ""} • ${g["membership_mode"] === "derived" ? "مشتقة" : "يدوية"} • ${g["school_id"] ? "المدرسة" : "عابرة للفروع"}`]} />
          {open === g["id"] ? <GroupPanel convId={g["id"]} myRole={null} onChanged={q.reload} /> : null}
        </View>
      )} />
    </View>
  );
};

const STEPS = ["البيانات", "النطاق والنوع", "الأعضاء", "السياسات", "المعاينة"];

export const GroupWizard: React.FC<{ onDone: () => void; init?: { step?: number; title?: string; members?: string[]; mode?: string } }> = ({ onDone, init }) => {
  const { active } = useAuth();
  const cap = useStaffCan();
  const school = active?.schoolId ?? "";
  const canCross = cap.role === "org_owner"; // مدير المدرسة يبقى داخل مدرسته (الخادم: _can_create_group)
  const [step, setStep] = useState(init?.step ?? 1);
  const [key] = useState(() => newClientKey());
  const [v, setV] = useState({ title: init?.title ?? "", description: "", scope: "school", group_type: "committee", membership_mode: init?.mode ?? "manual", department: "", post_policy: "all", allow_attachments: true, history_policy: "from_join", expires_at: "", year: "" });
  const [members, setMembers] = useState<string[]>(init?.members ?? []);
  const [mods, setMods] = useState<string[]>([]);
  const [owner, setOwner] = useState<string[]>([]);
  const { busy, run, node } = useRun();
  const depts = useLoad(() => fetchOptions("departments", school), [school]);
  const years = useLoad(() => fetchOptions("academic_years", school), [school]);
  const schoolScope = v.scope === "school" ? school : null;
  const scope = { purpose: "group", school: schoolScope, org: active?.orgId ?? null };
  const names = usePeopleNames(scope, [...owner, ...mods, ...members]);
  const nameOf = (id: string) => names.map[id]?.full_name ?? "—";
  const derived = useLoad(() => (v.membership_mode === "derived" && v.department ? fetchDerivedTeachers(v.department) : Promise.resolve([] as Row[])), [v.membership_mode, v.department]);
  const set = (p: Partial<typeof v>) => setV({ ...v, ...p });
  const needsDept = v.scope === "school" && (v.membership_mode === "derived" || v.group_type === "department");
  const block = step === 1 && v.title.trim().length < 2 ? "اكتب اسمًا للمجموعة (حرفان على الأقل)."
    : step === 2 && needsDept && !v.department ? "اختر القسم للعضوية المشتقة."
    : step === 3 && v.membership_mode === "manual" && members.length + mods.length === 0 ? "اختر عضوًا أو مشرفًا واحدًا على الأقل." : null;
  const dn = derived.data ?? [];
  return (
    <View style={{ gap: 12 }}>
      {node}
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
        {STEPS.map((s, i) => <View key={s} style={{ borderRadius: 999, paddingHorizontal: 10, paddingVertical: 4, backgroundColor: step === i + 1 ? "#0F5145" : "#EEF3F1" }}><AppText color={step === i + 1 ? "#FFFFFF" : "#51635E"} style={{ fontSize: 12, lineHeight: 18 }}>{`${ltr(i + 1)}. ${s}`}</AppText></View>)}
      </View>
      {step === 1 ? (
        <Block>
          <TextField label="اسم المجموعة" value={v.title} onChangeText={(t) => set({ title: t })} placeholder="مثال: لجنة الاختبارات" />
          <TextField label="الوصف والغرض" value={v.description} onChangeText={(t) => set({ description: t })} />
        </Block>
      ) : null}
      {step === 2 ? (
        <Block>
          <SelectField label="النطاق" value={v.scope} onChange={(s) => { set({ scope: s, membership_mode: "manual" }); setMembers([]); setMods([]); setOwner([]); }} options={[{ value: "school", label: `${active?.schoolName ?? "المدرسة"} فقط` }, ...(canCross ? [{ value: "org", label: `كل فروع ${active?.orgName ?? "المؤسسة"}` }] : [])]} />
          <SelectField label="النوع" value={v.group_type} onChange={(g) => set({ group_type: g })} options={Object.entries(GROUP_TYPE_LABEL).map(([value, label]) => ({ value, label }))} />
          {v.scope === "school" ? <SelectField label="طريقة العضوية" value={v.membership_mode} onChange={(m) => set({ membership_mode: m })} options={[{ value: "manual", label: "يدوية: الأشخاص الذين تختارهم، ولا تتغير بتغير أقسامهم" }, { value: "derived", label: "مشتقة: معلمو قسم محدد، تتحدث تلقائيًا عند تغير القسم" }]} /> : null}
          {(v.membership_mode === "derived" || v.group_type === "department") && v.scope === "school" ? <SelectField label="القسم" value={v.department} onChange={(d) => set({ department: d })} options={[{ value: "", label: "— اختر —" }, ...(depts.data ?? [])]} /> : null}
          <SelectField label="ربط بعام دراسي (اختياري)" value={v.year} onChange={(y) => set({ year: y })} options={[{ value: "", label: "—" }, ...(years.data ?? [])]} />
          <DateField label="تاريخ انتهاء (اختياري)" value={v.expires_at} onChange={(d) => set({ expires_at: d })} placeholder="اختر التاريخ" />
        </Block>
      ) : null}
      {step === 3 ? (
        <Block>
          <PeoplePick label="المالك (افتراضيًا أنت)" scope={scope} value={owner} onChange={setOwner} single names={names} />
          <PeoplePick label="المشرفون" scope={scope} exclude={owner} value={mods} onChange={setMods} names={names} />
          {v.membership_mode === "manual" ? <PeoplePick label="الأعضاء" scope={scope} exclude={[...owner, ...mods]} value={members} onChange={setMembers} names={names} />
            : <Hint>{`الأعضاء يُحسبون تلقائيًا: ${ltr(dn.length)} معلم في القسم حاليًا${dn.length ? ` (${dn.map((t) => t["full_name"]).join("، ")})` : ""}.`}</Hint>}
        </Block>
      ) : null}
      {step === 4 ? (
        <Block>
          <SelectField label="من ينشر" value={v.post_policy} onChange={(p) => set({ post_policy: p })} options={[{ value: "all", label: "كل الأعضاء" }, { value: "moderators", label: "المشرفون فقط" }]} />
          <SelectField label="ماذا يرى العضو الجديد" value={v.history_policy} onChange={(h) => set({ history_policy: h })} options={[{ value: "from_join", label: "الرسائل من تاريخ انضمامه (الافتراضي)" }, { value: "full", label: "التاريخ السابق كاملًا" }]} />
          <ToggleRow label={`السماح بالمرفقات (النوع والحجم حسب سياسة ملفات المدرسة)${v.scope === "org" ? " — يُحفظ كل مرفق ضمن فرع رافعه ويتبع سياسته" : ""}`} on={v.allow_attachments} onChange={(a) => set({ allow_attachments: a })} />
        </Block>
      ) : null}
      {step === 5 ? (
        <Block title="المعاينة">
          <AppText weight="bold" style={{ fontSize: 14 }}>{`${v.title} — ${GROUP_TYPE_LABEL[v.group_type]} — ${v.scope === "school" ? active?.schoolName ?? "" : `كل فروع ${active?.orgName ?? ""}`}`}</AppText>
          {v.description ? <Hint>{v.description}</Hint> : null}
          <Hint>{`المالك: ${owner[0] ? nameOf(owner[0]) : "أنت"} • المشرفون: ${mods.map(nameOf).join("، ") || "—"}`}</Hint>
          <Hint>{`الأعضاء: ${v.membership_mode === "derived" ? `مشتقة من القسم (${ltr(dn.length)} حاليًا)` : `${ltr(members.length)}: ${members.map(nameOf).join("، ") || "—"}`}`}</Hint>
          <Hint>{`النشر: ${v.post_policy === "all" ? "الجميع" : "المشرفون"} • العضو الجديد يرى: ${v.history_policy === "full" ? "التاريخ كاملًا" : "من الانضمام"} • المرفقات: ${v.allow_attachments ? "مسموحة" : "لا"}${v.expires_at ? ` • تنتهي ${ltr(v.expires_at)}` : ""}`}</Hint>
        </Block>
      ) : null}
      {block ? <Hint>{block}</Hint> : null}
      <StaffActions>
        {step > 1 ? <StaffBtn title="السابق" variant="secondary" onPress={() => setStep(step - 1)} /> : null}
        {step < 5 ? <StaffBtn title="التالي" disabled={!!block} onPress={() => setStep(step + 1)} /> : (
          <StaffBtn title={busy ? "جارٍ الإنشاء…" : "تأكيد الإنشاء"} disabled={busy} onPress={() => void run(() => createGroup({ org: active?.orgId ?? null, school: schoolScope, title: v.title, description: v.description, group_type: v.group_type, membership_mode: v.membership_mode, department: v.department || null, post_policy: v.post_policy, allow_attachments: v.allow_attachments, history_policy: v.history_policy, expires_at: v.expires_at || null, year: v.year || null, members, moderators: mods, owner: owner[0] ?? null, key }), "أُنشئت المجموعة وأُشعر أعضاؤها", onDone)} />
        )}
      </StaffActions>
    </View>
  );
};

const RSTATUS: Record<string, string> = { open: "مفتوح", resolved: "عولج", dismissed: "مرفوض" };
const RTONE: Record<string, StaffTone> = { open: "amber", resolved: "mint", dismissed: "muted" };

const Reports: React.FC = () => {
  const { active } = useAuth();
  const q = useLoad(() => fetchReports(active?.schoolId ?? ""), [active?.schoolId]);
  return <StaffList loading={q.loading} error={q.error} rows={q.data} emptyTitle="لا توجد بلاغات" onRetry={q.reload} render={(r: Row) => <ReportItem key={r["id"]} r={r} onDone={q.reload} />} />;
};

const ReportItem: React.FC<{ r: Row; onDone: () => void }> = ({ r, onDone }) => {
  const [detail, setDetail] = useState<Row | null>(null);
  const [decision, setDecision] = useState("");
  const ask = useStaffAsk();
  const { busy, run, node } = useRun();
  const ok = decision.trim().length >= 3;
  const acts: [string, boolean, string][] = [["resolved", true, "إخفاء الرسالة وإغلاق"], ["resolved", false, "إغلاق دون إخفاء"], ["dismissed", false, "رفض البلاغ"]];
  return (
    <StaffRow icon={UsersRound} tone={RTONE[r["status"]]} title={`السبب: ${r["reason"]}`} chips={[{ label: RSTATUS[r["status"]] ?? r["status"], tone: RTONE[r["status"]] }]} lines={[dt(r["created_at"]), r["decision"] ? `القرار: ${r["decision"]}` : null]}>
      {ask.node}{node}
      {!detail ? <StaffActions><StaffBtn title="عرض الرسالة المُبلَّغ عنها (يُسجَّل الاطلاع)" variant="secondary" disabled={busy} onPress={() => void run(() => reportDetail(r["id"]), "فُتحت الرسالة وسُجّل الاطلاع", setDetail)} /></StaffActions> : (
        <View style={{ gap: 8 }}>
          <Hint>{`${detail["sender"] ?? ""} • ${detail["conversation_title"] ?? ""} • ${dt(detail["sent_at"])}${detail["deleted"] ? " • مخفية/محذوفة" : ""}`}</Hint>
          <AppText style={{ fontSize: 13.5, lineHeight: 21 }}>{String(detail["body"] ?? "")}</AppText>
          {r["status"] === "open" ? (
            <>
              <TextField label="سبب القرار (إلزامي، يُسجل في التدقيق)" value={decision} onChangeText={setDecision} />
              {!ok ? <Hint>اكتب سبب القرار قبل اختيار الإجراء.</Hint> : null}
              <StaffActions>
                {acts.map(([s, h, l]) => <StaffBtn key={l} title={l} variant={h ? "primary" : "secondary"} disabled={busy || !ok} onPress={async () => { if (await ask.confirm(`تأكيد: ${l}؟`, "لا يمكن تكرار القرار بعد حفظه.", l)) void run(() => decideReport(r["id"], s, decision.trim(), h), "حُفظ القرار وأُبلغ مقدم البلاغ بالنتيجة", onDone); }} />)}
              </StaffActions>
            </>
          ) : null}
        </View>
      )}
    </StaffRow>
  );
};

const CommSettings: React.FC = () => {
  const { active } = useAuth();
  const q = useLoad(() => fetchCommSettings(active?.schoolId ?? ""), [active?.schoolId]);
  const cur = q.data;
  const fam = (cur?.["family_admin_roles"] ?? []) as string[];
  return (
    <View style={{ gap: 10 }}>
      <ViewOnly text="حفظ إعدادات التواصل لكل فروع المجموعة لمالك المؤسسة فقط في الويب." />
      {cur ? (
        <Block title="إعدادات التواصل">
          <ToggleRow label="السماح بالرسائل الخاصة بين الموظفين (مجموعات العمل تبقى متاحة دائمًا)" on={!!cur["staff_direct_enabled"]} onChange={() => undefined} disabled />
          <Hint>{`مهلة تعديل/حذف الرسالة لصاحبها: ${ltr(cur["edit_window_minutes"])} دقيقة`}</Hint>
          <Hint>{`الجهات الإدارية التي يستطيع ولي الأمر مراسلتها: ${fam.map((r) => ROLE_AR[r] ?? r).join("، ") || "—"}`}</Hint>
          <Hint>سياسة الخصوصية: عضوية الإدارة لا تمنح قراءة المحادثات الخاصة. الاطلاع الاستثنائي الوحيد هو على الرسالة المُبلَّغ عنها عند مراجعة بلاغ، ويُسجَّل في سجل التدقيق.</Hint>
          <Hint>إعدادات المحادثة العامة على مستوى المجموعة ويعدّلها مدير النظام فقط.</Hint>
        </Block>
      ) : q.loading ? <Hint>جارٍ التحميل…</Hint> : null}
    </View>
  );
};
