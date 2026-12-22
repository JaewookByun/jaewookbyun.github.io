/* MathCoco 3D Mini Observatory (v2.3) — Service Worker for persistent WASM / Texture / Audio / Font caching */
const CACHE_NAME = 'mathcoco-obs-wasm-v23-lite2k-v1';

self.addEventListener('install', () => {
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys
          .filter((k) => k.startsWith('mathcoco-obs-wasm-') && k !== CACHE_NAME)
          .map((k) => caches.delete(k))
      )
    ).then(() => self.clients.claim())
  );
});

function isCacheableAsset(url) {
  const p = url.pathname;
  if (p.endsWith('.wasm')) return true;
  if (p.includes('/celestial/') && (p.endsWith('.webp') || p.endsWith('.png'))) return true;
  if (p.includes('/cosmic_audio/') && (p.endsWith('.m4a') || p.endsWith('.wav'))) return true;
  if (p.includes('/composeResources/')) return true;
  if (p.endsWith('/mc_observatory.js')) return true;
  if (url.hostname === 'cdn.jsdelivr.net' && (p.endsWith('.otf') || p.endsWith('.ttf') || p.endsWith('.woff2'))) {
    return true;
  }
  return false;
}

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;

  let url;
  try {
    url = new URL(req.url);
  } catch (_) {
    return;
  }

  if (
    url.hostname.includes('googletagmanager.com') ||
    url.hostname.includes('google-analytics.com') ||
    url.hostname.includes('workers.dev')
  ) {
    return;
  }

  if (isCacheableAsset(url)) {
    event.respondWith(
      caches.open(CACHE_NAME).then((cache) =>
        cache.match(req).then((hit) => {
          if (hit) return hit;
          return fetch(req).then((resp) => {
            if (resp && (resp.ok || resp.type === 'opaque')) {
              cache.put(req, resp.clone()).catch(() => {});
            }
            return resp;
          });
        })
      )
    );
  }
});
