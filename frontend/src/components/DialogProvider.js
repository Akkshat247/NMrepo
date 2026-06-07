import React, { createContext, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { View, Text, StyleSheet, Pressable, Animated, Easing } from 'react-native';
import { useTheme } from '../theme/ThemeContext';
import { spacing, radius, typography, shadow, transition } from '../theme/theme';

const DialogContext = createContext({ confirm: async () => true, notify: async () => {} });

/**
 * Renders in-app confirmation + notice dialogs (a styled animated overlay) so
 * we never trigger the browser's native confirm()/alert() popups. Exposes
 * `confirm()` → Promise<boolean> and `notify()` → Promise<void> via useDialog().
 */
export function DialogProvider({ children }) {
  const { colors } = useTheme();
  const styles = useMemo(() => makeStyles(colors), [colors]);
  const [dialog, setDialog] = useState(null);

  const anim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (dialog) {
      anim.setValue(0);
      Animated.timing(anim, {
        toValue: 1,
        duration: 200,
        easing: Easing.out(Easing.back(1.4)),
        useNativeDriver: true,
      }).start();
    }
  }, [dialog, anim]);

  const close = (value) => {
    Animated.timing(anim, { toValue: 0, duration: 120, useNativeDriver: true }).start(() => {
      setDialog((d) => {
        d?.resolve?.(value);
        return null;
      });
    });
  };

  const api = useMemo(
    () => ({
      confirm: (opts) =>
        new Promise((resolve) => setDialog({ mode: 'confirm', confirmLabel: 'Confirm', ...opts, resolve })),
      notify: (title, message) =>
        new Promise((resolve) => setDialog({ mode: 'notice', title, message, confirmLabel: 'Got it', resolve })),
    }),
    []
  );

  const isConfirm = dialog?.mode === 'confirm';
  const destructive = dialog?.destructive;

  const cardStyle = {
    opacity: anim,
    transform: [
      { scale: anim.interpolate({ inputRange: [0, 1], outputRange: [0.9, 1] }) },
      { translateY: anim.interpolate({ inputRange: [0, 1], outputRange: [12, 0] }) },
    ],
  };

  return (
    <DialogContext.Provider value={api}>
      {children}
      {dialog ? (
        <View style={styles.overlayRoot} pointerEvents="box-none">
          <Animated.View style={[styles.backdrop, { opacity: anim }]}>
            <Pressable
              style={StyleSheet.absoluteFill}
              onPress={() => close(isConfirm ? false : undefined)}
            />
          </Animated.View>

          <Animated.View style={[styles.card, shadow.hover, cardStyle]}>
            {dialog.title ? <Text style={styles.title}>{dialog.title}</Text> : null}
            {dialog.message ? <Text style={styles.message}>{dialog.message}</Text> : null}

            <View style={styles.actions}>
              {isConfirm ? (
                <Pressable
                  onPress={() => close(false)}
                  style={({ hovered, pressed }) => [
                    styles.btn,
                    styles.btnGhost,
                    hovered && styles.btnGhostHover,
                    pressed && styles.pressed,
                  ]}
                >
                  <Text style={styles.btnGhostText}>Cancel</Text>
                </Pressable>
              ) : null}
              <Pressable
                onPress={() => close(isConfirm ? true : undefined)}
                style={({ hovered, pressed }) => [
                  styles.btn,
                  destructive ? styles.btnDanger : styles.btnPrimary,
                  hovered && styles.btnRaise,
                  pressed && styles.pressed,
                ]}
              >
                <Text style={destructive ? styles.btnDangerText : styles.btnPrimaryText}>
                  {dialog.confirmLabel}
                </Text>
              </Pressable>
            </View>
          </Animated.View>
        </View>
      ) : null}
    </DialogContext.Provider>
  );
}

export const useDialog = () => useContext(DialogContext);

function makeStyles(c) {
  return StyleSheet.create({
    overlayRoot: { ...StyleSheet.absoluteFillObject, alignItems: 'center', justifyContent: 'center', zIndex: 1000 },
    backdrop: { ...StyleSheet.absoluteFillObject, backgroundColor: c.overlay },
    card: {
      width: '88%',
      maxWidth: 380,
      backgroundColor: c.surface,
      borderRadius: radius.lg,
      borderWidth: 1.5,
      borderColor: c.border,
      padding: spacing.xl,
    },
    title: { ...typography.title, color: c.text, fontSize: 20 },
    message: { ...typography.body, color: c.textMuted, marginTop: spacing.sm, lineHeight: 21 },
    actions: { flexDirection: 'row', justifyContent: 'flex-end', gap: spacing.sm, marginTop: spacing.xl },
    btn: {
      paddingHorizontal: spacing.lg,
      height: 42,
      borderRadius: radius.md,
      alignItems: 'center',
      justifyContent: 'center',
      borderWidth: 1.5,
      // web: smooth hover transitions
      ...transition(140),
    },
    btnGhost: { backgroundColor: c.inputBg, borderColor: c.border },
    btnGhostHover: { backgroundColor: c.surfaceAlt, borderColor: c.borderStrong },
    btnGhostText: { ...typography.caption, color: c.textMuted, fontWeight: '700' },
    btnPrimary: { backgroundColor: c.primary, borderColor: c.primaryDark },
    btnPrimaryText: { ...typography.caption, color: c.primaryText, fontWeight: '800' },
    btnDanger: { backgroundColor: c.danger, borderColor: c.danger },
    btnDangerText: { ...typography.caption, color: c.white, fontWeight: '800' },
    btnRaise: { transform: [{ translateY: -1 }] },
    pressed: { transform: [{ scale: 0.97 }] },
  });
}
