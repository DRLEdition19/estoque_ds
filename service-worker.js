const CACHE_NAME = 'estoque-ds-v3';
const APP_ROOT = self.registration.scope;
const STATIC_ASSETS = [
  APP_ROOT,
  new URL('index.html', APP_ROOT).href,
  new URL('manifest.json', APP_ROOT).href,
  new URL('Logo%20DS%20com%20elipse.png', APP_ROOT).href
];

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(cache => cache.addAll(STATIC_ASSETS))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(
        keys.filter(key => key.startsWith('estoque-ds-') && key !== CACHE_NAME)
          .map(key => caches.delete(key))
      ))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', event => {
  const { request } = event;
  const requestUrl = new URL(request.url);

  // Deixa serviços externos (incluindo o app carregado no iframe) seguirem direto pela rede.
  if (request.method !== 'GET' || requestUrl.origin !== self.location.origin) return;

  event.respondWith(
    fetch(request)
      .then(response => {
        if (response.ok && response.type === 'basic') {
          const responseToCache = response.clone();
          caches.open(CACHE_NAME).then(cache => cache.put(request, responseToCache));
        }
        return response;
      })
      .catch(async () => {
        const cached = await caches.match(request);
        if (cached) return cached;

        if (request.mode === 'navigate') {
          const appShell = await caches.match(new URL('index.html', APP_ROOT).href);
          if (appShell) return appShell;
        }

        return Response.error();
      })
  );
});
