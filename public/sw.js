const CACHE_NAME = 'anglais-pwa-v1'
const APP_SHELL = new URL('./', self.registration.scope).href
const SHELL_FILES = [
  APP_SHELL,
  new URL('manifest.webmanifest', self.registration.scope).href,
  new URL('icons/icon.svg', self.registration.scope).href,
]

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then((cache) => cache.addAll(SHELL_FILES))
      .then(() => self.skipWaiting()),
  )
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter(
              (key) => key.startsWith('anglais-pwa-') && key !== CACHE_NAME,
            )
            .map((key) => caches.delete(key)),
        ),
      )
      .then(() => self.clients.claim()),
  )
})

self.addEventListener('fetch', (event) => {
  const { request } = event
  if (
    request.method !== 'GET' ||
    new URL(request.url).origin !== self.location.origin
  )
    return

  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request)
        .then(async (response) => {
          if (response.ok) {
            const cache = await caches.open(CACHE_NAME)
            await cache.put(APP_SHELL, response.clone())
          }
          return response
        })
        .catch(async () => {
          const cached = await caches.match(APP_SHELL)
          return cached ?? Response.error()
        }),
    )
    return
  }

  event.respondWith(
    caches.match(request).then((cached) => cached ?? fetch(request)),
  )
})
