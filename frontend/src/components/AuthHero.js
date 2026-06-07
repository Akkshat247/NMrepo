import React, { useMemo } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { useTheme } from '../theme/ThemeContext';
import { noteColors, radius, spacing, typography, shadow } from '../theme/theme';

/** A small decorative sticky note pinned on the green hero panel. */
function MiniNote({ palette, tag, body, style, textColor }) {
  return (
    <View style={[styles.mini, shadow.note, { backgroundColor: palette.bg, borderColor: palette.tint }, style]}>
      <View style={[styles.miniTag, { backgroundColor: palette.tint }]}>
        <Text style={[styles.miniTagText, { color: textColor }]}>{tag}</Text>
      </View>
      <Text style={[styles.miniBody, { color: textColor }]}>{body}</Text>
    </View>
  );
}

/**
 * The lime-green hero panel from the auth screens: scattered sticky notes, a
 * "FOR COLLEGE BRAINS" badge, and the big lowercase value-prop headline. The
 * green panel stays vivid in both light and dark mode.
 */
export default function AuthHero() {
  const { colors } = useTheme();
  // Notes/badge text always read against bright fills, so use the fixed ink.
  const ink = '#1F2B12';

  return (
    <View style={[styles.panel, { backgroundColor: colors.panelGreen }]}>
      <MiniNote palette={noteColors[0]} tag="bio midterm" body="photosynthesis + cellular respiration?" textColor={ink} style={[styles.noteA, { transform: [{ rotate: '-5deg' }] }]} />
      <MiniNote palette={noteColors[3]} tag="group proj" body="text move rc slides ?" textColor={ink} style={[styles.noteB, { transform: [{ rotate: '4deg' }] }]} />
      <MiniNote palette={noteColors[2]} tag="gym?" body="leg day. probably. maybe" textColor={ink} style={[styles.noteC, { transform: [{ rotate: '-4deg' }] }]} />
      <MiniNote palette={noteColors[1]} tag="cs lecture" body="big-O notation + vibes about speed" textColor={ink} style={[styles.noteD, { transform: [{ rotate: '5deg' }] }]} />

      <View style={styles.copy}>
        <View style={[styles.badge, { borderColor: ink }]}>
          <Text style={[styles.badgeText, { color: ink }]}>FOR COLLEGE GEEKS</Text>
        </View>
        <Text style={[styles.headline, { color: ink }]}>your second memory, but it actually keeps up.</Text>
        <Text style={[styles.sub, { color: ink }]}>
          Dump lecture notes, ideas, and 2am thoughts. Organized, searchable, and weirdly satisfying.
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  panel: { flex: 1, paddingHorizontal: 56, justifyContent: 'center', overflow: 'hidden' },
  copy: { maxWidth: 460 },
  badge: {
    alignSelf: 'flex-start',
    backgroundColor: '#FFFFFF',
    borderWidth: 1.5,
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: radius.pill,
    marginBottom: spacing.xl,
  },
  badgeText: { ...typography.label, fontWeight: '800' },
  headline: { ...typography.hero, lineHeight: 42 },
  sub: { ...typography.body, opacity: 0.72, marginTop: spacing.lg, lineHeight: 22, maxWidth: 380 },

  mini: { position: 'absolute', width: 170, padding: spacing.md, borderRadius: radius.md, borderWidth: 1.5 },
  miniTag: { alignSelf: 'flex-start', paddingHorizontal: 9, paddingVertical: 3, borderRadius: radius.pill, marginBottom: 6 },
  miniTagText: { ...typography.caption, fontWeight: '800', opacity: 0.8 },
  miniBody: { ...typography.caption, opacity: 0.7, lineHeight: 16 },

  noteA: { top: 48, left: 40 },
  noteB: { top: 64, right: 36 },
  noteC: { bottom: 60, left: 32 },
  noteD: { bottom: 80, right: 40 },
});
