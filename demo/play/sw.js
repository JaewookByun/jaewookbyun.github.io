/* MathCoco Play — Service Worker for persistent WASM / Skiko / CNN / Font caching */
const CACHE_NAME = 'mathcoco-play-wasm-v1';

self.addEventListener('install', (event) => {
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys
          .filter((k) => k.startsWith('mathcoco-play-wasm-') && k !== CACHE_NAME)
          .map((k) => caches.delete(k))
      )
    ).then(() => self.clients.claim())
  );
});

function isImmutableAsset(url) {
  const p = url.pathname;
  if (p.endsWith('.wasm')) return true;
  if (p.endsWith('mathcoco_digit_cnn.fp16.bin')) return true;
  if (p.includes('/composeResources/')) return true;
  if (p.includes('/modules/') && p.endsWith('.js')) return true;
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

  // Never cache live leaderboard API calls or analytics
  if (url.hostname.includes('workers.dev') || url.hostname.includes('googletagmanager.com') || url.hostname.includes('google-analytics.com')) {
    return;
  }

  if (isImmutableAsset(url)) {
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
