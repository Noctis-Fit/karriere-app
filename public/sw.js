// Hält die App ohne Internet lauffähig. Spielstände liegen getrennt davon in der Datenbank des Geräts.
const LAGER = 'karriere-app';
self.addEventListener('install', e => e.waitUntil((async () => {
  const c = await caches.open(LAGER), seite = await fetch('./', { cache: 'no-store' }), html = await seite.clone().text();
  await c.put('./', seite);
  await c.addAll([...new Set([...html.matchAll(/(?:src|href)="([^":]+)"/g)].map(m => m[1]))]);
  self.skipWaiting();
})()));
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || !e.request.url.startsWith(self.registration.scope)) return;
  e.respondWith((async () => {
    const c = await caches.open(LAGER), seite = e.request.mode === 'navigate', key = seite ? './' : e.request, alt = await c.match(key, { ignoreVary: true });
    if (alt && !seite) return alt;
    try { const neu = await fetch(e.request, seite ? { cache: 'no-store', signal: AbortSignal.timeout(4000) } : {}); if (neu.ok) await c.put(key, neu.clone()); return neu; }
    catch (f) { if (alt) return alt; throw f; }
  })());
});
