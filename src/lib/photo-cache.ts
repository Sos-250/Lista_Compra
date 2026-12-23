import { Directory, File, Paths } from 'expo-file-system';

import { supabase } from './supabase';

const folder = new Directory(Paths.document, 'photos');
const downloads = new Map<string, Promise<string | null>>();

/** Keeps a local copy, so photos already seen or listed work without signal. */
export function localPhoto(path: string) {
  let job = downloads.get(path);
  if (!job) {
    job = (async () => {
      const file = new File(folder, path.replace('/', '_'));
      if (file.exists) return file.uri;
      const { data } = await supabase.storage.from('photos').createSignedUrl(path, 300);
      if (!data) return null;
      folder.create({ idempotent: true, intermediates: true });
      await File.downloadFileAsync(data.signedUrl, file, { idempotent: true });
      return file.uri;
    })()
      .catch(() => null)
      .then((uri) => {
        if (!uri) downloads.delete(path); // try again next time
        return uri;
      });
    downloads.set(path, job);
  }
  return job;
}
