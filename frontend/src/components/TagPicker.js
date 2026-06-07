import React, { useMemo } from 'react';
import { View, Text, StyleSheet, Pressable, ScrollView } from 'react-native';
import { useTheme } from '../theme/ThemeContext';
import { radius, spacing, typography, tintForColor, transition } from '../theme/theme';

/**
 * Horizontal row of tag chips for assigning a single tag to a note. Tapping a
 * chip selects it; tapping the already-selected chip clears the tag (null).
 * `value` is the current tagId (or null); `onChange(tagId|null)` is called.
 */
export default function TagPicker({ tags = [], value = null, onChange }) {
  const { colors } = useTheme();
  const styles = useMemo(() => makeStyles(colors), [colors]);

  return (
    <View style={styles.wrap}>
      <Text style={styles.label}>TAG</Text>
      {tags.length === 0 ? (
        <Text style={styles.empty}>No tags yet — create some from the dashboard.</Text>
      ) : (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.row}>
          {tags.map((t) => {
            const active = value === t.id;
            return (
              <Pressable
                key={t.id}
                onPress={() => onChange(active ? null : t.id)}
                style={({ hovered, pressed }) => [
                  styles.chip,
                  { borderColor: active ? tintForColor(t.color) : colors.border },
                  active && { backgroundColor: t.color },
                  hovered && !active && styles.chipHover,
                  pressed && styles.pressed,
                ]}
              >
                <View style={[styles.dot, { backgroundColor: t.color, borderColor: tintForColor(t.color) }]} />
                <Text style={[styles.chipText, active && styles.chipTextActive]} numberOfLines={1}>
                  {t.name}
                </Text>
                {active ? <Text style={styles.check}>✕</Text> : null}
              </Pressable>
            );
          })}
        </ScrollView>
      )}
    </View>
  );
}

function makeStyles(c) {
  return StyleSheet.create({
    wrap: { marginBottom: spacing.lg },
    label: { ...typography.label, color: c.textMuted, marginBottom: spacing.sm },
    empty: { ...typography.caption, color: c.textFaint },
    row: { flexDirection: 'row', gap: spacing.sm, alignItems: 'center', paddingRight: spacing.sm },
    chip: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 7,
      paddingHorizontal: spacing.md,
      paddingVertical: 7,
      borderRadius: radius.pill,
      borderWidth: 1.5,
      backgroundColor: c.surface,
      ...transition(150),
    },
    chipHover: { backgroundColor: c.surfaceAlt, transform: [{ translateY: -1 }] },
    pressed: { transform: [{ scale: 0.96 }] },
    dot: { width: 12, height: 12, borderRadius: 6, borderWidth: 1 },
    chipText: { ...typography.caption, color: c.textMuted, fontWeight: '700', maxWidth: 120 },
    chipTextActive: { color: '#23231D' },
    check: { fontSize: 10, color: '#23231D', opacity: 0.6, marginLeft: 2 },
  });
}
