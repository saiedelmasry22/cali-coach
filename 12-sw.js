const V='cali-v2';
const SHELL=['./','1-index.html','2-core.js','3-coach.js','5-manifest.json','6-icon.svg'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(V).then(c=>c.addAll(SHELL)).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==V).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{
 const u=new URL(e.request.url);
 if(e.request.method!=='GET')return;
 const cdn=/jsdelivr|storage\.googleapis/.test(u.host);
 if(u.origin===location.origin||cdn){
  e.respondWith(caches.match(e.request).then(m=>{
   const net=fetch(e.request).then(r=>{if(r&&r.ok&&(r.type==='basic'||r.type==='cors')){const cl=r.clone();caches.open(V).then(c=>c.put(e.request,cl))}return r}).catch(()=>m);
   return cdn?(m||net):(m?(net,m):net);
  }));
 }
});
