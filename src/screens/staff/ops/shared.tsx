// Ops workstream (ws/14) shared native helpers: date/number formatting (Riyadh), extra icons, small UI atoms.
// Matches the web design identity via StaffKit/SKit; nothing here calls the network.
import React, { useMemo } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import * as L from "lucide-react-native";
import type { LucideIcon } from "lucide-react-native";
import { ICON_SCALE, Check } from "../../../lib/icons";
import { AppText } from "../../../components/ui";
import { useTheme, type Theme } from "../../../theme/ThemeProvider";
import { localeOf } from "../../../i18n/core";

// ---- icons not yet exported by lib/icons.tsx (same wrap, same scale) ----
function wrap(C: LucideIcon): LucideIcon {
  const W = React.forwardRef<unknown, { size?: number | string }>((p, r) => {
    const size = typeof p.size === "number" ? p.size : p.size === undefined ? 24 : Number(p.size);
    return React.createElement(C as never, { ...(p as object), ref: r, size: Math.round(size * ICON_SCALE * 2) / 2 } as never);
  });
  W.displayName = (C as { displayName?: string }).displayName ?? "Icon";
  return W as unknown as LucideIcon;
}
export const Wrench = wrap(L.Wrench as LucideIcon);
export const Bus = wrap(L.Bus as LucideIcon);
export const Construction = wrap(L.Construction as LucideIcon);
export const Zap = wrap(L.Zap as LucideIcon);
export const History = wrap(L.History as LucideIcon);
export const Power = wrap(L.Power as LucideIcon);
export const Copy = wrap(L.Copy as LucideIcon);
export const RotateCcw = wrap(L.RotateCcw as LucideIcon);
export const KeyRound = wrap(L.KeyRound as LucideIcon);
export const ShieldOff = wrap(L.ShieldOff as LucideIcon);
export const ShieldAlert = wrap(L.ShieldAlert as LucideIcon);
export const ArchiveRestore = wrap(L.ArchiveRestore as LucideIcon);
export const XCircle = wrap(L.XCircle as LucideIcon);
export const CircleSlash = wrap(L.CircleSlash as LucideIcon);
export const Hourglass = wrap(L.Hourglass as LucideIcon);
export const Cpu = wrap(L.Cpu as LucideIcon);
export const ListTree = wrap(L.ListTree as LucideIcon);
export const OctagonAlert = wrap(L.OctagonAlert as LucideIcon);
export const ScrollText = wrap(L.ScrollText as LucideIcon);
export const BookOpenText = wrap(L.BookOpenText as LucideIcon);
export const LibraryBig = wrap(L.LibraryBig as LucideIcon);
export const PencilRuler = wrap(L.PencilRuler as LucideIcon);
export const LayoutDashboard = wrap(L.LayoutDashboard as LucideIcon);
export const PhoneIncoming = wrap(L.PhoneIncoming as LucideIcon);
export const PhoneOutgoing = wrap(L.PhoneOutgoing as LucideIcon);
export const PhoneMissed = wrap(L.PhoneMissed as LucideIcon);
export const Ticket = wrap(L.Ticket as LucideIcon);
export const Settings2 = wrap(L.Settings2 as LucideIcon);
export const Activity = wrap(L.Activity as LucideIcon);
export const RefreshCw = wrap(L.RefreshCw as LucideIcon);
export const Eye = wrap(L.Eye as LucideIcon);
export const ShoppingCart = wrap(L.ShoppingCart as LucideIcon);
export const Hammer = wrap(L.Hammer as LucideIcon);
export const GitBranch = wrap(L.GitBranch as LucideIcon);
export const Headset = wrap(L.Headset as LucideIcon);
export const CalendarClock = wrap(L.CalendarClock as LucideIcon);
export const FlaskConical = wrap(L.FlaskConical as LucideIcon);
export const MessageSquareText = wrap(L.MessageSquareText as LucideIcon);
export const UserCog = wrap(L.UserCog as LucideIcon);
export const ClipboardCheck = wrap(L.ClipboardCheck as LucideIcon);
export const BadgeCheck = wrap(L.BadgeCheck as LucideIcon);
export const Layers = wrap(L.Layers as LucideIcon);
export const Tag = wrap(L.Tag as LucideIcon);
export const Link2 = wrap(L.Link2 as LucideIcon);
export const Bot = wrap(L.Bot as LucideIcon);
export const Send = wrap(L.Send as LucideIcon);
export const StickyNote = wrap(L.StickyNote as LucideIcon);
export const ArrowLeftRight = wrap(L.ArrowLeftRight as LucideIcon);
export const Lock = wrap(L.Lock as LucideIcon);
export const Plus = wrap(L.Plus as LucideIcon);
export const FileText = wrap(L.FileText as LucideIcon);

