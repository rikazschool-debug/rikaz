// عارض/معبّئ النماذج الإشرافية المعرّفة بـ spec. مصدر الويب: src/components/supervision/filler.tsx
import React from "react";
import { StyleSheet, View } from "react-native";
import { Lock } from "../../../../lib/icons";
import { AppText, TextField } from "../../../../components/ui";
import { DateField } from "../../../../components/DateField";
import { TimeField } from "../../../../components/TimeField";
import { SelectField } from "../../../../components/SelectField";
import { StaffBtn as Button, StaffActions } from "../../../../components/staff/StaffKit";
import { useTheme, useThemedStyles, type Theme } from "../../../../theme/ThemeProvider";
import { dk } from "../../../../theme/dk";
import { ltr } from "../kit";
import { fromRiyadh, NA, NL, riyadhParts, riyadhText, shown, type SvField, type SvSpec } from "./model";

import { tr } from "../../../../i18n/tr";
import { lazy } from "../../../../i18n/lazyobj";
type Data = Record<string, unknown>;
type Row = Record<string, string>;
const COLS: Record<string, { k: string; l: string; t?: string }[]> = lazy(() => ({
  goals: [{ k: "goal", l: tr("wp5.Filler.1") }, { k: "indicator", l: tr("wp5.Filler.2") }, { k: "baseline", l: tr("wp5.Filler.3") }, { k: "target", l: tr("wp5.Filler.4") }],
  actions: [{ k: "action", l: tr("wp5.Filler.5") }, { k: "owner", l: tr("wp5.Filler.6") }, { k: "due", l: tr("wp5.Filler.7"), t: "date" }, { k: "evidence", l: tr("wp5.Filler.8") }],
  recs: [{ k: "text", l: tr("wp5.Filler.9") }, { k: "follow_due", l: tr("wp5.Filler.10"), t: "date" }],
}));

export const Filler: React.FC<{ spec: SvSpec; data: Data; onChange?: (d: Data) => void; readOnly?: boolean; missing?: string[]; only?: number; hidePrivate?: boolean; people?: { id: string; name: string }[] }> = ({ spec, data, onChange, readOnly, missing = [], only, hidePrivate, people }) => { const th = useTheme(); const st = useThemedStyles(mk_st); 
  const set = (k: string, v: unknown) => onChange?.({ ...data, [k]: v });
  return (
    <View style={{ gap: 12 }}>
      {spec.sections.map((sec, si) => (only !== undefined && only !== si) || (hidePrivate && sec.fields.every((f) => f.private)) ? null : (
        <View key={si} style={st.sec}>
          <AppText weight="extrabold" color={th.s.ink} style={{ fontSize: 14.5, lineHeight: 22 }}>{sec.title}</AppText>
          {sec.fields.filter((f) => shown(f, data) && !(hidePrivate && f.private)).map((f) => {
            const miss = missing.some((m) => m === f.label || m.startsWith(f.label + " ") || m.startsWith(f.label + ":"));
            const dep = f.when ? spec.sections.flatMap((x) => x.fields).find((x) => x.key === f.when?.field)?.label ?? f.when.field : null;
            return (
              <View key={f.key} style={{ gap: 4 }}>
                <AppText weight="bold" color={th.s.ink} style={{ fontSize: 13, lineHeight: 20 }}>{f.label}{f.required ? " *" : ""}</AppText>
                {f.when ? <AppText color={th.s.text2} style={{ fontSize: 11 }}>{tr("wp5.Filler.11", { dep: dep ?? "" })}{f.when.in ? f.when.in.join(tr("wp5.Filler.12")) : f.when.eq}</AppText> : null}
                {f.private ? <View style={st.priv}><Lock size={12} color={th.s.text2} /><AppText color={th.s.text2} style={{ fontSize: 11 }}>{tr("wp5.Filler.13")}</AppText></View> : null}
                <FieldInput f={f} v={data[f.key]} set={(v) => set(f.key, v)} ro={!!readOnly} plan={!!spec.sv3_plan} people={people} />
                {f.help ? <AppText color={th.s.text2} style={{ fontSize: 11.5, lineHeight: 17 }}>{f.help}</AppText> : null}
                {f.example && !readOnly ? <AppText color={th.s.text2} style={{ fontSize: 11.5 }}>{tr("wp5.Filler.14", { example: f.example })}</AppText> : null}
                {miss && !readOnly ? <AppText color={th.s.danger} style={{ fontSize: 11.5 }}>{tr("wp5.Filler.15")}</AppText> : null}
              </View>
            );
          })}
        </View>
      ))}
    </View>
  );
};

