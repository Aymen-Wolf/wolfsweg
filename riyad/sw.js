const SHELL='riyad-shell-v1', BOOKS='riyad-books';
const CORE=['./','index.html','app.css','app.js','search.worker.js','data/prayer.js','data/quran.json','data/adhkar.json','books/index.json','manifest.json','icons/icon-192.png','icons/icon-512.png'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(SHELL).then(c=>c.addAll(CORE)).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k.startsWith('riyad-shell')&&k!==SHELL).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{
  const u=new URL(e.request.url); if(e.request.method!=='GET'||u.origin!==location.origin) return;
  if(/\/books\/[^/]+\.json$/.test(u.pathname)&&!u.pathname.endsWith('index.json')){
    e.respondWith(caches.open(BOOKS).then(async c=>{const key='books/'+u.pathname.split('/').pop();const hit=await c.match(key);if(hit&&e.request.cache!=='reload')return hit;const r=await fetch(e.request);if(r.ok)c.put(key,r.clone());return r}));return;
  }
  e.respondWith(fetch(e.request).then(r=>{if(r.ok){const cl=r.clone();caches.open(SHELL).then(c=>c.put(e.request,cl))}return r}).catch(()=>caches.match(e.request,{ignoreSearch:true}).then(r=>r||caches.match('index.html'))));
});
