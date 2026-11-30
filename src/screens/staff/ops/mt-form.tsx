// Ops (ws/14): maintenance request form — native mirror of web RequestForm (maintenance/requests.tsx).
import React, { useState } from "react";
import { StyleSheet, View } from "react-native";
import { AlertTriangle } from "../../../lib/icons";
import { AppText, Notice, TextField } from "../../../components/ui";
import { StaffBtn as Button, useRunner } from "../../../components/staff/StaffKit";
import { useChoose } from "../../../components/ChoiceSheet";
import { useLoad, errorText } from "../../../hooks/useLoad";
import { mtBuses, mtCategories, mtCreate, type MtKind, type MtMe, type Row } from "../../../api/staff-ops";
import { T } from "../../../theme/teacher";
import { OpCheck, OpEmpty, OpPanel, newKey } from "./shared";
import { BUS_STATUS, KIND_LABEL, PLACE_TYPES, placeLabel, PRIORITY } from "./mt-shared";

export function MtRequestForm({ orgId, kind, me, onDone, onCancel }: { orgId: string; kind: MtKind; me: MtMe; onDone: (id: string) => void; onCancel: () => void }) {
  const schools = me.caps?.[kind].request ?? [];
  const [d, setD] = useState<Record<string, string | boolean>>({ school: schools[0]?.id ?? "", priority: "normal", place_type: "فصل" });
  const [key] = useState(newKey);
  const { busy, run, node } = useRunner();
  const [choose, chooseNode] = useChoose();
  const cats = useLoad(() => mtCategories(orgId, kind), [orgId, kind]);
  const buses = useLoad(() => (kind === "bus" ? mtBuses(orgId) : Promise.resolve([] as Row[])), [orgId, kind]);
  const set = (k: string, v: string | boolean) => setD((x) => ({ ...x, [k]: v }));
  const cat = cats.data?.find((c) => c.id === d["category_id"]);
  const myBuses = (buses.data ?? []).filter((b) => b.school_id === d["school"] && b.active);

  if (!schools.length) return <OpEmpty title="لا تملك تقديم طلبات من هذا النوع" hint="يحدد مالك المؤسسة من يقدّم الطلبات لكل فرع." />;

  const save = () =>
    run(async () => {
      const { school, ...data } = d;
      const id = await mtCreate(String(school), kind, data, key);
      onDone(id);
      return id;
    }, "أُرسل الطلب");

  const pick = (title: string, opts: [string, string][], cur: string, set2: (v: string) => void) =>
    choose(title, opts.map((o) => o[0]), (l) => set2(opts.find((o) => o[0] === l)?.[1] ?? ""), undefined, opts.find((o) => o[1] === cur)?.[0]);

  const sel = (label: string, title: string, opts: [string, string][], cur: string, set2: (v: string) => void) => (
    <View style={{ gap: 4 }}>
      <AppText variant="label" color={T.ink}>{label}</AppText>
      <Button title={opts.find((o) => o[1] === cur)?.[0] ?? "اختر"} variant="secondary" onPress={() => pick(title, opts, cur, set2)} />
    </View>
  );

  return (
    <OpPanel title={`طلب ${KIND_LABEL[kind]} جديد`}>
      {node}
      <AppText variant="micro" color={T.text2}>الرقم المرجعي ووقت الإنشاء وهويتك وفرعك تُسجّل من الخادم.</AppText>
      {cats.error || buses.error ? <Notice tone="error">{errorText(null, "تعذّر تحميل بيانات النموذج")}</Notice> : null}
      {schools.length > 1 ? sel("الفرع", "الفرع", schools.map((s): [string, string] => [s.name, s.id]), String(d["school"]), (v) => set("school", v)) : null}
      <TextField label="العنوان" value={(d["title"] as string) ?? ""} onChangeText={(v) => set("title", v)} maxLength={150} />
      {sel("التصنيف الرئيسي", "التصنيف الرئيسي", [["اختر", ""], ...(cats.data ?? []).map((c): [string, string] => [c.name, c.id])], (d["category_id"] as string) ?? "", (v) => { set("category_id", v); set("subcategory_id", ""); })}
      {(cat?.subs?.length ?? 0) > 0 ? sel("التصنيف الفرعي", "التصنيف الفرعي", [["—", ""], ...(cat!.subs as Row[]).map((s): [string, string] => [s.name, s.id])], (d["subcategory_id"] as string) ?? "", (v) => set("subcategory_id", v)) : null}
      {cat?.is_other ? <TextField label="صف نوع العطل (مطلوب مع «أخرى»)" value={(d["other_text"] as string) ?? ""} onChangeText={(v) => set("other_text", v)} /> : null}
      {sel("الأولوية", "الأولوية", Object.entries(PRIORITY).map(([k, v]): [string, string] => [v, k]), String(d["priority"]), (v) => set("priority", v))}
      {d["priority"] === "urgent" ? (
        <View style={st.urgent} accessibilityRole="alert">
          <AlertTriangle size={16} color={T.danger} />
          <AppText color={T.danger} style={{ fontSize: 12.5, lineHeight: 18, flex: 1 }}>للحالات الخطرة (حريق، تماس كهربائي، تسرب غاز، خطر على الطلاب) اتبع إجراءات الطوارئ المباشرة واتصل بالجهات المختصة فورًا؛ هذا الطلب لا يغني عنها.</AppText>
        </View>
      ) : null}
      {kind === "school" ? (
        <>
          <TextField label="المبنى" value={(d["building"] as string) ?? ""} onChangeText={(v) => set("building", v)} />
          <TextField label="الطابق" value={(d["floor"] as string) ?? ""} onChangeText={(v) => set("floor", v)} />
          {sel("نوع المكان", "نوع المكان", PLACE_TYPES.map((p): [string, string] => [placeLabel(p), p]), String(d["place_type"]), (v) => set("place_type", v))}
          <TextField label="المكان المحدد" placeholder="مثال: فصل 3/2" value={(d["place"] as string) ?? ""} onChangeText={(v) => set("place", v)} />
          <TextField label="الجهاز أو الأصل المتأثر (اختياري)" value={(d["asset"] as string) ?? ""} onChangeText={(v) => set("asset", v)} />
        </>
      ) : (
        <>
          {sel("الباص", "الباص", [[myBuses.length ? "اختر" : "لا توجد باصات مسجلة للفرع", ""], ...myBuses.map((b): [string, string] => [`${b.code}${b.plate ? ` — ${b.plate}` : ""} (${BUS_STATUS[b.op_status]})`, b.id])], (d["bus_id"] as string) ?? "", (v) => set("bus_id", v))}
          <TextField label="قراءة العداد (عند الحاجة)" value={(d["odometer"] as string) ?? ""} onChangeText={(v) => set("odometer", v)} keyboardType="numeric" />
          <TextField label="مكان الباص الآن" value={(d["bus_location"] as string) ?? ""} onChangeText={(v) => set("bus_location", v)} />
          <OpCheck label="إيقاف الباص عن الخدمة حتى الإصلاح" checked={!!d["stop_bus"]} onChange={(v) => set("stop_bus", v)} />
        </>
      )}
      <TextField label="وصف العطل" value={(d["description"] as string) ?? ""} onChangeText={(v) => set("description", v)} multiline />
      <TextField label="تأثير العطل على العمل" value={(d["impact"] as string) ?? ""} onChangeText={(v) => set("impact", v)} />
      <TextField label={kind === "bus" ? "موعد إتاحة الباص للصيانة" : "أوقات السماح بالزيارة"} placeholder="مثال: بعد الحصة الخامسة" value={(d["visit_window"] as string) ?? ""} onChangeText={(v) => set("visit_window", v)} />
      <TextField label="وسيلة التواصل الداخلية" placeholder="تحويلة، مكتب، أو عبر الطلب" value={(d["contact"] as string) ?? ""} onChangeText={(v) => set("contact", v)} />
      <AppText variant="micro" color={T.text2}>المرفقات (صور العطل) تُضاف من صفحة الطلب بعد إرساله.</AppText>
      <View style={st.actions}>
        <Button title="إرسال الطلب" disabled={busy} onPress={() => void save()} />
        <Button title="إلغاء" variant="ghost" onPress={onCancel} />
      </View>
      {chooseNode}
    </OpPanel>
  );
}

const st = StyleSheet.create({
  urgent: { flexDirection: "row", gap: 8, alignItems: "flex-start", backgroundColor: T.dangerWash, borderRadius: 14, borderWidth: 1, borderColor: T.dangerBorder, padding: 12 },
  actions: { flexDirection: "row", gap: 8, marginTop: 4 },
});
