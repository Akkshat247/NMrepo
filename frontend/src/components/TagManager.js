import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Modal, View, Text, StyleSheet, Pressable, TextInput, ScrollView, ActivityIndicator } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useTheme } from '../theme/ThemeContext';
import { radius, spacing, typography, shadow, tagPalette, tintForColor, transition, noOutline, pointer } from '../theme/theme';
import { TagsAPI } from '../api/client';
import { useDialog } from './DialogProvider';

// ─── Continuous color picker helpers ──────────────────────────
const HUE_START = 280; // violet … → red (0)
const SAT = 68; // fixed saturation
const L_MIN = 35; // darkest selectable lightness
const L_MAX = 90; // lightest selectable lightness
const clamp01 = (v) => Math.max(0, Math.min(1, v));
const locX = (e) => {
  const ne = e.nativeEvent;
  return ne.locationX != null ? ne.locationX : ne.offsetX || 0;
};

function hslToHex(h, s, l) {
  s /= 100;
  l /= 100;
  const k = (n) => (n + h / 30) % 12;
  const a = s * Math.min(l, 1 - l);
  const f = (n) => Math.round(255 * (l - a * Math.max(-1, Math.min(k(n) - 3, 9 - k(n), 1))));
  const hex = (v) => v.toString(16).padStart(2, '0');
  return '#' + hex(f(0)) + hex(f(8)) + hex(f(4));
}
function hexToHsl(hex) {
  let h = (hex || '').replace('#', '');
  if (h.length === 8) h = h.slice(0, 6);
  if (h.length !== 6) return { h: 0, s: SAT, l: 72 };
  const r = parseInt(h.slice(0, 2), 16) / 255;
  const g = parseInt(h.slice(2, 4), 16) / 255;
  const b = parseInt(h.slice(4, 6), 16) / 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const d = max - min;
  const l = (max + min) / 2;
  let s = 0;
  let hue = 0;
  if (d !== 0) {
    s = d / (1 - Math.abs(2 * l - 1));
    if (max === r) hue = ((g - b) / d) % 6;
    else if (max === g) hue = (b - r) / d + 2;
    else hue = (r - g) / d + 4;
    hue *= 60;
    if (hue < 0) hue += 360;
  }
  return { h: hue, s: s * 100, l: l * 100 };
}

const hueFracToHue = (f) => HUE_START * (1 - f);
const makeColor = (hueFrac, lightFrac) => hslToHex(hueFracToHue(hueFrac), SAT, L_MIN + (L_MAX - L_MIN) * lightFrac);
/** A random pleasant color along the spectrum — assigned to brand-new tags. */
const randomColor = () => makeColor(Math.random(), 0.4 + Math.random() * 0.4);
// Top bar: the hue spectrum at a representative lightness.
const HUE_GRADIENT = Array.from({ length: 13 }, (_, i) => hslToHex(hueFracToHue(i / 12), SAT, 72));

/**
 * MS Paint–style picker: a hue bar (VIBGYOR) on top and a lightness bar
 * (dark → light, recolored to the current hue) below. Drag either to *preview*;
 * the choice is only applied — and the panel closed — when ✓ is pressed.
 */
