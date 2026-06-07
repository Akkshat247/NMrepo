import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { lightColors, darkColors } from './theme';

const STORAGE_KEY = 'qn.theme';
const ThemeContext = createContext({ mode: 'light', colors: lightColors, toggle: () => {} });

/**
 * Holds the active color scheme. Flipping `mode` swaps the palette returned by
 * `useTheme()`, which every screen/component reads to rebuild its styles — so
 * the whole UI switches between light and dark instantly. Choice is persisted.
 */
export function ThemeProvider({ children }) {
  const [mode, setMode] = useState('light');

  useEffect(() => {
    (async () => {
      const saved = await AsyncStorage.getItem(STORAGE_KEY);
      if (saved === 'light' || saved === 'dark') setMode(saved);
    })();
  }, []);

  const toggle = () =>
    setMode((m) => {
      const next = m === 'light' ? 'dark' : 'light';
      AsyncStorage.setItem(STORAGE_KEY, next).catch(() => {});
      return next;
    });

  const colors = mode === 'dark' ? darkColors : lightColors;
  const value = useMemo(() => ({ mode, colors, toggle, isDark: mode === 'dark' }), [mode, colors]);

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export const useTheme = () => useContext(ThemeContext);
