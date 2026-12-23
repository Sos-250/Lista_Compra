import AsyncStorage from '@react-native-async-storage/async-storage';
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { showError } from '@/components/dialog';
import { NameForm } from '@/components/name-form';
import { Sheet } from '@/components/sheet';
import { groupTint } from '@/components/theme';
import { Button, Empty, Header, IconButton, Loading, OfflineNotice, Page, Txt } from '@/components/ui';
import { Welcome } from '@/components/welcome';
import { createGroup, getGroups, getInvited, joinGroup } from '@/lib/api';
import { signOut, useAuth } from '@/lib/auth';
import { configured } from '@/lib/supabase';
import { useLive } from '@/lib/use-live';

export default function Home() {
  const { user, loading } = useAuth();
  if (!configured) {
    return (
      <Page header={<Header title="Falta configurar" />}>
        <Txt>Crea el archivo .env.local con los datos de Supabase y reinicia.</Txt>
      </Page>
    );
  }
  if (loading) {
    return (
      <Page>
        <Loading />
      </Page>
    );
  }
  return user ? <Groups /> : <Welcome />;
}

/** Accepts a full invite link or just the code. */
const inviteCode = (text: string) => text.trim().split('/').pop()!.split('?')[0];

const open = (id: string) => router.push({ pathname: '/group/[id]', params: { id } });

function Groups() {
  const { user } = useAuth();
  const { data: groups, offline, reload } = useLive('groups', getGroups);
  const { data: access } = useLive('access', () => getInvited(user!.id));
  const canCreate = access?.invited || !!groups?.length;
  const [sheet, setSheet] = useState<'create' | 'join' | 'account' | null>(null);
  const close = () => setSheet(null);

  const join = useCallback(
    async (code: string) => {
      const id = await joinGroup(code);
      setSheet(null);
      await reload();
      open(id);
    },
    [reload],
  );

  // An invite link opened before (or while) signing in.
  useFocusEffect(
    useCallback(() => {
      void AsyncStorage.getItem('invite').then(async (pending) => {
        if (!pending) return;
        await AsyncStorage.removeItem('invite');
        await join(pending).catch(showError);
      });
    }, [join]),
  );

  return (
    <Page
      header={
        <Header
          title="Mis grupos"
          actions={<IconButton icon="person" label="Tu cuenta" color="#FFFFFF" onPress={() => setSheet('account')} />}
        />
      }>
      {offline && <OfflineNotice />}
      {!groups && !offline && <Loading />}
      {groups?.length === 0 && (
        <Empty
          icon="bag"
          title={canCreate ? 'Aún no tienes grupos' : 'Necesitas una invitación'}
          text={
            canCreate
              ? 'Crea uno para tu casa o tu piso, o únete con la invitación que te hayan mandado.'
              : 'Pide el enlace a alguien que ya use la app y ábrelo, o pega aquí el código.'
          }
        />
      )}
      <View style={s.grid}>
        {groups?.map((g) => {
          const tint = groupTint(g.id);
          return (
            <Pressable
              key={g.id}
              accessibilityRole="button"
              onPress={() => open(g.id)}
              style={({ pressed }) => [s.tile, { backgroundColor: tint.bg, opacity: pressed ? 0.8 : 1 }]}>
              <Txt kind="heading" color={tint.fg} numberOfLines={3} style={{ fontSize: 24, lineHeight: 28 }}>
                {g.name}
              </Txt>
            </Pressable>
          );
        })}
      </View>
      {canCreate && <Button title="Crear grupo" icon="plus" onPress={() => setSheet('create')} />}
      <Button title="Unirme con una invitación" icon="invite" kind={canCreate ? 'soft' : 'primary'} onPress={() => setSheet('join')} />

      <Sheet open={sheet === 'create'} title="Grupo nuevo" onClose={close}>
        <NameForm
          placeholder="Nombre, por ejemplo Casa"
          action="Crear grupo"
          onSave={async (name) => {
            const id = await createGroup(name);
            close();
            open(id);
          }}
        />
      </Sheet>
      <Sheet open={sheet === 'join'} title="Unirme a un grupo" onClose={close}>
        <NameForm placeholder="Pega el enlace o el código" action="Unirme" onSave={(text) => join(inviteCode(text))} />
      </Sheet>
      <Sheet open={sheet === 'account'} title="Tu cuenta" onClose={close}>
        <Txt>{user?.email}</Txt>
        <Button title="Cerrar sesión" kind="soft" onPress={() => signOut().catch(showError)} />
      </Sheet>
    </Page>
  );
}

const s = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  tile: { flexGrow: 1, flexBasis: '45%', minHeight: 132, borderRadius: 24, padding: 18, justifyContent: 'flex-end' },
});
