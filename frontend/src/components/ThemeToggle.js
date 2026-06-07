import React, { useMemo } from 'react';
import { Pressable, Text, StyleSheet } from 'react-native';
import { useTheme } from '../theme/ThemeContext';
import { radius, typography, transition } from '../theme/theme';

/** Round icon button that flips the app between light and dark mode. */
export default function ThemeToggle({ size = 38 }) {
  const { colors, isDark, toggle } = useTheme();
  const styles = useMemo(() => makeStyles(colors), [colors]);

  return (
    <Pressable
      onPress={toggle}
      accessibilityLabel={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
      style={({ hovered, pressed }) => [
        styles.btn,
        { width: size, height: size, borderRadius: size / 2 },
        hovered && styles.hover,
        pressed && styles.pressed,
      ]}
    >
      <Text style={styles.icon}>{isDark ? '☀️' : '🌙'}</Text>
    </Pressable>
  );
}

function makeStyles(c) {
  return StyleSheet.create({
    btn: {
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: c.surface,
      borderWidth: 1.5,
      borderColor: c.borderStrong,
      ...transition(160),
    },
    hover: { backgroundColor: c.surfaceAlt, transform: [{ translateY: -1 }, { rotate: '-12deg' }] },
    pressed: { transform: [{ scale: 0.9 }] },
    icon: { fontSize: 16, ...typography.body },
  });
}
