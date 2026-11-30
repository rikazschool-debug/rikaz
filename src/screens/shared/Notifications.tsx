// شاشة الإشعارات المشتركة (i18n: wpx2.notif.* + وضع داكن). مفاتيح الترجمة في src/i18n/wpx2.ar.ts و wpx2.en.ts.
import { openNotificationLink } from "../../lib/inAppLink";
import React, { useCallback, useEffect, useState } from "react";
import { Pressable, ScrollView, StyleSheet, View } from "react-native";
import { Bell, BellOff, CalendarDays, Car, Check, ClipboardCheck, FileText, Flag, Megaphone, MessageCircle, Star, TriangleAlert, Users, Video } from "../../lib/icons";
import { AppText } from "../../components/ui";
import { SSubBar } from "../../components/student/SKit";
import { DataState } from "../../components/StudentKit";
import { fetchNotifications, markNotificationsRead, type NotificationRow } from "../../api/notifications";
import { useTheme, type Theme } from "../../theme/ThemeProvider";
import { tintPair } from "../../theme/palettes";
import { useT, t as tI18n } from "../../i18n";
import { fmtTime, fmtWeekday, localeOf } from "../../i18n/core";

/** قائمة الإشعارات مع التعليم كمقروء؛ تُعرض داخل تبويب التواصل. */
export const NotificationsList: React.FC<{ cards?: boolean; onUnread?: (n: number) => void; previewRows?: NotificationRow[] ; basicFilters?: boolean; onController?: (c: { unread: number; readAll: () => void }) => void }> = ({ cards, onUnread, previewRows , basicFilters, onController }) => {
  const tr = useT();
  const th = useTheme(); const styles = use_styles(th);
  const [rows, setRows] = useState<NotificationRow[] | null>(previewRows ?? null);
  const [error, setError] = useState(false);
  const load = useCallback(() => {
    setError(false);
    setRows(null);
    fetchNotifications().then(setRows).catch(() => setError(true));
  }, []);
  useEffect(() => { if (!previewRows) load(); }, [load]); // eslint-disable-line react-hooks/exhaustive-deps
  const mark = async (ids: string[]) => {
    try {
      await markNotificationsRead(ids);
      const now = new Date().toISOString();
      setRows((r) => r?.map((n) => (ids.includes(n.id) ? { ...n, read_at: now } : n)) ?? r);
    } catch {
      // تبقى غير مقروءة؛ لا نغيّر العرض
    }
  };
  const unread = (rows ?? []).filter((n) => !n.read_at);
  useEffect(() => { if (rows) onUnread?.(rows.filter((n) => !n.read_at).length); }, [rows]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { onController?.({ unread: unread.length, readAll: () => void mark(unread.map((n) => n.id)) }); }, [rows]); // eslint-disable-line react-hooks/exhaustive-deps
  const [filter, setFilter] = useState<"all" | "homework" | "grades" | "admin" | "unread" | "alerts">("all");
  const filters = basicFilters ? BASIC_FILTERS : FILTERS;
  const shown = (rows ?? []).filter((n) => (filter === "all" ? true : filter === "unread" ? !n.read_at : filter === "alerts" ? ALERT_RE.test(n.title) : category(n) === filter));
  const today = shown.filter((n) => isToday(n.created_at));
  const earlier = shown.filter((n) => !isToday(n.created_at));
  const renderGroup = (title: string, list: NotificationRow[], wash: boolean, first = false) =>
    list.length ? (
      <View key={title} style={[styles.group, !cards && styles.groupP, !cards && !first && { marginTop: 5 }]}>
        <View style={[styles.secRow, cards && { justifyContent: "space-between" }]}>
          <View style={styles.secRow}><View style={styles.secBar} /><AppText weight="extrabold" color={th.x.title} style={styles.secTitle}>{title}</AppText></View>
          {cards && first && unread.length ? <Pressable onPress={() => void mark(unread.map((n) => n.id))} accessibilityRole="button" accessibilityLabel={tr("wpx2.notif.7")} hitSlop={8}><AppText weight="bold" color={th.s.primary} style={styles.fText}>{tr("wpx2.notif.8")}</AppText></Pressable> : null}
        </View>
        <View style={cards ? styles.cardsWrap : [styles.panel, wash && { backgroundColor: th.s.canvas }]}>
          {list.map((n, i) => {
            const k = kindOf(n, !!cards);
            const tint = tintPair(th.isDark, k.bg, k.fg);
            const Icon = k.icon;
            return (
              <Pressable
                key={n.id}
                accessibilityRole="button"
                accessibilityLabel={n.read_at ? n.title : tr("wpx2.notif.9", { title: n.title })}
                onPress={() => {
                  if (!n.read_at) void mark([n.id]);
                  if (n.link) openNotificationLink(n.link);
                }}
                style={cards ? styles.cardRow : [styles.row, styles.rowP, i > 0 && styles.rowLine]}
              >
                <View style={[styles.chip, !cards && styles.chipP, { backgroundColor: tint.bg }]}><Icon size={cards ? 24 : 22} color={tint.fg} strokeWidth={2} /></View>
                <View style={styles.rowBody}>
                  <AppText weight="extrabold" color={th.x.title} numberOfLines={2} style={styles.rowTitle}>{n.title}</AppText>
                  {n.body ? <AppText color={th.x.subtitle} numberOfLines={3} style={styles.rowSub}>{n.body}</AppText> : null}
                  {cards ? <AppText color={th.s.muted} style={styles.time}>{wash ? timeOnly(n.created_at) : dayLabel(n.created_at)}</AppText> : null}
                </View>
                {cards ? (!n.read_at ? <View style={styles.dotAbs} /> : null) : (
                <View style={styles.rowSide}>
                  <AppText color={th.x.subtitle} style={[styles.time, styles.timeP]}>{wash ? timeOnly(n.created_at) : dayLabel(n.created_at, true)}</AppText>
                  {!n.read_at ? <View style={styles.dot} /> : null}
                </View>)}
              </Pressable>
            );
          })}
        </View>
      </View>
    ) : null;
  return (
    <DataState loading={!rows && !error} error={error} empty={!!rows && !rows.length && !basicFilters} emptyTitle={tr("wpx2.notif.10")} onRetry={load}>
      <View style={[styles.list, !cards && { gap: 24 }]}>
        <View style={[styles.filters, basicFilters && { gap: 10 }]}>
          {filters.map((f) => {
            const on = filter === f.key;
            return (
              <Pressable key={f.key} onPress={() => setFilter(f.key)} accessibilityRole="button" accessibilityState={{ selected: on }} style={[styles.fChip, basicFilters && { paddingHorizontal: 18 }, on && styles.fChipOn]}>
                <AppText weight="bold" color={on ? th.s.primary : th.x.subtitle} style={styles.fText}>{tr(f.lk)}</AppText>
              </Pressable>
            );
          })}
          {unread.length && !cards && !onController ? (
            <Pressable onPress={() => void mark(unread.map((n) => n.id))} accessibilityRole="button" accessibilityLabel={tr("wpx2.notif.7")} style={styles.readAll}>
              <Check size={18} color={th.s.primary} />
              <AppText weight="bold" color={th.x.title} style={styles.fText}>{tr("wpx2.notif.7")}</AppText>
            </Pressable>
          ) : null}
        </View>
        {shown.length ? (
          <>
            {renderGroup(tr("wpx2.notif.12"), today, true, true)}
            {renderGroup(cards ? tr("wpx2.notif.13") : tr("wpx2.notif.14"), earlier, false, !today.length)}
          </>
        ) : (
          <View style={basicFilters ? styles.group : undefined}>
          {basicFilters ? <View style={styles.secRow}><View style={styles.secBar} /><AppText weight="extrabold" color={th.x.title} style={styles.secTitle}>{tr("wpx2.notif.12")}</AppText></View> : null}
          <View style={[styles.empty, basicFilters && { paddingVertical: 45, marginTop: 6 }]}>
            <View style={[styles.emptyIcon, basicFilters && { width: 76, height: 76 }]}><BellOff size={36} color={th.s.primary} /></View>
            <AppText weight="extrabold" color={th.x.title} style={styles.emptyTitle}>{tr("wpx2.notif.10")}</AppText>
            <AppText color={th.x.subtitle} align="center" style={[styles.emptySub, basicFilters && { fontSize: 13 }]}>{tr("wpx2.notif.11")}</AppText>
          </View>
          </View>
        )}
      </View>
    </DataState>
  );
};

