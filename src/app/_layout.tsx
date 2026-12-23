import { BricolageGrotesque_700Bold } from '@expo-google-fonts/bricolage-grotesque/700Bold';
import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';

import { DialogHost } from '@/components/dialog';
import { useTheme } from '@/components/theme';
import { AuthProvider } from '@/lib/auth';

export default function Layout() {
  const t = useTheme();
  // Not awaited: without signal the system typeface is good enough.
  useFonts({ BricolageGrotesque_700Bold });
  return (
    <AuthProvider>
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: t.bg } }}>
        <Stack.Screen name="index" options={{ title: 'Lista de la compra' }} />
        <Stack.Screen name="group/[id]" options={{ title: 'Grupo' }} />
        <Stack.Screen name="list/[id]" options={{ title: 'Lista' }} />
        <Stack.Screen name="history/[id]" options={{ title: 'Historial' }} />
        <Stack.Screen name="join/[code]" options={{ title: 'Unirse' }} />
      </Stack>
      <DialogHost />
    </AuthProvider>
  );
}
