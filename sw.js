'use strict'

const scope = new URL(self.registration.scope)
const appScope = new URL('./', self.location.href)

if (scope.href === appScope.href) {
  const indexPage = new URL('./index.html', scope)
  const cacheName = 'say-a-word-shell-v1'

  self.addEventListener('install', (event) => {
    event.waitUntil(caches.open(cacheName)
      .then((cache) => cache.addAll([new Request(indexPage.href, { cache: 'reload' })]))
      .then(() => self.skipWaiting()))
  })

  self.addEventListener('activate', (event) => {
    event.waitUntil(self.clients.claim())
  })

  self.addEventListener('fetch', (event) => {
    if (event.request.mode !== 'navigate') return
    const url = new URL(event.request.url)
    if (url.origin !== scope.origin || ![scope.pathname, indexPage.pathname].includes(url.pathname)) return
    event.respondWith(fetch(event.request).catch(async () => {
      const cache = await caches.open(cacheName)
      return (await cache.match(indexPage.href)) || Response.error()
    }))
  })
} else {
  // Retire the separate offline edition when its installed worker updates.
  self.addEventListener('install', (event) => {
    event.waitUntil(self.skipWaiting())
  })

  self.addEventListener('activate', (event) => {
    event.waitUntil(Promise.all([
      caches.delete('say-a-word-offline-shell-v1'),
      self.registration.unregister(),
    ]))
  })
}
