import AsyncStorage from '@react-native-async-storage/async-storage';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect } from 'react';

import { Label, Screen } from '@/components/ui';

// Store the code; the home screen joins once the user is signed in.
export default function Join() {
  const { code } = useLocalSearchParams<{ code: string }>();
  useEffect(() => {
    void AsyncStorage.setItem('invite', code).then(() => router.replace('/'));
  }, [code]);
  return (
    <Screen>
      <Label>Abriendo invitación…</Label>
    </Screen>
  );
}
