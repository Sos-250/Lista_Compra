import { Image } from 'expo-image';
import { useState } from 'react';
import { Modal, Pressable, Switch, View } from 'react-native';

import type { Item } from '@/lib/api';
import { usePhoto } from '@/lib/photos';
import { Button, Label } from './ui';

export function ItemRow({
  item,
  checked,
  names,
  onCheck,
  onEdit,
  onDelete,
}: {
  item: Item;
  checked: boolean;
  names: Record<string, string>;
  onCheck: (checked: boolean) => void;
  onEdit: () => void;
  onDelete: () => void;
}) {
  const photo = usePhoto(item.photo_path);
  const [zoom, setZoom] = useState(false);
  const who = (id: string | null) => (id ? (names[id] ?? 'alguien') : 'alguien');

  return (
    <View style={{ gap: 6, borderBottomWidth: 1, borderColor: '#ddd', paddingBottom: 8 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
        <Switch accessibilityLabel={`Comprado: ${item.name}`} value={checked} onValueChange={onCheck} />
        <Label>
          {item.name}
          {item.quantity > 1 ? ` x${item.quantity}` : ''}
        </Label>
      </View>
      {item.note && <Label>{item.note}</Label>}
      <Label>
        Añadió {who(item.added_by)}
        {checked && item.checked && item.checked_by ? ` · marcó ${who(item.checked_by)}` : ''}
      </Label>
      {photo && (
        <Pressable onPress={() => setZoom(true)}>
          <Image source={photo} style={{ width: 90, height: 90 }} />
        </Pressable>
      )}
      <View style={{ flexDirection: 'row', gap: 8 }}>
        <Button title="Editar" onPress={onEdit} />
        <Button title="Borrar" onPress={onDelete} />
      </View>
      <Modal visible={zoom} transparent onRequestClose={() => setZoom(false)}>
        <Pressable style={{ flex: 1, backgroundColor: '#000' }} onPress={() => setZoom(false)}>
          <Image source={photo} style={{ flex: 1 }} contentFit="contain" />
        </Pressable>
      </Modal>
    </View>
  );
}
