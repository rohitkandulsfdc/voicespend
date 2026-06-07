/* VoiceSpend service worker — caches the app shell only.
   The backend (Apps Script) is always fetched live from the network. */
const CACHE = 'voicespend-v1';
const SHELL = ['./','./index.html','./manifest.json','./icon-192.png','./icon-512.png','./icon-180.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', e => {
  const url = e.request.url;
  // Never cache backend calls (Apps Script / OpenAI etc.) — always go to network.
  if (url.indexOf('script.google.com') >= 0 || url.indexOf('googleusercontent.com') >= 0 || e.request.method !== 'GET') {
    return; // default network handling
  }
  // App shell: cache-first, fall back to network.
  e.respondWith(
    caches.match(e.request).then(hit => hit || fetch(e.request).then(res => {
      const copy = res.clone();
      caches.open(CACHE).then(c => c.put(e.request, copy)).catch(()=>{});
      return res;
    }).catch(() => caches.match('./index.html')))
  );
});
