/**
 * إدارة المجموعات: قائمة المجموعات ولوحتها، معالج الإنشاء (5 خطوات)، البلاغات، إعدادات التواصل.
 * مصدر الويب: src/components/comm/manage.tsx (ManageTab، GroupsList، GroupWizard، CommSettings، Reports).
 * المفاتيح: comm_manage للدخول والعرض؛ groups.create لتبويب «إنشاء مجموعة» (مالك المؤسسة دائمًا؛ مدير المدرسة افتراضيًا قبل تحميل المفاتيح).
 * البلاغات: القرار يتحقق منه الخادم (decide_report). إعدادات التواصل: الحفظ لمالك المؤسسة فقط في الويب، وهنا للعرض (خارج النطاق).
 */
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
import { t as tt } from "../../../i18n";
import { lazy } from "../../../i18n/wp7.lazy";

import { useTheme, type Theme } from "../../../theme/ThemeProvider";
import { dk } from "../../../theme/dk";
type View_ = "groups" | "new" | "reports" | "settings";

export const StaffGroupsManage: React.FC<{ onBack: () => void }> = ({ onBack }) => {
  const { perms } = useAuth();
  const cap = useStaffCan();
  const canNew = canCreateGroup(cap.role, perms);
  const [view, setView] = useState<View_>("groups");
  const items = [{ key: "groups", label: tt("grpMng.1") }, ...(canNew ? [{ key: "new", label: tt("grpMng.2") }] : []), { key: "reports", label: tt("grpMng.3") }, { key: "settings", label: tt("grpMng.4") }];
  return (
    <SSubPage title={tt("grpMng.5")} subtitle={tt("grpMng.6")} onBack={onBack}>
      <SChips label={tt("grpMng.7")} value={view} onChange={(v) => setView(v as View_)} items={items} />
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
      <Hint>{tt("grpMng.8")}</Hint>
      <StaffList loading={q.loading} error={q.error} rows={q.data} emptyTitle={canNew ? tt("grpMng.9") : tt("grpMng.10")} onRetry={q.reload} render={(g: Row) => (
        <View key={g["id"]} style={{ gap: 8 }}>
          <StaffRow icon={UsersRound} title={g["title"]} onPress={() => setOpen(open === g["id"] ? null : g["id"])} chips={[{ label: g["status"] === "archived" ? tt("grpMng.11") : tt("grpMng.12"), tone: g["status"] === "archived" ? "muted" : "mint" }]}
            lines={[`${GROUP_TYPE_LABEL[g["group_type"]] ?? ""} • ${g["membership_mode"] === "derived" ? tt("grpMng.13") : tt("grpMng.14")} • ${g["school_id"] ? tt("grpMng.15") : tt("grpMng.16")}`]} />
          {open === g["id"] ? <GroupPanel convId={g["id"]} myRole={null} onChanged={q.reload} /> : null}
        </View>
      )} />
    </View>
  );
};

const STEPS = lazy(() => ([tt("grpMng.17"), tt("grpMng.18"), tt("grpMng.19"), tt("grpMng.20"), tt("grpMng.21")]));

