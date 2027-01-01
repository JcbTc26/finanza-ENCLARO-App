/*
 * P08 service worker. It stores the application's own files at install time and
 * nothing else, ever: there is no cache write while the app is being used, so
 * answers, names and reports have no way into storage.
 *
 * A new version waits until every window is closed: it never interrupts an
 * assessment. Online, pages come from the network first, so they are current.
 */
const VERSION = '__VERSION__';
const PRECACHE = ['__PRECACHE__'];
const CACHE = `enclaro-${VERSION}`;

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE)
      .then((cache) =>
        cache.addAll(
          PRECACHE.map((url) => new Request(url, { cache: 'reload' })),
        ),
      ),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((names) =>
        Promise.all(
          names
            .filter((n) => n.startsWith('enclaro-') && n !== CACHE)
            .map((n) => caches.delete(n)),
        ),
      )
      .then(() => self.clients.claim()),
  );
});

const stored = (path) =>
  caches.open(CACHE).then((cache) => cache.match(path, { ignoreVary: true }));

/** The network, unless it fails or takes too long and there is a stored copy. */
async function current(request, path) {
  const network = fetch(request);
  const late = new Promise((resolve) => setTimeout(resolve, 5000));
  try {
    const first = await Promise.race([network, late]);
    if (first) return first;
    return (await stored(path)) ?? network;
  } catch (error) {
    const copy = await stored(path);
    if (copy) return copy;
    throw error;
  }
}

self.addEventListener('fetch', (event) => {
  const { request } = event;
  const url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== self.location.origin) return;

  const page = request.mode === 'navigate';
  // The host serves pages with a final slash; links may omit it.
  const path =
    page && !url.pathname.includes('.')
      ? url.pathname.replace(/\/?$/, '/')
      : url.pathname;

  if (!PRECACHE.includes(path)) {
    // An unknown page without connection gets the "not found" page.
    if (page) {
      event.respondWith(
        fetch(request).catch(
          async () => (await stored('/404.html')) ?? Response.error(),
        ),
      );
    }
    return;
  }
  // Built files carry a hash in their name: the stored copy cannot be stale.
  event.respondWith(
    path.startsWith('/_astro/')
      ? stored(path).then((copy) => copy ?? fetch(request))
      : current(request, path),
  );
});
