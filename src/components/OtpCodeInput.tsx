import { ScaledTextInput } from "./Scaled";
import React, { forwardRef, useState } from "react";
import { Platform, StyleSheet, TextInput, View } from "react-native";
import { AppText } from "./ui";
import { t } from "../i18n";
import { LOGIN_COLORS, RADIUS, SPACING } from "../theme/tokens";
import { useTheme, type Theme } from "../theme/ThemeProvider";
import { dk } from "../theme/dk";

interface OtpCodeInputProps {
  value: string;
  onChangeText: (value: string) => void;
}

/** ست خانات مرئية مع حقل واحد للتعبئة التلقائية والنسخ واللصق. */
export const OtpCodeInput = forwardRef<TextInput, OtpCodeInputProps>(({ value, onChangeText }, ref) => {
  const [focused, setFocused] = useState(false);
  const activeIndex = Math.min(value.length, 5);
  const th = useTheme();
  const st = React.useMemo(() => themedCells(th), [th]);

  return (
    <View style={styles.field}>
      <View style={styles.track}>
        <View
          style={styles.cells}
          pointerEvents="none"
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
        >
          {Array.from({ length: 6 }, (_, index) => {
            const digit = value[index];
            const active = index === activeIndex && (focused || value.length < 6);
            return (
              <View
                key={index}
                style={[
                  styles.cell,
                  st.cell,
                  digit ? st.filledCell : null,
                  active ? st.activeCell : null,
                ]}
              >
                {digit ? (
                  <AppText weight="extrabold" color={st.digitColor} style={{ fontSize: 26, lineHeight: 38 }}>
                    {digit}
                  </AppText>
                ) : active ? (
                  <View style={st.activeDot} />
                ) : (
                  <View style={styles.emptyDot} />
                )}
              </View>
            );
          })}
        </View>
        <ScaledTextInput
          ref={ref}
          value={value}
          onChangeText={onChangeText}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          accessibilityLabel={t("otp.label")}
          accessibilityHint={t("otp.hint")}
          keyboardType="number-pad"
          maxLength={6}
          textContentType="oneTimeCode"
          autoComplete={Platform.OS === "android" ? "sms-otp" : "one-time-code"}
          caretHidden
          selectionColor="transparent"
          style={styles.inputOverlay}
        />
      </View>
    </View>
  );
});

OtpCodeInput.displayName = "OtpCodeInput";

/** ألوان الخانات تتبع الثيم: الفاتح مطابق للقيم السابقة، والداكن مشتق عبر dk(). */
const themedCells = (th: Theme) => ({
  cell: { borderColor: dk(th, "#DCE8E2", "line"), backgroundColor: dk(th, "#FFFFFF", "bg") },
  filledCell: { backgroundColor: dk(th, "#FFFFFF", "bg") },
  activeCell: { borderColor: dk(th, "#0F5145", "fg"), shadowColor: "#0F5145" },
  activeDot: { width: 2, height: 24, borderRadius: 1, backgroundColor: dk(th, "#0F5145", "fg") },
  digitColor: dk(th, "#0F2A25", "fg"),
});

const styles = StyleSheet.create({
  field: { gap: SPACING.sm },
  track: { position: "relative", minHeight: 58 },
  cells: {
    flexDirection: "row",
    justifyContent: "space-between",
    gap: 10,
    writingDirection: "ltr",
  },
  cell: {
    flex: 1,
    height: 58,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1.5,
    borderRadius: 22,
  },
  activeCell: {
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.16,
    shadowRadius: 6,
    elevation: 2,
  },
  emptyDot: { width: 0, height: 0 },
  inputOverlay: {
    position: "absolute",
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    width: "100%",
    height: 58,
    padding: 0,
    borderWidth: 0,
    backgroundColor: "transparent",
    color: "transparent",
    fontSize: 1,
    opacity: 0.02,
    textAlign: "center",
    writingDirection: "ltr",
  },
});
