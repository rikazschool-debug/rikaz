/**
 * ضبط المحادثات: الصوتيات والمرفقات، الردود المحفوظة، الرد الآلي (قواعد، تجربة، آخر التشغيلات)، سجل التغييرات.
 * مصدر الويب: src/routes/_authenticated/app/chat-settings.tsx. المفاتيح: chat_settings.view (عرض) و chat_settings.replies | autoreply | media (كتابة كل قسم).
 * الخادم (cs_admin) يعيد caps لكل قسم ويرفض بـ«صلاحية» عند عدم الاستحقاق؛ الواجهة تخفي أزرار الكتابة بحسب caps.
 * خارج النطاق: XbranchSettings (مالك المؤسسة فقط).
 */
import React, { useState } from "react";
import { View } from "react-native";
import { SBadge, SCard, SSubPage } from "../../../components/student/SKit";
import { AppText, TextField } from "../../../components/ui";
import { DateField } from "../../../components/DateField";
import { TimeField } from "../../../components/TimeField";
import { SelectField } from "../../../components/SelectField";
import { StaffActions, StaffBtn } from "../../../components/staff/StaffKit";
import { DataState } from "../../../components/StudentKit";
import { useAuth } from "../../../hooks/useAuth";
import { useLoad, errorText } from "../../../hooks/useLoad";
import { ROLE_AR, csAdmin, csReplySave, csRulePreview, csRuleSave, csSettingsSave, type CsAdmin, type CsReply, type CsRule } from "../../../api/staff-comm";
import { Block, CheckChips, Hint, ToggleRow, ViewOnly, dt, ltr, numField, useRun } from "./common";

const ROLE_KEYS = ["principal", "vice_principal", "dept_head", "supervisor", "student_affairs", "teacher", "counselor", "nurse", "security", "guardian", "student"];
const STAFF_ROLES = ["org_owner", "principal", "vice_principal", "dept_head", "supervisor", "student_affairs", "teacher", "counselor", "nurse", "security"];
const DAYS = ["الأحد", "الاثنين", "الثلاثاء", "الأربعاء", "الخميس", "الجمعة", "السبت"];
const ENT: Record<string, string> = { settings: "إعدادات الصوت والمرفقات", reply: "رد محفوظ", rule: "رد آلي" };
const roleLabel = (r: string) => (r === "all" ? "الجميع" : ROLE_AR[r] ?? r);
const roleItems = (keys: string[]) => keys.map((k) => ({ key: k, label: roleLabel(k) }));

export const StaffChatSettings: React.FC<{ onBack: () => void }> = ({ onBack }) => {
  const { active } = useAuth();
  const org = active?.orgId ?? "";
  // useLoad لا يحتفظ برسالة الخطأ؛ نلتقط «صلاحية» (رفض الخادم) كحالة عدم استحقاق، وغيرها خطأ تحميل.
  const q = useLoad(() => (org ? csAdmin(org).then((r) => ({ r, forbidden: false }), (e) => { if (/صلاحية/.test(errorText(e, ""))) return { r: null, forbidden: true }; throw e; }) : Promise.resolve({ r: null, forbidden: false })), [org]);
  const forbidden = !!q.data?.forbidden;
  const d = q.data?.r ?? null;
  return (
    <SSubPage title="ضبط المحادثات" subtitle="إعدادات مؤسستك فقط. هذه الصلاحية لا تتيح قراءة المحادثات الخاصة أو ملفاتها." onBack={onBack} refreshing={q.loading} onRefresh={q.reload}>
      <DataState loading={q.loading} error={q.error} empty={!org || forbidden || !d} emptyTitle={forbidden ? "لا تملك صلاحية لهذه الصفحة" : "اختر مدرسة من شريط السياق أولًا"} onRetry={q.reload}>
        {d ? (
          <View style={{ gap: 12 }}>
            {!d.caps.media && !d.caps.replies && !d.caps.autoreply ? <ViewOnly /> : null}
            <Media org={org} d={d} onSaved={q.reload} />
            <Replies org={org} d={d} onSaved={q.reload} />
            <Rules org={org} d={d} onSaved={q.reload} />
            <Block title="سجل تغييرات الإعدادات">
              {d.log.length ? d.log.map((l, i) => <Hint key={i}>{`${ENT[l.entity] ?? l.entity} • ${l.action === "create" ? "إضافة" : "تعديل"} • ${l.actor} • ${dt(l.at)}`}</Hint>) : <Hint>لا تغييرات بعد.</Hint>}
            </Block>
          </View>
        ) : null}
      </DataState>
    </SSubPage>
  );
};

