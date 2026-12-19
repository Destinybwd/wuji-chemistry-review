// The study page is self-contained. Keep the last working copy for offline use.
// Limit both the service worker and the cache to this course's directory.
const root=self.registration.scope;
const key='chem-review:'+new URL(root).pathname;
const files=['./','./apple-touch-icon.png','./icon-512.png','./manifest.webmanifest'];
const allowed=new Set(files.map(file=>new URL(file,root).pathname));
self.addEventListener('install',event=>{
  event.waitUntil((async()=>{
    const cache=await caches.open(key);
    // On first use the browser may already have the full page in its HTTP cache.
    const mode=self.registration.active?'no-cache':'default';
    await cache.addAll(files.map(file=>new Request(new URL(file,root),{cache:mode})));
    await self.skipWaiting();
  })());
});
self.addEventListener('activate',event=>event.waitUntil(self.clients.claim()));
self.addEventListener('fetch',event=>{
  const r=event.request,url=new URL(r.url);
  if(r.method!=='GET'||url.origin!==self.location.origin)return;
  if(url.pathname===new URL('index.html',root).pathname)url.pathname=new URL(root).pathname;
  if(!allowed.has(url.pathname))return;
  url.search='';
  // Allow study to resume immediately even on a slow or unstable connection.
  const saved=caches.match(url.href,{cacheName:key}).catch(()=>null);
  const fresh=fetch(r).catch(()=>null);
  event.waitUntil(fresh.then(async response=>{
    if(response?.status!==200||response.redirected)return;
    const copy=response.clone();
    const cache=await caches.open(key);
    await cache.put(url.href,copy);
  }).catch(()=>{}));
  event.respondWith(saved.then(async cached=>cached||await fresh||Response.error()));
});
