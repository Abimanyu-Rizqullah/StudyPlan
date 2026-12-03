// Service Worker for StudyPlan PWA
// Naikkan versi cache setiap rilis agar perangkat mengunduh SW & aset baru.
const CACHE_NAME = 'studyplan-v7'

// Path ditulis relatif terhadap scope service worker (mis. /StudyPlan/ saat
// di-host di GitHub Pages) agar aset tetap ketemu walau dilayani dari sub-path.
const assetUrl = (path) => new URL(path, self.registration.scope).href

const STATIC_ASSETS = [
  './',
  'index.html',
  'manifest.webmanifest',
  'icons/icon-192.png',
  'icons/icon-512.png',
  'icons/maskable-192.png',
  'icons/maskable-512.png',
]

// Install event - cache static assets
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      return cache.addAll(STATIC_ASSETS)
    })
  )
  self.skipWaiting()
})

// Activate event - clean old caches
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((cacheNames) => {
      return Promise.all(
        cacheNames
          .filter((name) => name !== CACHE_NAME)
          .map((name) => caches.delete(name))
      )
    })
  )
  self.clients.claim()
})

// Fetch event - serve from cache, fallback to network
self.addEventListener('fetch', (event) => {
  // Skip non-GET requests
  if (event.request.method !== 'GET') return

  // Skip external requests
  const url = new URL(event.request.url)
  if (url.origin !== location.origin) return

  // Navigasi: network-first agar update aplikasi cepat sampai, dengan fallback offline.
  if (event.request.mode === 'navigate') {
    event.respondWith(
      fetch(event.request)
        .then((networkResponse) => {
          const responseToCache = networkResponse.clone()
          caches.open(CACHE_NAME).then((cache) => cache.put('index.html', responseToCache))
          return networkResponse
        })
        .catch(() => caches.match(event.request).then((cached) => cached || caches.match('index.html')))
    )
    return
  }

  // Aset statis ber-hash: cache-first, lalu simpan untuk offline.
  event.respondWith(
    caches.match(event.request).then((cachedResponse) => {
      if (cachedResponse) return cachedResponse

      return fetch(event.request).then((networkResponse) => {
        if (!networkResponse || networkResponse.status !== 200 || networkResponse.type !== 'basic') {
          return networkResponse
        }

        const responseToCache = networkResponse.clone()
        caches.open(CACHE_NAME).then((cache) => {
          cache.put(event.request, responseToCache)
        })

        return networkResponse
      })
    })
  )
})

// Pesan dari klien: tampilkan notifikasi alarm akademik (Fase 5)
self.addEventListener('message', (event) => {
  const data = event.data || {}

  if (data.type === 'SHOW_ALARM_NOTIFICATION') {
    event.waitUntil(
      self.registration.showNotification(data.title || 'Waktunya mulai', {
        body: data.body || 'Waktunya memulai sesi belajar',
        icon: 'icons/icon-192.png',
        badge: 'icons/icon-72.png',
        tag: 'studyplan-alarm',
        requireInteraction: true,
        vibrate: [400, 200, 400],
        data: { url: data.url || assetUrl('alarm') },
      })
    )
    return
  }

  // Pesan dari klien: pengingat tenggat bertingkat H-3/H-1/H-0 (Fase 9/F-12).
  // `tag` memakai taskId + level agar notifikasi lama diganti, bukan ditumpuk.
  if (data.type === 'SHOW_REMINDER_NOTIFICATION') {
    const tag = data.tag || `studyplan-reminder-${Date.now()}`
    event.waitUntil(
      self.registration.showNotification(data.title || 'Pengingat tenggat', {
        body: data.body || '',
        icon: 'icons/icon-192.png',
        badge: 'icons/icon-72.png',
        tag,
        data: { url: data.url || assetUrl('tasks') },
        actions: [
          { action: 'open', title: 'Lihat' },
          { action: 'dismiss', title: 'Tutup' },
        ],
      })
    )
    return
  }

  // Badge ikon aplikasi (F-12): sinkronkan jumlah pengingat belum dibaca.
  if (data.type === 'SET_BADGE_COUNT') {
    const count = Math.max(0, Number(data.count) || 0)
    event.waitUntil(
      (self.registration.setAppBadge ? self.registration.setAppBadge(count) : Promise.resolve())
        .catch(() => {})
    )
  }

  if (data.type === 'CLEAR_BADGE') {
    event.waitUntil(
      (self.registration.clearAppBadge ? self.registration.clearAppBadge() : Promise.resolve())
        .catch(() => {})
    )
  }
})

// Push notification handling (FCM Web — Fase 10 / F-12 penuh)
self.addEventListener('push', (event) => {
  if (!event.data) return

  let data = {}
  try {
    data = event.data.json()
  } catch {
    data = { title: event.data.text(), body: '' }
  }

  // Badge count dari payload push (F-12): tampilkan jumlah pengingat belum dibaca.
  const badgeCount = Number(data.badge_count || data.badgeCount || 0)

  const options = {
    body: data.body || data.message || 'Notifikasi baru dari StudyPlan',
    icon: 'icons/icon-192.png',
    badge: 'icons/icon-72.png',
    vibrate: data.vibrate || [200, 100, 200],
    data: Object.assign({}, data.data || {}, { url: data.url || data.data?.url || assetUrl('./') }),
    actions: data.actions || [
      { action: 'open', title: 'Buka' },
      { action: 'dismiss', title: 'Tutup' }
    ],
    tag: data.tag || `studyplan-push-${Date.now()}`,
    renotify: Boolean(data.tag),
    requireInteraction: data.requireInteraction !== false,
  }

  event.waitUntil(
    Promise.all([
      self.registration.showNotification(data.title || 'StudyPlan', options),
      badgeCount > 0 && self.registration.setAppBadge
        ? self.registration.setAppBadge(badgeCount)
        : Promise.resolve(),
    ]).catch(() => {})
  )
})

// Notification click handling
self.addEventListener('notificationclick', (event) => {
  event.notification.close()

  if (event.action === 'dismiss') {
    // Menutup lewat aksi tetap membersihkan badge agar tidak menggantung.
    event.waitUntil(
      (self.registration.clearAppBadge ? self.registration.clearAppBadge() : Promise.resolve())
        .catch(() => {})
    )
    return
  }

  // Alarm akademik selalu membuka layar alarm; pengingat tenggat membuka
  // detail tugas sesuai url yang dikirim klien. URL relatif di-resolve
  // terhadap scope service worker agar benar pada sub-path deployment.
  const requestedUrl = (event.notification.data && event.notification.data.url) || 'alarm'
  const targetUrl = /^https?:\/\//i.test(requestedUrl)
    ? requestedUrl
    : assetUrl(requestedUrl)

  event.waitUntil(
    Promise.all([
      clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clientList) => {
        // Focus existing window if open
        for (const client of clientList) {
          if ('focus' in client) {
            // Arahkan tab yang sudah terbuka ke layar tujuan.
            if (client.postMessage) {
              client.postMessage({ type: 'NAVIGATE', url: targetUrl })
            }
            return client.focus()
          }
        }
        // Open new window
        return clients.openWindow(targetUrl)
      }),
      self.registration.clearAppBadge ? self.registration.clearAppBadge() : Promise.resolve(),
    ]).catch(() => {})
  )
})

// Background sync for offline actions
self.addEventListener('sync', (event) => {
  if (event.tag === 'sync-tasks') {
    event.waitUntil(syncTasks())
  }
})

async function syncTasks() {
  // Implementation for background sync when online
  console.log('Background sync triggered')
}