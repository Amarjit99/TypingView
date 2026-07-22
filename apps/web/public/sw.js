const CACHE_VERSION = 'typingmaster-v2';
const STATIC_CACHE = `${CACHE_VERSION}-static`;
const DYNAMIC_CACHE = `${CACHE_VERSION}-dynamic`;
const ASSET_CACHE = `${CACHE_VERSION}-assets`;
const API_CACHE = `${CACHE_VERSION}-api`;
const MAX_ENTRIES = 50;

const PRECACHE_URLS = [
  '/',
  '/offline',
  '/mini-games',
  '/manifest.json',
];

const CRITICAL_ASSETS = [
  '/_next/static/chunks/main.js',
  '/_next/static/chunks/framework.js',
  '/_next/static/chunks/webpack.js',
  '/_next/static/css/app.css',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    Promise.all([
      caches.open(STATIC_CACHE).then((cache) => cache.addAll(PRECACHE_URLS)),
      caches.open(ASSET_CACHE).then((cache) => cache.addAll(CRITICAL_ASSETS)),
    ]).then(() => self.skipWaiting()),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    Promise.all([
      caches.keys().then((cacheNames) =>
        Promise.all(
          cacheNames
            .filter((name) => name !== STATIC_CACHE && name !== DYNAMIC_CACHE && name !== ASSET_CACHE && name !== API_CACHE)
            .map((name) => caches.delete(name)),
        ),
      ),
      self.clients.claim(),
    ]),
  );
});

async function limitCacheSize(cacheName, max) {
  const cache = await caches.open(cacheName);
  const keys = await cache.keys();
  if (keys.length > max) {
    const toDelete = keys.slice(0, keys.length - max);
    await Promise.all(toDelete.map((key) => cache.delete(key)));
  }
}

self.addEventListener('fetch', (event) => {
  const { request } = event;
  const url = new URL(request.url);

  if (request.method !== 'GET') return;

  if (url.pathname.startsWith('/api/')) {
    event.respondWith(networkFirstWithFallback(request));
    return;
  }

  if (
    request.destination === 'font' ||
    request.destination === 'style' ||
    request.destination === 'script' ||
    url.pathname.match(/\.(woff2?|css|js|mjs)$/)
  ) {
    event.respondWith(cacheFirstBackgroundUpdate(request));
    return;
  }

  if (request.destination === 'image') {
    event.respondWith(staleWhileRevalidate(request, ASSET_CACHE));
    return;
  }

  if (url.pathname === '/' || url.pathname.startsWith('/mini-games') || url.pathname.startsWith('/practice')) {
    event.respondWith(networkFirstWithOfflinePage(request));
    return;
  }

  event.respondWith(networkFirstWithFallback(request));
});

async function cacheFirstBackgroundUpdate(request) {
  const cache = await caches.open(STATIC_CACHE);
  const cached = await cache.match(request);
  if (cached) {
    fetch(request)
      .then((response) => {
        if (response.ok) {
          cache.put(request, response.clone());
          limitCacheSize(STATIC_CACHE, MAX_ENTRIES);
        }
      })
      .catch(() => {});
    return cached;
  }
  try {
    const response = await fetch(request);
    if (response.ok) {
      cache.put(request, response.clone());
      limitCacheSize(STATIC_CACHE, MAX_ENTRIES);
    }
    return response;
  } catch {
    return new Response(null, { status: 503, statusText: 'Offline' });
  }
}

async function networkFirstWithFallback(request) {
  const cache = await caches.open(API_CACHE);
  try {
    const response = await fetch(request);
    if (response.ok) {
      cache.put(request, response.clone());
      limitCacheSize(API_CACHE, MAX_ENTRIES);
    }
    return response;
  } catch {
    const cached = await cache.match(request);
    if (cached) return cached;
    return new Response(JSON.stringify({ error: 'You are offline', offline: true }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });
  }
}

async function staleWhileRevalidate(request, cacheName = DYNAMIC_CACHE) {
  const cache = await caches.open(cacheName);
  const cached = await cache.match(request);
  const fetchPromise = fetch(request)
    .then((response) => {
      if (response.ok) {
        cache.put(request, response.clone());
        limitCacheSize(cacheName, MAX_ENTRIES);
      }
      return response;
    })
    .catch(() => cached);
  return cached || fetchPromise;
}

async function networkFirstWithOfflinePage(request) {
  try {
    const response = await fetch(request);
    const cache = await caches.open(DYNAMIC_CACHE);
    cache.put(request, response.clone());
    return response;
  } catch {
    const cached = await caches.match(request);
    if (cached) return cached;
    const offlinePage = await caches.match('/offline');
    return offlinePage || new Response(null, { status: 503 });
  }
}

self.addEventListener('sync', (event) => {
  if (event.tag === 'sync-typing-results') {
    event.waitUntil(syncTypingResults());
  }
});

async function syncTypingResults() {
  const cache = await caches.open(API_CACHE);
  const keys = await cache.keys();
  const pendingKeys = keys.filter((key) => key.url.includes('/api/typing/results') || key.url.includes('/api/game/mini-games'));

  for (const key of pendingKeys) {
    try {
      const cached = await cache.match(key);
      if (cached) {
        const data = await cached.json();
        await fetch(key, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(data),
        });
        await cache.delete(key);
      }
    } catch (e) {
      console.error('Sync failed for', key.url, e);
    }
  }
}

self.addEventListener('message', (event) => {
  if (event.data === 'skipWaiting') {
    self.skipWaiting();
  }
});
