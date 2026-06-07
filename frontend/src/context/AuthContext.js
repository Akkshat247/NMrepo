import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { AuthAPI, tokenStore } from '../api/client';

const AuthContext = createContext(null);

/**
 * Holds the authenticated user + token and exposes login/signup/logout.
 * On launch it tries to restore a session from the persisted JWT so returning
 * users skip the auth screen.
 */
export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [booting, setBooting] = useState(true);

  // Restore session on cold start.
  useEffect(() => {
    (async () => {
      try {
        const token = await tokenStore.get();
        if (token) {
          const { user: me } = await AuthAPI.me();
          setUser(me);
        }
      } catch {
        // Token invalid/expired — clear it and fall back to the auth screen.
        await tokenStore.clear();
      } finally {
        setBooting(false);
      }
    })();
  }, []);

  const login = useCallback(async (email, password) => {
    const { token, user: me } = await AuthAPI.login({ email, password });
    await tokenStore.set(token);
    setUser(me);
    return me;
  }, []);

  const signup = useCallback(async (name, email, password) => {
    const { token, user: me } = await AuthAPI.signup({ name, email, password });
    await tokenStore.set(token);
    setUser(me);
    return me;
  }, []);

  const logout = useCallback(async () => {
    await tokenStore.clear();
    setUser(null);
  }, []);

  const value = { user, booting, isAuthenticated: !!user, login, signup, logout };
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within an AuthProvider');
  return ctx;
}
