import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { showError } from '@/components/dialog';
import { Icon } from '@/components/icon';
import { groupTint, useTheme } from '@/components/theme';
import { Empty, Header, Loading, OfflineNotice, Page, Txt } from '@/components/ui';
import { addItem, getHistory, openSuccessor, type Item, type List } from '@/lib/api';
import { useLive } from '@/lib/use-live';

const day = (iso: string) =>
  new Date(iso).toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'long' });

export default function History() {
  const t = useTheme();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data, offline } = useLive(`history:${id}`, () => getHistory(id));
  const [added, setAdded] = useState<string[]>([]);

  async function again(item: Item, from: List) {
    const target = openSuccessor(data!.lists, from);
    if (!target) return showError('No hay ninguna lista abierta en este grupo.');
    setAdded((a) => [...a, item.id]);
    try {
      const { name, quantity, note, photo_path } = item;
      await addItem(target.id, { name, quantity, note, photo_path });
    } catch (e) {
      setAdded((a) => a.filter((x) => x !== item.id));
      showError(e);
    }
  }

  const closed = (data?.lists ?? [])
    .filter((l) => l.closed_at)
    .sort((a, b) => b.closed_at!.localeCompare(a.closed_at!));

  return (
    <Page
      header={
        <Header
          title="Historial"
          tint={groupTint(id)}
          back={() => router.dismissTo({ pathname: '/group/[id]', params: { id } })}
        />
      }>
      {offline && <OfflineNotice />}
      {!data && !offline && <Loading />}
      {data && !closed.length && (
        <Empty
          icon="history"
          title="Todavía no hay compras"
          text="Cuando termines una, aquí podrás volver a pedir lo mismo con un toque."
        />
      )}
      {closed.length > 0 && <Txt kind="small">Toca un producto para volver a ponerlo en la lista.</Txt>}
      {closed.map((list) => {
        const items = data!.items.filter((i) => i.list_id === list.id);
        return (
          <View key={list.id} style={[s.purchase, { backgroundColor: t.surface, borderColor: t.line }]}>
            <View>
              <Txt kind="heading">{list.name}</Txt>
              <Txt kind="small">{day(list.closed_at!)}</Txt>
            </View>
            {!items.length && <Txt kind="small">No se marcó nada.</Txt>}
            <View style={s.chips}>
              {items.map((item) => {
                const done = added.includes(item.id);
                return (
                  <Pressable
                    key={item.id}
                    accessibilityRole="button"
                    accessibilityLabel={done ? `${item.name}, añadido` : `Añadir otra vez ${item.name}`}
                    disabled={done}
                    onPress={() => again(item, list)}
                    style={({ pressed }) => [
                      s.chip,
                      { backgroundColor: done ? t.primary : t.soft, opacity: pressed ? 0.6 : 1 },
                    ]}>
                    <Icon name={done ? 'check' : 'plus'} color={done ? t.onPrimary : t.onSoft} size={18} />
                    <Txt color={done ? t.onPrimary : t.onSoft} style={{ flexShrink: 1, fontSize: 16 }}>
                      {item.name}
                      {item.quantity > 1 ? ` ×${item.quantity}` : ''}
                    </Txt>
                  </Pressable>
                );
              })}
            </View>
          </View>
        );
      })}
    </Page>
  );
}

const s = StyleSheet.create({
  purchase: { borderRadius: 20, borderWidth: 1, padding: 16, gap: 12 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { flexDirection: 'row', alignItems: 'center', gap: 6, borderRadius: 14, paddingHorizontal: 12, minHeight: 44 },
});
