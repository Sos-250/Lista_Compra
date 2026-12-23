import { StatusBar } from 'expo-status-bar';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { signInWithGoogle } from '@/lib/auth';
import { showError } from './dialog';
import { GoogleLogo, Icon } from './icon';
import { display, toast } from './theme';
import { Txt } from './ui';

const sample = [
  { name: 'Tomates', done: true, turn: '-3deg', color: '#D9AE86' },
  { name: 'Limones', done: true, turn: '1.5deg', color: '#E8D5AC' },
  { name: 'Galletas, las de la foto', done: false, turn: '-1deg', color: '#FFFFFF' },
];

export function Welcome() {
  const insets = useSafeAreaInsets();
  const [busy, setBusy] = useState(false);

  async function enter() {
    setBusy(true);
    try {
      await signInWithGoogle();
    } catch (e) {
      showError(e);
    } finally {
      setBusy(false);
    }
  }

  return (
    <View style={[s.page, { paddingTop: insets.top + 32, paddingBottom: insets.bottom + 28 }]}>
      <StatusBar style="light" />
      <View style={s.column}>
        <View style={s.notes} aria-hidden accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
          {sample.map((n) => (
            <View key={n.name} style={[s.note, { backgroundColor: n.color, transform: [{ rotate: n.turn }] }]}>
              <View style={[s.box, n.done && { backgroundColor: '#2E2418' }]}>
                {n.done && <Icon name="check" color={n.color} size={20} />}
              </View>
              <Txt kind="heading" color="#2E2418" style={n.done && { textDecorationLine: 'line-through' }}>
                {n.name}
              </Txt>
            </View>
          ))}
        </View>
        <View style={{ gap: 12 }}>
          <Txt color="#FFFFFF" accessibilityRole="header" style={s.title}>
            Lista de la compra
          </Txt>
          <Txt color="#F3E8D2" style={{ fontSize: 18, lineHeight: 25 }}>
            La misma lista para toda la casa. Lo que uno añade, lo ve quien está en el súper.
          </Txt>
          <Pressable
            accessibilityRole="button"
            onPress={enter}
            disabled={busy}
            style={({ pressed }) => [s.google, { opacity: busy || pressed ? 0.7 : 1 }]}>
            <GoogleLogo />
            <Txt kind="strong" color="#2E2418">
              Entrar con Google
            </Txt>
          </Pressable>
        </View>
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  page: { flex: 1, backgroundColor: toast.bg, paddingHorizontal: 24 },
  column: { flex: 1, width: '100%', maxWidth: 440, alignSelf: 'center', justifyContent: 'space-between' },
  notes: { flex: 1, justifyContent: 'center', gap: 12 },
  note: { flexDirection: 'row', alignItems: 'center', gap: 14, borderRadius: 20, padding: 18 },
  box: {
    width: 30,
    height: 30,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: '#2E2418',
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: { fontFamily: display, fontSize: 46, lineHeight: 48 },
  google: {
    marginTop: 12,
    minHeight: 56,
    borderRadius: 18,
    backgroundColor: '#FFFFFF',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
  },
});
