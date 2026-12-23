import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';

import { Rename } from '@/components/rename';
import { Button, confirm, Input, Label, Screen, showError } from '@/components/ui';
import { createList, deleteGroup, getGroup, leaveGroup, renameGroup, type Group } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { shareInvite } from '@/lib/invite';
import { useLive } from '@/lib/use-live';

export default function GroupScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data, offline, reload } = useLive(`group:${id}`, () => getGroup(id));
  const [name, setName] = useState('');
  const { user } = useAuth();

  const invite = (group: Group) => shareInvite(group).catch(showError);

  async function create() {
    try {
      await createList(id, name.trim());
      setName('');
      await reload();
    } catch (e) {
      showError(e);
    }
  }

  const remove = (title: string, message: string, action: () => Promise<unknown>) =>
    confirm(title, message, () => {
      void action()
        .then(() => router.dismissTo('/'))
        .catch(showError);
    });

  if (data && !data.group) {
    return (
      <Screen>
        <Label>Este grupo ya no existe o ya no estás en él.</Label>
        <Button title="Volver a mis grupos" onPress={() => router.dismissTo('/')} />
      </Screen>
    );
  }
  const group = data?.group;

  return (
    <Screen>
      <Stack.Screen options={{ title: group?.name ?? 'Grupo' }} />
      {offline && <Label>Sin conexión: se muestran los datos guardados.</Label>}
      {data?.lists
        .filter((l) => !l.closed_at)
        .map((l) => (
          <Button
            key={l.id}
            title={l.name}
            onPress={() => router.push({ pathname: '/list/[id]', params: { id: l.id } })}
          />
        ))}
      <Input placeholder="Nombre de lista nueva (p. ej. Farmacia)" value={name} onChangeText={setName} />
      <Button title="Crear lista" onPress={create} disabled={!name.trim()} />
      <Button title="Historial de compras" onPress={() => router.push({ pathname: '/history/[id]', params: { id } })} />
      {group && (
        <>
          <Button title="Invitar al grupo" onPress={() => invite(group)} />
          <Label>Ajustes del grupo</Label>
          <Rename
            current={group.name}
            onSave={async (value) => {
              await renameGroup(id, value);
              await reload();
            }}
          />
          <Button
            title="Salir del grupo"
            onPress={() =>
              remove('Salir del grupo', 'Para volver necesitarás una invitación. Si eres la única persona, se borrará.', () =>
                leaveGroup(id),
              )
            }
          />
          {group.created_by === user?.id && (
            <Button
              title="Borrar grupo"
              onPress={() =>
                remove('Borrar grupo', 'Se borrará para todos, con sus listas e historial. No se puede deshacer.', () =>
                  deleteGroup(id),
                )
              }
            />
          )}
        </>
      )}
    </Screen>
  );
}