// ---- formatting (same locales/timezone as the web) ----
export const dt = (d?: string | null) => (d ? new Date(d).toLocaleString(localeOf(undefined, true), { timeZone: "Asia/Riyadh", dateStyle: "medium", timeStyle: "short" }) : "—");
export const dd = (d?: string | null) => (d ? new Date(d.length === 10 ? d + "T12:00:00" : d).toLocaleDateString(localeOf(undefined, true), { timeZone: "Asia/Riyadh" }) : "—");
/** حماية الأرقام والمعرفات داخل النص العربي (اتجاه LTR). */
export const ltr = (v: unknown) => `⁦${String(v ?? "")}⁩`;

/** مفتاح عشوائي (idempotency key) بدون اعتماديات. */
export const newKey = () => "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (c) => { const r = (Math.random() * 16) | 0; return (c === "x" ? r : (r & 0x3) | 0x8).toString(16); });

// ---- small atoms ----
/** لوحة بعنوان (Panel في الويب) فوق بطاقة بيضاء ناعمة. */
export const OpPanel: React.FC<{ title: string; count?: number | null; end?: React.ReactNode; children: React.ReactNode }> = ({ title, count, end, children }) => {
  const th = useTheme(); const st = useSt(th);
  return (
  <View style={st.panel}>
    <View style={st.panelHead}>
      <AppText weight="bold" color={th.s.ink} style={{ fontSize: 14.5 }}>{title}{count != null ? ` (${count})` : ""}</AppText>
      {end}
    </View>
    {children}
  </View>
  );
};

/** شبكة حقائق (تسمية فوق قيمة) كما في DetailHeader. */
export const FactGrid: React.FC<{ facts: [string, string | null | undefined][] }> = ({ facts }) => {
  const th = useTheme(); const st = useSt(th);
  return (
  <View style={st.facts}>
    {facts.filter((f): f is [string, string] => !!f[1]).map(([l, v]) => (
      <View key={l} style={st.fact}>
        <AppText variant="micro" color={th.s.text2}>{l}</AppText>
        <AppText weight="semibold" color={th.s.ink} style={{ fontSize: 12.5, lineHeight: 18 }}>{v}</AppText>
      </View>
    ))}
  </View>
  );
};

/** خانة اختيار (checkbox) بنفس هوية التطبيق. */
export const OpCheck: React.FC<{ label: string; checked: boolean; onChange: (v: boolean) => void; disabled?: boolean }> = ({ label, checked, onChange, disabled }) => {
  const th = useTheme(); const st = useSt(th);
  return (
  <Pressable accessibilityRole="checkbox" accessibilityState={{ checked, disabled }} disabled={disabled} onPress={() => onChange(!checked)} style={st.check} hitSlop={8}>
    <View style={[st.box, checked && st.boxOn, disabled && { opacity: 0.5 }]}>{checked ? <Check size={14} color="#FFFFFF" /> : null}</View>
    <AppText color={th.s.ink} style={{ fontSize: 13, flexShrink: 1 }}>{label}</AppText>
  </Pressable>
  );
};

/** حالة عرض فارغة داخل لوحة. */
export const OpEmpty: React.FC<{ title: string; hint?: string }> = ({ title, hint }) => {
  const th = useTheme(); const st = useSt(th);
  return (
  <View style={{ paddingVertical: 18, alignItems: "center", gap: 4 }}>
    <AppText weight="semibold" color={th.s.text2} style={{ fontSize: 13 }}>{title}</AppText>
    {hint ? <AppText variant="micro" color={th.s.text2} align="center">{hint}</AppText> : null}
  </View>
  );
};

/** زر ترقيم «تحميل المزيد». */
export const OpMore: React.FC<{ title: string; onPress: () => void; disabled?: boolean }> = ({ title, onPress, disabled }) => {
  const th = useTheme(); const st = useSt(th);
  return (
  <Pressable accessibilityRole="button" disabled={disabled} onPress={onPress} style={[st.more, disabled && { opacity: 0.5 }]}>
    <AppText weight="semibold" color={th.x.link} style={{ fontSize: 13 }}>{title}</AppText>
  </Pressable>
  );
};

const mk = (t: Theme) => StyleSheet.create({
  panel: { backgroundColor: t.s.surface, borderRadius: 20, borderWidth: 1, borderColor: t.s.hairline, padding: 14, gap: 10, marginTop: 12 },
  panelHead: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 8 },
  facts: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
  fact: { minWidth: "30%", flexGrow: 1, gap: 2 },
  check: { flexDirection: "row", alignItems: "center", gap: 8, paddingVertical: 6 },
  box: { width: 22, height: 22, borderRadius: 7, borderWidth: 1.5, borderColor: t.s.text2, alignItems: "center", justifyContent: "center", backgroundColor: t.s.surface },
  boxOn: { backgroundColor: t.isDark ? "#1B8570" : t.s.primary, borderColor: t.isDark ? "#1B8570" : t.s.primary },
  more: { alignSelf: "center", paddingVertical: 10, paddingHorizontal: 18 },
});
const useSt = (t: Theme) => useMemo(() => mk(t), [t]);