function Spectrum({ value, onCommit, styles }) {
  const init = useMemo(() => (value ? hexToHsl(value) : null), [value]);
  const [hueFrac, setHueFrac] = useState(() => (init ? clamp01(1 - Math.min(init.h, HUE_START) / HUE_START) : 0));
  const [lightFrac, setLightFrac] = useState(() =>
    init ? clamp01((init.l - L_MIN) / (L_MAX - L_MIN)) : 0.62
  );
  const [hueW, setHueW] = useState(0);
  const [lightW, setLightW] = useState(0);

  const hue = hueFracToHue(hueFrac);
  const preview = makeColor(hueFrac, lightFrac);
  const lightStops = useMemo(
    () => Array.from({ length: 11 }, (_, i) => hslToHex(hue, SAT, L_MIN + (L_MAX - L_MIN) * (i / 10))),
    [hue]
  );

  const moveHue = (e) => hueW && setHueFrac(clamp01(locX(e) / hueW));
  const moveLight = (e) => lightW && setLightFrac(clamp01(locX(e) / lightW));

  return (
    <View style={styles.spectrumWrap}>
      <View style={styles.bars}>
        <View
          style={styles.spectrum}
          onLayout={(e) => setHueW(e.nativeEvent.layout.width)}
          onStartShouldSetResponder={() => true}
          onMoveShouldSetResponder={() => true}
          onResponderGrant={moveHue}
          onResponderMove={moveHue}
        >
          <LinearGradient colors={HUE_GRADIENT} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={styles.spectrumFill} pointerEvents="none" />
          <View pointerEvents="none" style={[styles.marker, { left: `${hueFrac * 100}%` }]}>
            <View style={[styles.markerDot, { backgroundColor: preview }]} />
          </View>
        </View>

        <View
          style={styles.spectrum}
          onLayout={(e) => setLightW(e.nativeEvent.layout.width)}
          onStartShouldSetResponder={() => true}
          onMoveShouldSetResponder={() => true}
          onResponderGrant={moveLight}
          onResponderMove={moveLight}
        >
          <LinearGradient colors={lightStops} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={styles.spectrumFill} pointerEvents="none" />
          <View pointerEvents="none" style={[styles.marker, { left: `${lightFrac * 100}%` }]}>
            <View style={[styles.markerDot, { backgroundColor: preview }]} />
          </View>
        </View>
      </View>

      <Pressable
        onPress={() => onCommit(preview)}
        accessibilityLabel="Apply color"
        style={({ hovered, pressed }) => [styles.tickBtn, hovered && styles.tickHover, pressed && styles.pressed]}
      >
        <Text style={styles.tick}>✓</Text>
      </Pressable>
    </View>
  );
}

/**
 * Modal for managing the user's tags: rename (inline), recolor (tap the swatch
 * to open a VIBGYOR spectrum and drag to pick), delete (immediate — notes just
 * become untagged), and create new ones. Calls `onChanged` after each mutation.
 */
