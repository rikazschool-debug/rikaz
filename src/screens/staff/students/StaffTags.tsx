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
import { T } from "../../../theme/teacher";

const KINDS3: PersonKind[] = ["student", "teacher", "guardian"];
const KINDS4: PersonKind[] = ["teacher", "employee", "student", "guardian"];
type Draft = { id: string | null; name: string; color: string; kinds: PersonKind[]; active: boolean };

export const StaffTags: React.FC<{ onBack: () => void }> = ({ onBack }) => {
  const { active } = useAuth();
  const school = active?.schoolId ?? "";
  const caps = useLoad(() => (school ? fetchPpCaps(school).catch(() => null) : Promise.resolve(null)), [school]);
  const org = useLoad(() => (school ? fetchSchoolOrg(school).catch(() => null) : Promise.resolve(null)), [school]);
  const view = !!caps.data?.view;
  const tags = useLoad<Tag[]>(() => (org.data && view ? fetchTags(org.data) : Promise.resolve([])), [org.data, view]);
  const [d, setD] = useState<Draft | null>(null);
  const { busy, run, node } = useRunner();
  const sub = "وسوم داخلية للطلاب والمعلمين وأولياء الأمور — لا تمنح صلاحيات ولا تظهر لصاحب الحساب.";
  if (caps.loading || org.loading) return <SSubPage title="الوسوم" subtitle={sub} onBack={onBack}><StaffList loading error={false} rows={[]} emptyTitle="" onRetry={() => undefined} render={() => null} /></SSubPage>;
  if (!active || !school || !view) return <SSubPage title="الوسوم" onBack={onBack}><Notice tone="warning">لا تملك صلاحية الاطلاع على هذا القسم.</Notice></SSubPage>;
  const manage = !!caps.data?.tags_manage && !!org.data;
  const save = (x: Draft, after?: () => void) => run(() => saveTag(org.data!, x), "حُفظ الوسم", () => { after?.(); tags.reload(); });
  return (
    <SSubPage title="الوسوم" subtitle={sub} onBack={onBack} refreshing={tags.loading} onRefresh={tags.reload}>
      {node}
      {!manage ? <Notice tone="info">عرض فقط.</Notice> : null}
      <StaffList loading={tags.loading} error={tags.error} rows={[0]} emptyTitle="" onRetry={tags.reload} render={() => (
        <View key="g" style={{ gap: 12 }}>
          {KINDS3.map((k) => {
            const list = (tags.data ?? []).filter((t) => t.kinds.includes(k));
            return (
              <SCard key={k}>
                <AppText weight="extrabold" color={T.ink} style={{ fontSize: 14.5, lineHeight: 22 }}>{`وسوم ${KIND_LABEL[k]} (${list.length})`}</AppText>
                {list.length ? list.map((t) => (
                  <View key={t.id} style={{ flexDirection: "row", alignItems: "center", gap: 8, marginTop: 6 }}>
                    <TagChip tag={t} />
                    {!t.active ? <AppText color="#6B7F79" style={{ fontSize: 11.5 }}>معطل</AppText> : null}
                    <AppText color="#6B7F79" style={{ fontSize: 12, marginStart: "auto" }}>{`${t.uses ?? 0} إسناد`}</AppText>
                  </View>
                )) : <AppText color="#6B7F79" style={{ fontSize: 12.5, marginTop: 6 }}>لا وسوم بعد.</AppText>}
              </SCard>
            );
          })}
        </View>
      )} />
      {manage ? (
        <>
          <SSection title="الوسوم" end={<StaffBtn title="+ وسم جديد" onPress={() => setD({ id: null, name: "", color: "blue", kinds: [...KINDS4], active: true })} />} />
          <AppText color="#6B7F79" style={{ fontSize: 12, lineHeight: 18 }}>معلومات داخلية لا تمنح صلاحيات ولا تظهر لصاحب الحساب.</AppText>
          {(tags.data ?? []).map((t) => (
            <StaffRow key={t.id} icon={Pin} tone={t.active ? "mint" : "muted"} title={t.name} lines={[`${t.kinds.map((k) => KIND_LABEL[k]).join("، ")} · ${t.uses ?? 0} إسناد`]} chips={t.active ? [] : [{ label: "معطل" }]}>
              <StaffActions>
                <StaffBtn title="تعديل" variant="secondary" onPress={() => setD({ id: t.id, name: t.name, color: t.color, kinds: t.kinds, active: t.active })} />
                <StaffBtn title={t.active ? "تعطيل" : "تفعيل"} variant="ghost" disabled={busy} onPress={() => void save({ id: t.id, name: t.name, color: t.color, kinds: t.kinds, active: !t.active })} />
              </StaffActions>
            </StaffRow>
          ))}
          {(tags.data ?? []).length === 0 ? <AppText color="#6B7F79" style={{ fontSize: 13 }}>لا وسوم بعد.</AppText> : null}
        </>
      ) : null}
      <Sheet visible={!!d} title={d?.id ? "تعديل الوسم" : "وسم جديد"} onClose={() => setD(null)} tall>
        {d ? (<>
          <TextField label="اسم الوسم" value={d.name} maxLength={40} onChangeText={(v) => setD({ ...d, name: v })} />
          <SelectField label="اللون" value={d.color} options={TAG_COLORS.map((c) => ({ value: c.key, label: c.label }))} onChange={(v) => setD({ ...d, color: v })} />
          <AppText weight="bold" color={T.ink} style={{ fontSize: 13 }}>يُستخدم مع</AppText>
          {KINDS4.map((k) => <Toggle key={k} label={KIND_LABEL[k]} on={d.kinds.includes(k)} onChange={(on) => setD({ ...d, kinds: on ? [...d.kinds, k] : d.kinds.filter((x) => x !== k) })} />)}
          <Toggle label="نشط (المعطل لا يُسند من جديد ويبقى السابق)" on={d.active} onChange={(on) => setD({ ...d, active: on })} />
          <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}><AppText color="#6B7F79" style={{ fontSize: 12 }}>معاينة:</AppText><TagChip tag={{ name: d.name || "وسم", color: d.color }} /></View>
          <StaffActions>
            <StaffBtn title={busy ? "…" : "حفظ"} disabled={busy || !d.name.trim() || !d.kinds.length} onPress={() => void save(d, () => setD(null))} />
            <StaffBtn title="إلغاء" variant="secondary" onPress={() => setD(null)} />
          </StaffActions>
        </>) : null}
      </Sheet>
    </SSubPage>
  );
};
