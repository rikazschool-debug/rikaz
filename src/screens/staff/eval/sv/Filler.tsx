// عارض/معبّئ النماذج الإشرافية المعرّفة بـ spec. مصدر الويب: src/components/supervision/filler.tsx
import React from "react";
import { StyleSheet, View } from "react-native";
import { Lock } from "../../../../lib/icons";
import { AppText, TextField } from "../../../../components/ui";
import { DateField } from "../../../../components/DateField";
import { TimeField } from "../../../../components/TimeField";
import { SelectField } from "../../../../components/SelectField";
import { StaffBtn as Button, StaffActions } from "../../../../components/staff/StaffKit";
import { T } from "../../../../theme/teacher";
import { ltr } from "../kit";
import { fromRiyadh, NA, NL, riyadhParts, riyadhText, shown, type SvField, type SvSpec } from "./model";

type Data = Record<string, unknown>;
type Row = Record<string, string>;
const COLS: Record<string, { k: string; l: string; t?: string }[]> = {
  goals: [{ k: "goal", l: "الهدف" }, { k: "indicator", l: "المؤشر" }, { k: "baseline", l: "خط الأساس" }, { k: "target", l: "المستهدف" }],
  actions: [{ k: "action", l: "الإجراء" }, { k: "owner", l: "المسؤول" }, { k: "due", l: "الموعد", t: "date" }, { k: "evidence", l: "الشاهد المتوقع" }],
  recs: [{ k: "text", l: "التوصية" }, { k: "follow_due", l: "موعد المتابعة", t: "date" }],
};

export const Filler: React.FC<{ spec: SvSpec; data: Data; onChange?: (d: Data) => void; readOnly?: boolean; missing?: string[]; only?: number; hidePrivate?: boolean; people?: { id: string; name: string }[] }> = ({ spec, data, onChange, readOnly, missing = [], only, hidePrivate, people }) => {
  const set = (k: string, v: unknown) => onChange?.({ ...data, [k]: v });
  return (
    <View style={{ gap: 12 }}>
      {spec.sections.map((sec, si) => (only !== undefined && only !== si) || (hidePrivate && sec.fields.every((f) => f.private)) ? null : (
        <View key={si} style={st.sec}>
          <AppText weight="extrabold" color={T.ink} style={{ fontSize: 14.5, lineHeight: 22 }}>{sec.title}</AppText>
          {sec.fields.filter((f) => shown(f, data) && !(hidePrivate && f.private)).map((f) => {
            const miss = missing.some((m) => m === f.label || m.startsWith(f.label + " ") || m.startsWith(f.label + ":"));
            const dep = f.when ? spec.sections.flatMap((x) => x.fields).find((x) => x.key === f.when?.field)?.label ?? f.when.field : null;
            return (
              <View key={f.key} style={{ gap: 4 }}>
                <AppText weight="bold" color={T.ink} style={{ fontSize: 13, lineHeight: 20 }}>{f.label}{f.required ? " *" : ""}</AppText>
                {f.when ? <AppText color={T.text2} style={{ fontSize: 11 }}>يظهر لأن «{dep}» = {f.when.in ? f.when.in.join(" أو ") : f.when.eq}</AppText> : null}
                {f.private ? <View style={st.priv}><Lock size={12} color={T.text2} /><AppText color={T.text2} style={{ fontSize: 11 }}>داخلي — لا يظهر للمعلم</AppText></View> : null}
                <FieldInput f={f} v={data[f.key]} set={(v) => set(f.key, v)} ro={!!readOnly} plan={!!spec.sv3_plan} people={people} />
                {f.help ? <AppText color={T.text2} style={{ fontSize: 11.5, lineHeight: 17 }}>{f.help}</AppText> : null}
                {f.example && !readOnly ? <AppText color={T.text2} style={{ fontSize: 11.5 }}>مثال: {f.example}</AppText> : null}
                {miss && !readOnly ? <AppText color="#E11D48" style={{ fontSize: 11.5 }}>مطلوب قبل الإرسال</AppText> : null}
              </View>
            );
          })}
        </View>
      ))}
    </View>
  );
};

const RO: React.FC<{ t: string }> = ({ t }) => <View style={st.ro}><AppText color={T.ink} style={{ fontSize: 13, lineHeight: 20 }}>{t || "—"}</AppText></View>;

