const V='cali-v5';
const SHELL=['./','index.html','core.js','coach.js','manifest.json','icon.svg','talk.html','talk.js','coach3d.glb','talkinghead.mjs','dynamicbones.mjs','retargeter.mjs','playback-worklet.js','lipsync-ar.mjs'];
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
