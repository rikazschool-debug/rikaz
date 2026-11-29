import React, { useEffect, useMemo, useState } from "react";
import { ActivityIndicator, Linking, Modal, Pressable, ScrollView, StyleSheet, View } from "react-native";
import { CalendarDays, Check, ChevronLeft, Paperclip, Search, Trash2, Users, X } from "../../../lib/icons";
import { AppText, Notice, TextField } from "../../../components/ui";
import { SelectField, type SelectOption } from "../../../components/SelectField";
import { StaffBtn as Button, useRunner } from "../../../components/staff/StaffKit";
import { useLoad } from "../../../hooks/useLoad";
import { signedFileUrl } from "../../../api/family";
import { pickDocuments } from "../../shared/ChatMedia";
import {
  ACTIONS, fetchAdmEvents, fetchAdminFiles, peoplePick, peoplePickByIds, peoplePickFacets, peoplePickTask, peoplePickTaskFacets,
  removeAdminFile, uploadAdminFile, fmtTs, rolesLabel, PERSON_ROLE,
  type AdminFile, type Person, type PickPurpose,
} from "../../../api/staff-admin";
import { T } from "../../../theme/teacher";

/** أدوات مشتركة لشاشات قسم الإدارة، مبنية على نفس مكوّنات الكادر وبنفس منطق منصة ركاز. */

export const AdmTabs: React.FC<{ tabs: readonly string[][]; tab: string; onPick: (t: string) => void }> = ({ tabs, tab, onPick }) => (
  <View style={st.tabs}>
    {tabs.map(([k, l]) => (
      <Pressable key={k} accessibilityRole="button" accessibilityState={{ selected: tab === k }} onPress={() => onPick(k)} style={[st.tab, tab === k && st.tabOn]}>
        <AppText weight="bold" color={tab === k ? "#FFFFFF" : "#34544C"} style={{ fontSize: 13 }}>{l}</AppText>
      </Pressable>
    ))}
  </View>
);

export const FilterSelect: React.FC<{ label: string; value: string; options: SelectOption[]; onChange: (v: string) => void }> = (p) => (
  <SelectField label={p.label} value={p.value} options={p.options} onChange={p.onChange} placeholder="الكل" />
);

export const Pager: React.FC<{ page: number; total: number; onPage: (n: number) => void; size?: number }> = ({ page, total, onPage, size = 25 }) => {
  if (total <= size) return null;
  const last = Math.ceil(total / size) - 1;
  return (
    <View style={st.pager}>
      <Button title="السابق" variant="secondary" disabled={page === 0} onPress={() => onPage(page - 1)} />
      <AppText color={T.text2} style={{ fontSize: 13 }}>{`صفحة ${page + 1} من ${last + 1} (${total})`}</AppText>
      <Button title="التالي" variant="secondary" disabled={page >= last} onPress={() => onPage(page + 1)} />
    </View>
  );
};

/** سجل الأحداث (adm_events) كما في صفحات التفاصيل على المنصة. */
export const Timeline: React.FC<{ entity: string; id: string; reloadKey?: unknown }> = ({ entity, id, reloadKey }) => {
  const q = useLoad(() => fetchAdmEvents(entity, id), [entity, id, reloadKey]);
  if (q.loading) return <ActivityIndicator color="#0F5145" />;
  if (q.error) return <Notice tone="error">تعذّر تحميل السجل</Notice>;
  if (!q.data?.length) return <AppText color={T.text2} style={{ fontSize: 13 }}>لا توجد أحداث بعد.</AppText>;
  return (
    <View style={{ gap: 8 }}>
      {q.data.map((e) => (
        <View key={e.id} style={st.evRow}>
          <View style={st.evHead}>
            <AppText weight="bold" color={T.ink} style={{ fontSize: 13 }}>{ACTIONS[e.action] ?? e.action}</AppText>
            <AppText color={T.text2} style={{ fontSize: 11.5 }}>{fmtTs(e.created_at)}</AppText>
          </View>
          {(e.details?.note || e.details?.body || e.details?.reason) ? (
            <AppText color={T.text2} style={{ fontSize: 12.5, lineHeight: 19 }}>{e.details.note ?? e.details.body ?? e.details.reason}</AppText>
          ) : null}
        </View>
      ))}
    </View>
  );
};

const fmtSize = (n: number | null) => (n == null ? "" : n > 1048576 ? `${(n / 1048576).toFixed(1)} م.ب` : `${Math.max(1, Math.round(n / 1024))} ك.ب`);

