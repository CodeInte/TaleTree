const prefix = `taletree-${self.registration.scope}-`;
const version = prefix+'1';
const files = ['./','index.html','app.js','art.js','stories.js','style.css','manifest.webmanifest','192.png','512.png'];
self.addEventListener('install', event => {
  event.waitUntil(caches.open(version).then(cache=>cache.addAll(files)));
});
self.addEventListener('activate', event => {
  event.waitUntil(caches.keys().then(names=>Promise.all(
    names.filter(name=>name.startsWith(prefix) && name!==version).map(name=>caches.delete(name))
  )).then(()=>self.clients.claim()));
});
self.addEventListener('fetch', event => {
  if (event.request.method !== 'GET') return;
  event.respondWith(caches.open(version).then(cache=>cache.match(event.request,{ignoreSearch:true}))
    .then(response=>response || fetch(event.request)));
});