const Media: React.FC<{ org: string; d: CsAdmin; onSaved: () => void }> = ({ org, d, onSaved }) => {
  const [s, setS] = useState({ voice: d.settings.voice_enabled, sec: String(d.settings.voice_max_sec), mb: String(+(d.settings.voice_max_bytes / 1048576).toFixed(1)), att: d.settings.attachments_enabled });
  const { busy, run, node } = useRun();
  const can = d.caps.media;
  const sec = Number(s.sec), mb = Number(s.mb);
  const valid = sec >= 5 && sec <= 600 && mb >= 0.1 && mb <= 20;
  return (
    <Block title="الرسائل الصوتية والمرفقات">
      {node}
      <ToggleRow label="تفعيل الرسائل الصوتية" on={s.voice} onChange={(v) => setS({ ...s, voice: v })} disabled={!can} />
      <TextField label="أقصى مدة (ثانية)" value={s.sec} onChangeText={(v) => setS({ ...s, sec: numField(v) })} keyboardType="decimal-pad" editable={can} hint="من 5 إلى 600" />
      <TextField label="أقصى حجم (م.ب)" value={s.mb} onChangeText={(v) => setS({ ...s, mb: numField(v) })} keyboardType="decimal-pad" editable={can} hint="من 0.1 إلى 20" />
      <ToggleRow label="السماح بالمرفقات" on={s.att} onChange={(v) => setS({ ...s, att: v })} disabled={!can} />
      {can ? <StaffActions><StaffBtn title="حفظ" disabled={busy || !valid} onPress={() => void run(() => csSettingsSave(org, { voice: s.voice, sec, mb, att: s.att }), "حُفظت الإعدادات", onSaved)} /></StaffActions> : <ViewOnly text="تعديل الصوتيات والمرفقات يحتاج صلاحية ضبط الوسائط." />}
    </Block>
  );
};

const Replies: React.FC<{ org: string; d: CsAdmin; onSaved: () => void }> = ({ org, d, onSaved }) => {
  const [x, setX] = useState<Partial<CsReply> | null>(null);
  const { busy, run, node } = useRun();
  const save = (r: Partial<CsReply>, ok = "حُفظ الرد") => run(() => csReplySave(org, r), ok, () => { setX(null); onSaved(); });
  return (
    <Block title="الردود المحفوظة" hint="يكتب المستخدم / في مربع الرسالة لاختيارها">
      {node}
      {d.caps.replies && !x ? <StaffActions><StaffBtn title="+ رد جديد" onPress={() => setX({ roles: ["all"], active: true })} /></StaffActions> : null}
      {x ? (
        <View style={{ gap: 10 }}>
          <TextField label="العنوان" value={x.title ?? ""} onChangeText={(v) => setX({ ...x, title: v.slice(0, 80) })} />
          <TextField label="الاختصار (فريد داخل المؤسسة)" value={x.shortcut ?? ""} onChangeText={(v) => setX({ ...x, shortcut: v.replace(/\s/g, "").slice(0, 30) })} placeholder="welcome" ltr autoCapitalize="none" />
          <TextField label="نص الرد (نص عادي فقط)" value={x.body ?? ""} onChangeText={(v) => setX({ ...x, body: v.slice(0, 2000) })} multiline />
          <Hint>{"اكتب {الاسم} ليُستبدل باسم الموظف المرسِل، أو {الاسم_الأول} لاسمه الأول فقط."}</Hint>
          <AppText variant="label">الفئات التي تستخدمه</AppText>
          <ToggleRow label="جميع الفئات" on={(x.roles ?? []).includes("all")} onChange={(v) => setX({ ...x, roles: v ? ["all"] : [] })} />
          {!(x.roles ?? []).includes("all") ? <CheckChips items={roleItems(["org_owner", ...ROLE_KEYS])} value={x.roles ?? []} onChange={(v) => setX({ ...x, roles: v })} /> : null}
          <ToggleRow label="نشط" on={x.active ?? true} onChange={(v) => setX({ ...x, active: v })} />
          <StaffActions><StaffBtn title="حفظ" disabled={busy} onPress={() => void save(x)} /><StaffBtn title="إلغاء" variant="ghost" onPress={() => setX(null)} /></StaffActions>
        </View>
      ) : null}
      {d.replies.map((r) => (
        <View key={r.id} style={{ gap: 4, paddingTop: 6, borderTopWidth: 1, borderTopColor: "#EEF3F1" }}>
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6, alignItems: "center" }}>
            <AppText weight="bold" style={{ fontSize: 14 }}>{r.title}</AppText><AppText color="#6B7F79" style={{ fontSize: 12 }}>{`/${r.shortcut}`}</AppText>
            {!r.active ? <SBadge label="معطل" tone="muted" /> : null}
          </View>
          <Hint>{r.roles.map(roleLabel).join("، ")}</Hint>
          {d.caps.replies ? <StaffActions><StaffBtn title="تعديل" variant="secondary" onPress={() => setX(r)} /><StaffBtn title={r.active ? "تعطيل" : "تفعيل"} variant="ghost" disabled={busy} onPress={() => void save({ ...r, active: !r.active })} /></StaffActions> : null}
        </View>
      ))}
      {!d.replies.length ? <Hint>لا ردود محفوظة بعد.</Hint> : null}
      {!d.caps.replies ? <ViewOnly text="إدارة الردود المحفوظة تحتاج صلاحية الردود." /> : null}
    </Block>
  );
};