/** المرفقات الإدارية: إضافة عبر create_admin_file ثم الرفع، وفتح برابط موقّت، وحذف لمن رفع الملف. */
export const AdminFilesPanel: React.FC<{ entity: "task" | "request" | "meeting" | "duty"; id: string; canAdd: boolean; userId: string; doneAt?: string | null; title?: string }> = ({ entity, id, canAdd, userId, doneAt, title = "المرفقات" }) => {
  const q = useLoad(() => fetchAdminFiles(entity, id), [entity, id]);
  const { busy, run, node } = useRunner();
  const all = q.data ?? [];
  const late = doneAt ? all.filter((f) => f.created_at > doneAt) : [];
  const files = all.filter((f) => !late.includes(f));
  const open = async (f: AdminFile) => { const u = await signedFileUrl(f.storage_path, f.name); if (u) void Linking.openURL(u); };
  const add = async () => {
    const docs = await pickDocuments();
    for (const d of docs) await run(() => uploadAdminFile(entity, id, d), `أُضيف ${d.name}`);
    if (docs.length) q.reload();
  };
  const row = (f: AdminFile, removable: boolean) => (
    <View key={f.id} style={st.fileRow}>
      <Paperclip size={16} color="#0F5145" />
      <Pressable accessibilityRole="button" onPress={() => void open(f)} style={{ flex: 1 }}>
        <AppText weight="semibold" color={T.ink} style={{ fontSize: 13 }} numberOfLines={1}>{f.name}</AppText>
        <AppText color={T.text2} style={{ fontSize: 11.5 }}>{[f.uploader, fmtSize(f.size_bytes), fmtTs(f.created_at)].filter(Boolean).join(" · ")}</AppText>
      </Pressable>
      {removable ? (
        <Pressable accessibilityRole="button" accessibilityLabel={`حذف ${f.name}`} disabled={busy}
          onPress={() => void run(() => removeAdminFile(f.id), "حُذف المرفق", q.reload)} hitSlop={8}>
          <Trash2 size={16} color="#C0392B" />
        </Pressable>
      ) : null}
    </View>
  );
  return (
    <View style={st.panel}>
      {node}
      <AppText weight="extrabold" color={T.ink} style={{ fontSize: 14 }}>{title}</AppText>
      {q.loading ? <ActivityIndicator color="#0F5145" /> : null}
      {!q.loading && !files.length ? <AppText color={T.text2} style={{ fontSize: 13 }}>لا توجد مرفقات.</AppText> : null}
      {files.map((f) => row(f, canAdd && !doneAt && f.uploaded_by === userId))}
      {late.length ? (
        <View style={{ gap: 4, borderTopWidth: 1, borderTopColor: "#E3EFE9", paddingTop: 8 }}>
          <AppText weight="bold" color={T.ink} style={{ fontSize: 12.5 }}>ملحق بعد الإنجاز</AppText>
          <AppText color={T.text2} style={{ fontSize: 11.5 }}>أضيفت بعد الإنجاز ولا تُعد بديلًا عن الإثبات الأصلي.</AppText>
          {late.map((f) => row(f, false))}
        </View>
      ) : null}
      {canAdd && doneAt ? <AppText color={T.text2} style={{ fontSize: 11.5 }}>أي ملف يُرفع الآن يظهر «ملحقًا بعد الإنجاز» ولا يغيّر حالة التكليف أو تاريخ إنجازه.</AppText> : null}
      {canAdd ? <Button title="إضافة مرفق" variant="secondary" disabled={busy} onPress={() => void add()} /> : null}
    </View>
  );
};

