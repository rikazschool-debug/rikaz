import React from "react";
import { StyleSheet, View } from "react-native";
import { RikazLogo } from "./RikazLogo";
import { AppText } from "./ui";
import { COLORS, SPACING } from "../theme/tokens";
import { useT } from "../i18n";

/** الشعار مع الاسم والشعار اللفظي كما في المنصة: «ركاز | مدارس تُدار بذكاء» */
export const Brand: React.FC<{ light?: boolean; size?: number; tagline?: boolean }> = ({ light, size = 40, tagline = true }) => {
  const tr = useT();
  return (
  <View style={styles.row} accessible accessibilityRole="header" accessibilityLabel={tr("brand.label")}>
    <RikazLogo size={size} light={light} />
    <View>
      <AppText variant="headline" weight="extrabold" color={light ? COLORS.primaryForeground : COLORS.foreground} style={{ fontSize: size * 0.55, lineHeight: size * 0.8 }}>
        {tr("brand.name")}
      </AppText>
      {tagline ? (
        <AppText variant="micro" color={light ? COLORS.onPrimaryMuted : COLORS.mutedForeground}>
          {tr("brand.tagline")}
        </AppText>
      ) : null}
    </View>
  </View>
  );
};

const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", gap: SPACING.md },
});
