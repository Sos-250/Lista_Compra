import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';

import { ItemForm } from '@/components/item-form';
import { ItemRow } from '@/components/item-row';
import { Rename } from '@/components/rename';
import { Button, confirm, Label, Screen, showError } from '@/components/ui';
import {
  addItem,
  deleteItem,
  deleteList,
  editItem,
  finishList,
  getList,
  renameList,
  undoFinish,
} from '@/lib/api';
import { checks } from '@/lib/offline';
import { localPhoto } from '@/lib/photos';
import { useLive } from '@/lib/use-live';

const goTo = (id: string) => router.replace({ pathname: '/list/[id]', params: { id } });

export default function ListScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data, offline, reload } = useLive(`list:${id}`, () => getList(id));
  const [editing, setEditing] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [queued, setQueued] = useState<Record<string, boolean>>(checks.pending());
  // Marks already accepted by the server but not yet in `data`.
  const [sent, setSent] = useState<Record<string, boolean>>({});

  useEffect(
    () =>
      checks.subscribe((mark) => {
        setQueued({ ...checks.pending() });
        if (!mark) return;
        setSent((s) => ({ ...s, [mark.id]: mark.checked }));
        void reload().then(() =>
          setSent((s) => Object.fromEntries(Object.entries(s).filter(([key]) => key !== mark.id))),
        );
      }),
    [reload],
  );

  // Download photos up front so they are there inside the shop.
  useEffect(() => {
    data?.items.forEach((i) => i.photo_path && void localPhoto(i.photo_path));
  }, [data]);

  if (!data) {
    return (
      <Screen>
        <Label>{offline ? 'Sin conexión.' : 'Cargando…'}</Label>
      </Screen>
    );
  }
  const { list, items, names, previous } = data;
  if (!list) {
    return (
      <Screen>
        <Label>Esta lista ya no existe.</Label>
        <Button title="Volver" onPress={() => router.back()} />
      </Screen>
    );
  }
  if (list.closed_at) {
    const next = list.next_list_id;
    return (
      <Screen>
        <Label>Esta compra ya está terminada.</Label>
        {next && <Button title="Ir a la lista nueva" onPress={() => goTo(next)} />}
      </Screen>
    );
  }

  const overlay = { ...sent, ...queued };
  const isChecked = (itemId: string, fallback: boolean) => overlay[itemId] ?? fallback;
  const missing = items.filter((i) => !isChecked(i.id, i.checked)).length;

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

  const finish = () =>
    confirm(
      'Terminar compra',
      missing ? `${missing} sin marcar pasarán a la lista nueva.` : 'Está todo marcado. Se creará una lista nueva.',
      () =>
        run(async () => {
          await checks.flush();
          if (items.some((i) => i.id in checks.pending())) {
            throw new Error('Hay marcas sin enviar. Termina la compra cuando tengas conexión.');
          }
          goTo(await finishList(id));
        }),
    );

  const undo = (previousId: string) =>
    confirm('Deshacer compra', 'Se reabrirá la compra anterior, con todo lo que hay ahora en esta lista.', () =>
      run(async () => {
        await checks.flush();
        await undoFinish(previousId);
        goTo(previousId);
      }),
    );

  const remove = () =>
    confirm('Borrar lista', `Se borrará "${list.name}" con sus productos. El historial se conserva.`, () =>
      run(async () => {
        await deleteList(id);
        router.dismissTo({ pathname: '/group/[id]', params: { id: list.group_id } });
      }),
    );

  return (
    <Screen>
      <Stack.Screen options={{ title: list.name }} />
      {offline && <Label>Sin conexión. Puedes marcar; se enviará al volver la señal.</Label>}
      {previous && <Button title="Deshacer la última compra" onPress={() => undo(previous.id)} disabled={busy} />}
      {items.map((item) =>
        editing === item.id ? (
          <ItemForm
            key={item.id}
            groupId={list.group_id}
            item={item}
            onCancel={() => setEditing(null)}
            onSave={async (input) => {
              await editItem(item.id, input);
              setEditing(null);
              await reload();
            }}
          />
        ) : (
          <ItemRow
            key={item.id}
            item={item}
            names={names}
            checked={isChecked(item.id, item.checked)}
            onCheck={(value) => void checks.set(item.id, value)}
            onEdit={() => setEditing(item.id)}
            onDelete={() =>
              confirm('Borrar', `¿Borrar ${item.name}?`, () =>
                run(async () => {
                  await deleteItem(item.id);
                  await reload();
                }),
              )
            }
          />
        ),
      )}
      <Button title="Terminar compra" onPress={finish} disabled={busy} />
      <Label>Añadir producto</Label>
      <ItemForm
        groupId={list.group_id}
        onSave={async (input) => {
          await addItem(id, input);
          await reload();
        }}
      />
      <Label>Ajustes de la lista</Label>
      <Rename
        current={list.name}
        onSave={async (value) => {
          await renameList(id, value);
          await reload();
        }}
      />
      <Button title="Borrar lista" onPress={remove} disabled={busy} />
    </Screen>
  );
}
