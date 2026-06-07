import React, { useMemo } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { useTheme } from '../theme/ThemeContext';
import { typography } from '../theme/theme';

/**
 * The note master mark: a green rounded tile with a pencil glyph, followed by
 * the "note" + "master" wordmark (text + green).
 */
export default function Logo({ size = 28, showWordmark = true }) {
  const { colors } = useTheme();
  const styles = useMemo(() => makeStyles(colors), [colors]);
  const tile = size * 1.05;

  return (
    <View style={styles.row}>
      <View style={[styles.tile, { width: tile, height: tile, borderRadius: tile * 0.3 }]}>
        <Text style={[styles.glyph, { fontSize: tile * 0.56 }]}>✏️</Text>
      </View>
      {showWordmark ? (
        <Text style={[styles.wordmark, { fontSize: size * 0.95 }]}>
          <Text style={styles.note}>Note</Text>
          <Text style={styles.accent}>Master</Text>
        </Text>
      ) : null}
    </View>
  );
}

function makeStyles(c) {
  return StyleSheet.create({
    row: { flexDirection: 'row', alignItems: 'center', gap: 9 },
    tile: {
      backgroundColor: c.primary,
      alignItems: 'center',
      justifyContent: 'center',
      borderWidth: 1.5,
      borderColor: c.primaryDark,
    },
    glyph: { textAlign: 'center' },
    wordmark: { ...typography.title, fontWeight: '800', letterSpacing: -0.5 },
    note: { color: c.text, fontWeight: '800' },
    accent: { color: c.primaryDark, fontWeight: '800' },
  });
}