const RO: React.FC<{ t: string }> = ({ t }) => { const th = useTheme(); const st = useThemedStyles(mk_st); return (<View style={st.ro}><AppText color={th.s.ink} style={{ fontSize: 13, lineHeight: 20 }}>{t || "—"}</AppText></View>); };

function FieldInput({ f, v, set, ro, plan, people }: { f: SvField; v: unknown; set: (v: unknown) => void; ro: boolean; plan: boolean; people?: { id: string; name: string }[] | undefined }) { const th = useTheme(); const st = useThemedStyles(mk_st); 
  const str = typeof v === "string" || typeof v === "number" ? String(v) : "";
  if (ro && ["text", "textarea", "date", "number", "select"].includes(f.type)) return <RO t={str} />;
  switch (f.type) {
    case "textarea": return <TextField label={f.label} value={str} placeholder={f.example ?? ""} onChangeText={set} multiline />;
    case "date": return <DateField label={f.label} value={str} onChange={set} />;
    case "number": return <TextField label={f.label} value={str} keyboardType="decimal-pad" ltr onChangeText={(t) => set(t === "" ? "" : Number(t.replace(",", ".")) || 0)} />;
    case "datetime": {
      if (ro) return <RO t={riyadhText(str || null)} />;
      const p = riyadhParts(str || null);
      return <View style={{ gap: 6 }}><DateField label={tr("wp5.Filler.16", { label: f.label })} value={p.date} onChange={(d) => set(fromRiyadh(d, p.time || "08:00"))} /><TimeField label={tr("wp5.Filler.17", { label: f.label })} value={p.time} onChange={(t) => set(fromRiyadh(p.date || riyadhParts(new Date().toISOString()).date, t))} /></View>;
    }
    case "select": return <SelectField label={f.label} value={str || null} options={(f.options ?? []).map((o) => ({ value: o, label: o }))} onChange={set} placeholder={tr("wp5.Filler.18")} />;
    case "goals": case "actions": case "recs": {
      const cols = plan && f.type === "goals" ? [{ k: "goal", l: tr("wp5.Filler.19") }, { k: "indicator", l: tr("wp5.Filler.20") }, { k: "baseline", l: tr("wp5.Filler.21") }, { k: "target", l: tr("wp5.Filler.22") }, { k: "owner", l: tr("wp5.Filler.6") }, { k: "due", l: tr("wp5.Filler.7"), t: "date" }] : plan && f.type === "actions" ? [...(COLS["actions"] ?? []), { k: "state", l: tr("wp5.Filler.23") }, { k: "proof", l: tr("wp5.Filler.24") }] : (COLS[f.type] ?? []);
      return <Rows cols={cols} rows={(Array.isArray(v) ? v : []) as Row[]} set={set} ro={ro} label={f.label} people={people} />;
    }
    case "list": {
      const items = (Array.isArray(v) ? v : []) as string[];
      return (
        <View style={{ gap: 8 }}>
          {items.map((x, i) => ro ? <RO key={i} t={x} /> : (
            <View key={i} style={{ gap: 4 }}>
              <TextField label={`${f.label} ${ltr(i + 1)}`} value={x} onChangeText={(t) => set(items.map((y, j) => (j === i ? t : y)))} />
              <StaffActions><Button title={tr("wp5.Filler.25")} variant="ghost" onPress={() => set(items.filter((_, j) => j !== i))} /></StaffActions>
            </View>
          ))}
          {!ro ? <StaffActions><Button title={tr("wp5.Filler.26")} variant="secondary" onPress={() => set([...items, ""])} /></StaffActions> : !items.length ? <RO t="" /> : null}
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
                <AppText weight="semibold" color={th.s.ink} style={{ fontSize: 13, lineHeight: 20 }}>{it.label}</AppText>
                {it.look_for ? <AppText color={th.s.text2} style={{ fontSize: 11.5 }}>{tr("wp5.Filler.27", { look_for: it.look_for })}</AppText> : null}
                {ro ? (
                  <View>
                    <AppText weight="bold" color={th.s.primary} style={{ fontSize: 13 }}>{e.state === NL ? tr("wp5.Filler.28") : e.state === NA ? tr("wp5.Filler.29", { v0: e.reason ?? "" }) : e.level || "—"}</AppText>
                    {e.evidence ? <AppText color={th.s.ink} style={{ fontSize: 12 }}>{tr("wp5.Filler.30", { evidence: e.evidence })}</AppText> : null}
                  </View>
                ) : (
                  <>
                    <SelectField label={tr("wp5.Filler.31")} value={val || null} options={[...(f.levels ?? []).map((l) => ({ value: l, label: l })), { value: NL, label: tr("wp5.Filler.28") }, { value: NA, label: tr("wp5.Filler.32") }]} placeholder={tr("wp5.Filler.33")}
                      onChange={(t) => put(it.code, t === NL || t === NA ? { state: t, reason: e.reason ?? "" } : t ? { level: t, evidence: e.evidence ?? "" } : {})} />
                    {e.level && f.level_desc?.[e.level] ? <AppText color={th.s.text2} style={{ fontSize: 11.5 }}>{f.level_desc[e.level]}</AppText> : null}
                    {e.level && f.evidence ? <TextField label={f.evidence === "required" ? tr("wp5.Filler.34") : tr("wp5.Filler.35")} value={e.evidence ?? ""} multiline onChangeText={(t) => put(it.code, { level: e.level!, evidence: t })} /> : null}
                    {e.state === NA ? <TextField label={tr("wp5.Filler.36")} value={e.reason ?? ""} onChangeText={(t) => put(it.code, { state: NA, reason: t })} /> : null}
                  </>
                )}
              </View>
            );
          })}
          <AppText color={th.s.text2} style={{ fontSize: 11.5, lineHeight: 17 }}>{tr("wp5.Filler.37")}</AppText>
        </View>
      );
    }
    default: return <TextField label={f.label} value={str} placeholder={f.example ?? ""} onChangeText={set} />;
  }
}

