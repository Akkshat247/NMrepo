import React, { useMemo, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Pressable,
  useWindowDimensions,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTheme } from '../theme/ThemeContext';
import { spacing, typography, radius, shadow } from '../theme/theme';
import { useAuth } from '../context/AuthContext';
import { useDialog } from '../components/DialogProvider';
import Logo from '../components/Logo';
import Input from '../components/Input';
import GradientButton from '../components/GradientButton';
import AuthHero from '../components/AuthHero';
import ThemeToggle from '../components/ThemeToggle';

export default function SignUpScreen({ navigation }) {
  const { colors } = useTheme();
  const styles = useMemo(() => makeStyles(colors), [colors]);
  const { signup } = useAuth();
  const { notify } = useDialog();
  const { width } = useWindowDimensions();
  const wide = width >= 900;

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);

  const onSubmit = async () => {
    setError(null);
    if (!name.trim()) return setError('Please enter your name.');
    if (!email.trim()) return setError('Please enter your email.');
    if (password.length < 6) return setError('Password must be at least 6 characters.');

    setLoading(true);
    try {
      await signup(name.trim(), email.trim(), password);
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
      <View style={[styles.root, wide && styles.rootWide]}>
        {wide ? <AuthHero /> : null}

        <View style={styles.formSide}>
          <KeyboardAvoidingView
            behavior={Platform.OS === 'ios' ? 'padding' : undefined}
            style={styles.flex}
          >
            <ScrollView
              contentContainerStyle={styles.scroll}
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator={false}
            >
              <View style={styles.topBar}>
                <Logo size={26} />
                <View style={styles.topRight}>
                  <ThemeToggle size={34} />
                  <View style={styles.betaPill}>
                    <Text style={styles.betaText}>V2.0 BETA</Text>
                  </View>
                </View>
              </View>

              <View style={styles.card}>
                <Text style={styles.heading}>make your</Text>
                <Text style={styles.heading}>second brain.</Text>
                <Text style={styles.sub}>Sign up and start dumping notes, ideas, and 2am thoughts.</Text>

                <View style={styles.form}>
                  <Input label="Name" placeholder="your name" autoCapitalize="words" value={name} onChangeText={setName} />
                  <Input
                    label="Email"
                    placeholder="you@college.edu"
                    keyboardType="email-address"
                    value={email}
                    onChangeText={setEmail}
                  />
                  <Input
                    label="Password"
                    placeholder="at least 6 characters"
                    secureTextEntry
                    value={password}
                    onChangeText={setPassword}
                    onSubmitEditing={onSubmit}
                    returnKeyType="go"
                  />

                  {error ? <Text style={styles.error}>{error}</Text> : null}

                  <GradientButton title="Create account →" onPress={onSubmit} loading={loading} style={styles.cta} />

                  <View style={styles.dividerRow}>
                    <View style={styles.divider} />
                    <Text style={styles.dividerText}>or</Text>
                    <View style={styles.divider} />
                  </View>

                  <GradientButton
                    title="Continue with Google"
                    variant="outline"
                    icon="G"
                    onPress={() => notify('Google sign-in', 'Not wired up in this build yet.')}
                  />
                </View>
              </View>

              <View style={styles.footer}>
                <Text style={styles.footerText}>Already have an account? </Text>
                <Pressable onPress={() => navigation.goBack()} hitSlop={8}>
                  <Text style={styles.link}>Log in</Text>
                </Pressable>
              </View>
            </ScrollView>
          </KeyboardAvoidingView>
        </View>
      </View>
    </SafeAreaView>
  );
}

function makeStyles(c) {
  return StyleSheet.create({
    safe: { flex: 1, backgroundColor: c.bg },
    root: { flex: 1 },
    rootWide: { flexDirection: 'row' },
    flex: { flex: 1 },
    formSide: { flex: 1, backgroundColor: c.bg },
    scroll: {
      flexGrow: 1,
      paddingHorizontal: spacing.xl,
      paddingVertical: spacing.xl,
      justifyContent: 'center',
      maxWidth: 520,
      width: '100%',
      alignSelf: 'center',
    },
    topBar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: spacing.xl },
    topRight: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
    betaPill: {
      backgroundColor: c.warning,
      paddingHorizontal: 12,
      paddingVertical: 5,
      borderRadius: radius.pill,
      borderWidth: 1.5,
      borderColor: '#D9A93A',
    },
    betaText: { ...typography.label, color: '#1F2B12', fontWeight: '800' },
    card: {
      backgroundColor: c.surface,
      borderRadius: radius.lg,
      borderWidth: 1.5,
      borderColor: c.border,
      padding: spacing.xl,
      ...shadow.card,
    },
    heading: { ...typography.display, color: c.text, lineHeight: 32 },
    sub: { ...typography.body, color: c.textMuted, marginTop: spacing.md },
    form: { marginTop: spacing.xl },
    cta: { marginTop: spacing.sm },
    error: {
      ...typography.caption,
      color: c.danger,
      backgroundColor: 'rgba(229,86,75,0.12)',
      padding: spacing.md,
      borderRadius: radius.sm,
      marginBottom: spacing.lg,
      overflow: 'hidden',
    },
    dividerRow: { flexDirection: 'row', alignItems: 'center', marginVertical: spacing.lg },
    divider: { flex: 1, height: 1, backgroundColor: c.border },
    dividerText: { ...typography.caption, color: c.textFaint, marginHorizontal: spacing.md },
    footer: { flexDirection: 'row', justifyContent: 'center', marginTop: spacing.xl },
    footerText: { ...typography.body, color: c.textMuted },
    link: { ...typography.body, color: c.text, fontWeight: '800' },
  });
}
