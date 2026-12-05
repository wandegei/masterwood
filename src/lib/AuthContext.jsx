import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { supabase } from '@/lib/supabase'; // adjust this path to wherever your supabase client file lives

const AuthContext = createContext(null);

const notConfigured = () => ({
  message: 'Supabase is not configured. Check VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY.',
});

export function AuthProvider({ children }) {
  const [session, setSession] = useState(null);
  const [isLoadingAuth, setIsLoadingAuth] = useState(true);
  const [authError, setAuthError] = useState(null);

  useEffect(() => {
    if (!supabase) {
      setAuthError({ type: 'not_configured', ...notConfigured() });
      setIsLoadingAuth(false);
      return undefined;
    }

    let active = true;

    supabase.auth
      .getSession()
      .then(({ data, error }) => {
        if (!active) return;
        if (error) setAuthError({ type: 'session_error', message: error.message });
        setSession(data?.session ?? null);
      })
      .catch((err) => {
        if (active) setAuthError({ type: 'session_error', message: err.message });
      })
      .finally(() => {
        if (active) setIsLoadingAuth(false);
      });

    const { data: listener } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession);
      setIsLoadingAuth(false);
    });

    return () => {
      active = false;
      listener?.subscription?.unsubscribe();
    };
  }, []);

  // Every action returns { data, error } and never throws, so pages can show the message.
  const signIn = useCallback(async (email, password) => {
    if (!supabase) return { data: null, error: notConfigured() };
    return supabase.auth.signInWithPassword({ email, password });
  }, []);

  const signUp = useCallback(async (email, password, metadata = {}) => {
    if (!supabase) return { data: null, error: notConfigured() };
    return supabase.auth.signUp({
      email,
      password,
      options: { data: metadata, emailRedirectTo: `${window.location.origin}/login` },
    });
  }, []);

  const signOut = useCallback(async () => {
    if (!supabase) return { error: notConfigured() };
    return supabase.auth.signOut();
  }, []);

  const resetPassword = useCallback(async (email) => {
    if (!supabase) return { data: null, error: notConfigured() };
    return supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/reset-password`,
    });
  }, []);

  const updatePassword = useCallback(async (newPassword) => {
    if (!supabase) return { data: null, error: notConfigured() };
    return supabase.auth.updateUser({ password: newPassword });
  }, []);

  const navigateToLogin = useCallback(() => {
    window.location.assign('/login');
  }, []);

  const value = useMemo(
    () => ({
      session,
      user: session?.user ?? null,
      isAuthenticated: !!session?.user,
      isLoadingAuth,
      isLoadingPublicSettings: false, // kept so older components don't break
      authError,
      signIn,
      signUp,
      signOut,
      resetPassword,
      updatePassword,
      // aliases for older components
      login: signIn,
      register: signUp,
      logout: signOut,
      navigateToLogin,
    }),
    [session, isLoadingAuth, authError, signIn, signUp, signOut, resetPassword, updatePassword, navigateToLogin]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>');
  return ctx;
}