const CACHE_NAME = "palmares-pwa-v2";

const APP_SHELL = [
  "./",
  "./index.html",
  "./profil.html",
  "./tp.js",
  "./manifest.webmanifest",
  "./icons/icon-192.png",
  "./icons/icon-512.png"
];

// Fichiers ajoutés un par un : si l'un manque dans le dépôt, l’installation de la PWA n’échoue pas.
const EXTRA_FILES = [
  "./icons/icon-maskable-512.png",
  "./icons/apple-touch-icon.png",
  "./icons/logo.svg",
  "./vendor/supabase.js",
  "./vendor/jszip.min.js",
  "./fonts/bricolage-grotesque-latin-wght-normal.woff2"
];

self.addEventListener("install", event => {
  event.waitUntil(
    caches.open(CACHE_NAME).then(cache =>
      cache.addAll(APP_SHELL).then(() =>
        Promise.all(EXTRA_FILES.map(url => cache.add(url).catch(() => {})))
      )
    )
  );
  self.skipWaiting();
});

self.addEventListener("activate", event => {
  event.waitUntil(
    caches.keys().then(keys => Promise.all(keys.filter(k => k.startsWith("palmares-pwa-") && k !== CACHE_NAME).map(k => caches.delete(k))))
  );
  self.clients.claim();
});

// Réseau d'abord (toujours la dernière version), cache en secours hors ligne.
// Les appels à Supabase (autre domaine) ne sont jamais interceptés ni mis en cache.
self.addEventListener("fetch", event => {
  const request = event.request;
  if (request.method !== "GET" || new URL(request.url).origin !== self.location.origin) return;

  event.respondWith(
    fetch(request)
      .then(response => {
        if (response && response.ok) {
          const copy = response.clone();
          caches.open(CACHE_NAME).then(cache => cache.put(request, copy));
        }
        return response;
      })
      .catch(() => caches.match(request).then(hit => hit || caches.match("./index.html")))
  );
});