/** اختيار الأشخاص عبر people_pick / people_pick_task: بحث وفلترة بالفئة والقسم، واختيار مفرد أو متعدد. */
export const PeoplePick: React.FC<{
  purpose: PickPurpose; school: string; label: string; value: string[]; onChange: (v: string[]) => void;
  single?: boolean; exclude?: string[]; post?: string | null; org?: string | null;
}> = ({ purpose, school, label, value, onChange, single, exclude = [], post = null, org = null }) => {
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");
  const [role, setRole] = useState("");
  const [dept, setDept] = useState("");
  const task = purpose === "task";
  const chosen = useLoad(() => peoplePickByIds(purpose, school, value, org, post), [purpose, school, post, org, value.join(",")]);
  const facets = useLoad(async () => (open ? (task ? peoplePickTaskFacets(school) : peoplePickFacets(purpose, school, org, post)) : []), [open, task, purpose, school, post, org]);
  const list = useLoad(async () => {
    if (!open) return [];
    return task
      ? peoplePickTask(school, { q: q.trim(), role, dept, exclude })
      : peoplePick(purpose, school, { q: q.trim(), role, dept, org, post });
  }, [open, task, purpose, school, post, org, q, role, dept]);
  const names = useMemo(() => new Map((chosen.data ?? []).map((p) => [p.user_id, p])), [chosen.data]);
  const rows = (list.data ?? []).filter((p) => !exclude.includes(p.user_id));
  const roles = (facets.data ?? []).filter((f) => f.kind === "role");
  const depts = (facets.data ?? []).filter((f) => f.kind === "dept");
  const toggle = (id: string) => {
    if (single) { onChange(value[0] === id ? [] : [id]); setOpen(false); return; }
    onChange(value.includes(id) ? value.filter((x) => x !== id) : [...value, id]);
  };
  const total = list.data?.[0]?.total ?? 0;
  return (
    <View style={{ gap: 6 }}>
      <AppText variant="label" color={T.ink}>{label}</AppText>
      {value.length ? (
        <View style={st.chosen}>
          {value.map((id) => (
            <View key={id} style={st.chip}>
              <AppText weight="semibold" color={T.ink} style={{ fontSize: 12 }}>{names.get(id)?.full_name ?? "…"}</AppText>
              <Pressable accessibilityRole="button" accessibilityLabel={`إزالة ${names.get(id)?.full_name ?? ""}`} onPress={() => onChange(value.filter((x) => x !== id))} hitSlop={6}>
                <X size={13} color="#4E6760" />
              </Pressable>
            </View>
          ))}
        </View>
      ) : null}
      <Button title={value.length && !single ? "تعديل الاختيار" : "اختيار"} variant="secondary" onPress={() => setOpen(true)} />
      <Modal visible={open} transparent animationType="slide" onRequestClose={() => setOpen(false)}>
        <Pressable style={st.backdrop} onPress={() => setOpen(false)} accessibilityLabel="إغلاق">
          <Pressable style={st.sheet} onPress={() => undefined}>
            <View style={st.grab} />
            <AppText weight="extrabold" color={T.ink} style={{ fontSize: 16 }}>{label}</AppText>
            <View style={st.searchRow}>
              <Search size={16} color="#7C908A" />
              <View style={{ flex: 1 }}>
                <TextField label="" placeholder={task ? "الاسم أو الرقم الوظيفي" : "اكتب أول أحرف الاسم"} value={q} onChangeText={setQ} autoFocus />
              </View>
            </View>
            {roles.length ? (
              <View style={{ gap: 6 }}>
                <AppText variant="label" color={T.ink}>الفئة</AppText>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ flexGrow: 0 }} keyboardShouldPersistTaps="handled">
                  <View style={st.facetRow}>
                    {[{ id: "", label: "كل الفئات" }, ...roles.map((r) => ({ id: r.id, label: PERSON_ROLE[r.id] ?? r.label }))].map((o) => (
                      <Pressable key={o.id || "all-r"} accessibilityRole="button" accessibilityState={{ checked: role === o.id }} onPress={() => setRole(o.id)} style={[st.facetChip, role === o.id && st.facetChipOn]}>
                        <AppText weight="semibold" color={role === o.id ? "#FFFFFF" : "#34544C"} style={{ fontSize: 12 }}>{o.label}</AppText>
                      </Pressable>
                    ))}
                  </View>
                </ScrollView>
              </View>
            ) : null}
            {depts.length ? (
              <View style={{ gap: 6 }}>
                <AppText variant="label" color={T.ink}>{task ? "القسم التعليمي" : "القسم"}</AppText>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ flexGrow: 0 }} keyboardShouldPersistTaps="handled">
                  <View style={st.facetRow}>
                    {[{ id: "", label: "كل الأقسام" }, ...depts.map((d) => ({ id: d.id, label: d.label }))].map((o) => (
                      <Pressable key={o.id || "all-d"} accessibilityRole="button" accessibilityState={{ checked: dept === o.id }} onPress={() => setDept(o.id)} style={[st.facetChip, dept === o.id && st.facetChipOn]}>
                        <AppText weight="semibold" color={dept === o.id ? "#FFFFFF" : "#34544C"} style={{ fontSize: 12 }}>{o.label}</AppText>
                      </Pressable>
                    ))}
                  </View>
                </ScrollView>
              </View>
            ) : null}
            <ScrollView style={{ flexGrow: 0, maxHeight: 320 }} keyboardShouldPersistTaps="handled">
              {list.loading ? <ActivityIndicator color="#0F5145" style={{ marginVertical: 12 }} /> : null}
              {list.error ? <Notice tone="error">تعذّر تحميل الأشخاص</Notice> : null}
              {!list.loading && !list.error && !rows.length ? <AppText color={T.text2} style={{ fontSize: 12.5, textAlign: "center", marginVertical: 12 }}>لا يوجد أشخاص مطابقون ضمن صلاحيتك</AppText> : null}
              {rows.map((p) => {
                const on = value.includes(p.user_id);
                return (
                  <Pressable key={p.user_id} accessibilityRole="button" accessibilityState={{ selected: on }} onPress={() => toggle(p.user_id)} style={[st.pickRow, on && st.pickRowOn]}>
                    <View style={{ flex: 1 }}>
                      <AppText weight="semibold" color={T.ink} style={{ fontSize: 13.5 }} numberOfLines={1}>
                        {p.full_name}{task && p.employee_no ? <AppText color={T.text2} style={{ fontSize: 11.5 }}>{` · ⁦${p.employee_no}⁩`}</AppText> : null}
                      </AppText>
                      <AppText color={T.text2} style={{ fontSize: 11.5 }} numberOfLines={1}>{[p.job_title ?? rolesLabel(p.roles ?? []), p.dept_name].filter(Boolean).join(" · ")}</AppText>
                    </View>
                    {on ? <Check size={17} color="#0F5145" /> : null}
                  </Pressable>
                );
              })}
            </ScrollView>
            {total > 50 ? <AppText color={T.text2} style={{ fontSize: 11.5 }}>{`يظهر أول 50 من ${total} — ضيّق البحث أو الفلاتر.`}</AppText> : null}
            <View style={st.rowBtns}>
              <Button title="تم" onPress={() => setOpen(false)} />
            </View>
          </Pressable>
        </Pressable>
      </Modal>
    </View>
  );
};