export default function TagManager({ visible, tags = [], onClose, onChanged }) {
  const { colors } = useTheme();
  const styles = useMemo(() => makeStyles(colors), [colors]);
  const { notify } = useDialog();

  const [drafts, setDrafts] = useState({});
  const [deleting, setDeleting] = useState({});
  const [busy, setBusy] = useState(false);
  const [newName, setNewName] = useState('');
  const [newColor, setNewColor] = useState(randomColor);
  const [openPanel, setOpenPanel] = useState(null); // 'new' | tagId | null

  useEffect(() => {
    const map = {};
    tags.forEach((t) => (map[t.id] = t.name));
    setDrafts(map);
  }, [tags]);

  const rename = async (tag) => {
    const name = (drafts[tag.id] ?? '').trim();
    if (!name || name === tag.name) {
      setDrafts((d) => ({ ...d, [tag.id]: tag.name }));
      return;
    }
    try {
      await TagsAPI.update(tag.id, { name });
      onChanged?.();
    } catch (e) {
      setDrafts((d) => ({ ...d, [tag.id]: tag.name }));
      notify('Could not rename tag', e.message);
    }
  };

  const recolor = async (tag, color) => {
    if (color.toLowerCase() === (tag.color || '').toLowerCase()) return;
    try {
      await TagsAPI.update(tag.id, { color });
      onChanged?.();
    } catch (e) {
      notify('Could not update color', e.message);
    }
  };

  const remove = async (tag) => {
    setDeleting((d) => ({ ...d, [tag.id]: true }));
    try {
      await TagsAPI.remove(tag.id);
      onChanged?.();
    } catch (e) {
      setDeleting((d) => ({ ...d, [tag.id]: false }));
      notify('Could not delete tag', e.message);
    }
  };

  const create = async () => {
    const name = newName.trim();
    if (!name || busy) return;
    setBusy(true);
    try {
      await TagsAPI.create({ name, color: newColor });
      setNewName('');
      setNewColor(randomColor());
      setOpenPanel(null);
      onChanged?.();
    } catch (e) {
      notify('Could not create tag', e.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.overlay}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} />
        <View style={[styles.card, shadow.hover]}>
          <View style={styles.header}>
            <Text style={styles.title}>Manage tags</Text>
            <Pressable onPress={onClose} style={({ hovered }) => [styles.closeBtn, hovered && styles.closeHover]} hitSlop={8}>
              <Text style={styles.closeText}>✕</Text>
            </Pressable>
          </View>
          <Text style={styles.hint}>Tap a swatch to open the color strip · drag to preview · ✓ to apply · edit name to rename · ✕ to delete</Text>

          <ScrollView style={styles.list} contentContainerStyle={{ paddingVertical: spacing.sm }}>
            {tags.length === 0 ? (
              <Text style={styles.empty}>No tags yet. Create your first one below.</Text>
            ) : (
              tags.map((t) => (
                <View key={t.id}>
                  <View style={styles.row}>
                    <Pressable
                      onPress={() => setOpenPanel((p) => (p === t.id ? null : t.id))}
                      style={({ hovered }) => [
                        styles.swatch,
                        { backgroundColor: t.color, borderColor: tintForColor(t.color) },
                        hovered && styles.swatchHover,
                      ]}
                    />
                    <TextInput
                      style={styles.nameInput}
                      value={drafts[t.id] ?? ''}
                      onChangeText={(v) => setDrafts((d) => ({ ...d, [t.id]: v }))}
                      onSubmitEditing={() => rename(t)}
                      onBlur={() => rename(t)}
                      placeholder="tag name"
                      placeholderTextColor={colors.textFaint}
                      maxLength={40}
                    />
                    <Pressable
                      onPress={() => remove(t)}
                      disabled={deleting[t.id]}
                      style={({ hovered }) => [styles.delBtn, hovered && styles.delHover]}
                      hitSlop={6}
                    >
                      {deleting[t.id] ? (
                        <ActivityIndicator size="small" color={colors.danger} />
                      ) : (
                        <Text style={styles.delText}>✕</Text>
                      )}
                    </Pressable>
                  </View>
                  {openPanel === t.id ? (
                    <Spectrum
                      value={t.color}
                      onCommit={(color) => {
                        recolor(t, color);
                        setOpenPanel(null);
                      }}
                      styles={styles}
                    />
                  ) : null}
                </View>
              ))
            )}
          </ScrollView>

          <View style={styles.addBlock}>
            <View style={styles.addRow}>
              <Pressable
                onPress={() => setOpenPanel((p) => (p === 'new' ? null : 'new'))}
                style={[styles.swatch, { backgroundColor: newColor, borderColor: tintForColor(newColor) }]}
              />
              <TextInput
                style={styles.nameInput}
                value={newName}
                onChangeText={setNewName}
                onSubmitEditing={create}
                placeholder="new tag name…"
                placeholderTextColor={colors.textFaint}
                maxLength={40}
              />
              <Pressable
                onPress={create}
                disabled={!newName.trim() || busy}
                style={({ hovered, pressed }) => [
                  styles.addBtn,
                  (!newName.trim() || busy) && styles.addDisabled,
                  hovered && newName.trim() && styles.addHover,
                  pressed && styles.pressed,
                ]}
              >
                {busy ? <ActivityIndicator size="small" color={colors.primaryText} /> : <Text style={styles.addText}>Add</Text>}
              </Pressable>
            </View>
            {openPanel === 'new' ? (
              <Spectrum
                value={newColor}
                onCommit={(color) => {
                  setNewColor(color);
                  setOpenPanel(null);
                }}
                styles={styles}
              />
            ) : null}
          </View>
        </View>
      </View>
    </Modal>
  );
}

