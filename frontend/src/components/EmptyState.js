import React, { useMemo } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { useTheme } from '../theme/ThemeContext';
import { spacing, typography } from '../theme/theme';

/** Friendly placeholder shown when the user has no notes (or none match). */
export default function EmptyState({ emoji = '🗒️', title, subtitle }) {
  const { colors } = useTheme();
  const styles = useMemo(() => makeStyles(colors), [colors]);
  return (
    <View style={styles.wrapper}>
      <Text style={styles.emoji}>{emoji}</Text>
      <Text style={styles.title}>{title}</Text>
      {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
    </View>
  );
}

function makeStyles(c) {
  return StyleSheet.create({
    wrapper: { alignItems: 'center', justifyContent: 'center', paddingTop: 72, paddingHorizontal: spacing.xl },
    emoji: { fontSize: 52, marginBottom: spacing.lg },
    title: { ...typography.title, color: c.text, textAlign: 'center' },
    subtitle: {
      ...typography.body,
      color: c.textMuted,
      textAlign: 'center',
      marginTop: spacing.sm,
      lineHeight: 22,
      maxWidth: 360,
    },
  });
}
