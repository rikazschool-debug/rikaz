import React from "react";
import { Pressable, ScrollView, StyleSheet, View } from "react-native";
import { AlertTriangle } from "../lib/icons";
import { AppText } from "./ui";
import { t } from "../i18n";
import { useTheme, type Theme } from "../theme/ThemeProvider";
import { SPACING, TOUCH } from "../theme/tokens";

/**
 * حدود خطأ للشاشات: أي خطأ في الرسم يبقى داخل هذه الشجرة ولا يُسقط التطبيق.
 * النسخة الإنتاجية تُظهر بديلًا هادئًا بزر إعادة يحمّل الشجرة من جديد،
 * وفي التطوير يبقى الخطأ ظاهرًا في الكونسول مع شجرة المكوّنات (لا نُسكته أبدًا).
 */
type Props = {
  children: React.ReactNode;
  title?: string;
  message?: string;
  retryLabel?: string;
  /** تغيّر القيمة (مثل تبديل التبويب) يعيد الضبط تلقائيًا */
  resetKey?: string | number;
  onReset?: () => void;
};
type State = { error: Error | null; attempt: number };

export class ErrorBoundary extends React.Component<Props, State> {
  state: State = { error: null, attempt: 0 };

  static getDerivedStateFromError(error: Error): Partial<State> {
    return { error };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo) {
    console.error("[ErrorBoundary]", error, info?.componentStack ?? "");
  }

  componentDidUpdate(prev: Props) {
    if (this.state.error && prev.resetKey !== this.props.resetKey) this.reset(false);
  }

  /** إعادة المحاولة: تُفرغ الخطأ وتزيد المفتاح حتى تُعاد الشجرة من الصفر. */
  reset = (notify = true) => {
    if (notify) this.props.onReset?.();
    this.setState((s) => ({ error: null, attempt: s.attempt + 1 }));
  };

  render() {
    if (!this.state.error) return <React.Fragment key={this.state.attempt}>{this.props.children}</React.Fragment>;
    return (
      <ErrorFallback
        error={this.state.error}
        onRetry={this.reset}
        title={this.props.title}
        message={this.props.message}
        retryLabel={this.props.retryLabel}
      />
    );
  }
}

const ErrorFallback: React.FC<{ error: Error; onRetry: () => void; title?: string; message?: string; retryLabel?: string }> = ({ error, onRetry, title, message, retryLabel }) => {
  const th = useTheme();
  const st = React.useMemo(() => mk_st(th), [th]);
  return (
    <View style={st.wrap}>
      <ScrollView contentContainerStyle={st.card} keyboardShouldPersistTaps="handled">
        <View style={st.well}><AlertTriangle size={26} color={th.isDark ? th.x.link : th.s.primary} /></View>
        <AppText weight="extrabold" color={th.s.ink} align="center" accessibilityRole="header" style={st.title}>{title ?? t("eb.title")}</AppText>
        <AppText color={th.s.text2} align="center" style={st.body}>{message ?? t("eb.body")}</AppText>
        <Pressable onPress={onRetry} accessibilityRole="button" accessibilityLabel={retryLabel ?? t("eb.retry")} hitSlop={TOUCH.hitSlop}
          style={({ pressed }) => [st.btn, pressed && { opacity: 0.88 }]}>
          <AppText weight="bold" color={th.s.onPrimary} style={st.btnT}>{retryLabel ?? t("eb.retry")}</AppText>
        </Pressable>
        {__DEV__ ? (
          <View style={st.dev}>
            <AppText variant="micro" weight="bold" color={th.s.amberText}>{t("eb.dev")}</AppText>
            <AppText variant="micro" color={th.s.text2} style={st.devT}>{`${error?.name ?? "Error"}: ${error?.message ?? ""}`}</AppText>
          </View>
        ) : null}
      </ScrollView>
    </View>
  );
};

const mk_st = (th: Theme) => StyleSheet.create({
  wrap: { flex: 1, backgroundColor: th.s.canvas },
  card: { flexGrow: 1, alignItems: "center", justifyContent: "center", paddingHorizontal: SPACING.xl, paddingVertical: SPACING.xxxl, gap: SPACING.md, width: "100%", maxWidth: 560, alignSelf: "center" },
  well: { width: 64, height: 64, borderRadius: 22, backgroundColor: th.s.mint, alignItems: "center", justifyContent: "center" },
  title: { fontSize: 20, lineHeight: 30 },
  body: { fontSize: 14, lineHeight: 22 },
  btn: { minHeight: 48, borderRadius: 16, paddingHorizontal: SPACING.xxl, alignItems: "center", justifyContent: "center", backgroundColor: th.s.primary, marginTop: SPACING.sm },
  btnT: { fontSize: 15, lineHeight: 22 },
  dev: { marginTop: SPACING.lg, gap: 4, alignSelf: "stretch", backgroundColor: th.s.well, borderRadius: 14, padding: SPACING.md },
  devT: { writingDirection: "ltr" },
});
