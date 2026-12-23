import AsyncStorage from '@react-native-async-storage/async-storage';
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';

import { Button, Input, Label, Screen, showError } from '@/components/ui';
import { createGroup, getGroups, joinGroup } from '@/lib/api';
import { signInWithGoogle, signOut, useAuth } from '@/lib/auth';
import { configured } from '@/lib/supabase';
import { useLive } from '@/lib/use-live';

export default function Home() {
  const { user, loading } = useAuth();
  if (!configured) {
    return (
      <Screen>
        <Label>Falta configurar Supabase: crea el archivo .env.local y reinicia.</Label>
      </Screen>
    );
  }
  if (loading) return <Screen>{null}</Screen>;
  if (!user) {
    return (
      <Screen>
        <Button title="Entrar con Google" onPress={() => signInWithGoogle().catch(showError)} />
      </Screen>
    );
  }
  return <Groups />;
}

/** Accepts a full invite link or just the code. */
const inviteCode = (text: string) => text.trim().split('/').pop()!.split('?')[0];

function Groups() {
  const { data: groups, offline, reload } = useLive('groups', getGroups);
  const [name, setName] = useState('');
  const [code, setCode] = useState('');

  const open = (id: string) => router.push({ pathname: '/group/[id]', params: { id } });

  const join = useCallback(
    async (value: string) => {
      try {
        const id = await joinGroup(value);
        setCode('');
        await reload();
        router.push({ pathname: '/group/[id]', params: { id } });
      } catch (e) {
        showError(e);
      }
    },
    [reload],
  );

  // An invite link opened before (or while) signing in.
  useFocusEffect(
    useCallback(() => {
      void AsyncStorage.getItem('invite').then(async (pending) => {
        if (!pending) return;
        await AsyncStorage.removeItem('invite');
        await join(pending);
      });
    }, [join]),
  );

  async function create() {
    try {
      const id = await createGroup(name);
      setName('');
      open(id);
    } catch (e) {
      showError(e);
    }
  }

  return (
    <Screen>
      {offline && <Label>Sin conexión: se muestran los datos guardados.</Label>}
      {groups?.map((g) => (
        <Button key={g.id} title={g.name} onPress={() => open(g.id)} />
      ))}
      <Input placeholder="Nombre del grupo nuevo" value={name} onChangeText={setName} />
      <Button title="Crear grupo" onPress={create} disabled={!name.trim()} />
      <Input placeholder="Enlace o código de invitación" value={code} onChangeText={setCode} autoCapitalize="none" />
      <Button title="Unirme" onPress={() => join(inviteCode(code))} disabled={!code.trim()} />
      <Button title="Cerrar sesión" onPress={() => signOut().catch(showError)} />
    </Screen>
  );
}