function FieldInput({ f, v, set, ro, plan, people }: { f: SvField; v: unknown; set: (v: unknown) => void; ro: boolean; plan: boolean; people?: { id: string; name: string }[] | undefined }) {
  const str = typeof v === "string" || typeof v === "number" ? String(v) : "";
  if (ro && ["text", "textarea", "date", "number", "select"].includes(f.type)) return <RO t={str} />;
  switch (f.type) {
    case "textarea": return <TextField label={f.label} value={str} placeholder={f.example ?? ""} onChangeText={set} multiline />;
    case "date": return <DateField label={f.label} value={str} onChange={set} />;
    case "number": return <TextField label={f.label} value={str} keyboardType="decimal-pad" ltr onChangeText={(t) => set(t === "" ? "" : Number(t.replace(",", ".")) || 0)} />;
    case "datetime": {
      if (ro) return <RO t={riyadhText(str || null)} />;
      const p = riyadhParts(str || null);
      return <View style={{ gap: 6 }}><DateField label={`${f.label} (التاريخ)`} value={p.date} onChange={(d) => set(fromRiyadh(d, p.time || "08:00"))} /><TimeField label={`${f.label} (الوقت)`} value={p.time} onChange={(t) => set(fromRiyadh(p.date || riyadhParts(new Date().toISOString()).date, t))} /></View>;
    }
    case "select": return <SelectField label={f.label} value={str || null} options={(f.options ?? []).map((o) => ({ value: o, label: o }))} onChange={set} placeholder="— اختر —" />;
    case "goals": case "actions": case "recs": {
      const cols = plan && f.type === "goals" ? [{ k: "goal", l: "وصف الهدف" }, { k: "indicator", l: "مؤشر التحقق" }, { k: "baseline", l: "خط الأساس (عند توفره)" }, { k: "target", l: "المستهدف (عند انطباقه)" }, { k: "owner", l: "المسؤول" }, { k: "due", l: "الموعد", t: "date" }] : plan && f.type === "actions" ? [...(COLS["actions"] ?? []), { k: "state", l: "الحالة" }, { k: "proof", l: "دليل التنفيذ أو سبب التعذر" }] : (COLS[f.type] ?? []);
      return <Rows cols={cols} rows={(Array.isArray(v) ? v : []) as Row[]} set={set} ro={ro} label={f.label} people={people} />;
    }
    case "list": {
      const items = (Array.isArray(v) ? v : []) as string[];
      return (
        <View style={{ gap: 8 }}>
          {items.map((x, i) => ro ? <RO key={i} t={x} /> : (
            <View key={i} style={{ gap: 4 }}>
              <TextField label={`${f.label} ${ltr(i + 1)}`} value={x} onChangeText={(t) => set(items.map((y, j) => (j === i ? t : y)))} />
              <StaffActions><Button title="حذف" variant="ghost" onPress={() => set(items.filter((_, j) => j !== i))} /></StaffActions>
            </View>
          ))}
          {!ro ? <StaffActions><Button title="+ إضافة بند" variant="secondary" onPress={() => set([...items, ""])} /></StaffActions> : !items.length ? <RO t="" /> : null}
        </View>
      );
    }
    case "indicators": {
      const m = (v && typeof v === "object" ? v : {}) as Record<string, { level?: string; state?: string; reason?: string; evidence?: string }>;
      const put = (code: string, e: { level?: string; state?: string; reason?: string; evidence?: string }) => set({ ...m, [code]: e });
      return (
        <View style={{ gap: 10 }}>
          {(f.items ?? []).map((it) => {
            const e = m[it.code] ?? {}; const val = e.state ?? e.level ?? "";
            return (
              <View key={it.code} style={st.ind}>
                <AppText weight="semibold" color={T.ink} style={{ fontSize: 13, lineHeight: 20 }}>{it.label}</AppText>
                {it.look_for ? <AppText color={T.text2} style={{ fontSize: 11.5 }}>ما يُلاحظ: {it.look_for}</AppText> : null}
                {ro ? (
                  <View>
                    <AppText weight="bold" color={T.primary} style={{ fontSize: 13 }}>{e.state === NL ? "لم يُلاحظ" : e.state === NA ? `لا ينطبق — ${e.reason ?? ""}` : e.level || "—"}</AppText>
                    {e.evidence ? <AppText color={T.ink} style={{ fontSize: 12 }}>الشاهد: {e.evidence}</AppText> : null}
                  </View>
                ) : (
                  <>
                    <SelectField label="المستوى الوصفي" value={val || null} options={[...(f.levels ?? []).map((l) => ({ value: l, label: l })), { value: NL, label: "لم يُلاحظ" }, { value: NA, label: "لا ينطبق" }]} placeholder="— المستوى الوصفي —"
                      onChange={(t) => put(it.code, t === NL || t === NA ? { state: t, reason: e.reason ?? "" } : t ? { level: t, evidence: e.evidence ?? "" } : {})} />
                    {e.level && f.level_desc?.[e.level] ? <AppText color={T.text2} style={{ fontSize: 11.5 }}>{f.level_desc[e.level]}</AppText> : null}
                    {e.level && f.evidence ? <TextField label={f.evidence === "required" ? "الشاهد الملاحظ (مطلوب): ما الذي رأيته أو سمعته؟" : "الشاهد الملاحظ (اختياري)"} value={e.evidence ?? ""} multiline onChangeText={(t) => put(it.code, { level: e.level!, evidence: t })} /> : null}
                    {e.state === NA ? <TextField label="سبب «لا ينطبق»" value={e.reason ?? ""} onChangeText={(t) => put(it.code, { state: NA, reason: t })} /> : null}
                  </>
                )}
              </View>
            );
          })}
          <AppText color={T.text2} style={{ fontSize: 11.5, lineHeight: 17 }}>مستويات وصفية فقط، بلا درجة أو مجموع. «لم يُلاحظ» تعني غياب الدليل في هذه الزيارة، وليست ضعفًا في الأداء.</AppText>
        </View>
      );
    }
    default: return <TextField label={f.label} value={str} placeholder={f.example ?? ""} onChangeText={set} />;
  }
}

