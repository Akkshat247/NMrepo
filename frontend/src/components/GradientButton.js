import React, { useMemo } from 'react';
import { Pressable, Text, StyleSheet, ActivityIndicator, View } from 'react-native';
import { useTheme } from '../theme/ThemeContext';
import { radius, typography, shadow, transition } from '../theme/theme';

/**
 * Primary call-to-action: a solid green pill with dark ink text. Lifts on hover
 * and dips on press (web transitions). `variant="outline"` gives the bordered
 * white style used for "Continue with Google".
 */
export default function GradientButton({
  title,
  onPress,
  loading = false,
  disabled = false,
  color,
  textColor,
  variant = 'solid',
  style,
  textStyle,
  icon = null,
}) {
  const { colors } = useTheme();
  const styles = useMemo(() => makeStyles(colors), [colors]);
  const isDisabled = disabled || loading;
  const outline = variant === 'outline';

  const bg = outline ? colors.surface : isDisabled ? colors.border : color || colors.primary;
  const fg = outline ? colors.text : textColor || colors.primaryText;
  const borderColor = outline ? colors.borderStrong : isDisabled ? colors.border : colors.primaryDark;

  return (
    <Pressable
      onPress={onPress}
      disabled={isDisabled}
      style={({ hovered, pressed }) => [
        styles.button,
        !outline && !isDisabled && shadow.soft,
        { backgroundColor: bg, borderColor },
        hovered && !isDisabled && styles.hover,
        pressed && !isDisabled && styles.pressed,
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={fg} />
      ) : (
        <View style={styles.content}>
          {icon ? <Text style={[styles.icon, { color: fg }]}>{icon}</Text> : null}
          <Text style={[styles.text, { color: fg }, textStyle]}>{title}</Text>
        </View>
      )}
    </Pressable>
  );
}

function makeStyles(c) {
  return StyleSheet.create({
    button: {
      height: 52,
      borderRadius: radius.md,
      borderWidth: 1.5,
      alignItems: 'center',
      justifyContent: 'center',
      paddingHorizontal: 24,
      ...transition(160),
    },
    hover: { transform: [{ translateY: -1 }], ...shadow.raise },
    pressed: { transform: [{ scale: 0.97 }] },
    content: { flexDirection: 'row', alignItems: 'center', gap: 8 },
    icon: { fontSize: 16 },
    text: { ...typography.heading, letterSpacing: 0.2 },
  });
}