const Rules: React.FC<{ org: string; d: CsAdmin; onSaved: () => void }> = ({ org, d, onSaved }) => {
  const blank: Partial<CsRule> = { kind: "welcome", school_ids: [], recipient_roles: [], priority: 100, cooldown_hours: 12, hours: { days: [0, 1, 2, 3, 4], start: "07:00", end: "14:00" }, sender_label: "رد آلي — إدارة المدرسة", active: false };
  const [x, setX] = useState<Partial<CsRule> | null>(null);
  const [pv, setPv] = useState({ school: d.schools[0]?.id ?? "", role: "principal", first: true, date: "", time: "" });
  const [res, setRes] = useState<{ match: boolean; rule?: string; label?: string; body?: string } | null>(null);
  const { busy, run, node } = useRun();
  const save = (r: Partial<CsRule>) => run(() => csRuleSave(org, r), "حُفظت القاعدة", () => { setX(null); onSaved(); });
  const hrs = x?.hours ?? blank.hours!;
  return (
    <Block title="الرد الآلي" hint="للمحادثات الخاصة فقط، متوقف افتراضيًا، ولا يعمل بأثر رجعي">
      {node}
      {d.caps.autoreply && !x ? <StaffActions><StaffBtn title="+ قاعدة جديدة" onPress={() => setX(blank)} /></StaffActions> : null}
      {x ? (
        <View style={{ gap: 10 }}>
          <TextField label="اسم القاعدة" value={x.name ?? ""} onChangeText={(v) => setX({ ...x, name: v.slice(0, 80) })} />
          <SelectField label="النوع" value={x.kind ?? "welcome"} onChange={(v) => setX({ ...x, kind: v as CsRule["kind"] })} options={[{ value: "welcome", label: "رسالة استقبال لمحادثة خاصة جديدة" }, { value: "off_hours", label: "رسالة خارج ساعات العمل" }]} />
          <TextField label="نص الرد" value={x.body ?? ""} onChangeText={(v) => setX({ ...x, body: v.slice(0, 1000) })} multiline />
          <TextField label="الاسم الظاهر" value={x.sender_label ?? ""} onChangeText={(v) => setX({ ...x, sender_label: v.slice(0, 60) })} />
          <TextField label="الأولوية (الأصغر أولًا)" value={String(x.priority ?? 100)} onChangeText={(v) => setX({ ...x, priority: Number(numField(v)) || 0 })} keyboardType="number-pad" />
          <TextField label="مهلة التكرار (ساعة)" value={String(x.cooldown_hours ?? 12)} onChangeText={(v) => setX({ ...x, cooldown_hours: Math.min(720, Number(numField(v)) || 0) })} keyboardType="number-pad" hint="من 1 إلى 720" />
          {d.schools.length ? <><AppText variant="label">المدارس (بلا تحديد = الكل)</AppText><CheckChips items={d.schools.map((s) => ({ key: s.id, label: s.name }))} value={x.school_ids ?? []} onChange={(v) => setX({ ...x, school_ids: v })} /></> : null}
          <AppText variant="label">الجهة المستقبلة (بلا تحديد = كل الموظفين)</AppText>
          <CheckChips items={roleItems(STAFF_ROLES)} value={x.recipient_roles ?? []} onChange={(v) => setX({ ...x, recipient_roles: v })} />
          {x.kind === "off_hours" ? (
            <View style={{ gap: 8 }}>
              <AppText variant="label">ساعات العمل (توقيت الرياض)</AppText>
              <CheckChips items={DAYS.map((n, i) => ({ key: String(i), label: n }))} value={hrs.days.map(String)} onChange={(v) => setX({ ...x, hours: { ...hrs, days: v.map(Number).sort() } })} />
              <TimeField showLabel label="بداية الدوام" value={hrs.start} onChange={(v) => setX({ ...x, hours: { ...hrs, start: v } })} />
              <TimeField showLabel label="نهاية الدوام" value={hrs.end} onChange={(v) => setX({ ...x, hours: { ...hrs, end: v } })} />
            </View>
          ) : null}
          <ToggleRow label="مفعّلة" on={x.active ?? false} onChange={(v) => setX({ ...x, active: v })} />
          <StaffActions><StaffBtn title="حفظ" disabled={busy} onPress={() => void save(x)} /><StaffBtn title="إلغاء" variant="ghost" onPress={() => setX(null)} /></StaffActions>
        </View>
      ) : null}
      {d.rules.map((r) => (
        <View key={r.id} style={{ gap: 4, paddingTop: 6, borderTopWidth: 1, borderTopColor: "#EEF3F1" }}>
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6, alignItems: "center" }}>
            <AppText weight="bold" style={{ fontSize: 14 }}>{r.name}</AppText>
            <SBadge label={r.active ? "مفعّلة" : "متوقفة"} tone={r.active ? "mint" : "muted"} />
          </View>
          <Hint>{`${r.kind === "welcome" ? "استقبال" : "خارج الدوام"} • أولوية ${ltr(r.priority)} • ${ltr(r.runs)} تشغيل`}</Hint>
          {d.caps.autoreply ? <StaffActions><StaffBtn title="تعديل" variant="secondary" onPress={() => setX(r)} /><StaffBtn title={r.active ? "إيقاف" : "تفعيل"} variant="ghost" disabled={busy} onPress={() => void save({ ...r, active: !r.active })} /></StaffActions> : null}
        </View>
      ))}
      {!d.rules.length ? <Hint>لا قواعد بعد — الرد الآلي متوقف.</Hint> : null}
      {!d.caps.autoreply ? <ViewOnly text="إدارة الرد الآلي تحتاج صلاحية الرد الآلي." /> : null}
      {d.caps.autoreply && d.rules.length > 0 ? (
        <SCard>
          <View style={{ gap: 10 }}>
            <AppText weight="bold" style={{ fontSize: 14 }}>تجربة القواعد (لا تُرسل أي رسالة)</AppText>
            <SelectField label="المدرسة" value={pv.school} onChange={(v) => setPv({ ...pv, school: v })} options={d.schools.map((s) => ({ value: s.id, label: s.name }))} />
            <SelectField label="الجهة المستقبلة" value={pv.role} onChange={(v) => setPv({ ...pv, role: v })} options={STAFF_ROLES.map((r) => ({ value: r, label: roleLabel(r) }))} />
            <ToggleRow label="أول رسالة في المحادثة" on={pv.first} onChange={(v) => setPv({ ...pv, first: v })} />
            <DateField label="تاريخ التجربة (اختياري)" value={pv.date} onChange={(v) => setPv({ ...pv, date: v })} placeholder="الآن" />
            <TimeField showLabel label="وقت التجربة (توقيت الرياض)" value={pv.time} onChange={(v) => setPv({ ...pv, time: v })} optional />
            <StaffActions><StaffBtn title="تجربة" variant="secondary" disabled={busy} onPress={() => void run(() => csRulePreview(org, pv.school, pv.role, pv.first, pv.date ? new Date(`${pv.date}T${pv.time || "12:00"}:00+03:00`).toISOString() : null), "تمت التجربة", setRes)} /></StaffActions>
            {res ? <AppText style={{ fontSize: 13.5, lineHeight: 21 }}>{res.match ? `تنطبق «${res.rule}» — يظهر باسم «${res.label}»: ${res.body}` : "لا تنطبق أي قاعدة مفعّلة."}</AppText> : null}
          </View>
        </SCard>
      ) : null}
      {d.runs.length > 0 ? <View style={{ gap: 2 }}><AppText weight="bold" style={{ fontSize: 13.5 }}>آخر التشغيلات</AppText>{d.runs.map((r, i) => <Hint key={i}>{`${dt(r.at)} — ${r.rule}: ${r.result === "sent" ? "أُرسل" : r.result}`}</Hint>)}</View> : null}
    </Block>
  );
};
