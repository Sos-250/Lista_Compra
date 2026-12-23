import AsyncStorage from '@react-native-async-storage/async-storage';
import { AppState } from 'react-native';

import { createQueue } from './queue';
import { supabase } from './supabase';

export const checks = createQueue(AsyncStorage, async (id, checked) => {
  // Without a session the update would silently match no rows and the mark would be lost.
  const { data } = await supabase.auth.getSession();
  if (!data.session) return 'retry';
  const { error, status } = await supabase.from('items').update({ checked }).eq('id', id);
  if (!error) return 'sent';
  return status === 0 || status === 401 || status === 429 || status >= 500 ? 'retry' : 'sent';
});

setInterval(() => void checks.flush(), 10_000);
AppState.addEventListener('change', (s) => {
  if (s === 'active') void checks.flush();
});
