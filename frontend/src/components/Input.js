import React, { useMemo, useState } from 'react';
import { View, TextInput, Text, StyleSheet, Pressable } from 'react-native';
import { useTheme } from '../theme/ThemeContext';
import { radius, spacing, typography, transition, noOutline } from '../theme/theme';

/**
 * Labeled text input with a light "paper" fill, a green focus ring (animated on
 * web via transitions), and a coral show/hide toggle for passwords.
 */
export default function Input({
  label,
  value,
  onChangeText,
  placeholder,
  secureTextEntry = false,
  error = null,
  ...rest
}) {
  const { colors } = useTheme();
  const styles = useMemo(() => makeStyles(colors), [colors]);
  const [focused, setFocused] = useState(false);
  const [hidden, setHidden] = useState(secureTextEntry);

  return (
    <View style={styles.wrapper}>
      {label || secureTextEntry ? (
        <View style={styles.labelRow}>
          {label ? <Text style={styles.label}>{label}</Text> : <View />}
          {secureTextEntry ? (
            <Pressable onPress={() => setHidden((h) => !h)} hitSlop={10}>
              <Text style={styles.toggle}>{hidden ? 'show' : 'hide'}</Text>
            </Pressable>
          ) : null}
        </View>
      ) : null}
      <View style={[styles.field, focused && styles.fieldFocused, error && styles.fieldError]}>
        <TextInput
          style={styles.input}
          value={value}
          onChangeText={onChangeText}
          placeholder={placeholder}
          placeholderTextColor={colors.textFaint}
          secureTextEntry={hidden}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          autoCapitalize="none"
          autoCorrect={false}
          {...rest}
        />
      </View>
      {error ? <Text style={styles.errorText}>{error}</Text> : null}
    </View>
  );
}

function makeStyles(c) {
  return StyleSheet.create({
    wrapper: { marginBottom: spacing.lg },
    labelRow: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      marginBottom: spacing.sm,
      marginLeft: 2,
    },
    label: { ...typography.label, color: c.textMuted, textTransform: 'uppercase' },
    toggle: { ...typography.caption, color: c.accent, fontWeight: '700' },
    field: {
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: c.inputBg,
      borderRadius: radius.md,
      borderWidth: 1.5,
      borderColor: c.border,
      paddingHorizontal: spacing.lg,
      height: 52,
      ...transition(160),
    },
    fieldFocused: { borderColor: c.primary, backgroundColor: c.surface },
    fieldError: { borderColor: c.danger },
    input: { flex: 1, ...typography.body, color: c.text, height: '100%', ...noOutline },
    errorText: { ...typography.caption, color: c.danger, marginTop: 6, marginLeft: 2 },
  });
}
