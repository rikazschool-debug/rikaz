/**
 * ضبط المحادثات: الصوتيات والمرفقات، الردود المحفوظة، الرد الآلي (قواعد، تجربة، آخر التشغيلات)، سجل التغييرات.
 * مصدر الويب: src/routes/_authenticated/app/chat-settings.tsx. المفاتيح: chat_settings.view (عرض) و chat_settings.replies | autoreply | media (كتابة كل قسم).
 * الخادم (cs_admin) يعيد caps لكل قسم ويرفض بـ«صلاحية» عند عدم الاستحقاق؛ الواجهة تخفي أزرار الكتابة بحسب caps.
 * خارج النطاق: XbranchSettings (مالك المؤسسة فقط).
 */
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
import { t as tt } from "../../../i18n";
import { lazy } from "../../../i18n/wp7.lazy";

import { useTheme, type Theme } from "../../../theme/ThemeProvider";
import { dk } from "../../../theme/dk";
const ROLE_KEYS = ["principal", "vice_principal", "dept_head", "supervisor", "student_affairs", "teacher", "counselor", "nurse", "security", "guardian", "student"];
const STAFF_ROLES = ["org_owner", "principal", "vice_principal", "dept_head", "supervisor", "student_affairs", "teacher", "counselor", "nurse", "security"];
const DAYS = lazy(() => ([tt("chatSet.1"), tt("chatSet.2"), tt("chatSet.3"), tt("chatSet.4"), tt("chatSet.5"), tt("chatSet.6"), tt("chatSet.7")]));
const ENT: Record<string, string> = lazy(() => ({ settings: tt("chatSet.8"), reply: tt("chatSet.9"), rule: tt("chatSet.10") }));
const roleLabel = (r: string) => (r === "all" ? tt("chatSet.11") : ROLE_AR[r] ?? r);
const roleItems = (keys: string[]) => keys.map((k) => ({ key: k, label: roleLabel(k) }));

