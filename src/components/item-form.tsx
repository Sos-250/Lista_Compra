import { Image } from 'expo-image';
import { useState } from 'react';
import { View } from 'react-native';

import type { Item, ItemInput } from '@/lib/api';
import { addPhoto, usePhoto } from '@/lib/photos';
import { showError } from './dialog';
import { useTheme } from './theme';
import { Button, IconButton, Input, styles, Txt } from './ui';

export function ItemForm({
  groupId,
  item,
  initialName = '',
  onSave,
  onDelete,
}: {
  groupId: string;
  item?: Item;
  initialName?: string;
  onSave: (input: ItemInput) => Promise<unknown>;
  onDelete?: () => void;
}) {
  const t = useTheme();
  const [name, setName] = useState(item?.name ?? initialName);
  const [quantity, setQuantity] = useState(String(item?.quantity ?? 1));
  const [note, setNote] = useState(item?.note ?? '');
  const [photoPath, setPhotoPath] = useState(item?.photo_path ?? null);
  const [busy, setBusy] = useState(false);
  const photo = usePhoto(photoPath);
  const amount = Math.min(999, Math.max(1, parseInt(quantity, 10) || 1));

  async function run(action: () => Promise<void>) {
    setBusy(true);
    try {
      await action();
    } catch (e) {
      showError(e);
    } finally {
      setBusy(false);
    }
  }

  const pick = (source: 'camera' | 'library') =>
    run(async () => {
      const path = await addPhoto(groupId, source);
      if (path) setPhotoPath(path);
    });

  const save = () =>
    run(async () => {
      await onSave({ name: name.trim(), quantity: amount, note: note.trim() || null, photo_path: photoPath });
    });

  return (
    <>
      <Input
        accessibilityLabel="Producto"
        placeholder="Producto"
        value={name}
        onChangeText={setName}
        autoFocus={!item && !initialName}
      />
      <Input
        accessibilityLabel="Marca o nota"
        placeholder="Marca o nota (opcional)"
        value={note}
        onChangeText={setNote}
      />
      <View style={[styles.row, { justifyContent: 'space-between' }]}>
        <Txt kind="strong">Cantidad</Txt>
        <View style={[styles.row, { backgroundColor: t.bg, borderRadius: 16, borderWidth: 1, borderColor: t.line }]}>
          <IconButton
            icon="minus"
            label="Quitar uno"
            color={t.ink}
            disabled={amount <= 1}
            onPress={() => setQuantity(String(amount - 1))}
          />
          <Input
            accessibilityLabel="Cantidad"
            keyboardType="number-pad"
            value={quantity}
            onChangeText={setQuantity}
            selectTextOnFocus
            maxLength={3}
            style={{ width: 54, minHeight: 48, paddingHorizontal: 0, borderWidth: 0, textAlign: 'center' }}
          />
          <IconButton
            icon="plus"
            label="Añadir uno"
            color={t.ink}
            disabled={amount >= 999}
            onPress={() => setQuantity(String(amount + 1))}
          />
        </View>
      </View>
      {photoPath && (
        <View style={[styles.row, { gap: 12 }]}>
          <Image
            source={photo}
            accessibilityLabel="Foto del producto"
            style={{ width: 96, height: 96, borderRadius: 16, backgroundColor: t.soft }}
          />
          <Button title="Quitar foto" kind="danger" onPress={() => setPhotoPath(null)} disabled={busy} />
        </View>
      )}
      <View style={[styles.row, { gap: 10 }]}>
        <View style={{ flex: 1 }}>
          <Button title="Hacer foto" icon="camera" kind="soft" onPress={() => pick('camera')} disabled={busy} />
        </View>
        <View style={{ flex: 1 }}>
          <Button title="Elegir foto" icon="image" kind="soft" onPress={() => pick('library')} disabled={busy} />
        </View>
      </View>
      <Button title={item ? 'Guardar' : 'Añadir a la lista'} onPress={save} disabled={busy || !name.trim()} />
      {onDelete && <Button title="Borrar producto" icon="trash" kind="danger" onPress={onDelete} disabled={busy} />}
    </>
  );
}
