import { Stack } from 'expo-router';

import { AuthProvider } from '@/lib/auth';

export default function Layout() {
  return (
    <AuthProvider>
      <Stack>
        <Stack.Screen name="index" options={{ title: 'Mis grupos' }} />
        <Stack.Screen name="group/[id]" options={{ title: 'Grupo' }} />
        <Stack.Screen name="list/[id]" options={{ title: 'Lista' }} />
        <Stack.Screen name="history/[id]" options={{ title: 'Historial' }} />
        <Stack.Screen name="join/[code]" options={{ title: 'Unirse' }} />
        <Stack.Screen name="auth" options={{ headerShown: false }} />
      </Stack>
    </AuthProvider>
  );
}
