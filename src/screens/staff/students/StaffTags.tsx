/** الوسوم (إدارة). مصدر الويب: src/routes/_authenticated/app/tags.tsx + components/people/tags-admin.tsx.
 *  الصلاحيات: pp_caps.view (الاطلاع على القاموس)، pp_caps.tags_manage (إضافة/تعديل/تعطيل) — الخادم يحدد (pp_caps / pp_tag_list / pp_tag_save). */
import React, { useState } from "react";
import { View } from "react-native";
import { Pin } from "../../../lib/icons";
import { AppText, Notice, TextField } from "../../../components/ui";
import { SCard, SSection, SSubPage } from "../../../components/student/SKit";
import { SelectField } from "../../../components/SelectField";
import { StaffActions, StaffBtn, StaffList, StaffRow, useRunner } from "../../../components/staff/StaffKit";
import { fetchPpCaps, fetchSchoolOrg, fetchTags, KIND_LABEL, saveTag, TAG_COLORS, type PersonKind, type Tag } from "../../../api/staff-students";
import { useAuth } from "../../../hooks/useAuth";
import { useLoad } from "../../../hooks/useLoad";
import { Sheet, TagChip, Toggle } from "./kit";
import { useTheme, useThemedStyles, type Theme } from "../../../theme/ThemeProvider";

import { tr } from "../../../i18n/tr";
const KINDS3: PersonKind[] = ["student", "teacher", "guardian"];
const KINDS4: PersonKind[] = ["teacher", "employee", "student", "guardian"];
type Draft = { id: string | null; name: string; color: string; kinds: PersonKind[]; active: boolean };

