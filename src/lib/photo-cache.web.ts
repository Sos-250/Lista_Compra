import { supabase } from './supabase';

const downloads = new Map<string, Promise<string | null>>();

/** Web version of photo-cache.ts, using the browser's Cache API. */
export function localPhoto(path: string) {
  let job = downloads.get(path);
  if (!job) {
    job = (async () => {
      const cache = await caches.open('photos');
      const key = `/photo-cache/${path}`;
      let response = await cache.match(key);
      if (!response) {
        const { data } = await supabase.storage.from('photos').download(path);
        if (!data) return null;
        response = new Response(data);
        await cache.put(key, response.clone());
      }
      return URL.createObjectURL(await response.blob());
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
