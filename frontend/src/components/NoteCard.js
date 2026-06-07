import React, { useEffect, useMemo, useRef } from 'react';
import { Pressable, View, Text, StyleSheet, Animated, Easing } from 'react-native';
import { useTheme } from '../theme/ThemeContext';
import { noteColors, rotations, radius, spacing, typography, shadow, tintForColor, transition } from '../theme/theme';
import { dateTime } from '../utils/date';

function preview(content) {
  const text = (content || '').replace(/\s+/g, ' ').trim();
  return text.length ? text : 'empty for now…';
}

/**
 * A bright, slightly-rotated sticky note. Title + content sit top-left, the
 * pin/delete actions top-right, and the tag name + "edited" footer at the
 * bottom. Color comes from the assigned tag (falling back to a rotating palette
 * when untagged). Animates in on mount, lifts/straightens on hover.
 */
export default function NoteCard({ note, index = 0, tag = null, onPress, onDelete, onTogglePin }) {
  const { colors } = useTheme();
  const styles = useMemo(() => makeStyles(colors), [colors]);

  const fallback = noteColors[index % noteColors.length];
  const palette = tag ? { bg: tag.color, tint: tintForColor(tag.color) } : fallback;
  const baseRotate = note.pinned ? '0deg' : rotations[index % rotations.length];

  const enter = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.timing(enter, {
      toValue: 1,
      duration: 360,
      delay: Math.min(index, 12) * 35,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start();
  }, [enter, index]);

  const enterStyle = {
    opacity: enter,
    transform: [{ translateY: enter.interpolate({ inputRange: [0, 1], outputRange: [12, 0] }) }],
  };

  return (
    <Animated.View style={[styles.wrap, enterStyle]}>
      <Pressable
        onPress={onPress}
        style={({ hovered, pressed }) => [
          styles.card,
          shadow.note,
          { backgroundColor: palette.bg, borderColor: note.pinned ? colors.primaryDark : palette.tint },
          note.pinned && styles.pinnedCard,
          hovered && shadow.noteHover,
          {
            transform: [
              { rotate: hovered ? '0deg' : baseRotate },
              { translateY: hovered ? -6 : 0 },
              { scale: pressed ? 0.98 : hovered ? 1.03 : 1 },
            ],
          },
        ]}
      >
        {/* Top: title (left) + actions (right) */}
        <View style={styles.headerRow}>
          <Text style={styles.title} numberOfLines={2}>
            {note.title?.trim() || 'Untitled'}
          </Text>
          <View style={styles.actions}>
            <Pressable
              onPress={onTogglePin}
              hitSlop={8}
              style={({ hovered, pressed }) => [styles.iconBtn, hovered && styles.iconBtnHover, pressed && styles.iconPressed]}
            >
              <Text style={[styles.pin, note.pinned ? styles.pinOn : styles.pinOff]}>📌</Text>
            </Pressable>
            <Pressable
              onPress={onDelete}
              hitSlop={8}
              style={({ hovered, pressed }) => [styles.iconBtn, hovered && styles.iconBtnHover, pressed && styles.iconPressed]}
            >
              <Text style={styles.trash}>✕</Text>
            </Pressable>
          </View>
        </View>

        {/* Content */}
        <Text style={styles.preview} numberOfLines={6}>
          {preview(note.content)}
        </Text>

        {/* Bottom: edited date + time (left) + tag name (right) */}
        <View style={styles.footerRow}>
          <Text style={styles.meta} numberOfLines={2}>
            edited {dateTime(note.updatedAt)}
          </Text>
          <View style={[styles.tag, { backgroundColor: palette.tint }, !tag && styles.tagEmpty]}>
            <Text numberOfLines={1} style={[styles.tagText, !tag && styles.tagTextEmpty]}>
              {tag ? tag.name : 'no tag'}
            </Text>
          </View>
        </View>
      </Pressable>
    </Animated.View>
  );
}

function makeStyles(c) {
  return StyleSheet.create({
    wrap: { marginBottom: spacing.lg },
    card: {
      borderRadius: radius.md,
      borderWidth: 1.5,
      padding: spacing.lg,
      ...transition(180),
    },
    pinnedCard: { borderWidth: 2.5 },

    headerRow: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between' },
    title: { ...typography.heading, fontSize: 19, color: '#23231D', fontWeight: '800', flex: 1, marginRight: spacing.sm },
    actions: { flexDirection: 'row', alignItems: 'center', gap: 2, marginTop: -2 },
    iconBtn: {
      width: 26,
      height: 26,
      alignItems: 'center',
      justifyContent: 'center',
      borderRadius: radius.sm,
      ...transition(140),
    },
    iconBtnHover: { backgroundColor: 'rgba(0,0,0,0.08)' },
    iconPressed: { transform: [{ scale: 0.85 }] },
    pin: { fontSize: 13 },
    pinOn: { opacity: 1 },
    pinOff: { opacity: 0.7 },
    trash: { fontSize: 13, color: '#23231D', opacity: 0.5, fontWeight: '700' },

    preview: { ...typography.body, color: '#23231D', opacity: 0.72, marginTop: 6, lineHeight: 20 },

    footerRow: {
      flexDirection: 'row',
      alignItems: 'flex-end',
      justifyContent: 'space-between',
      marginTop: spacing.lg,
      gap: spacing.sm,
    },
    meta: { ...typography.caption, color: '#23231D', opacity: 0.5, flex: 1, lineHeight: 16 },
    tag: { paddingHorizontal: 11, paddingVertical: 4, borderRadius: radius.pill, maxWidth: '52%' },
    tagEmpty: { backgroundColor: 'rgba(0,0,0,0.07)' },
    tagText: { ...typography.caption, fontSize: 13, color: '#23231D', fontWeight: '800', opacity: 0.82 },
    tagTextEmpty: { opacity: 0.4, fontWeight: '700' },
  });
}
