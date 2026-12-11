const CACHE_SCOPE_KEY = self.registration.scope.replace(/[^a-z0-9]/gi, '-');
const CACHE_PREFIX = 'sat-excellence-shell-' + CACHE_SCOPE_KEY + '-';
const CACHE_NAME = CACHE_PREFIX + 'v243';
const APP_SHELL = [
  './',
  './index.html',
  './collections.js',
  './shared-data.js',
  './manifest.webmanifest',
  './icon-192.png',
  './icon-512.png',
  './icon-512-maskable.png'
];
const CDN_ASSETS = [
  'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2'
];

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE_NAME);
    await cache.addAll(APP_SHELL);
    // Use a CORS request so the response is cacheable and readable; no-cors
    // produces an opaque response that Cache.add() rejects.
    await Promise.all(CDN_ASSETS.map(async url => {
      try {
        const request = new Request(url, {mode: 'cors', credentials: 'omit'});
        const response = await fetch(request);
        if (!response.ok) throw new Error('CDN request returned HTTP ' + response.status);
        await cache.put(request, response.clone());
      } catch (error) { console.warn('Optional offline library cache failed:', error); }
    }));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(key => key.startsWith(CACHE_PREFIX) && key !== CACHE_NAME).map(key => caches.delete(key)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);

  // The Supabase JavaScript client is a required app dependency; serve its cached copy offline.
  if (CDN_ASSETS.some(asset => url.href === asset)) {
    event.respondWith((async () => {
      const cache = await caches.open(CACHE_NAME);
      const cached = await cache.match(request);
      if (cached) return cached;
      try {
        const fresh = await fetch(request);
        if (fresh && fresh.ok && fresh.type !== 'opaque') await cache.put(request, fresh.clone());
        return fresh;
      } catch (_) {
        return new Response('Supabase client is not cached. Connect to the internet and reload once.', {status: 503, headers: {'Content-Type':'text/plain'}});
      }
    })());
    return;
  }

  if (url.origin !== self.location.origin) return;

  if (request.mode === 'navigate') {
    const refresh = fetch(request).then(async fresh => {
      if (fresh && fresh.ok) {
        const cache = await caches.open(CACHE_NAME);
        await cache.put('./index.html', fresh.clone());
      }
      return fresh;
    }).catch(() => null);
    event.waitUntil(refresh.then(() => undefined));
    event.respondWith((async () => {
      const cache = await caches.open(CACHE_NAME);
      const cached = (await cache.match('./index.html')) || (await cache.match(request));
      if (cached) return cached;
      const fresh = await refresh;
      if (fresh) return fresh;
      return new Response('The app has not been cached on this device yet. Connect to the internet and reload once.', {
        status: 503, headers: {'Content-Type':'text/plain'}
      });
    })());
    return;
  }

  event.respondWith((async () => {
    const cached = await caches.match(request);
    if (cached) return cached;
    try {
      const fresh = await fetch(request);
      if (fresh && fresh.ok) {
        const cache = await caches.open(CACHE_NAME);
        await cache.put(request, fresh.clone());
      }
      return fresh;
    } catch (_) {
      return new Response('Offline and this resource is not cached.', {status: 503, headers: {'Content-Type':'text/plain'}});
    }
  })());
});
