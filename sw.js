const CACHE_NAME = "compositor-studio-v30";
const SAMPLE_CACHE = "compositor-samples-v1";
const ASSETS = [
  "./",
  "./index.html",
  "./studio.css?v=12",
  "./liquid-glass.css?v=30",
  "./studio-theory.js?v=12",
  "./studio-audio.js?v=12",
  "./studio-ui.js?v=12",
  "./studio-compose.js?v=12",
  "./studio-pro.js?v=12",
  "./studio-lab.js?v=12",
  "./studio-daw-bridge.js?v=12",
  "./studio-ai.js?v=12",
  "./studio-poly3d.js?v=26",
  "./studio-i18n.js?v=12",
  "./manifest.webmanifest",
  "./icon.svg"
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(ASSETS)).then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME && k !== SAMPLE_CACHE).map((k) => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  if (event.request.method !== "GET") return;
  const url = new URL(event.request.url);

  // Cache-First para samples de audio HD (Tone.js Salamander / Drum Kit / FluidR3 SoundFonts)
  const isSampleHost = (url.hostname === "tonejs.github.io" || url.hostname === "cdn.jsdelivr.net") && url.pathname.endsWith(".mp3");
  if (isSampleHost) {
    event.respondWith(
      caches.open(SAMPLE_CACHE).then((cache) =>
        cache.match(event.request).then((cached) => {
          if (cached) return cached;
          return fetch(event.request).then((res) => {
            if (res && res.ok) cache.put(event.request, res.clone());
            return res;
          });
        })
      )
    );
    return;
  }

  if (url.origin !== location.origin) return;
  // Network-First para HTML/CSS/JS locales (siempre carga la versión nueva al recargar; usa caché offline)
  event.respondWith(
    fetch(event.request).then((res) => {
      if (res && res.ok) {
        const clone = res.clone();
        caches.open(CACHE_NAME).then((c) => c.put(event.request, clone));
      }
      return res;
    }).catch(() => caches.match(event.request))
  );
});
