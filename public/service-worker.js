const CACHE = 'vvr-shell-v4';
const SHELL = ['/', '/index.html', '/manifest.webmanifest', '/wardrobe-mark.svg', '/icon-192.png', '/icon-512.png'];
self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    await cache.addAll(SHELL);
    const response = await cache.match('/index.html');
    if (response) {
      const html = await response.text();
      const resources = [...html.matchAll(/(?:src|href)="([^"]+)"/g)].map(match => match[1]).filter(url => url.startsWith('/') && !url.endsWith('.webmanifest'));
      await Promise.all(resources.map(url => cache.add(url)));
    }
    await self.skipWaiting();
  })());
});
self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    for (const key of await caches.keys()) if (key.startsWith('vvr-shell-') && key !== CACHE) await caches.delete(key);
    await self.clients.claim();
  })());
});
self.addEventListener('fetch', event => {
  const request = event.request;
  const url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== self.location.origin || url.pathname.startsWith('/api/')) return;
  // Dev registration is disabled in index.html. This guard also protects a dev
  // server that is reached by an already-installed production worker: forward
  // Vite modules/HMR directly and never cache them as production assets.
  if (url.pathname.startsWith('/@') || url.pathname.includes('/node_modules/.vite/')) return;
  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    // Fetch fresh HTML on launch so installed apps can receive new releases.
    // Hashed script/style files remain cached for offline use.
    if (request.mode === 'navigate') {
      try {
        const response = await fetch(request);
        if (response.ok) await cache.put('/index.html', response.clone());
        return response;
      } catch {
        return (await cache.match('/index.html')) || Response.error();
      }
    }
    // Always check the network first for application assets. This makes an
    // available release take effect on refresh while retaining cached fallback
    // for offline use.
    const isAppAsset = url.pathname.startsWith('/assets/');
    if (isAppAsset) {
      try {
        const response = await fetch(request);
        if (response.ok) { await cache.put(request, response.clone()); return response; }
      } catch {}
    }
    const cached = await cache.match(request, { ignoreSearch: true, ignoreVary: isAppAsset });
    if (cached) return cached;
    try {
      const response = await fetch(request);
      if (response.ok) cache.put(request, response.clone());
      return response;
    } catch {
      if (request.mode === 'navigate') return (await cache.match('/index.html')) || Response.error();
      return Response.error();
    }
  })());
});
