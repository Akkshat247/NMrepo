import React from 'react';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { AuthProvider } from './src/context/AuthContext';
import { ThemeProvider, useTheme } from './src/theme/ThemeContext';
import { DialogProvider } from './src/components/DialogProvider';
import RootNavigator from './src/navigation/RootNavigator';

/** Status bar contrast follows the active theme. */
function ThemedStatusBar() {
  const { isDark } = useTheme();
  return <StatusBar style={isDark ? 'light' : 'dark'} />;
}

/**
 * notebrain — app entry point.
 * Providers: SafeArea → Theme → Auth → Dialog → Navigation.
 */
export default function App() {
  return (
    <SafeAreaProvider>
      <ThemeProvider>
        <AuthProvider>
          <DialogProvider>
            <ThemedStatusBar />
            <RootNavigator />
          </DialogProvider>
        </AuthProvider>
      </ThemeProvider>
    </SafeAreaProvider>
  );
}
