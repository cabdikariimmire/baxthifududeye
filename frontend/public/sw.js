/**
 * Progressive Web App Service Worker
 * Platform: Academic Research Assistant (مساعد البحث الأكاديمي)
 * Scope: /
 * 
 * Strict Security Guarantee:
 * - NEVER caches authenticated API responses (/api/*)
 * - NEVER caches private research data, admin data, or user credentials
 * - NEVER intercepts or stores non-GET requests (POST, PUT, DELETE, PATCH)
 */

const CACHE_VERSION = 'baxthi-pwa-v2.7.4';
const STATIC_CACHE_NAME = `baxthi-static-${CACHE_VERSION}`;
const RUNTIME_CACHE_NAME = `baxthi-runtime-${CACHE_VERSION}`;

// Pre-cached core application shell assets
const PRECACHE_URLS = [
  '/',
  '/index.html',
  '/offline.html',
  '/manifest.webmanifest',
  '/manifest.json',
  '/favicon.svg',
  '/pwa-192x192.png',
  '/pwa-512x512.png',
  '/pwa-maskable-192x192.png',
  '/pwa-maskable-512x512.png',
  '/apple-touch-icon.png'
];

// Patterns that MUST ALWAYS BYPASS the Service Worker and go directly to Network
const NEVER_CACHE_PATTERNS = [
  /\/api\//i,
  /\/uploads\//i,
  /\/clerk\./i,
  /clerk\.com/i,
  /\/admin\//i,
  /\/researches/i,
  /\/auth\//i,
  /chrome-extension/i
];

/**
 * Helper to test if a request matches private or dynamic patterns
 */
function isNeverCacheRequest(request) {
  // Only GET requests are candidates for caching
  if (request.method !== 'GET') {
    return true;
  }

  const url = request.url;

  // Never cache API or sensitive routes
  for (const pattern of NEVER_CACHE_PATTERNS) {
    if (pattern.test(url)) {
      return true;
    }
  }

  // Never cache requests that carry an Authorization header
  if (request.headers && request.headers.has('authorization')) {
    return true;
  }

  return false;
}

// ============================================================================
// 1. Install Event — Pre-cache static shell
// ============================================================================
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(STATIC_CACHE_NAME).then((cache) => {
      return cache.addAll(PRECACHE_URLS).catch((err) => {
        console.warn('[PWA-SW] Failed to pre-cache some assets during install:', err);
      });
    }).then(() => {
      // Promptly become waiting worker
      return self.skipWaiting();
    })
  );
});

// ============================================================================
// 2. Activate Event — Clean up stale old caches & take control
// ============================================================================
self.addEventListener('activate', (event) => {
  const currentCaches = [STATIC_CACHE_NAME, RUNTIME_CACHE_NAME];
  event.waitUntil(
    caches.keys().then((cacheNames) => {
      return Promise.all(
        cacheNames.map((name) => {
          if (!currentCaches.includes(name)) {
            console.log('[PWA-SW] Deleting legacy cache:', name);
            return caches.delete(name);
          }
        })
      );
    }).then(() => {
      // Immediately take control of all open clients
      return self.clients.claim();
    })
  );
});

// ============================================================================
// 3. Fetch Event — Strict multi-tiered caching strategy
// ============================================================================
self.addEventListener('fetch', (event) => {
  const request = event.request;
  const url = new URL(request.url);

  // RULE A: Strictly bypass non-GET or private API requests
  if (isNeverCacheRequest(request)) {
    return;
  }

  // RULE B: HTML Navigation Requests (Network-First with SPA / Offline fallback)
  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request)
        .then((networkResponse) => {
          // If network succeeds and is valid, update index.html cache
          if (networkResponse && networkResponse.status === 200) {
            const responseClone = networkResponse.clone();
            caches.open(STATIC_CACHE_NAME).then((cache) => {
              cache.put('/index.html', responseClone);
            });
          }
          return networkResponse;
        })
        .catch(async () => {
          // Offline fallback: try serving cached /index.html (SPA client routing)
          const cachedIndex = await caches.match('/index.html');
          if (cachedIndex) {
            return cachedIndex;
          }
          // If index.html is missing, serve dedicated offline.html
          const cachedOffline = await caches.match('/offline.html');
          if (cachedOffline) {
            return cachedOffline;
          }
          return new Response('Offline — No connection', {
            status: 503,
            statusText: 'Service Unavailable',
            headers: { 'Content-Type': 'text/plain; charset=utf-8' }
          });
        })
    );
    return;
  }

  // RULE C: Static Assets (Vite hashed bundles, Google Fonts, SVGs, public images)
  const isViteAsset = url.pathname.startsWith('/assets/');
  const isGoogleFont = url.hostname.includes('fonts.googleapis.com') || url.hostname.includes('fonts.gstatic.com');
  const isStaticImage = /\.(svg|png|jpg|jpeg|webp|ico|woff2|woff|ttf)$/i.test(url.pathname);

  if (isViteAsset || isGoogleFont || isStaticImage) {
    event.respondWith(
      caches.match(request).then((cachedResponse) => {
        if (cachedResponse) {
          // Stale-While-Revalidate: fetch in background to refresh cache
          fetch(request)
            .then((networkResponse) => {
              if (networkResponse && networkResponse.status === 200) {
                caches.open(RUNTIME_CACHE_NAME).then((cache) => {
                  cache.put(request, networkResponse);
                });
              }
            })
            .catch(() => {
              // Ignore background fetch error when offline
            });
          return cachedResponse;
        }

        // Cache miss: fetch from network and cache
        return fetch(request).then((networkResponse) => {
          if (!networkResponse || networkResponse.status !== 200 || networkResponse.type !== 'basic' && networkResponse.type !== 'cors') {
            return networkResponse;
          }
          const responseToCache = networkResponse.clone();
          caches.open(RUNTIME_CACHE_NAME).then((cache) => {
            cache.put(request, responseToCache);
          });
          return networkResponse;
        });
      })
    );
    return;
  }

  // DEFAULT: Network-first for any other safe GET request
  event.respondWith(
    fetch(request).catch(() => caches.match(request))
  );
});

// ============================================================================
// 4. Message Event — Support manual SKIP_WAITING and Cache Clearing
// ============================================================================
self.addEventListener('message', (event) => {
  if (!event.data) return;

  if (event.data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }

  if (event.data.type === 'CLEAR_CACHE') {
    event.waitUntil(
      caches.keys().then((keys) => {
        return Promise.all(keys.map((k) => caches.delete(k)));
      })
    );
  }
});
