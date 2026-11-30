const CACHE_NAME = "compositor-studio-v6";
const SAMPLE_CACHE = "compositor-samples-v1";
const ASSETS = [
  "./",
  "./index.html",
  "./studio.css",
  "./studio-theory.js",
  "./studio-audio.js",
  "./studio-ui.js",
  "./studio-compose.js",
  "./studio-pro.js",
  "./studio-lab.js",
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
  event.respondWith(
    caches.match(event.request).then((cached) => {
      const networkFetch = fetch(event.request).then((res) => {
        if (res && res.ok) {
          const clone = res.clone();
          caches.open(CACHE_NAME).then((c) => c.put(event.request, clone));
        }
        return res;
      }).catch(() => cached);
      return cached || networkFetch;
    })
  );
});
