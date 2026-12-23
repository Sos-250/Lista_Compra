import { useEffect, useState } from 'react';
import { Alert, Modal, Platform, Pressable, StyleSheet, View } from 'react-native';

import { useTheme } from './theme';
import { Button, Txt } from './ui';

type Dialog = { title: string; message: string; action?: () => void };

let show: ((dialog: Dialog) => void) | null = null;

// Phones use their own system dialog. React Native has none on web, so DialogHost draws it.
function open(dialog: Dialog) {
  const { title, message, action } = dialog;
  if (Platform.OS === 'web') show?.(dialog);
  else if (!action) Alert.alert(title, message);
  else {
    Alert.alert(title, message, [
      { text: 'Cancelar', style: 'cancel' },
      { text: 'Aceptar', onPress: action },
    ]);
  }
}

export const confirm = (title: string, message: string, action: () => void) => open({ title, message, action });

export const showError = (e: unknown) =>
  open({ title: 'No se ha podido', message: String((e as { message?: string })?.message ?? e) });

export function DialogHost() {
  const t = useTheme();
  const [dialog, setDialog] = useState<Dialog | null>(null);
  useEffect(() => {
    show = setDialog;
    return () => {
      show = null;
    };
  }, []);

  if (!dialog) return null;
  const close = () => setDialog(null);
  return (
    <Modal transparent animationType="fade" onRequestClose={close}>
      <View style={styles.center}>
        <Pressable style={styles.backdrop} onPress={close} accessibilityLabel="Cerrar" />
        <View style={[styles.box, { backgroundColor: t.surface }]} accessibilityRole="alert">
          <Txt kind="heading">{dialog.title}</Txt>
          <Txt color={t.muted}>{dialog.message}</Txt>
          <View style={styles.buttons}>
            {dialog.action && (
              <View style={{ flex: 1 }}>
                <Button title="Cancelar" kind="soft" onPress={close} />
              </View>
            )}
            <View style={{ flex: 1 }}>
              <Button
                title="Aceptar"
                onPress={() => {
                  close();
                  dialog.action?.();
                }}
              />
            </View>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 24 },
  backdrop: { ...StyleSheet.absoluteFill, backgroundColor: 'rgba(24,17,8,0.55)' },
  box: { width: '100%', maxWidth: 380, borderRadius: 24, padding: 22, gap: 8 },
  buttons: { flexDirection: 'row', gap: 10, marginTop: 12 },
});
