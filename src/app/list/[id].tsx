import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { KeyboardAvoidingView, StyleSheet, View } from 'react-native';
import Animated, { FadeIn, LinearTransition } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { confirm, showError } from '@/components/dialog';
import { ItemForm } from '@/components/item-form';
import { ItemRow } from '@/components/item-row';
import { NameForm } from '@/components/name-form';
import { Sheet } from '@/components/sheet';
import { groupTint, useTheme } from '@/components/theme';
import { Button, Empty, Header, IconButton, Input, Loading, OfflineNotice, Page, Txt } from '@/components/ui';
import {
  addItem,
  deleteItem,
  deleteList,
  editItem,
  finishList,
  getList,
  renameList,
  undoFinish,
  type Item,
} from '@/lib/api';
import { checks } from '@/lib/offline';
import { localPhoto } from '@/lib/photos';
import { useLive } from '@/lib/use-live';

const goTo = (id: string) => router.replace({ pathname: '/list/[id]', params: { id } });
const goHome = () => router.dismissTo('/');

export default function ListScreen() {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data, offline, reload } = useLive(`list:${id}`, () => getList(id));
  const [sheet, setSheet] = useState<'add' | 'settings' | { edit: Item } | null>(null);
  const [draft, setDraft] = useState('');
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
      <Page header={<Header title="Lista" back={goHome} />}>
        {offline ? <OfflineNotice text="Sin conexión." /> : <Loading />}
      </Page>
    );
  }
  const { list, items, names, previous } = data;
  if (!list) {
    return (
      <Page header={<Header title="Lista" back={goHome} />}>
        <Empty icon="bag" title="Esta lista no está" text="Alguien la ha borrado o ha deshecho la compra anterior." />
        <Button title="Volver" onPress={() => (router.canGoBack() ? router.back() : goHome())} />
      </Page>
    );
  }
  const tint = groupTint(list.group_id);
  const goGroup = () => router.dismissTo({ pathname: '/group/[id]', params: { id: list.group_id } });
  if (list.closed_at) {
    const next = list.next_list_id;
    return (
      <Page header={<Header title={list.name} tint={tint} back={goGroup} />}>
        <Empty icon="check" title="Compra terminada" text="Lo que faltaba ya está en la lista nueva." />
        {next && <Button title="Ir a la lista nueva" onPress={() => goTo(next)} />}
      </Page>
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
        setSheet(null);
        goGroup();
      }),
    );

  const quickAdd = () => {
    const name = draft.trim();
    if (!name || busy) return;
    void run(async () => {
      await addItem(id, { name, quantity: 1, note: null, photo_path: null });
      setDraft('');
      await reload();
    });
  };

  const close = () => setSheet(null);
  const pending = items.filter((i) => !isChecked(i.id, i.checked));
  const done = items.filter((i) => isChecked(i.id, i.checked));
  const editing = typeof sheet === 'object' ? sheet?.edit : undefined;

  const row = (item: Item, checked: boolean) => (
    <Animated.View key={item.id} layout={LinearTransition.duration(220)}>
      <ItemRow
        item={item}
        names={names}
        checked={checked}
        onCheck={(value) => void checks.set(item.id, value)}
        onEdit={() => setSheet({ edit: item })}
      />
    </Animated.View>
  );

  return (
    <KeyboardAvoidingView behavior="padding" style={{ flex: 1, backgroundColor: t.surface }}>
      <Stack.Screen options={{ title: list.name }} />
      <Page
        header={
          <Header
            title={list.name}
            tint={tint}
            back={goGroup}
            actions={
              <IconButton icon="more" label="Ajustes de la lista" color={tint.fg} onPress={() => setSheet('settings')} />
            }>
            {items.length > 0 && (
              <View style={{ gap: 8, marginTop: 10 }}>
                <Txt color={tint.fg}>{missing ? `${done.length} de ${items.length} en el carro` : 'Todo en el carro'}</Txt>
                <View style={s.track}>
                  <View style={[s.track, { backgroundColor: tint.fg, opacity: 0.22 }, StyleSheet.absoluteFill]} />
                  <View
                    style={[s.track, { backgroundColor: tint.fg, width: `${(done.length / items.length) * 100}%` }]}
                  />
                </View>
              </View>
            )}
          </Header>
        }
        footer={
          <View style={{ backgroundColor: t.surface, borderTopWidth: 1, borderColor: t.line }}>
            <View style={[s.addBar, { paddingBottom: insets.bottom + 10 }]}>
              <Input
                accessibilityLabel="Añadir producto"
                placeholder="Añadir producto"
                value={draft}
                onChangeText={setDraft}
                onSubmitEditing={quickAdd}
                submitBehavior="submit"
                returnKeyType="done"
                style={{ flex: 1, minWidth: 0 }}
              />
              <IconButton icon="camera" label="Añadir con foto, marca o cantidad" color={t.primary} onPress={() => setSheet('add')} />
              <Button title="Añadir" onPress={quickAdd} disabled={busy || !draft.trim()} />
            </View>
          </View>
        }>
        {offline && <OfflineNotice text="Sin conexión. Puedes seguir marcando; se enviará al volver la señal." />}
        {!items.length && (
          <Empty icon="bag" title="La lista está vacía" text="Escribe abajo lo que falta en casa. Lo verá todo el grupo." />
        )}
        {[
          ...pending.map((i) => row(i, false)),
          done.length > 0 && (
            <Animated.View key="done" layout={LinearTransition.duration(220)} entering={FadeIn}>
              <Txt kind="heading" style={{ marginTop: 10 }}>
                En el carro
              </Txt>
            </Animated.View>
          ),
          ...done.map((i) => row(i, true)),
        ]}
        {items.length > 0 && (
          <View style={{ marginTop: 10 }}>
            <Button
              title="Terminar compra"
              icon="bag"
              kind={missing ? 'soft' : 'primary'}
              onPress={finish}
              disabled={busy}
            />
          </View>
        )}
        {previous && (
          <Button
            title="Deshacer la última compra"
            icon="undo"
            kind="soft"
            onPress={() => undo(previous.id)}
            disabled={busy}
          />
        )}
      </Page>

      <Sheet open={sheet === 'add'} title="Añadir producto" onClose={close}>
        <ItemForm
          groupId={list.group_id}
          initialName={draft.trim()}
          onSave={async (input) => {
            await addItem(id, input);
            setDraft('');
            close();
            await reload();
          }}
        />
      </Sheet>
      <Sheet open={!!editing} title="Editar producto" onClose={close}>
        {editing && (
          <ItemForm
            groupId={list.group_id}
            item={editing}
            onSave={async (input) => {
              await editItem(editing.id, input);
              close();
              await reload();
            }}
            onDelete={() =>
              confirm('Borrar producto', `¿Borrar ${editing.name} de la lista?`, () =>
                run(async () => {
                  await deleteItem(editing.id);
                  close();
                  await reload();
                }),
              )
            }
          />
        )}
      </Sheet>
      <Sheet open={sheet === 'settings'} title="Ajustes de la lista" onClose={close}>
        <NameForm
          placeholder="Nombre de la lista"
          action="Cambiar nombre"
          initial={list.name}
          onSave={async (name) => {
            await renameList(id, name);
            close();
            await reload();
          }}
        />
        <Button title="Borrar lista" icon="trash" kind="danger" onPress={remove} disabled={busy} />
      </Sheet>
    </KeyboardAvoidingView>
  );
}

const s = StyleSheet.create({
  track: { height: 8, borderRadius: 4 },
  addBar: {
    width: '100%',
    maxWidth: 640,
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 12,
    paddingTop: 10,
  },
});
