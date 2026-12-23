// Lets the web app open without signal. Data and photos are cached by the app itself.
const CACHE = 'app';

self.addEventListener('install', (event) => {
  self.skipWaiting();
  // Cache the page and its scripts now: they loaded before this worker existed.
  event.waitUntil(
    (async () => {
      const cache = await caches.open(CACHE);
      const page = await fetch('/', { cache: 'no-cache' });
      const html = await page.clone().text();
      await cache.put('/', page);
      await cache.addAll([...html.matchAll(/src="(\/_expo\/[^"]+)"/g)].map((m) => m[1]));
    })(),
  );
});

self.addEventListener('activate', (event) => event.waitUntil(self.clients.claim()));

self.addEventListener('fetch', (event) => {
  const { request } = event;
  const url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== location.origin) return;

  const save = async (key, response) => {
    if (response.ok) await (await caches.open(CACHE)).put(key, response.clone());
    return response;
  };

  if (request.mode === 'navigate') {
    // Newest version when online, saved copy otherwise.
    event.respondWith(
      fetch(request)
        .then((r) => save('/', r))
        .catch(() => caches.match('/')),
    );
  } else if (url.pathname.startsWith('/_expo/') || url.pathname.startsWith('/assets/')) {
    // These file names change with their content.
    event.respondWith(caches.match(request).then((hit) => hit ?? fetch(request).then((r) => save(request, r))));
  }
});
