/* ==========================================================
   SERVICE WORKER PWA — COMPLEXE SCOLAIRE RIVIERA II
   Mode Hors-Ligne Complet & Rapide
   ========================================================== */

const CACHE_NAME = "riviera-scolaire-v12";

const LOCAL_ASSETS = [
  "./",
  "./index.html",
  "./css/style.css",
  "./js/app.js",
  "./assets/logo.jpeg",
  "./assets/icon-192.png",
  "./assets/icon-512.png",
  "./manifest.json"
];

const EXTERNAL_ASSETS = [
  "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2",
  "https://cdn.jsdelivr.net/npm/xlsx@0.18.5/dist/xlsx.full.min.js"
];

// 1. Installation : mise en cache garantie de l'application + librairies
self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then(async (cache) => {
      await Promise.all(
        LOCAL_ASSETS.map(async (asset) => {
          try {
            await cache.add(new Request(asset, { cache: "reload" }));
          } catch (err) {
            console.warn("[PWA Riviera II] Ressource locale non mise en cache :", asset);
          }
        })
      );
      await Promise.all(
        EXTERNAL_ASSETS.map(async (url) => {
          try {
            const response = await fetch(url);
            if (response && (response.ok || response.type === "opaque")) {
              await cache.put(url, response);
            }
          } catch (err) {
            console.warn("[PWA Riviera II] Librairie externe ignorée :", url);
          }
        })
      );
    }).then(() => self.skipWaiting())
  );
});

// 2. Activation et suppression des anciens caches
self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) => {
      return Promise.all(
        keys.map((key) => {
          if (key !== CACHE_NAME) {
            return caches.delete(key);
          }
        })
      );
    }).then(() => self.clients.claim())
  );
});

// 3. Secours intelligent depuis le cache (marche même avec une URL différente)
async function resolveFromCache(request) {
  const exact = await caches.match(request, { ignoreSearch: true });
  if (exact) return exact;

  if (request.mode === "navigate") {
    const indexUrl = new URL("./index.html", self.location.href).href;
    const rootUrl = new URL("./", self.location.href).href;
    return (
      (await caches.match(indexUrl, { ignoreSearch: true })) ||
      (await caches.match("./index.html", { ignoreSearch: true })) ||
      (await caches.match(rootUrl, { ignoreSearch: true })) ||
      (await caches.match("./", { ignoreSearch: true }))
    );
  }
  return null;
}

// 4. Distribution réseau : rapide hors-ligne et fiable sur mobile
self.addEventListener("fetch", (event) => {
  if (event.request.url.includes("supabase.co") || event.request.method !== "GET") {
    return;
  }

  // Librairies externes (Supabase & Excel) : Cache d'abord
  if (event.request.url.includes("cdn.jsdelivr.net")) {
    event.respondWith(
      caches.match(event.request, { ignoreSearch: true }).then((cached) => {
        if (cached) return cached;
        return fetch(event.request)
          .then((res) => {
            if (res && (res.ok || res.type === "opaque")) {
              const clone = res.clone();
              caches.open(CACHE_NAME).then((cache) => cache.put(event.request, clone));
            }
            return res;
          })
          .catch(() => new Response("", { status: 503, statusText: "Offline" }));
      })
    );
    return;
  }

  // Fichiers de l'application : Réseau (max 2s) puis secours immédiat sur Cache
  event.respondWith(
    new Promise((resolve) => {
      let settled = false;

      const timer = setTimeout(async () => {
        if (settled) return;
        const cached = await resolveFromCache(event.request);
        if (cached) {
          settled = true;
          resolve(cached);
        }
      }, 2000);

      fetch(event.request)
        .then((networkResponse) => {
          clearTimeout(timer);
          if (networkResponse && networkResponse.status === 200) {
            const responseClone = networkResponse.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(event.request, responseClone));
          }
          if (!settled) {
            settled = true;
            resolve(networkResponse);
          }
        })
        .catch(async () => {
          clearTimeout(timer);
          if (settled) return;
          settled = true;
          const cachedResponse = await resolveFromCache(event.request);
          if (cachedResponse) return resolve(cachedResponse);
          resolve(new Response("Hors ligne", { status: 503, statusText: "Offline" }));
        });
    })
  );
});