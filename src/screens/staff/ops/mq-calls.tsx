// Ops (ws/14): Maqsam calls list — native mirror of web CallsPanel + Filters + SyncBar (support/calls.tsx).
// SyncBar في الويب يشغّل مزامنة عبر server function؛ في التطبيق يعرض حالة آخر مزامنة فقط.
import React, { useState } from "react";
import { StyleSheet, View } from "react-native";
import { SBadge, SChips, SSearch } from "../../../components/student/SKit";
import { AppText, Notice } from "../../../components/ui";
import { StaffBtn as Button, StaffList, StaffRow } from "../../../components/staff/StaffKit";
import { DateField } from "../../../components/DateField";
import { useChoose } from "../../../components/ChoiceSheet";
import { useLoad } from "../../../hooks/useLoad";
import { mqCallsList, type MqCaps } from "../../../api/staff-ops";
import { T } from "../../../theme/teacher";
import { dt, ltr, OpCheck, OpEmpty, OpMore, PhoneIncoming, PhoneMissed, PhoneOutgoing } from "./shared";
import { MQ_F0, MQ_STATE, mqDur, type MqFilters } from "./mq-shared";

/** اتجاه المكالمة (Dir في الويب). */
export const MqDir: React.FC<{ r: Record<string, unknown> }> = ({ r }) => {
  if (r.missed) return <View style={st.dir}><PhoneMissed size={14} color={T.danger} /><AppText color={T.danger} style={{ fontSize: 12 }}>فائتة</AppText></View>;
  return r.direction === "inbound"
    ? <View style={st.dir}><PhoneIncoming size={14} color={T.ink} /><AppText color={T.ink} style={{ fontSize: 12 }}>واردة</AppText></View>
    : <View style={st.dir}><PhoneOutgoing size={14} color={T.ink} /><AppText color={T.ink} style={{ fontSize: 12 }}>صادرة</AppText></View>;
};

/** شريط حالة المزامنة — قراءة فقط في التطبيق (المزامنة اليدوية server function في الويب). */
export function MqSyncBar({ caps }: { caps: MqCaps }) {
  return (
    <AppText variant="micro" color={T.text2}>
      آخر مزامنة مع Maqsam: {caps.sync?.at ? dt(caps.sync.at) : "لم تتم بعد"}{caps.sync?.ok === false ? " — فشلت آخر محاولة (التذاكر تعمل كالمعتاد)" : ""}
    </AppText>
  );
}