const BASIC_FILTERS = [{ key: "all", lk: "wpx2.notif.1" }, { key: "unread", lk: "wpx2.notif.2" }, { key: "alerts", lk: "wpx2.notif.3" }] as const;
const ALERT_RE = /غياب|تنبيه|تأخر|تحذير/;
/** صفحة الإشعارات المستقلة (تصميم 06): قراءة الكل في رأس الصفحة. */
export const NotificationsPage: React.FC<{ onBack: () => void; onUnread?: (n: number) => void; previewRows?: NotificationRow[] }> = ({ onBack, onUnread, previewRows }) => {
  const tr = useT();
  const th = useTheme(); const styles = use_styles(th);
  const [c, setC] = useState<{ unread: number; readAll: () => void }>({ unread: 0, readAll: () => {} });
  return (
    <View style={{ flex: 1 }}>
      <SSubBar title={tr("wpx2.notif.15")} onBack={onBack} extraTop={12} extraX={4} end={(
        <Pressable onPress={c.readAll} accessibilityRole="button" accessibilityLabel={tr("wpx2.notif.7")} style={styles.readAll}>
          <Check size={18} color={th.s.primary} />
          <AppText weight="bold" color={th.x.title} style={styles.fText}>{tr("wpx2.notif.7")}</AppText>
        </Pressable>
      )} />
      <ScrollView style={{ flex: 1 }} contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 2, paddingBottom: 48 }}>
        <NotificationsList basicFilters onUnread={onUnread} previewRows={previewRows} onController={setC} />
      </ScrollView>
    </View>
  );
};