function makeStyles(c) {
  return StyleSheet.create({
    overlay: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: c.overlay, padding: spacing.xl },
    card: {
      width: '100%',
      maxWidth: 460,
      maxHeight: '85%',
      backgroundColor: c.surface,
      borderRadius: radius.lg,
      borderWidth: 1.5,
      borderColor: c.border,
      padding: spacing.xl,
    },
    header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
    title: { ...typography.title, color: c.text, fontSize: 20 },
    closeBtn: { width: 30, height: 30, alignItems: 'center', justifyContent: 'center', borderRadius: radius.sm, ...transition(140) },
    closeHover: { backgroundColor: c.surfaceAlt },
    closeText: { fontSize: 15, color: c.textMuted, fontWeight: '700' },
    hint: { ...typography.caption, color: c.textFaint, marginTop: 4, marginBottom: spacing.md },
    list: { maxHeight: 340 },
    empty: { ...typography.body, color: c.textMuted, textAlign: 'center', paddingVertical: spacing.lg },
    row: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingVertical: spacing.sm },
    swatch: { width: 28, height: 28, borderRadius: 8, borderWidth: 1.5, ...transition(140) },
    swatchHover: { transform: [{ scale: 1.12 }] },
    nameInput: {
      flex: 1,
      ...typography.body,
      color: c.text,
      backgroundColor: c.inputBg,
      borderWidth: 1.5,
      borderColor: c.border,
      borderRadius: radius.sm,
      paddingHorizontal: spacing.md,
      height: 40,
      ...noOutline,
    },
    delBtn: { width: 30, height: 30, alignItems: 'center', justifyContent: 'center', borderRadius: radius.sm, ...transition(140) },
    delHover: { backgroundColor: 'rgba(229,86,75,0.15)' },
    delText: { fontSize: 13, color: c.danger, fontWeight: '800' },

    // Hue + lightness bars stacked beside the apply tick
    spectrumWrap: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.sm,
      marginLeft: 40,
      marginRight: 2,
      marginBottom: spacing.sm,
      marginTop: 2,
    },
    bars: { flex: 1, gap: 8 },
    spectrum: { height: 26, justifyContent: 'center', ...pointer },
    spectrumFill: { ...StyleSheet.absoluteFillObject, borderRadius: 7, borderWidth: 1.5, borderColor: c.border },
    marker: { position: 'absolute', top: -4, height: 34, width: 0, alignItems: 'center', justifyContent: 'center' },
    markerDot: { width: 14, height: 14, borderRadius: 7, borderWidth: 2.5, borderColor: c.white, ...shadow.soft },
    tickBtn: {
      width: 30,
      height: 30,
      borderRadius: 8,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: c.primary,
      borderWidth: 1.5,
      borderColor: c.primaryDark,
      ...transition(140),
    },
    tickHover: { transform: [{ translateY: -1 }] },
    tick: { color: c.primaryText, fontWeight: '900', fontSize: 13 },

    addBlock: { marginTop: spacing.md, paddingTop: spacing.lg, borderTopWidth: 1, borderTopColor: c.border },
    addRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
    addBtn: {
      backgroundColor: c.primary,
      borderWidth: 1.5,
      borderColor: c.primaryDark,
      paddingHorizontal: spacing.lg,
      height: 40,
      borderRadius: radius.sm,
      alignItems: 'center',
      justifyContent: 'center',
      ...transition(140),
    },
    addHover: { transform: [{ translateY: -1 }] },
    addDisabled: { backgroundColor: c.border, borderColor: c.border },
    addText: { ...typography.caption, color: c.primaryText, fontWeight: '800' },
    pressed: { transform: [{ scale: 0.96 }] },
  });
}
