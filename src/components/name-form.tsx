import { useState } from 'react';

import { showError } from './dialog';
import { Button, Input } from './ui';

/** One text field and a button: create, join or rename. */
export function NameForm({
  placeholder,
  action,
  initial = '',
  onSave,
}: {
  placeholder: string;
  action: string;
  initial?: string;
  onSave: (value: string) => Promise<unknown>;
}) {
  const [value, setValue] = useState(initial);
  const [busy, setBusy] = useState(false);
  const ready = !busy && value.trim() !== '' && value.trim() !== initial;

  async function save() {
    if (!ready) return;
    setBusy(true);
    try {
      await onSave(value.trim());
    } catch (e) {
      showError(e);
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <Input
        accessibilityLabel={placeholder}
        placeholder={placeholder}
        value={value}
        onChangeText={setValue}
        onSubmitEditing={save}
        autoFocus={!initial}
        returnKeyType="done"
      />
      <Button title={action} onPress={save} disabled={!ready} />
    </>
  );
}
