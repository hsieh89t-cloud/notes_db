const CACHE = 'notes-cache-v1';
const ASSETS = ['/', '/index.html', '/app.js', '/manifest.json', '/sw.js'];

self.addEventListener('install', e=>{
  e.waitUntil(caches.open(CACHE).then(c=>c.addAll(ASSETS)));
  self.skipWaiting();
});
self.addEventListener('activate', e=>{ e.waitUntil(self.clients.claim()); });
self.addEventListener('fetch', e=>{
  const url = new URL(e.request.url);
  if(url.origin===location.origin){
    e.respondWith(caches.match(e.request).then(r=> r || fetch(e.request)));
  }else{
    e.respondWith(fetch(e.request).catch(()=> caches.match('/index.html')));
  }
});
