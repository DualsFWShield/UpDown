/**
 * UpDown (Escalier) - Service Worker PWA
 * Gestion du cache hors-ligne et mise à jour forcée instantanée
 */

const SW_VERSION = '2.3.0';
const CACHE_NAME = `updown-cache-v${SW_VERSION}`;

const ASSETS_TO_CACHE = [
  './',
  './index.html',
  './rules.html',
  './style.css',
  './dfws-adapter.css',
  './dfws-bridge.js',
  './script.js',
  './manifest.json',
  './icon.svg'
];

// Installation : mise en cache des ressources essentielles
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      return cache.addAll(ASSETS_TO_CACHE);
    }).then(() => {
      // Ne force pas l'activation immédiate sans consentement pour éviter de couper une partie
      // sauf si déclenché par SKIP_WAITING
    })
  );
});

// Activation : suppression automatique des anciens caches
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((cacheNames) => {
      return Promise.all(
        cacheNames.map((name) => {
          if (name !== CACHE_NAME) {
            return caches.delete(name);
          }
        })
      );
    }).then(() => self.clients.claim())
  );
});

// Interception des requêtes : Stratégie Réseau en priorité pour HTML, Cache avec mise à jour pour le reste
self.addEventListener('fetch', (event) => {
  const request = event.request;

  // Ignorer les requêtes non GET ou externes de type CDN non critiques
  if (request.method !== 'GET') return;

  // Requêtes HTML de navigation : Réseau en premier avec repli sur le cache
  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request)
        .then((response) => {
          if (response && response.status === 200) {
            const clone = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(request, clone));
          }
          return response;
        })
        .catch(() => caches.match(request) || caches.match('./index.html'))
    );
    return;
  }

  // Autres ressources locales : Cache en premier avec rafraîchissement réseau en arrière-plan (Stale-While-Revalidate)
  event.respondWith(
    caches.match(request).then((cachedResponse) => {
      const fetchPromise = fetch(request)
        .then((networkResponse) => {
          if (networkResponse && networkResponse.status === 200) {
            const clone = networkResponse.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(request, clone));
          }
          return networkResponse;
        })
        .catch(() => cachedResponse);

      return cachedResponse || fetchPromise;
    })
  );
});

// Messages de contrôle : Forcer la mise à jour (skipWaiting / purge)
self.addEventListener('message', (event) => {
  if (!event.data) return;

  if (event.data.action === 'skipWaiting') {
    self.skipWaiting();
  }

  if (event.data.action === 'cleanCache') {
    caches.keys().then((keys) => {
      return Promise.all(keys.map((key) => caches.delete(key)));
    }).then(() => {
      self.skipWaiting();
    });
  }
});
