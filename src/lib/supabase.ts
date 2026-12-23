import 'react-native-url-polyfill/auto';
import './crypto-polyfill';

import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient } from '@supabase/supabase-js';
import { AppState, Platform } from 'react-native';

const url = process.env.EXPO_PUBLIC_SUPABASE_URL;
const key = process.env.EXPO_PUBLIC_SUPABASE_KEY;

export const configured = Boolean(url && key);
export const AUTH_KEY = 'auth';

export const supabase = createClient(url ?? 'http://localhost', key ?? 'missing', {
  auth: {
    storage: AsyncStorage,
    storageKey: AUTH_KEY,
    autoRefreshToken: true,
    persistSession: true,
    // On web, Google redirects back to the page with the code in the address.
    detectSessionInUrl: Platform.OS === 'web',
    flowType: 'pkce',
  },
});

AppState.addEventListener('change', (state) => {
  if (state === 'active') supabase.auth.startAutoRefresh();
  else supabase.auth.stopAutoRefresh();
});
