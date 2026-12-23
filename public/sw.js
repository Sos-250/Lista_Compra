// Lets the web app open without signal. Data and photos are cached by the app itself.
const CACHE = 'lista-compra';
// Filled in by scripts/build-web.mjs with every script and font.
const FILES = [];
const HOME = new URL('./', self.location).pathname;

self.addEventListener('install', (event) => {
  self.skipWaiting();
  // Cache everything now, including screens that have not been opened yet.
  event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll([HOME, ...FILES.map((f) => HOME + f)])));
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

  if (url.pathname.endsWith('.html')) return; // privacy page

  if (request.mode === 'navigate') {
    // Newest version when online, saved copy otherwise.
    event.respondWith(
      fetch(request)
        .then((r) => save(HOME, r))
        .catch(() => caches.match(HOME)),
    );
  } else if (/\/(_expo|assets)\//.test(url.pathname)) {
    // These file names change with their content.
    event.respondWith(caches.match(request).then((hit) => hit ?? fetch(request).then((r) => save(request, r))));
  }
});
