/* Service worker de Atlas IA (demo). Escrito a mano, sin dependencias.
 *
 * Qué cachea: SOLO el shell estático de la app: HTML de las páginas, CSS, JS, fuentes e iconos que sirve el propio origen.
 * Qué NUNCA cachea: datos clínicos. En la demo los datos viven en localStorage (que el SW no toca) y no hay API; aun así
 * se ignoran peticiones que no sean GET, de otro origen, con `_rsc` o rutas `/api/`.
 *
 * Seguro para republicar (los teléfonos no se quedan con versiones viejas):
 * - La versión sale del build id: se registra como `sw.js?v=<BUILD_ID>` (ver `pwa-register.tsx` y `scripts/stamp-build.mjs`).
 *   Cada build cambia la URL del SW, el navegador instala el nuevo y el nombre de la caché cambia.
 * - HTML (navegación): red primero (sin usar la caché HTTP); la copia guardada solo se usa sin conexión.
 * - `/_next/static/` (nombres con hash) e iconos: caché primero.
 * - `skipWaiting` + `clients.claim` + borrado de cachés antiguas en `activate`.
 * El alcance es el de `registration.scope` (respeta basePath).
 */
const VERSION = new URL(self.location.href).searchParams.get('v') || 'dev';
const SCOPE = self.registration.scope; // p. ej. https://host/demo/
// La caché lleva el alcance: dos copias en el mismo dominio (p. ej. /propuestas/atlas-biome/ y la beta) no se borran
// la caché la una a la otra al activarse.
const SCOPE_TAG = new URL(SCOPE).pathname.replace(/[^a-z0-9]+/gi, '-').replace(/^-|-$/g, '') || 'root';
const CACHE_PREFIX = `atlas-biome-shell-${SCOPE_TAG}-`;
const CACHE = `${CACHE_PREFIX}${VERSION}`;

const PRECACHE = ['', 'bienvenida/', 'icons/icon-192.png', 'icons/icon.svg'].map((p) => new URL(p, SCOPE).href);

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE).then((c) => Promise.allSettled(PRECACHE.map((u) => c.add(u)))).then(() => self.skipWaiting()),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith(CACHE_PREFIX) && k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

function isStaticAsset(url) {
  const p = url.pathname;
  const rel = p.startsWith(new URL(SCOPE).pathname) ? p.slice(new URL(SCOPE).pathname.length) : p.slice(1);
  return rel.startsWith('_next/static/') || rel.startsWith('icons/');
}

function isCacheableRequest(req, url) {
  if (req.method !== 'GET') return false;
  if (url.origin !== self.location.origin) return false;
  if (url.pathname.includes('/api/')) return false;
  if (url.searchParams.has('_rsc')) return false;
  return true;
}

self.addEventListener('fetch', (event) => {
  const req = event.request;
  const url = new URL(req.url);
  if (!isCacheableRequest(req, url)) return;

  // Páginas (HTML): red primero; si no hay red, la copia guardada o la portada. La clave es solo la ruta
  // (sin query ni hash: nada de lo que viaje en la URL se guarda).
  if (req.mode === 'navigate') {
    const key = url.origin + url.pathname;
    event.respondWith(
      fetch(new Request(req, { cache: 'no-cache' }))
        .then((res) => {
          if (res.ok && res.headers.get('content-type')?.includes('text/html')) {
            const copy = res.clone();
            caches.open(CACHE).then((c) => c.put(key, copy));
          }
          return res;
        })
        .catch(() => caches.match(key).then((hit) => hit || caches.match(new URL('', SCOPE).href))),
    );
    return;
  }

  // CSS, JS, fuentes e iconos con hash: caché primero.
  if (isStaticAsset(url)) {
    event.respondWith(
      caches.match(req).then(
        (hit) =>
          hit ||
          fetch(req).then((res) => {
            if (res.ok) {
              const copy = res.clone();
              caches.open(CACHE).then((c) => c.put(req, copy));
            }
            return res;
          }),
      ),
    );
  }
});
