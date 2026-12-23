// Lets the web app open without signal. Data and photos are cached by the app itself.
const CACHE = 'lista-compra';
// Filled in by scripts/build-web.mjs with every script and font.
const FILES = ["_expo/static/js/web/[code]-b15fa3189928e7ec5545e0c09e44930b.js","_expo/static/js/web/[id]-bd7ac31cb89542ef7b96de3ebb7c913b.js","_expo/static/js/web/[id]-d3390e0a92c5cb471f33b618218b29e8.js","_expo/static/js/web/[id]-e32f5be4fc03f0a58c2dc6a91296f53a.js","_expo/static/js/web/__common-c543ab5d48acf3d249b41371cfa89098.js","_expo/static/js/web/__expo-metro-runtime-6e3724ee93cf01d4fc4eda69f1d718fc.js","_expo/static/js/web/_layout-44e3abdee5b2093bff7ed5fcb81046f7.js","_expo/static/js/web/auth-15c6bdb7791a78e2f2aa1fce0db8b32b.js","_expo/static/js/web/entry-c5a954f003909ca8e3dfc2a0aa422121.js","_expo/static/js/web/index-a12b1a49c00f46c70f6724b1923bfecb.js","assets/node_modules/expo-router/assets/arrow_down.017bc6ba3fc25503e5eb5e53826d48a8.png","assets/node_modules/expo-router/assets/error.d1ea1496f9057eb392d5bbf3732a61b7.png","assets/node_modules/expo-router/assets/file.19eeb73b9593a38f8e9f418337fc7d10.png","assets/node_modules/expo-router/assets/forward.d8b800c443b8972542883e0b9de2bdc6.png","assets/node_modules/expo-router/assets/pkg.ab19f4cbc543357183a20571f68380a3.png","assets/node_modules/expo-router/assets/sitemap.412dd9275b6b48ad28f5e3d81bb1f626.png","assets/node_modules/expo-router/assets/unmatched.20e71bdf79e3a97bf55fd9e164041578.png","assets/node_modules/@expo-google-fonts/bricolage-grotesque/700Bold/BricolageGrotesque_700Bold.2f7de7a336f650f9cee5ed919cc3b003.ttf","assets/node_modules/expo-router/assets/react-navigation/elements/back-icon-mask.0a328cd9c1afd0afe8e3b1ec5165b1b4.png","assets/node_modules/expo-router/assets/react-navigation/elements/back-icon.35ba0eaec5a4f5ed12ca16fabeae451d.png","assets/node_modules/expo-router/assets/react-navigation/elements/clear-icon.c94f6478e7ae0cdd9f15de1fcb9e5e55.png","assets/node_modules/expo-router/assets/react-navigation/elements/clear-icon.c94f6478e7ae0cdd9f15de1fcb9e5e55@2x.png","assets/node_modules/expo-router/assets/react-navigation/elements/clear-icon.c94f6478e7ae0cdd9f15de1fcb9e5e55@3x.png","assets/node_modules/expo-router/assets/react-navigation/elements/clear-icon.c94f6478e7ae0cdd9f15de1fcb9e5e55@4x.png","assets/node_modules/expo-router/assets/react-navigation/elements/close-icon.808e1b1b9b53114ec2838071a7e6daa7.png","assets/node_modules/expo-router/assets/react-navigation/elements/close-icon.808e1b1b9b53114ec2838071a7e6daa7@2x.png","assets/node_modules/expo-router/assets/react-navigation/elements/close-icon.808e1b1b9b53114ec2838071a7e6daa7@3x.png","assets/node_modules/expo-router/assets/react-navigation/elements/close-icon.808e1b1b9b53114ec2838071a7e6daa7@4x.png","assets/node_modules/expo-router/assets/react-navigation/elements/search-icon.286d67d3f74808a60a78d3ebf1a5fb57.png"];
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