const FILTERS = [{ key: "all", lk: "wpx2.notif.1" }, { key: "homework", lk: "wpx2.notif.4" }, { key: "grades", lk: "wpx2.notif.5" }, { key: "admin", lk: "wpx2.notif.6" }] as const;
/** تصنيف الإشعار لشرائح التصفية كما في التصميم؛ غير المصنّف يظهر ضمن الكل فقط. (عناوين الخادم عربية دائمًا) */
function category(n: NotificationRow): "homework" | "grades" | "admin" | "other" {
  const t = n.title;
  if (/درجة|نتيجة|نتائج/.test(t)) return "grades";
  if (/واجب|اختبار/.test(t)) return "homework";
  if (/إعلان|تعميم/.test(t)) return "admin";
  return "other";
}
const TZ = "Asia/Riyadh";
const dayKey = (v: string) => new Date(v).toLocaleDateString("en-CA", { timeZone: TZ });
const isToday = (v: string) => dayKey(v) === dayKey(new Date().toISOString());
const timeOnly = (v: string) => fmtTime(v);
const dayLabel = (v: string, dayOnly = false) => {
  const d = new Date(v);
  const y = new Date(Date.now() - 86400000);
  if (dayOnly && dayKey(v) === dayKey(y.toISOString())) return tYesterday();
  return Date.now() - d.getTime() < 6 * 86400000 ? `${fmtWeekday(v)}${dayOnly ? "" : ` ${timeOnly(v)}`}` : new Intl.DateTimeFormat(localeOf(undefined, true), { timeZone: TZ, day: "numeric", month: "numeric" }).format(d);
};
// "أمس" خارج المكوّنات: t من i18n يتبع اللغة الحالية عند كل استدعاء.
const tYesterday = () => tI18n("wpx2.notif.13");
/** لا يوجد نوع في الصف؛ تُستنتج الأيقونة من نص العنوان فقط (عناوين الخادم عربية). */
function kindOf(n: NotificationRow, cards = true) {
  const t = `${n.title} ${n.link ?? ""}`;
  if (/غياب|تحذير/.test(t)) return { icon: TriangleAlert, bg: "#FCE3E3", fg: "#C62828" };
  if (/درجة|نتيجة/.test(t)) return { icon: Star, bg: "#DDF3E8", fg: "#17855E" };
  if (/حصة|مباشرة|بث/.test(t)) return { icon: Video, bg: "#E3ECFF", fg: "#2F5BD3" };
  if (/إعلان|تعميم/.test(t)) return { icon: Megaphone, bg: "#EDE4FA", fg: "#6B2FD0" };
  if (/استلام|انصراف/.test(t)) return { icon: Car, bg: "#DDF3E8", fg: "#17855E" };
  if (/تأخر/.test(t)) return { icon: CalendarDays, bg: "#FDEBD3", fg: "#C46A0A" };
  if (/فعالية|معرض|رحلة/.test(t)) return { icon: Flag, bg: "#FCE4EE", fg: "#C0306C" };
  if (/واجب|اختبار|homework/.test(t)) return { icon: cards ? ClipboardCheck : FileText, bg: "#FFEBD3", fg: "#C2570C" };
  if (/رسالة|محادثة|chat|messages/.test(t)) return { icon: MessageCircle, bg: "#E6EAFB", fg: "#3447C9" };
  if (/حضور|attendance/.test(t)) return { icon: ClipboardCheck, bg: "#DFF0EA", fg: "#0F5145" };
  if (/اجتماع|أولياء|meeting/.test(t)) return { icon: Users, bg: "#EDE4FA", fg: "#6B2FD0" };
  if (/جدول|حصة|timetable/.test(t)) return { icon: CalendarDays, bg: "#DDF1EF", fg: "#0F5145" };
  return { icon: Bell, bg: "#DFF0EA", fg: "#0F5145" };
}