function Rows({ cols, rows, set, ro, label, people }: { cols: { k: string; l: string; t?: string }[]; rows: Row[]; set: (v: unknown) => void; ro: boolean; label: string; people?: { id: string; name: string }[] | undefined }) {
  const move = (i: number, d: number) => { const b = [...rows]; const j = i + d; if (j < 0 || j >= b.length) return; [b[i], b[j]] = [b[j]!, b[i]!]; set(b); };
  return (
    <View style={{ gap: 10 }}>
      {rows.map((r, i) => (
        <View key={i} style={st.ind}>
          <AppText weight="bold" color={T.text2} style={{ fontSize: 12 }}>{label} {ltr(i + 1)}</AppText>
          {cols.map((c) => ro ? (
            <View key={c.k}><AppText color={T.text2} style={{ fontSize: 11.5 }}>{c.l}</AppText><RO t={r[c.k] ?? ""} /></View>
          ) : c.k === "owner" && people?.length ? <SelectField key={c.k} label={c.l} value={r[c.k] || null} options={people.map((x) => ({ value: x.id, label: x.name }))} onChange={(t) => set(rows.map((x, j) => (j === i ? { ...x, [c.k]: t } : x)))} placeholder="— اختر —" />
            : c.t === "date" ? <DateField key={c.k} label={c.l} value={r[c.k] ?? ""} onChange={(t) => set(rows.map((x, j) => (j === i ? { ...x, [c.k]: t } : x)))} />
            : <TextField key={c.k} label={c.l} value={r[c.k] ?? ""} onChangeText={(t) => set(rows.map((x, j) => (j === i ? { ...x, [c.k]: t } : x)))} />)}
          {!ro ? <StaffActions><Button title="أعلى" variant="ghost" disabled={i === 0} onPress={() => move(i, -1)} /><Button title="أسفل" variant="ghost" disabled={i === rows.length - 1} onPress={() => move(i, 1)} /><Button title="حذف" variant="ghost" onPress={() => set(rows.filter((_, j) => j !== i))} /></StaffActions> : null}
        </View>
      ))}
      {!ro ? <StaffActions><Button title="+ إضافة" variant="secondary" onPress={() => set([...rows, Object.fromEntries(cols.map((c) => [c.k, ""]))])} /></StaffActions> : !rows.length ? <RO t="" /> : null}
    </View>
  );
}

const st = StyleSheet.create({
  sec: { backgroundColor: "#FFFFFF", borderRadius: 20, padding: 14, gap: 12, borderWidth: 1, borderColor: "#D6ECE3" },
  ro: { backgroundColor: "#F3F9F6", borderRadius: 12, paddingHorizontal: 12, paddingVertical: 8 },
  ind: { gap: 6, backgroundColor: "#F8FBFA", borderRadius: 14, padding: 10, borderWidth: 1, borderColor: "#E3F0EA" },
  priv: { flexDirection: "row", alignItems: "center", gap: 4 },
});
