import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { confirm, showError } from '@/components/dialog';
import { Icon } from '@/components/icon';
import { NameForm } from '@/components/name-form';
import { Sheet } from '@/components/sheet';
import { groupTint, useTheme } from '@/components/theme';
import { Button, Card, Empty, Header, IconButton, Loading, OfflineNotice, Page, Txt } from '@/components/ui';
import { createList, deleteGroup, getGroup, leaveGroup, renameGroup } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { shareInvite } from '@/lib/invite';
import { useLive } from '@/lib/use-live';

const home = () => router.dismissTo('/');
const day = (iso: string) => new Date(iso).toLocaleDateString('es-ES', { day: 'numeric', month: 'long' });

export default function GroupScreen() {
  const t = useTheme();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { user } = useAuth();
  const { data, offline, reload } = useLive(`group:${id}`, () => getGroup(id));
  const [sheet, setSheet] = useState<'list' | 'settings' | null>(null);
  const close = () => setSheet(null);
  const tint = groupTint(id);

  if (!data) {
    return (
      <Page header={<Header title="Grupo" tint={tint} back={home} />}>
        {offline ? <OfflineNotice text="Sin conexión." /> : <Loading />}
      </Page>
    );
  }
  const { group, lists } = data;
  if (!group) {
    return (
      <Page header={<Header title="Grupo" tint={tint} back={home} />}>
        <Empty icon="bag" title="Este grupo no está" text="Lo han borrado o ya no formas parte de él." />
        <Button title="Volver a mis grupos" onPress={home} />
      </Page>
    );
  }

  const invite = () => void shareInvite(group).catch(showError);
  const remove = (title: string, message: string, action: () => Promise<unknown>) =>
    confirm(title, message, () => {
      void action()
        .then(() => {
          close();
          home();
        })
        .catch(showError);
    });
  const openLists = lists.filter((l) => !l.closed_at);

  return (
    <Page
      header={
        <Header
          title={group.name}
          tint={tint}
          back={home}
          actions={
            <>
              <IconButton icon="invite" label="Invitar al grupo" color={tint.fg} onPress={invite} />
              <IconButton icon="more" label="Ajustes del grupo" color={tint.fg} onPress={() => setSheet('settings')} />
            </>
          }
        />
      }>
      <Stack.Screen options={{ title: group.name }} />
      {offline && <OfflineNotice />}
      {!openLists.length && (
        <Empty icon="bag" title="No hay listas abiertas" text="Crea una para empezar a apuntar cosas." />
      )}
      {openLists.map((l) => {
        const last = lists.find((p) => p.next_list_id === l.id);
        return (
          <Card key={l.id} onPress={() => router.push({ pathname: '/list/[id]', params: { id: l.id } })}>
            <View style={{ flex: 1, gap: 2 }}>
              <Txt kind="heading">{l.name}</Txt>
              <Txt kind="small">
                {last?.closed_at ? `Última compra: ${day(last.closed_at)}` : `Creada el ${day(l.created_at)}`}
              </Txt>
            </View>
            <Icon name="next" color={t.muted} />
          </Card>
        );
      })}
      <Button title="Nueva lista" icon="plus" onPress={() => setSheet('list')} />
      <Button
        title="Historial de compras"
        icon="history"
        kind="soft"
        onPress={() => router.push({ pathname: '/history/[id]', params: { id } })}
      />

      <Sheet open={sheet === 'list'} title="Lista nueva" onClose={close}>
        <NameForm
          placeholder="Nombre, por ejemplo Farmacia"
          action="Crear lista"
          onSave={async (name) => {
            await createList(id, name);
            close();
            await reload();
          }}
        />
      </Sheet>
      <Sheet open={sheet === 'settings'} title="Ajustes del grupo" onClose={close}>
        <NameForm
          placeholder="Nombre del grupo"
          action="Cambiar nombre"
          initial={group.name}
          onSave={async (name) => {
            await renameGroup(id, name);
            close();
            await reload();
          }}
        />
        <Button
          title="Salir del grupo"
          kind="soft"
          onPress={() =>
            remove('Salir del grupo', 'Para volver necesitarás una invitación. Si eres la única persona, se borrará.', () =>
              leaveGroup(id),
            )
          }
        />
        {group.created_by === user?.id && (
          <Button
            title="Borrar grupo"
            icon="trash"
            kind="danger"
            onPress={() =>
              remove('Borrar grupo', 'Se borrará para todos, con sus listas e historial. No se puede deshacer.', () =>
                deleteGroup(id),
              )
            }
          />
        )}
      </Sheet>
    </Page>
  );
}
