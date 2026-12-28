// Hält die App ohne Internet lauffähig. Spielstände liegen getrennt davon in der Datenbank des Geräts.
const LAGER = 'karriere-app';
/** Legt eine Fassung der Startseite samt allem ab, was dort steht, auch die nachladbare 3D-Ansicht. Danach verschwinden Dateien älterer Fassungen. */
async function lege(c, seite) {
  const html = await seite.clone().text(), teile = [...new Set([...html.matchAll(/(?:src|href)="([^":]+)"/g)].map(m => new URL(m[1], self.registration.scope).href))], fehlt = [];
  for (const t of teile) if (!await c.match(t, { ignoreVary: true })) fehlt.push(t);
  await c.addAll(fehlt); await c.put('./', seite);
  for (const r of await c.keys()) if (r.url.includes('/assets/') && !teile.includes(r.url)) await c.delete(r);
}
self.addEventListener('install', e => e.waitUntil((async () => { await lege(await caches.open(LAGER), await fetch('./', { cache: 'no-store' })); self.skipWaiting(); })()));
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || !e.request.url.startsWith(self.registration.scope)) return;
  const seite = e.request.mode === 'navigate';
  e.respondWith((async () => {
    const c = await caches.open(LAGER), alt = await c.match(seite ? './' : e.request, { ignoreVary: true });
    if (alt && !seite) return alt;
    try { const neu = await fetch(e.request, seite ? { cache: 'no-store', signal: AbortSignal.timeout(4000) } : {}); if (neu.ok) { if (seite) e.waitUntil(lege(c, neu.clone()).catch(() => {})); else await c.put(e.request, neu.clone()); } return neu; }
    catch (f) { if (alt) return alt; throw f; }
  })());
});
