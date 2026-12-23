import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { Button, Label, Screen, showError } from '@/components/ui';
import { addItem, getHistory, openSuccessor, type Item, type List } from '@/lib/api';
import { useLive } from '@/lib/use-live';

export default function History() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data, offline } = useLive(`history:${id}`, () => getHistory(id));
  const [added, setAdded] = useState<string[]>([]);

  async function again(item: Item, from: List) {
    const target = openSuccessor(data!.lists, from);
    if (!target) return;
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
    <Screen>
      {offline && <Label>Sin conexión.</Label>}
      {data && !closed.length && <Label>Todavía no hay compras terminadas.</Label>}
      {closed.map((list) => (
        <View key={list.id} style={{ gap: 6 }}>
          <Label>
            {list.name} · {new Date(list.closed_at!).toLocaleDateString('es-ES')}
          </Label>
          {data!.items
            .filter((i) => i.list_id === list.id)
            .map((item) => (
              <Button
                key={item.id}
                title={
                  added.includes(item.id) ? `Añadido: ${item.name}` : `Añadir otra vez: ${item.name} x${item.quantity}`
                }
                disabled={added.includes(item.id)}
                onPress={() => again(item, list)}
              />
            ))}
        </View>
      ))}
    </Screen>
  );
}
