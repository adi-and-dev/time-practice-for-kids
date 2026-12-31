'use strict';
// A project Pages origin can host several apps. Each scope owns only its cache.
const SCOPE = new URL(self.registration.scope);
const PREFIX = 'time-club::' + encodeURIComponent(SCOPE.href) + '::';
const CACHE = PREFIX + '1.0.1';
const files = ['index.html','app.js','engine.js','profile.js','avatar-boy.svg','avatar-girl.svg','style.css','manifest.webmanifest','icon-192.png','icon-512.png'];
const assets = new Set(files.map(file => new URL(file, SCOPE).href));
const index = new URL('index.html', SCOPE).href;
self.addEventListener('install', event => {
  event.waitUntil(caches.open(CACHE).then(cache =>
    cache.addAll([...assets].map(url => new Request(url, {cache:'reload',credentials:'same-origin'})))
  ));
  // A running quiz keeps its current worker until safe activation.
});
self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    for (const name of await caches.keys()) {
      if (name.startsWith(PREFIX) && name !== CACHE) await caches.delete(name);
    }
    await self.clients.claim();
  })());
});
self.addEventListener('fetch', event => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== SCOPE.origin || !url.pathname.startsWith(SCOPE.pathname)) return;
  const isAppNavigation = req.mode === 'navigate' &&
    (url.pathname === SCOPE.pathname || url.pathname === new URL(index).pathname);
  if (!isAppNavigation && !assets.has(url.href)) return;
  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    return (await cache.match(isAppNavigation ? index : req)) || fetch(req);
  })());
});

// Only an idle app requests activation. Other open app windows defer it.
self.addEventListener('message',event=>{
 if(event.data?.type!=='ACTIVATE_WHEN_IDLE'||!event.source?.id)return;
 event.waitUntil((async()=>{
   const clients=await self.clients.matchAll({type:'window',includeUncontrolled:true});
   const own=clients.filter(c=>{const u=new URL(c.url);return u.origin===SCOPE.origin&&u.pathname.startsWith(SCOPE.pathname);});
   if(own.length===1&&own[0].id===event.source.id)await self.skipWaiting();
 })());
});