const mk_styles = (t: Theme) => StyleSheet.create({
  cardsWrap: { gap: 12 },
  cardRow: { flexDirection: "row", alignItems: "flex-start", gap: 14, padding: 16, borderRadius: 26, backgroundColor: t.s.surface, shadowColor: t.s.primary, shadowOpacity: 0.07, shadowRadius: 12, shadowOffset: { width: 0, height: 4 }, elevation: 2 },
  dotAbs: { position: "absolute", top: 18, end: 18, width: 10, height: 10, borderRadius: 5, backgroundColor: t.s.secondary },
  list: { gap: 16 },
  filters: { flexDirection: "row", alignItems: "center", gap: 8 },
  fChip: { height: 40, paddingHorizontal: 14, borderRadius: 20, backgroundColor: t.s.surface, borderWidth: 1.5, borderColor: t.s.border, alignItems: "center", justifyContent: "center" },
  fChipOn: { borderColor: t.s.primary, borderWidth: 2 },
  fText: { fontSize: 14, lineHeight: 20 },
  readAll: { marginStart: "auto", height: 44, paddingHorizontal: 16, borderRadius: 22, backgroundColor: t.s.surface, flexDirection: "row", alignItems: "center", gap: 8, shadowColor: t.s.primary, shadowOpacity: 0.08, shadowRadius: 10, shadowOffset: { width: 0, height: 4 }, elevation: 2 },
  group: { gap: 12 },
  secRow: { flexDirection: "row", alignItems: "center", gap: 10 },
  secBar: { width: 5, height: 22, borderRadius: 3, backgroundColor: t.s.primary },
  secTitle: { fontSize: 18, lineHeight: 26 },
  panel: { backgroundColor: t.s.surface, borderRadius: 28, overflow: "hidden", shadowColor: t.s.primary, shadowOpacity: 0.08, shadowRadius: 14, shadowOffset: { width: 0, height: 5 }, elevation: 2 },
  groupP: { gap: 17 },
  rowP: { paddingTop: 20, paddingBottom: 14 },
  chipP: { width: 46, height: 46 },
  row: { flexDirection: "row", alignItems: "flex-start", gap: 14, paddingVertical: 16, paddingHorizontal: 14 },
  rowLine: { borderTopWidth: 1, borderTopColor: t.s.hairline },
  chip: { width: 44, height: 44, borderRadius: 16, alignItems: "center", justifyContent: "center" },
  rowBody: { flex: 1, gap: 4, alignItems: "flex-start" },
  rowTitle: { fontSize: 16, lineHeight: 24 },
  rowSub: { fontSize: 13.5, lineHeight: 20 },
  rowSide: { alignItems: "flex-end", gap: 10, minWidth: 44 },
  time: { fontSize: 12.5, lineHeight: 18 },
  timeP: { fontSize: 11.5, lineHeight: 16 },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: t.s.primary },
  empty: { alignItems: "center", gap: 10, paddingVertical: 40, paddingHorizontal: 24, borderRadius: 28, borderWidth: 2, borderStyle: "dashed", borderColor: t.s.border, backgroundColor: t.s.surface },
  emptyIcon: { width: 72, height: 72, borderRadius: 24, backgroundColor: t.s.mint, alignItems: "center", justifyContent: "center", marginBottom: 6 },
  emptyTitle: { fontSize: 20, lineHeight: 28 },
  emptySub: { fontSize: 14, lineHeight: 24 },
});
const use_styles = (t: Theme) => React.useMemo(() => mk_styles(t), [t]);
