// The game has moved. This file replaces the service worker of the old game, which kept showing the stored game.
// It touches only what belongs to Rust & Rivets: other pages share this address.
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => {
  e.waitUntil((async () => {
    for (const k of await caches.keys()) if (k.startsWith('rust-and-rivets')) await caches.delete(k);
    const mine = await self.clients.matchAll({ type: 'window' });
    await self.registration.unregister();
    for (const c of mine) if (c.url.startsWith(self.registration.scope)) await c.navigate(c.url).catch(() => {});
  })());
});
