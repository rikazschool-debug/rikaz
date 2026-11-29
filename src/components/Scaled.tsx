import React, { forwardRef } from "react";
import { Text, TextInput, type TextInputProps, type TextProps } from "react-native";
import { MAX_FONT_MULT, scaleText } from "../theme/uiScale";

/** Text عادي بنفس مقياس AppText وبسقف تكبير الخط. */
export const ScaledText: React.FC<TextProps> = ({ style, ...rest }) => <Text maxFontSizeMultiplier={MAX_FONT_MULT} {...rest} style={scaleText(style)} />;

/** TextInput بنفس مقياس الخط وبسقف تكبير الخط. */
export const ScaledTextInput = forwardRef<TextInput, TextInputProps>(({ style, ...rest }, ref) => <TextInput ref={ref} maxFontSizeMultiplier={MAX_FONT_MULT} {...rest} style={scaleText(style)} />);
ScaledTextInput.displayName = "ScaledTextInput";
