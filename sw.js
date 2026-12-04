const V='cali-v10';
const SHELL=['./','index.html','core.js','coach.js','manifest.json','icon.svg','talk.html','talk.js','coach3d.glb','talkinghead.mjs','dynamicbones.mjs','retargeter.mjs','playback-worklet.js','lipsync-ar.mjs'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(V).then(c=>c.addAll(SHELL)).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==V).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{
 const u=new URL(e.request.url);
 if(e.request.method!=='GET')return;
 const cdn=/jsdelivr|storage\.googleapis/.test(u.host);
 if(u.origin!==location.origin&&!cdn)return;
 const put=r=>{if(r&&r.ok&&(r.type==='basic'||r.type==='cors')){const cl=r.clone();caches.open(V).then(c=>c.put(e.request,cl))}return r};
 // network-first for pages and code so new versions reach the phone on the next load
 if(e.request.mode==='navigate'||/\.(html|js|mjs)$/.test(u.pathname)&&!cdn){
  e.respondWith(fetch(e.request).then(put).catch(()=>caches.match(e.request)));
  return;
 }
 e.respondWith(caches.match(e.request).then(m=>{
  const net=fetch(e.request).then(put).catch(()=>m);
  return cdn?(m||net):(m?(net,m):net);
 }));
});