export function MqCallsPanel({ orgId, caps, initial, onOpen }: {
  orgId: string; caps: MqCaps; initial?: Partial<MqFilters>; onOpen: (id: string) => void;
}) {
  const [f, setF] = useState<MqFilters>({ ...MQ_F0, ...initial });
  const [limit, setLimit] = useState(25);
  const [choose, chooseNode] = useChoose();
  const set = (x: Partial<MqFilters>) => { setF({ ...f, ...x }); setLimit(25); };
  const q = useLoad(() => mqCallsList(orgId, { ...f }, limit, 0), [orgId, f, limit]);
  const rows = q.data?.rows ?? [];
  const total = q.data?.total ?? 0;

  const pick = (title: string, opts: [string, string][], cur: string, key: keyof MqFilters) =>
    choose(title, opts.map((o) => o[0]), (l) => set({ [key]: opts.find((o) => o[0] === l)?.[1] ?? "" }), undefined, opts.find((o) => o[1] === cur)?.[0]);
  const selBtn = (label: string, onPress: () => void) => <Button key={label} title={label} variant="secondary" onPress={onPress} />;

  return (
    <View style={{ gap: 10 }}>
      <MqSyncBar caps={caps} />
      <SSearch value={f.q} onChange={(v) => set({ q: v })} placeholder="رقم أو اسم" label="بحث في المكالمات" />
      <View style={st.filters}>
        {selBtn(`الفرع: ${caps.schools?.find((s) => s.id === f.school)?.name ?? "الكل"}`, () =>
          pick("الفرع", [["كل الفروع", ""], ...((caps.schools ?? []).map((s): [string, string] => [s.name, s.id]))], f.school, "school"))}
        {selBtn(`الموظف: ${caps.agents?.find((a) => a.id === f.agent)?.name ?? "الكل"}`, () =>
          pick("الموظف", [["كل الموظفين", ""], ...((caps.agents ?? []).map((a): [string, string] => [a.name, a.id]))], f.agent, "agent"))}
        {selBtn(`الاتجاه: ${f.dir === "inbound" ? "واردة" : f.dir === "outbound" ? "صادرة" : "الكل"}`, () =>
          pick("الاتجاه", [["كل الاتجاهات", ""], ["واردة", "inbound"], ["صادرة", "outbound"]], f.dir, "dir"))}
        {selBtn(`الحالة: ${f.kind === "answered" ? "مُجابة" : f.kind === "missed" ? "فائتة" : "الكل"}`, () =>
          pick("الحالة", [["كل الحالات", ""], ["مُجابة", "answered"], ["فائتة", "missed"]], f.kind, "kind"))}
      </View>
      <View style={st.dates}>
        <View style={{ flex: 1 }}><DateField label="من تاريخ" value={f.from} onChange={(v) => set({ from: v })} /></View>
        <View style={{ flex: 1 }}><DateField label="إلى تاريخ" value={f.to} onChange={(v) => set({ to: v })} /></View>
      </View>
      <OpCheck label="للمراجعة فقط" checked={f.review} onChange={(v) => set({ review: v })} />
      {q.error ? <Notice tone="error">تعذّر تحميل المكالمات</Notice> : null}
      {!q.loading && !q.error && !rows.length ? (
        <OpEmpty title="لا توجد مكالمات" hint="لا توجد مكالمات ضمن نطاقك والفلاتر المحددة." />
      ) : (
        <StaffList loading={q.loading} error={q.error} rows={rows} emptyTitle="" onRetry={q.reload} render={(r) => (
          <StaffRow key={String(r.id)} icon={r.missed ? PhoneMissed : r.direction === "inbound" ? PhoneIncoming : PhoneOutgoing}
            tone={r.missed ? "danger" : "mint"}
            title={`${ltr(r.other_number ?? "—")} · ${r.contact ?? (Number(r.match_count) > 1 ? "تطابقات متعددة" : Number(r.match_count) === 1 ? "مطابق" : "غير معروف")}`}
            lines={[
              `${dt(r.started_at as string)} · ${MQ_STATE[String(r.state)] ?? r.state} · ${mqDur(Number(r.duration ?? 0))}`,
              `${r.school ?? "للمراجعة"} · ${r.agent ?? "—"}`,
            ]}
            chips={[
              ...(r.missed ? [{ label: "فائتة", tone: "danger" as const }] : []),
              ...(r.school ? [] : [{ label: "للمراجعة", tone: "amber" as const }]),
              ...(r.tickets ? [{ label: `تذاكر: ${r.tickets}`, tone: "muted" as const }] : []),
              ...(r.open_followups ? [{ label: "متابعة", tone: "amber" as const }] : []),
            ]}
            onPress={() => onOpen(String(r.id))} />
        )} />
      )}
      {rows.length < total ? <OpMore title={`عرض المزيد (${rows.length} من ${total})`} onPress={() => setLimit((n) => n + 25)} /> : null}
      {rows.length > 0 && rows.length >= total ? <AppText variant="micro" color={T.text2} align="center">{total} مكالمة</AppText> : null}
      {chooseNode}
    </View>
  );
}

const st = StyleSheet.create({
  dir: { flexDirection: "row", alignItems: "center", gap: 4 },
  filters: { flexDirection: "row", flexWrap: "wrap", gap: 6 },
  dates: { flexDirection: "row", gap: 8 },
});