export const GroupWizard: React.FC<{ onDone: () => void; init?: { step?: number; title?: string; members?: string[]; mode?: string } }> = ({ onDone, init }) => { const th = useTheme(); 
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
  const block = step === 1 && v.title.trim().length < 2 ? tt("grpMng.22")
    : step === 2 && needsDept && !v.department ? tt("grpMng.23")
    : step === 3 && v.membership_mode === "manual" && members.length + mods.length === 0 ? tt("grpMng.24") : null;
  const dn = derived.data ?? [];
  return (
    <View style={{ gap: 12 }}>
      {node}
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
        {STEPS.map((s, i) => <View key={s} style={{ borderRadius: 999, paddingHorizontal: 10, paddingVertical: 4, backgroundColor: step === i + 1 ? dk(th, "#0F5145", "bg") : dk(th, "#EEF3F1", "bg") }}><AppText color={step === i + 1 ? dk(th, "#FFFFFF", "fg") : dk(th, "#51635E", "fg")} style={{ fontSize: 12, lineHeight: 18 }}>{`${ltr(i + 1)}. ${s}`}</AppText></View>)}
      </View>
      {step === 1 ? (
        <Block>
          <TextField label={tt("grpMng.25")} value={v.title} onChangeText={(t) => set({ title: t })} placeholder={tt("grpMng.26")} />
          <TextField label={tt("grpMng.27")} value={v.description} onChangeText={(t) => set({ description: t })} />
        </Block>
      ) : null}
      {step === 2 ? (
        <Block>
          <SelectField label={tt("grpMng.28")} value={v.scope} onChange={(s) => { set({ scope: s, membership_mode: "manual" }); setMembers([]); setMods([]); setOwner([]); }} options={[{ value: "school", label: tt("grpMng.29", { v0: active?.schoolName ?? tt("grpMng.15") }) }, ...(canCross ? [{ value: "org", label: tt("grpMng.31", { v0: active?.orgName ?? tt("grpMng.30") }) }] : [])]} />
          <SelectField label={tt("grpMng.32")} value={v.group_type} onChange={(g) => set({ group_type: g })} options={Object.entries(GROUP_TYPE_LABEL).map(([value, label]) => ({ value, label }))} />
          {v.scope === "school" ? <SelectField label={tt("grpMng.33")} value={v.membership_mode} onChange={(m) => set({ membership_mode: m })} options={[{ value: "manual", label: tt("grpMng.34") }, { value: "derived", label: tt("grpMng.35") }]} /> : null}
          {(v.membership_mode === "derived" || v.group_type === "department") && v.scope === "school" ? <SelectField label={tt("grpMng.7")} value={v.department} onChange={(d) => set({ department: d })} options={[{ value: "", label: tt("grpMng.36") }, ...(depts.data ?? [])]} /> : null}
          <SelectField label={tt("grpMng.37")} value={v.year} onChange={(y) => set({ year: y })} options={[{ value: "", label: "—" }, ...(years.data ?? [])]} />
          <DateField label={tt("grpMng.38")} value={v.expires_at} onChange={(d) => set({ expires_at: d })} placeholder={tt("grpMng.39")} />
        </Block>
      ) : null}
      {step === 3 ? (
        <Block>
          <PeoplePick label={tt("grpMng.40")} scope={scope} value={owner} onChange={setOwner} single names={names} />
          <PeoplePick label={tt("grpMng.41")} scope={scope} exclude={owner} value={mods} onChange={setMods} names={names} />
          {v.membership_mode === "manual" ? <PeoplePick label={tt("grpMng.19")} scope={scope} exclude={[...owner, ...mods]} value={members} onChange={setMembers} names={names} />
            : <Hint>{tt("grpMng.43", { v0: ltr(dn.length), v1: dn.length ? ` (${dn.map((t) => t["full_name"]).join(tt("grpMng.42"))})` : "" })}</Hint>}
        </Block>
      ) : null}
      {step === 4 ? (
        <Block>
          <SelectField label={tt("grpMng.44")} value={v.post_policy} onChange={(p) => set({ post_policy: p })} options={[{ value: "all", label: tt("grpMng.45") }, { value: "moderators", label: tt("grpMng.46") }]} />
          <SelectField label={tt("grpMng.47")} value={v.history_policy} onChange={(h) => set({ history_policy: h })} options={[{ value: "from_join", label: tt("grpMng.48") }, { value: "full", label: tt("grpMng.49") }]} />
          <ToggleRow label={tt("grpMng.51", { v0: v.scope === "org" ? tt("grpMng.50") : "" })} on={v.allow_attachments} onChange={(a) => set({ allow_attachments: a })} />
        </Block>
      ) : null}
      {step === 5 ? (
        <Block title={tt("grpMng.21")}>
          <AppText weight="bold" style={{ fontSize: 14 }}>{`${v.title} — ${GROUP_TYPE_LABEL[v.group_type]} — ${v.scope === "school" ? active?.schoolName ?? "" : tt("grpMng.31", { v0: active?.orgName ?? "" })}`}</AppText>
          {v.description ? <Hint>{v.description}</Hint> : null}
          <Hint>{tt("grpMng.53", { v0: owner[0] ? nameOf(owner[0]) : tt("grpMng.52"), v1: mods.map(nameOf).join(tt("grpMng.42")) || "—" })}</Hint>
          <Hint>{tt("grpMng.55", { v0: v.membership_mode === "derived" ? tt("grpMng.54", { v0: ltr(dn.length) }) : `${ltr(members.length)}: ${members.map(nameOf).join(tt("grpMng.42")) || "—"}` })}</Hint>
          <Hint>{tt("grpMng.62", { v0: v.post_policy === "all" ? tt("grpMng.56") : tt("grpMng.41"), v1: v.history_policy === "full" ? tt("grpMng.57") : tt("grpMng.58"), v2: v.allow_attachments ? tt("grpMng.59") : tt("grpMng.60"), v3: v.expires_at ? tt("grpMng.61", { v0: ltr(v.expires_at) }) : "" })}</Hint>
        </Block>
      ) : null}
      {block ? <Hint>{block}</Hint> : null}
      <StaffActions>
        {step > 1 ? <StaffBtn title={tt("grpMng.63")} variant="secondary" onPress={() => setStep(step - 1)} /> : null}
        {step < 5 ? <StaffBtn title={tt("grpMng.64")} disabled={!!block} onPress={() => setStep(step + 1)} /> : (
          <StaffBtn title={busy ? tt("grpMng.65") : tt("grpMng.66")} disabled={busy} onPress={() => void run(() => createGroup({ org: active?.orgId ?? null, school: schoolScope, title: v.title, description: v.description, group_type: v.group_type, membership_mode: v.membership_mode, department: v.department || null, post_policy: v.post_policy, allow_attachments: v.allow_attachments, history_policy: v.history_policy, expires_at: v.expires_at || null, year: v.year || null, members, moderators: mods, owner: owner[0] ?? null, key }), tt("grpMng.67"), onDone)} />
        )}
      </StaffActions>
    </View>
  );
};

