import { decode } from 'base64-arraybuffer';
import * as Crypto from 'expo-crypto';
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import * as ImagePicker from 'expo-image-picker';
import { useEffect, useState } from 'react';
import { Platform } from 'react-native';

import { localPhoto } from './photo-cache';
import { supabase } from './supabase';

export { localPhoto };

/** Takes or picks a photo, shrinks it and uploads it. Returns its path, or null if cancelled. */
export async function addPhoto(groupId: string, source: 'camera' | 'library') {
  // Browsers ask by themselves, and waiting here would block opening the camera.
  if (source === 'camera' && Platform.OS !== 'web') {
    const permission = await ImagePicker.requestCameraPermissionsAsync();
    if (!permission.granted) throw new Error('Sin permiso para usar la cámara.');
  }
  const pick = source === 'camera' ? ImagePicker.launchCameraAsync : ImagePicker.launchImageLibraryAsync;
  const result = await pick({ mediaTypes: ['images'], quality: 1 });
  if (result.canceled) return null;

  const asset = result.assets[0];
  const context = ImageManipulator.manipulate(asset.uri);
  if (asset.width > 1200) context.resize({ width: 1200 });
  const image = await context.renderAsync();
  const saved = await image.saveAsync({ compress: 0.7, format: SaveFormat.JPEG, base64: true });

  const path = `${groupId}/${Crypto.randomUUID()}.jpg`;
  const { error } = await supabase.storage
    .from('photos')
    .upload(path, decode(saved.base64!), { contentType: 'image/jpeg' });
  if (error) throw error;
  return path;
}

export function usePhoto(path: string | null) {
  const [photo, setPhoto] = useState<{ path: string; uri: string | null } | null>(null);
  useEffect(() => {
    if (path) void localPhoto(path).then((uri) => setPhoto({ path, uri }));
  }, [path]);
  return photo && photo.path === path ? photo.uri : null;
}
