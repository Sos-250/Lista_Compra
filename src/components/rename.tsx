import { useState } from 'react';
import { View } from 'react-native';

import { Button, Input, showError } from './ui';

export function Rename({ current, onSave }: { current: string; onSave: (name: string) => Promise<unknown> }) {
  // null until the user types, so changes made by others keep showing.
  const [draft, setDraft] = useState<string | null>(null);
  const name = draft ?? current;

  async function save() {
    try {
      await onSave(name.trim());
      setDraft(null);
    } catch (e) {
      showError(e);
    }
  }

  return (
    <View style={{ gap: 8 }}>
      <Input accessibilityLabel="Nombre" value={name} onChangeText={setDraft} />
      <Button title="Cambiar nombre" onPress={save} disabled={!name.trim() || name.trim() === current} />
    </View>
  );
}
