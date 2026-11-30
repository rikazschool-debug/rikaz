import { t } from "../i18n";
import React from "react";
import { Image } from "react-native";

interface RikazLogoProps {
  size?: number;
  light?: boolean;
  color?: string;
}

/** شعار ركاز المعتمد (البلاطة الزمردية وحرف R مقتطع). الألوان الأصلية للشعار، أو لون واحد عند light/color. */
export const RikazLogo: React.FC<RikazLogoProps> = ({ size = 40, light = false, color }) => (
  <Image
    source={require("../../assets/logo-mark.png")}
    style={{ width: size, height: size, tintColor: color ?? (light ? "#FFFFFF" : undefined) }}
    resizeMode="contain"
    accessibilityRole="image"
    accessibilityLabel={t("logo.alt")}
  />
);