/** بطاقة رابط قسم (مثل بطاقات الملخص في المنصة). */
export const SectionCard: React.FC<{ title: string; hint: string; onPress: () => void }> = ({ title, hint, onPress }) => (
  <Pressable accessibilityRole="button" onPress={onPress} style={st.secCard}>
    <View style={{ flex: 1, gap: 3 }}>
      <AppText weight="extrabold" color={T.ink} style={{ fontSize: 14.5 }}>{title}</AppText>
      <AppText color={T.text2} style={{ fontSize: 12, lineHeight: 17 }}>{hint}</AppText>
    </View>
    <ChevronLeft size={18} color="#0F5145" />
  </Pressable>
);

export const st = StyleSheet.create({
  tabs: { flexDirection: "row", flexWrap: "wrap", gap: 6 },
  tab: { minHeight: 40, paddingHorizontal: 14, borderRadius: 12, backgroundColor: "#E8F3EE", justifyContent: "center" },
  tabOn: { backgroundColor: "#0F5145" },
  pager: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 12 },
  evRow: { backgroundColor: "#FFFFFF", borderRadius: 14, padding: 10, gap: 3, borderWidth: 1, borderColor: "#E3EFE9" },
  evHead: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 8 },
  panel: { backgroundColor: "#FFFFFF", borderRadius: 16, padding: 12, gap: 8, borderWidth: 1, borderColor: "#E3EFE9" },
  fileRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  chosen: { flexDirection: "row", flexWrap: "wrap", gap: 6 },
  facetRow: { flexDirection: "row", gap: 6, paddingEnd: 4 },
  facetChip: { minHeight: 34, paddingHorizontal: 12, borderRadius: 10, backgroundColor: "#E8F3EE", justifyContent: "center", borderWidth: 1, borderColor: "#D5E8E0" },
  facetChipOn: { backgroundColor: "#0F5145", borderColor: "#0F5145" },
  chip: { flexDirection: "row", alignItems: "center", gap: 5, backgroundColor: "#EAF6F1", borderRadius: 10, paddingHorizontal: 8, paddingVertical: 4, borderWidth: 1, borderColor: "#CBE5DC" },
  backdrop: { flex: 1, backgroundColor: "rgba(15,42,37,0.45)", justifyContent: "flex-end" },
  sheet: { backgroundColor: "#FFFFFF", borderTopLeftRadius: 28, borderTopRightRadius: 28, paddingHorizontal: 18, paddingTop: 10, paddingBottom: 22, gap: 10 },
  grab: { alignSelf: "center", width: 44, height: 5, borderRadius: 3, backgroundColor: "#D6E3DD", marginBottom: 2 },
  searchRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  pickRow: { flexDirection: "row", alignItems: "center", gap: 8, minHeight: 52, paddingHorizontal: 10, borderRadius: 12, marginBottom: 4, backgroundColor: "#F3F9F6" },
  pickRowOn: { backgroundColor: "#DDF1EB" },
  rowBtns: { flexDirection: "row", gap: 8, marginTop: 4 },
  secCard: { flexDirection: "row", alignItems: "center", gap: 10, backgroundColor: "#FFFFFF", borderRadius: 16, padding: 14, borderWidth: 1, borderColor: "#E3EFE9" },
});
