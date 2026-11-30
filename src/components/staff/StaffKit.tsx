import React, { useCallback, useRef, useState } from "react";
import { KeyboardAvoidingView, Modal, Platform, Pressable, StyleSheet, View } from "react-native";
import { SBadge, SCard, SWell } from "../student/SKit";
import { AppText, Button, Notice, TextField } from "../ui";

/** وقت بتوقيت الرياض من طابع زمني ISO. */
export const clock = (t?: string | null) => (t ? new Date(t).toLocaleTimeString(localeOf(), { hour: "2-digit", minute: "2-digit", timeZone: "Asia/Riyadh" }) : "—");

/** زر إجراء بحجم معتدل (ارتفاع 40) بثلاث درجات: أساسي، ثانوي، شفاف. */
export const StaffBtn: React.FC<{ title: string; onPress: () => void; variant?: "primary" | "secondary" | "ghost"; disabled?: boolean }> = ({ title, onPress, variant = "primary", disabled }) => {
  const th = useTheme(); const st = use_st(th);
  return (
  <Pressable accessibilityRole="button" accessibilityLabel={title} accessibilityState={{ disabled: !!disabled }} disabled={disabled} onPress={onPress}
    style={({ pressed }) => [st.btn, variant === "primary" ? st.btnP : variant === "secondary" ? st.btnS : st.btnG, (pressed || disabled) && { opacity: disabled ? 0.45 : 0.85 }]}>
    <AppText weight="bold" color={variant === "primary" ? th.s.onPrimary : variant === "secondary" ? th.x.link : P(th, "#4E6760", th.x.chipOff)} style={{ fontSize: 13, lineHeight: 20 }}>{title}</AppText>
  </Pressable>
  );
};
import { DataState } from "../StudentKit";
import { errorText } from "../../hooks/useLoad";
import { useTheme, type Theme } from "../../theme/ThemeProvider";
import { t as tg, useT, localeOf } from "../../i18n";
const P = (t: Theme, l: string, d: string) => (t.isDark ? d : l);
import type { LucideIcon } from "../../lib/icons";

export type StaffTone = "mint" | "amber" | "blue" | "violet" | "danger" | "muted";

/** بطاقة صف موحّدة لكل أقسام الكادر: مربع أيقونة، عنوان، أسطر وصف، شارات، ثم أزرار الإجراءات. */
export const StaffRow: React.FC<{ icon: LucideIcon; tone?: StaffTone; title: string; lines?: (string | null | undefined | false)[]; chips?: { label: string; tone?: StaffTone }[]; children?: React.ReactNode; onPress?: () => void }> = ({ icon, tone = "mint", title, lines, chips, children, onPress }) => {
  const th = useTheme(); const st = use_st(th);
  return (
  <SCard onPress={onPress} label={title}>
    <View style={st.head}>
      <SWell icon={icon} tone={tone} size={48} />
      <View style={st.flex}>
        <AppText weight="extrabold" color={th.s.ink} style={st.title}>{title}</AppText>
        {(lines ?? []).filter(Boolean).map((l, i) => <AppText key={i} color={th.s.text2} style={st.line}>{String(l)}</AppText>)}
        {chips?.length ? <View style={st.chips}>{chips.map((c) => <SBadge key={c.label} label={c.label} tone={c.tone ?? "muted"} />)}</View> : null}
      </View>
    </View>
    {children ? <View style={st.actions}>{children}</View> : null}
  </SCard>
  );
};

/** صف أزرار الإجراءات (يلتف على أكثر من سطر). */
export const StaffActions: React.FC<{ children: React.ReactNode }> = ({ children }) => { const st = use_st(useTheme()); return <View style={st.actionRow}>{children}</View>; };

/** قائمة بحالات التحميل/الخطأ/الفراغ الموحّدة. */
export function StaffList<R>({ loading, error, rows, emptyTitle, onRetry, render }: { loading: boolean; error: boolean; rows: R[] | null | undefined; emptyTitle: string; onRetry: () => void; render: (r: R, i: number) => React.ReactNode }) {
  const list = rows ?? [];
  if (loading && !list.length) return <DataState loading />;
  if (error) return <DataState error onRetry={onRetry} />;
  if (!list.length) return <DataState empty emptyTitle={emptyTitle} />;
  return <View style={{ gap: 10 }}>{list.map(render)}</View>;
}

/** تشغيل إجراء كتابة مع حالة انشغال ورسالة نجاح/خطأ بصياغة عربية موحّدة. */
export function useRunner() {
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ tone: "success" | "error"; t: string } | null>(null);
  const run = useCallback(async (fn: () => Promise<unknown>, ok: string, after?: () => void) => {
    setBusy(true); setMsg(null);
    try { await fn(); setMsg({ tone: "success", t: ok }); after?.(); return true; } catch (e) { setMsg({ tone: "error", t: errorText(e) }); return false; } finally { setBusy(false); }
  }, []);
  const node = msg ? <Notice tone={msg.tone}>{msg.t}</Notice> : null;
  return { busy, run, msg, setMsg, node };
}