const RSTATUS: Record<string, string> = lazy(() => ({ open: tt("grpMng.68"), resolved: tt("grpMng.69"), dismissed: tt("grpMng.70") }));
const RTONE: Record<string, StaffTone> = { open: "amber", resolved: "mint", dismissed: "muted" };

const Reports: React.FC = () => {
  const { active } = useAuth();
  const q = useLoad(() => fetchReports(active?.schoolId ?? ""), [active?.schoolId]);
  return <StaffList loading={q.loading} error={q.error} rows={q.data} emptyTitle={tt("grpMng.71")} onRetry={q.reload} render={(r: Row) => <ReportItem key={r["id"]} r={r} onDone={q.reload} />} />;
};

const ReportItem: React.FC<{ r: Row; onDone: () => void }> = ({ r, onDone }) => {
  const [detail, setDetail] = useState<Row | null>(null);
  const [decision, setDecision] = useState("");
  const ask = useStaffAsk();
  const { busy, run, node } = useRun();
  const ok = decision.trim().length >= 3;
  const acts: [string, boolean, string][] = [["resolved", true, tt("grpMng.72")], ["resolved", false, tt("grpMng.73")], ["dismissed", false, tt("grpMng.74")]];
  return (
    <StaffRow icon={UsersRound} tone={RTONE[r["status"]]} title={tt("grpMng.75", { v0: r["reason"] })} chips={[{ label: RSTATUS[r["status"]] ?? r["status"], tone: RTONE[r["status"]] }]} lines={[dt(r["created_at"]), r["decision"] ? tt("grpMng.76", { v0: r["decision"] }) : null]}>
      {ask.node}{node}
      {!detail ? <StaffActions><StaffBtn title={tt("grpMng.77")} variant="secondary" disabled={busy} onPress={() => void run(() => reportDetail(r["id"]), tt("grpMng.78"), setDetail)} /></StaffActions> : (
        <View style={{ gap: 8 }}>
          <Hint>{`${detail["sender"] ?? ""} • ${detail["conversation_title"] ?? ""} • ${dt(detail["sent_at"])}${detail["deleted"] ? tt("grpMng.79") : ""}`}</Hint>
          <AppText style={{ fontSize: 13.5, lineHeight: 21 }}>{String(detail["body"] ?? "")}</AppText>
          {r["status"] === "open" ? (
            <>
              <TextField label={tt("grpMng.80")} value={decision} onChangeText={setDecision} />
              {!ok ? <Hint>{tt("grpMng.81")}</Hint> : null}
              <StaffActions>
                {acts.map(([s, h, l]) => <StaffBtn key={l} title={l} variant={h ? "primary" : "secondary"} disabled={busy || !ok} onPress={async () => { if (await ask.confirm(tt("grpMng.82", { l }), tt("grpMng.83"), l)) void run(() => decideReport(r["id"], s, decision.trim(), h), tt("grpMng.84"), onDone); }} />)}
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
      <ViewOnly text={tt("grpMng.85")} />
      {cur ? (
        <Block title={tt("grpMng.4")}>
          <ToggleRow label={tt("grpMng.86")} on={!!cur["staff_direct_enabled"]} onChange={() => undefined} disabled />
          <Hint>{tt("grpMng.87", { v0: ltr(cur["edit_window_minutes"]) })}</Hint>
          <Hint>{tt("grpMng.88", { v0: fam.map((r) => ROLE_AR[r] ?? r).join(tt("grpMng.42")) || "—" })}</Hint>
          <Hint>{tt("grpMng.89")}</Hint>
          <Hint>{tt("grpMng.90")}</Hint>
        </Block>
      ) : q.loading ? <Hint>{tt("grpMng.91")}</Hint> : null}
    </View>
  );
};
