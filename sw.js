/* global self, caches, fetch */
'use strict';

const CACHE_NAME = 'lernabenteuer-v4';
const ASSETS = [
  './',
  './index.html',
  './styles.css',
  './manifest.json',
  './js/data.js?v=4',
  './js/audio.js?v=4',
  './js/generators.js?v=4',
  './js/race.js?v=4',
  './js/app.js?v=4',
  './icons/icon-180.png',
  './icons/icon-192.png',
  './icons/icon-512.png'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(ASSETS)).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

// Network-first mit Offline-Fallback aus dem Cache, damit Updates sofort ankommen
// und das Spiel ohne Internet trotzdem komplett funktioniert.
self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;

  event.respondWith(
    fetch(event.request)
      .then((response) => {
        if (response && response.status === 200 && response.type === 'basic') {
          const copy = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(event.request, copy));
        }
        return response;
      })
      .catch(() => caches.match(event.request).then((cached) => cached || caches.match('./index.html')))
  );
});
