import { Image } from 'expo-image';
import { useState } from 'react';
import { View } from 'react-native';

import type { Item, ItemInput } from '@/lib/api';
import { addPhoto, usePhoto } from '@/lib/photos';
import { Button, Input, Label, showError } from './ui';

export function ItemForm({
  groupId,
  item,
  onSave,
  onCancel,
}: {
  groupId: string;
  item?: Item;
  onSave: (input: ItemInput) => Promise<unknown>;
  onCancel?: () => void;
}) {
  const [name, setName] = useState(item?.name ?? '');
  const [quantity, setQuantity] = useState(String(item?.quantity ?? 1));
  const [note, setNote] = useState(item?.note ?? '');
  const [photoPath, setPhotoPath] = useState(item?.photo_path ?? null);
  const [busy, setBusy] = useState(false);
  const photo = usePhoto(photoPath);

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
      await onSave({
        name: name.trim(),
        quantity: Math.min(999, Math.max(1, parseInt(quantity, 10) || 1)),
        note: note.trim() || null,
        photo_path: photoPath,
      });
      if (!item) {
        setName('');
        setQuantity('1');
        setNote('');
        setPhotoPath(null);
      }
    });

  return (
    <View style={{ gap: 8 }}>
      <Input placeholder="Producto" value={name} onChangeText={setName} />
      <Label>Cantidad</Label>
      <Input keyboardType="number-pad" value={quantity} onChangeText={setQuantity} selectTextOnFocus />
      <Input placeholder="Marca o nota (opcional)" value={note} onChangeText={setNote} />
      {photo && <Image source={photo} style={{ width: 120, height: 120 }} />}
      <Button title="Hacer foto" onPress={() => pick('camera')} disabled={busy} />
      <Button title="Elegir foto" onPress={() => pick('library')} disabled={busy} />
      {photoPath && <Button title="Quitar foto" onPress={() => setPhotoPath(null)} disabled={busy} />}
      <Button title={item ? 'Guardar' : 'Añadir'} onPress={save} disabled={busy || !name.trim()} />
      {onCancel && <Button title="Cancelar" onPress={onCancel} disabled={busy} />}
    </View>
  );
}
