import { Image } from 'expo-image';
import { useState } from 'react';
import { Modal, Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import type { Item } from '@/lib/api';
import { usePhoto } from '@/lib/photos';
import { Icon } from './icon';
import { useTheme } from './theme';
import { IconButton, Txt } from './ui';

export function ItemRow({
  item,
  checked,
  names,
  onCheck,
  onEdit,
}: {
  item: Item;
  checked: boolean;
  names: Record<string, string>;
  onCheck: (checked: boolean) => void;
  onEdit: () => void;
}) {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const photo = usePhoto(item.photo_path);
  const [zoom, setZoom] = useState(false);
  const who = (id: string | null) => ((id && names[id]) || 'alguien').split(' ')[0];
  const credit =
    checked && item.checked && item.checked_by ? `Marcó ${who(item.checked_by)}` : `Añadió ${who(item.added_by)}`;

  return (
    <View
      style={[
        s.row,
        { backgroundColor: checked ? 'transparent' : t.surface, borderColor: t.line },
      ]}>
      <Pressable
        accessibilityRole="checkbox"
        accessibilityState={{ checked }}
        aria-checked={checked}
        accessibilityLabel={`${item.name}, cantidad ${item.quantity}${item.note ? `, ${item.note}` : ''}`}
        onPress={() => onCheck(!checked)}
        style={({ pressed }) => [s.main, pressed && { opacity: 0.6 }]}>
        <View
          style={[s.box, { borderColor: checked ? t.primary : t.muted }, checked && { backgroundColor: t.primary }]}>
          {checked && <Icon name="check" color={t.onPrimary} size={20} />}
        </View>
        <View style={{ flex: 1 }}>
          <Txt kind="strong" color={checked ? t.muted : t.ink} style={checked && s.done}>
            {item.name}
            {item.quantity > 1 && <Txt kind="strong" color={checked ? t.muted : t.primary}>{`  ×${item.quantity}`}</Txt>}
          </Txt>
          {item.note && !checked && <Txt style={{ fontSize: 15, lineHeight: 20 }}>{item.note}</Txt>}
          <Txt kind="small">{credit}</Txt>
        </View>
      </Pressable>
      {photo && (
        <Pressable accessibilityRole="button" accessibilityLabel={`Ver foto de ${item.name}`} onPress={() => setZoom(true)}>
          <Image source={photo} style={[s.photo, { backgroundColor: t.soft }, checked && { opacity: 0.5 }]} />
        </Pressable>
      )}
      <IconButton icon="edit" label={`Editar ${item.name}`} onPress={onEdit} />

      <Modal visible={zoom} transparent animationType="fade" onRequestClose={() => setZoom(false)}>
        <Pressable
          accessibilityLabel="Cerrar foto"
          style={[s.zoom, { paddingTop: insets.top + 16, paddingBottom: insets.bottom + 24 }]}
          onPress={() => setZoom(false)}>
          <Image source={photo} style={{ flex: 1, alignSelf: 'stretch' }} contentFit="contain" />
          <Txt kind="heading" color="#FFFFFF" style={{ textAlign: 'center' }}>
            {item.name}
          </Txt>
          {item.note && (
            <Txt color="#FFFFFF" style={{ textAlign: 'center' }}>
              {item.note}
            </Txt>
          )}
        </Pressable>
      </Modal>
    </View>
  );
}

const s = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', borderRadius: 20, borderWidth: 1, paddingRight: 4 },
  main: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 12, paddingLeft: 14, minHeight: 68 },
  box: { width: 30, height: 30, borderRadius: 10, borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
  done: { textDecorationLine: 'line-through' },
  photo: { width: 52, height: 52, borderRadius: 14, marginLeft: 8 },
  zoom: { flex: 1, backgroundColor: 'rgba(0,0,0,0.92)', padding: 16, gap: 8 },
});
