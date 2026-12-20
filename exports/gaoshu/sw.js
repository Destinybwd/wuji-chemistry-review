// This worker only serves the calculus directory, including the paper shortcut.
const root=self.registration.scope;
const prefix='gaoshu:'+new URL(root).pathname+':';
const name=prefix+'1170423e5596';
const url=file=>new URL(file,root).href;
const files=['./','./apple-touch-icon.png','./icon-512.png','./manifest.webmanifest'].map(url);
self.addEventListener('install',e=>e.waitUntil((async()=>{
  const cache=await caches.open(name);
  await cache.addAll(files.map(u=>new Request(u,{cache:'reload'})));
  await self.skipWaiting();
})()));
self.addEventListener('activate',e=>e.waitUntil((async()=>{
  await self.clients.claim();
  await Promise.all((await caches.keys()).filter(k=>k.startsWith(prefix)&&k!==name).map(k=>caches.delete(k)));
})()));
self.addEventListener('fetch',e=>{
  if(e.request.method!=='GET')return;
  const target=new URL(e.request.url);
  target.search='';target.hash='';
  const key=[url('index.html'),url('exam.html')].includes(target.href)?files[0]:target.href;
  if(!files.includes(key))return;
  e.respondWith((async()=>{
    const stored=await caches.match(key,{cacheName:name}).catch(()=>null);
    return stored||fetch(e.request);
  })());
});
