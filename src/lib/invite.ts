import * as Linking from 'expo-linking';
import { Platform, Share } from 'react-native';

import type { Group } from './api';

export async function shareInvite(group: Group) {
  // A web address can be tapped in any chat; the app scheme usually cannot.
  const web = Platform.OS === 'web' ? `${window.location.origin}${process.env.EXPO_BASE_URL ?? ''}` : process.env.EXPO_PUBLIC_WEB_URL;
  const link = web ? `${web}/join/${group.invite_code}` : Linking.createURL(`join/${group.invite_code}`);
  const message = `Únete a "${group.name}" en Lista de la compra:\n${link}\nCódigo: ${group.invite_code}`;

  if (Platform.OS !== 'web') {
    await Share.share({ message });
  } else if (navigator.share) {
    await navigator.share({ text: message }).catch((e) => {
      if (e.name !== 'AbortError') throw e;
    });
  } else {
    await navigator.clipboard.writeText(message);
    window.alert('Invitación copiada. Pégala en un chat.');
  }
}