export const StaffChatSettings: React.FC<{ onBack: () => void }> = ({ onBack }) => {
  const { active } = useAuth();
  const org = active?.orgId ?? "";
  // useLoad لا يحتفظ برسالة الخطأ؛ نلتقط «صلاحية» (رفض الخادم) كحالة عدم استحقاق، وغيرها خطأ تحميل.
  const q = useLoad(() => (org ? csAdmin(org).then((r) => ({ r, forbidden: false }), (e) => { if (/صلاحية/.test(errorText(e, ""))) return { r: null, forbidden: true }; throw e; }) : Promise.resolve({ r: null, forbidden: false })), [org]);
  const forbidden = !!q.data?.forbidden;
  const d = q.data?.r ?? null;
  return (
    <SSubPage title={tt("chatSet.12")} subtitle={tt("chatSet.13")} onBack={onBack} refreshing={q.loading} onRefresh={q.reload}>
      <DataState loading={q.loading} error={q.error} empty={!org || forbidden || !d} emptyTitle={forbidden ? tt("chatSet.14") : tt("chatSet.15")} onRetry={q.reload}>
        {d ? (
          <View style={{ gap: 12 }}>
            {!d.caps.media && !d.caps.replies && !d.caps.autoreply ? <ViewOnly /> : null}
            <Media org={org} d={d} onSaved={q.reload} />
            <Replies org={org} d={d} onSaved={q.reload} />
            <Rules org={org} d={d} onSaved={q.reload} />
            <Block title={tt("chatSet.16")}>
              {d.log.length ? d.log.map((l, i) => <Hint key={i}>{`${ENT[l.entity] ?? l.entity} • ${l.action === "create" ? tt("chatSet.17") : tt("chatSet.18")} • ${l.actor} • ${dt(l.at)}`}</Hint>) : <Hint>{tt("chatSet.19")}</Hint>}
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
    <Block title={tt("chatSet.20")}>
      {node}
      <ToggleRow label={tt("chatSet.21")} on={s.voice} onChange={(v) => setS({ ...s, voice: v })} disabled={!can} />
      <TextField label={tt("chatSet.22")} value={s.sec} onChangeText={(v) => setS({ ...s, sec: numField(v) })} keyboardType="decimal-pad" editable={can} hint={tt("chatSet.23")} />
      <TextField label={tt("chatSet.24")} value={s.mb} onChangeText={(v) => setS({ ...s, mb: numField(v) })} keyboardType="decimal-pad" editable={can} hint={tt("chatSet.25")} />
      <ToggleRow label={tt("chatSet.26")} on={s.att} onChange={(v) => setS({ ...s, att: v })} disabled={!can} />
      {can ? <StaffActions><StaffBtn title={tt("chatSet.27")} disabled={busy || !valid} onPress={() => void run(() => csSettingsSave(org, { voice: s.voice, sec, mb, att: s.att }), tt("chatSet.28"), onSaved)} /></StaffActions> : <ViewOnly text={tt("chatSet.29")} />}
    </Block>
  );
};

const Replies: React.FC<{ org: string; d: CsAdmin; onSaved: () => void }> = ({ org, d, onSaved }) => { const th = useTheme(); 
  const [x, setX] = useState<Partial<CsReply> | null>(null);
  const { busy, run, node } = useRun();
  const save = (r: Partial<CsReply>, ok = tt("chatSet.30")) => run(() => csReplySave(org, r), ok, () => { setX(null); onSaved(); });
  return (
    <Block title={tt("chatSet.31")} hint={tt("chatSet.32")}>
      {node}
      {d.caps.replies && !x ? <StaffActions><StaffBtn title={tt("chatSet.33")} onPress={() => setX({ roles: ["all"], active: true })} /></StaffActions> : null}
      {x ? (
        <View style={{ gap: 10 }}>
          <TextField label={tt("chatSet.34")} value={x.title ?? ""} onChangeText={(v) => setX({ ...x, title: v.slice(0, 80) })} />
          <TextField label={tt("chatSet.35")} value={x.shortcut ?? ""} onChangeText={(v) => setX({ ...x, shortcut: v.replace(/\s/g, "").slice(0, 30) })} placeholder="welcome" ltr autoCapitalize="none" />
          <TextField label={tt("chatSet.36")} value={x.body ?? ""} onChangeText={(v) => setX({ ...x, body: v.slice(0, 2000) })} multiline />
          <Hint>{tt("chatSet.37")}</Hint>
          <AppText variant="label">{tt("chatSet.38")}</AppText>
          <ToggleRow label={tt("chatSet.39")} on={(x.roles ?? []).includes("all")} onChange={(v) => setX({ ...x, roles: v ? ["all"] : [] })} />
          {!(x.roles ?? []).includes("all") ? <CheckChips items={roleItems(["org_owner", ...ROLE_KEYS])} value={x.roles ?? []} onChange={(v) => setX({ ...x, roles: v })} /> : null}
          <ToggleRow label={tt("chatSet.40")} on={x.active ?? true} onChange={(v) => setX({ ...x, active: v })} />
          <StaffActions><StaffBtn title={tt("chatSet.27")} disabled={busy} onPress={() => void save(x)} /><StaffBtn title={tt("chatSet.41")} variant="ghost" onPress={() => setX(null)} /></StaffActions>
        </View>
      ) : null}
      {d.replies.map((r) => (
        <View key={r.id} style={{ gap: 4, paddingTop: 6, borderTopWidth: 1, borderTopColor: dk(th, "#EEF3F1", "line") }}>
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6, alignItems: "center" }}>
            <AppText weight="bold" style={{ fontSize: 14 }}>{r.title}</AppText><AppText color={(th.isDark ? th.x.subtitle : "#6B7F79")} style={{ fontSize: 12 }}>{`/${r.shortcut}`}</AppText>
            {!r.active ? <SBadge label={tt("chatSet.42")} tone="muted" /> : null}
          </View>
          <Hint>{r.roles.map(roleLabel).join(tt("chatSet.43"))}</Hint>
          {d.caps.replies ? <StaffActions><StaffBtn title={tt("chatSet.18")} variant="secondary" onPress={() => setX(r)} /><StaffBtn title={r.active ? tt("chatSet.44") : tt("chatSet.45")} variant="ghost" disabled={busy} onPress={() => void save({ ...r, active: !r.active })} /></StaffActions> : null}
        </View>
      ))}
      {!d.replies.length ? <Hint>{tt("chatSet.46")}</Hint> : null}
      {!d.caps.replies ? <ViewOnly text={tt("chatSet.47")} /> : null}
    </Block>
  );
};

