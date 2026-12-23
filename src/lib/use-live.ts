import AsyncStorage from '@react-native-async-storage/async-storage';
import { useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';

import { supabase } from './supabase';

let channels = 0;

/**
 * Loads data, shows the cached copy first (and when offline), and reloads when
 * anyone changes something, when the app returns to the front and on screen focus.
 */
export function useLive<T>(key: string, load: () => Promise<T>) {
  const [state, setState] = useState<{ key: string; data: T } | null>(null);
  const [offline, setOffline] = useState(false);
  const loader = useRef(load);
  useEffect(() => {
    loader.current = load;
  });
  const latest = useRef(0);

  const reload = useCallback(async () => {
    const request = ++latest.current;
    try {
      const data = await loader.current();
      if (request !== latest.current) return;
      setState({ key, data });
      setOffline(false);
      await AsyncStorage.setItem(`cache:${key}`, JSON.stringify(data));
    } catch {
      if (request === latest.current) setOffline(true);
    }
  }, [key]);

  useFocusEffect(
    useCallback(() => {
      void AsyncStorage.getItem(`cache:${key}`).then((raw) => {
        if (raw) setState((s) => (s?.key === key ? s : { key, data: JSON.parse(raw) }));
      });
      void reload();

      const channel = supabase.channel(`live-${++channels}`);
      for (const table of ['groups', 'members', 'lists', 'items']) {
        channel.on('postgres_changes', { event: '*', schema: 'public', table }, () => void reload());
      }
      channel.subscribe();
      const app = AppState.addEventListener('change', (s) => {
        if (s === 'active') void reload();
      });
      const retry = setInterval(() => void reload(), 30_000);
      return () => {
        app.remove();
        clearInterval(retry);
        void supabase.removeChannel(channel);
      };
    }, [key, reload]),
  );

  const data = state?.key === key ? state.data : null;
  return { data, offline, reload };
}
