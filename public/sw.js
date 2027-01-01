// Gym Tracker service worker: push notifications + offline app shell
const VERSION = 'gt-v50'
const SHELL = VERSION + '-shell'
const ASSETS = VERSION + '-assets'
const PAGES = ['/', '/dashboard', '/meals', '/body', '/weight', '/workout', '/exercises', '/templates', '/settings']

self.addEventListener('push', event => {
  const data = event.data?.json() || {}
  event.waitUntil(
    self.registration.showNotification(data.title || 'Gym Tracker', {
      body: data.body || 'Your analysis report is ready.',
      icon: '/icon-192.png', badge: '/icon-192.png',
      tag: data.tag || 'analysis', data: data.url || '/',
    })
  )
})
self.addEventListener('notificationclick', event => {
  event.notification.close()
  event.waitUntil(clients.openWindow(event.notification.data || '/dashboard'))
})

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(SHELL).then(c => Promise.all(PAGES.map(p => c.add(p).catch(() => {})))).then(() => self.skipWaiting())
  )
})
self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k.startsWith('gt-v') && !k.startsWith(VERSION)).map(k => caches.delete(k))))
      .then(() => clients.claim())
  )
})

self.addEventListener('fetch', event => {
  const req = event.request
  if (req.method !== 'GET') return
  const url = new URL(req.url)

  // Never touch API calls (the app handles those) or auth redirects
  if (url.origin === location.origin && (url.pathname.startsWith('/api/') || url.pathname.startsWith('/auth'))) return

  // Page navigations: network first, then cached copy, then the home shell
  if (req.mode === 'navigate') {
    event.respondWith(
      fetch(req).then(res => {
        if (res.ok) { const copy = res.clone(); caches.open(SHELL).then(c => c.put(req, copy)) }
        return res
      }).catch(async () => {
        const c = await caches.open(SHELL)
        return (await c.match(req, { ignoreSearch: true })) || (await c.match('/')) ||
          new Response('<h1 style="font-family:sans-serif;color:#fff;background:#080808;padding:40px">Offline</h1>', { headers: { 'Content-Type': 'text/html' } })
      })
    )
    return
  }

  // Static assets (Next chunks, icons, fonts): cache first, update in background
  const isAsset = (url.origin === location.origin && (url.pathname.startsWith('/_next/static/') || /\.(png|jpg|svg|ico|json|woff2?)$/.test(url.pathname))) ||
    url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com'
  if (isAsset) {
    event.respondWith(
      caches.open(ASSETS).then(async c => {
        const hit = await c.match(req)
        const net = fetch(req).then(res => { if (res.ok || res.type === 'opaque') c.put(req, res.clone()); return res }).catch(() => null)
        return hit || (await net) || new Response('', { status: 504 })
      })
    )
  }
})
