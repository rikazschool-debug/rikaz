import React, { useState } from "react";
import { ActivityIndicator, Image, Pressable, View, type ViewStyle } from "react-native";
import { Camera, type LucideIcon } from "../lib/icons";
import { AppText } from "./ui";
import { useAvatar } from "../hooks/useAvatar";
import { useT } from "../i18n";
import { useTheme } from "../theme/ThemeProvider";

/** دائرة الصورة الشخصية: صورة المستخدم إن وجدت وإلا الحرف الأول. editable يضيف زر تغيير الصورة. */
export const Avatar: React.FC<{
  name: string; size: number; bg: string; fg: string; fontSize?: number; radius?: number; editable?: boolean; style?: ViewStyle; weight?: "bold" | "extrabold";
}> = ({ name, size, bg, fg, fontSize, radius, editable, style, weight = "extrabold" }) => {
  const av = useAvatar(); const tr = useT(); const th = useTheme();
  const [broken, setBroken] = useState(false);
  const r = radius ?? size / 2;
  const showImg = !!av.url && !broken;
  const body = (
    <View style={[{ width: size, height: size, borderRadius: r, backgroundColor: bg, alignItems: "center", justifyContent: "center", overflow: "hidden" }, style]}>
      {showImg ? <Image source={{ uri: av.url! }} onError={() => setBroken(true)} style={{ width: size, height: size }} resizeMode="cover" />
        : <AppText weight={weight} color={fg} style={{ fontSize: fontSize ?? size * 0.4, lineHeight: (fontSize ?? size * 0.4) * 1.35 }}>{name.trim().charAt(0) || tr("avatar.fallback")}</AppText>}
      {av.busy ? <View style={{ position: "absolute", inset: 0, backgroundColor: "rgba(0,0,0,0.35)", alignItems: "center", justifyContent: "center" }}><ActivityIndicator color="#FFFFFF" /></View> : null}
    </View>
  );
  if (!editable) return body;
  return (
    <View>
      <Pressable onPress={() => { setBroken(false); void av.change(); }} disabled={av.busy} accessibilityRole="button" accessibilityLabel={tr("avatar.change")}>{body}</Pressable>
      <View pointerEvents="none" style={{ position: "absolute", bottom: -2, end: -2, width: 30, height: 30, borderRadius: 15, backgroundColor: th.s.primary, borderWidth: 2, borderColor: th.s.surface, alignItems: "center", justifyContent: "center" }}>
        <Camera size={15} color="#FFFFFF" />
      </View>
      {av.error ? <AppText variant="caption" color="#FCA5A5" style={{ position: "absolute", top: size + 4, width: 180, left: -40, textAlign: "center" }}>{av.error}</AppText> : null}
    </View>
  );
};

/** صورة المستخدم المصغّرة للأشرطة والبطاقات: صورته الحقيقية وإلا الأيقونة الاحتياطية المعطاة. */
export const AvatarIcon: React.FC<{ size: number; radius?: number; icon: LucideIcon; iconSize: number; color: string }> = ({ size, radius, icon: Icon, iconSize, color }) => {
  const av = useAvatar();
  const tr = useT();
  const [broken, setBroken] = useState(false);
  if (av.url && !broken) {
    return <Image source={{ uri: av.url }} onError={() => setBroken(true)} style={{ width: size, height: size, borderRadius: radius ?? size / 2 }} resizeMode="cover" accessibilityLabel={tr("fix.avatar.photo")} />;
  }
  return <Icon size={iconSize} color={color} />;
};