const Rules: React.FC<{ org: string; d: CsAdmin; onSaved: () => void }> = ({ org, d, onSaved }) => { const th = useTheme(); 
  const blank: Partial<CsRule> = { kind: "welcome", school_ids: [], recipient_roles: [], priority: 100, cooldown_hours: 12, hours: { days: [0, 1, 2, 3, 4], start: "07:00", end: "14:00" }, sender_label: tt("chatSet.48"), active: false };
  const [x, setX] = useState<Partial<CsRule> | null>(null);
  const [pv, setPv] = useState({ school: d.schools[0]?.id ?? "", role: "principal", first: true, date: "", time: "" });
  const [res, setRes] = useState<{ match: boolean; rule?: string; label?: string; body?: string } | null>(null);
  const { busy, run, node } = useRun();
  const save = (r: Partial<CsRule>) => run(() => csRuleSave(org, r), tt("chatSet.49"), () => { setX(null); onSaved(); });
  const hrs = x?.hours ?? blank.hours!;
  return (
    <Block title={tt("chatSet.50")} hint={tt("chatSet.51")}>
      {node}
      {d.caps.autoreply && !x ? <StaffActions><StaffBtn title={tt("chatSet.52")} onPress={() => setX(blank)} /></StaffActions> : null}
      {x ? (
        <View style={{ gap: 10 }}>
          <TextField label={tt("chatSet.53")} value={x.name ?? ""} onChangeText={(v) => setX({ ...x, name: v.slice(0, 80) })} />
          <SelectField label={tt("chatSet.54")} value={x.kind ?? "welcome"} onChange={(v) => setX({ ...x, kind: v as CsRule["kind"] })} options={[{ value: "welcome", label: tt("chatSet.55") }, { value: "off_hours", label: tt("chatSet.56") }]} />
          <TextField label={tt("chatSet.57")} value={x.body ?? ""} onChangeText={(v) => setX({ ...x, body: v.slice(0, 1000) })} multiline />
          <TextField label={tt("chatSet.58")} value={x.sender_label ?? ""} onChangeText={(v) => setX({ ...x, sender_label: v.slice(0, 60) })} />
          <TextField label={tt("chatSet.59")} value={String(x.priority ?? 100)} onChangeText={(v) => setX({ ...x, priority: Number(numField(v)) || 0 })} keyboardType="number-pad" />
          <TextField label={tt("chatSet.60")} value={String(x.cooldown_hours ?? 12)} onChangeText={(v) => setX({ ...x, cooldown_hours: Math.min(720, Number(numField(v)) || 0) })} keyboardType="number-pad" hint={tt("chatSet.61")} />
          {d.schools.length ? <><AppText variant="label">{tt("chatSet.62")}</AppText><CheckChips items={d.schools.map((s) => ({ key: s.id, label: s.name }))} value={x.school_ids ?? []} onChange={(v) => setX({ ...x, school_ids: v })} /></> : null}
          <AppText variant="label">{tt("chatSet.63")}</AppText>
          <CheckChips items={roleItems(STAFF_ROLES)} value={x.recipient_roles ?? []} onChange={(v) => setX({ ...x, recipient_roles: v })} />
          {x.kind === "off_hours" ? (
            <View style={{ gap: 8 }}>
              <AppText variant="label">{tt("chatSet.64")}</AppText>
              <CheckChips items={DAYS.map((n, i) => ({ key: String(i), label: n }))} value={hrs.days.map(String)} onChange={(v) => setX({ ...x, hours: { ...hrs, days: v.map(Number).sort() } })} />
              <TimeField showLabel label={tt("chatSet.65")} value={hrs.start} onChange={(v) => setX({ ...x, hours: { ...hrs, start: v } })} />
              <TimeField showLabel label={tt("chatSet.66")} value={hrs.end} onChange={(v) => setX({ ...x, hours: { ...hrs, end: v } })} />
            </View>
          ) : null}
          <ToggleRow label={tt("chatSet.67")} on={x.active ?? false} onChange={(v) => setX({ ...x, active: v })} />
          <StaffActions><StaffBtn title={tt("chatSet.27")} disabled={busy} onPress={() => void save(x)} /><StaffBtn title={tt("chatSet.41")} variant="ghost" onPress={() => setX(null)} /></StaffActions>
        </View>
      ) : null}
      {d.rules.map((r) => (
        <View key={r.id} style={{ gap: 4, paddingTop: 6, borderTopWidth: 1, borderTopColor: dk(th, "#EEF3F1", "line") }}>
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6, alignItems: "center" }}>
            <AppText weight="bold" style={{ fontSize: 14 }}>{r.name}</AppText>
            <SBadge label={r.active ? tt("chatSet.67") : tt("chatSet.68")} tone={r.active ? "mint" : "muted"} />
          </View>
          <Hint>{tt("chatSet.71", { v0: r.kind === "welcome" ? tt("chatSet.69") : tt("chatSet.70"), v1: ltr(r.priority), v2: ltr(r.runs) })}</Hint>
          {d.caps.autoreply ? <StaffActions><StaffBtn title={tt("chatSet.18")} variant="secondary" onPress={() => setX(r)} /><StaffBtn title={r.active ? tt("chatSet.72") : tt("chatSet.45")} variant="ghost" disabled={busy} onPress={() => void save({ ...r, active: !r.active })} /></StaffActions> : null}
        </View>
      ))}
      {!d.rules.length ? <Hint>{tt("chatSet.73")}</Hint> : null}
      {!d.caps.autoreply ? <ViewOnly text={tt("chatSet.74")} /> : null}
      {d.caps.autoreply && d.rules.length > 0 ? (
        <SCard>
          <View style={{ gap: 10 }}>
            <AppText weight="bold" style={{ fontSize: 14 }}>{tt("chatSet.75")}</AppText>
            <SelectField label={tt("chatSet.76")} value={pv.school} onChange={(v) => setPv({ ...pv, school: v })} options={d.schools.map((s) => ({ value: s.id, label: s.name }))} />
            <SelectField label={tt("chatSet.77")} value={pv.role} onChange={(v) => setPv({ ...pv, role: v })} options={STAFF_ROLES.map((r) => ({ value: r, label: roleLabel(r) }))} />
            <ToggleRow label={tt("chatSet.78")} on={pv.first} onChange={(v) => setPv({ ...pv, first: v })} />
            <DateField label={tt("chatSet.79")} value={pv.date} onChange={(v) => setPv({ ...pv, date: v })} placeholder={tt("chatSet.80")} />
            <TimeField showLabel label={tt("chatSet.81")} value={pv.time} onChange={(v) => setPv({ ...pv, time: v })} optional />
            <StaffActions><StaffBtn title={tt("chatSet.82")} variant="secondary" disabled={busy} onPress={() => void run(() => csRulePreview(org, pv.school, pv.role, pv.first, pv.date ? new Date(`${pv.date}T${pv.time || "12:00"}:00+03:00`).toISOString() : null), tt("chatSet.83"), setRes)} /></StaffActions>
            {res ? <AppText style={{ fontSize: 13.5, lineHeight: 21 }}>{res.match ? tt("chatSet.84", { rule: String(res.rule), label: String(res.label), body: String(res.body) }) : tt("chatSet.85")}</AppText> : null}
          </View>
        </SCard>
      ) : null}
      {d.runs.length > 0 ? <View style={{ gap: 2 }}><AppText weight="bold" style={{ fontSize: 13.5 }}>{tt("chatSet.86")}</AppText>{d.runs.map((r, i) => <Hint key={i}>{`${dt(r.at)} — ${r.rule}: ${r.result === "sent" ? tt("chatSet.87") : r.result}`}</Hint>)}</View> : null}
    </Block>
  );
};
