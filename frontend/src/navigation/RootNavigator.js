import React, { useMemo } from 'react';
import { View, ActivityIndicator, StyleSheet } from 'react-native';
import { NavigationContainer, DefaultTheme, DarkTheme } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';

import { useTheme } from '../theme/ThemeContext';
import { useAuth } from '../context/AuthContext';
import Logo from '../components/Logo';

import LoginScreen from '../screens/LoginScreen';
import SignUpScreen from '../screens/SignUpScreen';
import DashboardScreen from '../screens/DashboardScreen';
import NoteEditorScreen from '../screens/NoteEditorScreen';

const Stack = createNativeStackNavigator();

/** Branded splash shown while we restore a saved session. */
function BootSplash({ colors }) {
  return (
    <View style={[styles.splash, { backgroundColor: colors.bg }]}>
      <Logo size={40} />
      <ActivityIndicator color={colors.primaryDark} style={{ marginTop: 28 }} />
    </View>
  );
}

export default function RootNavigator() {
  const { isAuthenticated, booting } = useAuth();
  const { colors, isDark } = useTheme();

  // Keep React Navigation's palette in sync so there are no color flashes.
  const navTheme = useMemo(() => {
    const base = isDark ? DarkTheme : DefaultTheme;
    return {
      ...base,
      colors: {
        ...base.colors,
        background: colors.bg,
        card: colors.bg,
        text: colors.text,
        primary: colors.primary,
        border: colors.border,
      },
    };
  }, [colors, isDark]);

  if (booting) return <BootSplash colors={colors} />;

  return (
    <NavigationContainer theme={navTheme}>
      <Stack.Navigator screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.bg } }}>
        {isAuthenticated ? (
          <Stack.Group>
            <Stack.Screen name="Dashboard" component={DashboardScreen} />
            <Stack.Screen name="NoteEditor" component={NoteEditorScreen} options={{ animation: 'slide_from_right' }} />
          </Stack.Group>
        ) : (
          <Stack.Group screenOptions={{ animation: 'fade' }}>
            <Stack.Screen name="Login" component={LoginScreen} />
            <Stack.Screen name="SignUp" component={SignUpScreen} options={{ animation: 'slide_from_bottom' }} />
          </Stack.Group>
        )}
      </Stack.Navigator>
    </NavigationContainer>
  );
}

const styles = StyleSheet.create({
  splash: { flex: 1, alignItems: 'center', justifyContent: 'center' },
});
