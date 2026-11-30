'use strict'

const scope = new URL(self.registration.scope)
const offlinePage = new URL('./index_1.html', scope).href
const isOfflineEdition = scope.href === offlinePage
const indexPage = isOfflineEdition ? offlinePage : new URL('./index.html', scope).href
const cacheName = isOfflineEdition ? 'say-a-word-offline-shell-v1' : 'say-a-word-shell-v1'
const offlineAssets = new Set(
  ['./manifest.json', './icon-192.png', './icon-512.png']
    .map((path) => new URL(path, scope).href)
)

self.addEventListener('install', (event) => {
  const files = isOfflineEdition ? [indexPage, ...offlineAssets] : [indexPage]
  event.waitUntil(caches.open(cacheName).then((cache) =>
    cache.addAll(files.map((file) => new Request(file, { cache: 'reload' })))
  ))
})

self.addEventListener('activate', (event) => {
  if (isOfflineEdition) event.waitUntil(self.clients.claim())
})

self.addEventListener('fetch', (event) => {
  if (isOfflineEdition && offlineAssets.has(event.request.url)) {
    event.respondWith(caches.open(cacheName).then(async (cache) =>
      (await cache.match(event.request)) || fetch(event.request)
    ))
    return
  }
  if (event.request.mode !== 'navigate') return
  const url = new URL(event.request.url)
  if (url.origin !== scope.origin || ![scope.pathname, new URL(indexPage).pathname].includes(url.pathname)) return
  if (isOfflineEdition) {
    event.respondWith((async () => {
      const cache = await caches.open(cacheName)
      try {
        const response = await fetch(event.request)
        if (response.ok) await cache.put(indexPage, response.clone())
        return response
      } catch {
        return (await cache.match(indexPage)) || Response.error()
      }
    })())
    return
  }
  event.respondWith(fetch(event.request).catch(async () => {
    const cache = await caches.open(cacheName)
    return (await cache.match(indexPage)) || Response.error()
  }))
})
