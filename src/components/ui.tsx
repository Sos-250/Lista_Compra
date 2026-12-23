// Deliberately plain: the visual design is a later pass.
import type { ReactNode } from 'react';
import { Alert, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, type TextInputProps } from 'react-native';

export function Screen({ children }: { children: ReactNode }) {
  return (
    <ScrollView
      contentContainerStyle={styles.screen}
      contentInsetAdjustmentBehavior="automatic"
      automaticallyAdjustKeyboardInsets
      keyboardShouldPersistTaps="handled">
      {children}
    </ScrollView>
  );
}

export function Button({ title, onPress, disabled }: { title: string; onPress: () => void; disabled?: boolean }) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      disabled={disabled}
      style={[styles.button, disabled && styles.disabled]}>
      <Text style={styles.buttonText}>{title}</Text>
    </Pressable>
  );
}

export const Input = (props: TextInputProps) => (
  <TextInput placeholderTextColor="#777" {...props} style={styles.input} />
);

export const Label = ({ children }: { children: ReactNode }) => <Text style={styles.label}>{children}</Text>;

// React Native's Alert does nothing on web, so use the browser dialogs there.
export const notify = (title: string, message: string) =>
  Platform.OS === 'web' ? window.alert(message) : Alert.alert(title, message);

export const showError = (e: unknown) => notify('Error', String((e as { message?: string })?.message ?? e));

export function confirm(title: string, message: string, action: () => void) {
  if (Platform.OS === 'web') {
    if (window.confirm(`${title}\n\n${message}`)) action();
    return;
  }
  Alert.alert(title, message, [
    { text: 'Cancelar', style: 'cancel' },
    { text: 'Aceptar', onPress: action },
  ]);
}

const styles = StyleSheet.create({
  screen: { padding: 16, gap: 10, backgroundColor: '#fff', flexGrow: 1 },
  button: { backgroundColor: '#1d6fd6', borderRadius: 8, padding: 12, alignItems: 'center' },
  disabled: { opacity: 0.5 },
  buttonText: { color: '#fff', fontWeight: '600' },
  input: { borderWidth: 1, borderColor: '#bbb', borderRadius: 8, padding: 10, color: '#000' },
  label: { color: '#000' },
});