type AskOpts = { title: string; label?: string; message?: string; confirm?: string; numeric?: boolean; required?: boolean; text?: boolean; options?: string[]; hideCancel?: boolean };
type Pending = AskOpts & { resolve: (v: string | null) => void };

/** بديل عن نوافذ النظام: ورقة سفلية للتأكيد أو لإدخال نص قصير (سبب، رقم). */
export function useStaffAsk(): { askText: (o: AskOpts) => Promise<string | null>; confirm: (title: string, message?: string, ok?: string) => Promise<boolean>; choose: (title: string, options: string[], message?: string) => Promise<string | null>; info: (title: string, message?: string) => Promise<void>; node: React.ReactNode } {
  const th = useTheme(); const st = use_st(th); const tr = useT();
  const [p, setP] = useState<Pending | null>(null);
  const [val, setVal] = useState("");
  const ref = useRef<Pending | null>(null);
  const open = (o: Pending) => { ref.current = o; setVal(""); setP(o); };
  const done = (v: string | null) => { const c = ref.current; ref.current = null; setP(null); c?.resolve(v); };
  const askText = (o: AskOpts) => new Promise<string | null>((resolve) => open({ ...o, text: true, resolve }));
  const confirm = (title: string, message?: string, ok = tg("common.confirm")) => new Promise<boolean>((resolve) => open({ title, message, confirm: ok, resolve: (v) => resolve(v !== null) }));
  const choose = (title: string, options: string[], message?: string) => new Promise<string | null>((resolve) => open({ title, message, options, resolve }));
  const info = (title: string, message?: string) => new Promise<void>((resolve) => open({ title, message, confirm: tg("common.ok"), hideCancel: true, resolve: () => resolve() }));
  const need = p?.text && p.required !== false;
  const node = (
    <Modal visible={!!p} transparent animationType="slide" onRequestClose={() => done(null)}>
      <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : undefined} style={st.fill}>
        <Pressable style={st.backdrop} onPress={() => done(null)} accessibilityLabel={tr("common.close")}>
          <Pressable style={st.sheet} onPress={() => undefined}>
            <View style={st.grab} />
            <AppText weight="extrabold" color={th.s.ink} style={{ fontSize: 16, lineHeight: 24 }}>{p?.title ?? ""}</AppText>
            {p?.message ? <AppText color={th.s.text2} style={{ fontSize: 13, lineHeight: 21 }}>{p.message}</AppText> : null}
            {p?.text ? <TextField label={p.label ?? tr("common.details")} value={val} onChangeText={setVal} multiline={!p.numeric} keyboardType={p.numeric ? "number-pad" : "default"} maxLength={p.numeric ? 4 : 400} ltr={p.numeric} autoFocus /> : null}
            {p?.options ? (
              <View style={{ gap: 8 }}>
                {p.options.map((o) => <StaffBtn key={o} title={o} variant="secondary" onPress={() => done(o)} />)}
                <StaffBtn title={tr("common.cancel")} variant="secondary" onPress={() => done(null)} />
              </View>
            ) : (
              <View style={st.actionRow}>
                <StaffBtn title={p?.confirm ?? tr("common.confirm")} disabled={!!need && !val.trim()} onPress={() => done(p?.text ? val.trim() : "ok")} />
                {p?.hideCancel ? null : <StaffBtn title={tr("common.cancel")} variant="secondary" onPress={() => done(null)} />}
              </View>
            )}
          </Pressable>
        </Pressable>
      </KeyboardAvoidingView>
    </Modal>
  );
  return { askText, confirm, choose, info, node };
}

const mk_st = (t: Theme) => StyleSheet.create({
  btn: { minHeight: 40, paddingHorizontal: 16, borderRadius: 14, alignItems: "center", justifyContent: "center" },
  btnP: { backgroundColor: t.s.primary },
  btnS: { backgroundColor: P(t, "#E6F3EE", t.s.mint) },
  btnG: { backgroundColor: "transparent" },
  head: { flexDirection: "row", alignItems: "flex-start", gap: 12 },
  flex: { flex: 1, gap: 2 },
  title: { fontSize: 14.5, lineHeight: 22 },
  line: { fontSize: 12.5, lineHeight: 19 },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 6, marginTop: 4 },
  actions: { marginTop: 10 },
  actionRow: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: 8 },
  fill: { flex: 1 },
  backdrop: { flex: 1, backgroundColor: P(t, "rgba(15,42,37,0.45)", t.c.overlay), justifyContent: "flex-end" },
  sheet: { backgroundColor: t.s.surface, borderTopLeftRadius: 28, borderTopRightRadius: 28, paddingHorizontal: 18, paddingTop: 10, paddingBottom: 22, gap: 12 },
  grab: { alignSelf: "center", width: 44, height: 5, borderRadius: 3, backgroundColor: P(t, "#D6E3DD", t.s.border) },
});
const use_st = (t: Theme) => React.useMemo(() => mk_st(t), [t]);