export const StaffTags: React.FC<{ onBack: () => void }> = ({ onBack }) => { const th = useTheme(); 
  const { active } = useAuth();
  const school = active?.schoolId ?? "";
  const caps = useLoad(() => (school ? fetchPpCaps(school).catch(() => null) : Promise.resolve(null)), [school]);
  const org = useLoad(() => (school ? fetchSchoolOrg(school).catch(() => null) : Promise.resolve(null)), [school]);
  const view = !!caps.data?.view;
  const tags = useLoad<Tag[]>(() => (org.data && view ? fetchTags(org.data) : Promise.resolve([])), [org.data, view]);
  const [d, setD] = useState<Draft | null>(null);
  const { busy, run, node } = useRunner();
  const sub = tr("wp5.StaffTags.1");
  if (caps.loading || org.loading) return <SSubPage title={tr("wp5.StaffTags.2")} subtitle={sub} onBack={onBack}><StaffList loading error={false} rows={[]} emptyTitle="" onRetry={() => undefined} render={() => null} /></SSubPage>;
  if (!active || !school || !view) return <SSubPage title={tr("wp5.StaffTags.2")} onBack={onBack}><Notice tone="warning">{tr("wp5.StaffTags.3")}</Notice></SSubPage>;
  const manage = !!caps.data?.tags_manage && !!org.data;
  const save = (x: Draft, after?: () => void) => run(() => saveTag(org.data!, x), tr("wp5.StaffTags.4"), () => { after?.(); tags.reload(); });
  return (
    <SSubPage title={tr("wp5.StaffTags.2")} subtitle={sub} onBack={onBack} refreshing={tags.loading} onRefresh={tags.reload}>
      {node}
      {!manage ? <Notice tone="info">{tr("wp5.StaffTags.5")}</Notice> : null}
      <StaffList loading={tags.loading} error={tags.error} rows={[0]} emptyTitle="" onRetry={tags.reload} render={() => (
        <View key="g" style={{ gap: 12 }}>
          {KINDS3.map((k) => {
            const list = (tags.data ?? []).filter((t) => t.kinds.includes(k));
            return (
              <SCard key={k}>
                <AppText weight="extrabold" color={th.s.ink} style={{ fontSize: 14.5, lineHeight: 22 }}>{tr("wp5.StaffTags.6", { v0: KIND_LABEL[k], length: list.length })}</AppText>
                {list.length ? list.map((t) => (
                  <View key={t.id} style={{ flexDirection: "row", alignItems: "center", gap: 8, marginTop: 6 }}>
                    <TagChip tag={t} />
                    {!t.active ? <AppText color={th.x.subtitle} style={{ fontSize: 11.5 }}>{tr("wp5.StaffTags.7")}</AppText> : null}
                    <AppText color={th.x.subtitle} style={{ fontSize: 12, marginStart: "auto" }}>{tr("wp5.StaffTags.8", { v0: t.uses ?? 0 })}</AppText>
                  </View>
                )) : <AppText color={th.x.subtitle} style={{ fontSize: 12.5, marginTop: 6 }}>{tr("wp5.StaffTags.9")}</AppText>}
              </SCard>
            );
          })}
        </View>
      )} />
      {manage ? (
        <>
          <SSection title={tr("wp5.StaffTags.2")} end={<StaffBtn title={tr("wp5.StaffTags.10")} onPress={() => setD({ id: null, name: "", color: "blue", kinds: [...KINDS4], active: true })} />} />
          <AppText color={th.x.subtitle} style={{ fontSize: 12, lineHeight: 18 }}>{tr("wp5.StaffTags.11")}</AppText>
          {(tags.data ?? []).map((t) => (
            <StaffRow key={t.id} icon={Pin} tone={t.active ? "mint" : "muted"} title={t.name} lines={[tr("wp5.StaffTags.16", { v0: t.kinds.map((k) => KIND_LABEL[k]).join(tr("wp5.StaffTags.15")), v1: t.uses ?? 0 })]} chips={t.active ? [] : [{ label: tr("wp5.StaffTags.7") }]}>
              <StaffActions>
                <StaffBtn title={tr("wp5.StaffTags.12")} variant="secondary" onPress={() => setD({ id: t.id, name: t.name, color: t.color, kinds: t.kinds, active: t.active })} />
                <StaffBtn title={t.active ? tr("wp5.StaffTags.13") : tr("wp5.StaffTags.14")} variant="ghost" disabled={busy} onPress={() => void save({ id: t.id, name: t.name, color: t.color, kinds: t.kinds, active: !t.active })} />
              </StaffActions>
            </StaffRow>
          ))}
          {(tags.data ?? []).length === 0 ? <AppText color={th.x.subtitle} style={{ fontSize: 13 }}>{tr("wp5.StaffTags.9")}</AppText> : null}
        </>
      ) : null}
      <Sheet visible={!!d} title={d?.id ? tr("wp5.StaffTags.25") : tr("wp5.StaffTags.26")} onClose={() => setD(null)} tall>
        {d ? (<>
          <TextField label={tr("wp5.StaffTags.17")} value={d.name} maxLength={40} onChangeText={(v) => setD({ ...d, name: v })} />
          <SelectField label={tr("wp5.StaffTags.18")} value={d.color} options={TAG_COLORS.map((c) => ({ value: c.key, label: c.label }))} onChange={(v) => setD({ ...d, color: v })} />
          <AppText weight="bold" color={th.s.ink} style={{ fontSize: 13 }}>{tr("wp5.StaffTags.19")}</AppText>
          {KINDS4.map((k) => <Toggle key={k} label={KIND_LABEL[k]} on={d.kinds.includes(k)} onChange={(on) => setD({ ...d, kinds: on ? [...d.kinds, k] : d.kinds.filter((x) => x !== k) })} />)}
          <Toggle label={tr("wp5.StaffTags.20")} on={d.active} onChange={(on) => setD({ ...d, active: on })} />
          <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}><AppText color={th.x.subtitle} style={{ fontSize: 12 }}>{tr("wp5.StaffTags.21")}</AppText><TagChip tag={{ name: d.name || tr("wp5.StaffTags.22"), color: d.color }} /></View>
          <StaffActions>
            <StaffBtn title={busy ? "…" : tr("wp5.StaffTags.23")} disabled={busy || !d.name.trim() || !d.kinds.length} onPress={() => void save(d, () => setD(null))} />
            <StaffBtn title={tr("wp5.StaffTags.24")} variant="secondary" onPress={() => setD(null)} />
          </StaffActions>
        </>) : null}
      </Sheet>
    </SSubPage>
  );
};