function Rows({ cols, rows, set, ro, label, people }: { cols: { k: string; l: string; t?: string }[]; rows: Row[]; set: (v: unknown) => void; ro: boolean; label: string; people?: { id: string; name: string }[] | undefined }) { const th = useTheme(); const st = useThemedStyles(mk_st); 
  const move = (i: number, d: number) => { const b = [...rows]; const j = i + d; if (j < 0 || j >= b.length) return; [b[i], b[j]] = [b[j]!, b[i]!]; set(b); };
  return (
    <View style={{ gap: 10 }}>
      {rows.map((r, i) => (
        <View key={i} style={st.ind}>
          <AppText weight="bold" color={th.s.text2} style={{ fontSize: 12 }}>{label} {ltr(i + 1)}</AppText>
          {cols.map((c) => ro ? (
            <View key={c.k}><AppText color={th.s.text2} style={{ fontSize: 11.5 }}>{c.l}</AppText><RO t={r[c.k] ?? ""} /></View>
          ) : c.k === "owner" && people?.length ? <SelectField key={c.k} label={c.l} value={r[c.k] || null} options={people.map((x) => ({ value: x.id, label: x.name }))} onChange={(t) => set(rows.map((x, j) => (j === i ? { ...x, [c.k]: t } : x)))} placeholder={tr("wp5.Filler.18")} />
            : c.t === "date" ? <DateField key={c.k} label={c.l} value={r[c.k] ?? ""} onChange={(t) => set(rows.map((x, j) => (j === i ? { ...x, [c.k]: t } : x)))} />
            : <TextField key={c.k} label={c.l} value={r[c.k] ?? ""} onChangeText={(t) => set(rows.map((x, j) => (j === i ? { ...x, [c.k]: t } : x)))} />)}
          {!ro ? <StaffActions><Button title={tr("wp5.Filler.38")} variant="ghost" disabled={i === 0} onPress={() => move(i, -1)} /><Button title={tr("wp5.Filler.39")} variant="ghost" disabled={i === rows.length - 1} onPress={() => move(i, 1)} /><Button title={tr("wp5.Filler.25")} variant="ghost" onPress={() => set(rows.filter((_, j) => j !== i))} /></StaffActions> : null}
        </View>
      ))}
      {!ro ? <StaffActions><Button title={tr("wp5.Filler.40")} variant="secondary" onPress={() => set([...rows, Object.fromEntries(cols.map((c) => [c.k, ""]))])} /></StaffActions> : !rows.length ? <RO t="" /> : null}
    </View>
  );
}

const mk_st = (th: Theme) => StyleSheet.create({
  sec: { backgroundColor: th.s.surface, borderRadius: 20, padding: 14, gap: 12, borderWidth: 1, borderColor: dk(th, "#D6ECE3", "line") },
  ro: { backgroundColor: th.s.canvas, borderRadius: 12, paddingHorizontal: 12, paddingVertical: 8 },
  ind: { gap: 6, backgroundColor: dk(th, "#F8FBFA", "bg"), borderRadius: 14, padding: 10, borderWidth: 1, borderColor: dk(th, "#E3F0EA", "line") },
  priv: { flexDirection: "row", alignItems: "center", gap: 4 },
});
