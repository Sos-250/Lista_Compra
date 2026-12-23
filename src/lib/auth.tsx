import AsyncStorage from '@react-native-async-storage/async-storage';
import type { User } from '@supabase/supabase-js';
import * as Linking from 'expo-linking';
import * as WebBrowser from 'expo-web-browser';
import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { Platform } from 'react-native';

import { checks } from './offline';
import { AUTH_KEY, supabase } from './supabase';

const AuthContext = createContext<{ user: User | null; loading: boolean }>({ user: null, loading: true });
export const useAuth = () => useContext(AuthContext);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<{ user: User | null; loading: boolean }>({ user: null, loading: true });

  useEffect(() => {
    const { data } = supabase.auth.onAuthStateChange((_event, session) => {
      // Deferred: calling supabase inside this callback can deadlock.
      setTimeout(async () => {
        // With an expired token and no network there is no session, but the stored one
        // is still there. Stay signed in so the list works inside the shop.
        const stored = session ? null : await AsyncStorage.getItem(AUTH_KEY);
        const user = session?.user ?? (stored ? (JSON.parse(stored).user ?? null) : null);
        setState({ user, loading: false });
      }, 0);
    });
    return () => data.subscription.unsubscribe();
  }, []);

  return <AuthContext.Provider value={state}>{children}</AuthContext.Provider>;
}

export async function signInWithGoogle() {
  // Web leaves the page and comes back; a popup would be blocked on iPhone.
  if (Platform.OS === 'web') {
    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo: `${window.location.origin}${process.env.EXPO_BASE_URL ?? ''}/` },
    });
    if (error) throw error;
    return;
  }
  const redirectTo = Linking.createURL('auth');
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: 'google',
    options: { redirectTo, skipBrowserRedirect: true },
  });
  if (error) throw error;
  const result = await WebBrowser.openAuthSessionAsync(data.url, redirectTo);
  if (result.type !== 'success') return;
  const params = Linking.parse(result.url).queryParams ?? {};
  if (typeof params.code !== 'string') {
    throw new Error(String(params.error_description ?? 'No se pudo iniciar sesión'));
  }
  const exchanged = await supabase.auth.exchangeCodeForSession(params.code);
  if (exchanged.error) throw exchanged.error;
}

export async function signOut() {
  await checks.flush();
  await supabase.auth.signOut({ scope: 'local' });
  await checks.clear();
  const keys = await AsyncStorage.getAllKeys();
  await AsyncStorage.multiRemove(keys.filter((k) => k.startsWith('cache:')));
}
