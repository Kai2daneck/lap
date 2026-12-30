const C='lap-3',F=['./','manifest.webmanifest','icon-192.png','icon-180.png'];
self.addEventListener('install',e=>{self.skipWaiting();e.waitUntil(caches.open(C).then(c=>c.addAll(F)))});
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith('lap-')&&x!==C).map(x=>caches.delete(x)))).then(()=>self.clients.claim())));
// newest copy first; the saved copy if the site errors, is unreachable, or takes over 3 seconds
self.addEventListener('fetch',e=>{const u=new URL(e.request.url),own=u.origin===location.origin;if(e.request.method!=='GET'||!(own||/fonts\.(googleapis|gstatic)\.com$/.test(u.hostname)))return;
const net=fetch(e.request,own?{cache:'no-cache'}:{}).then(async r=>{if(r.ok){const k=r.clone();await caches.open(C).then(c=>c.put(e.request,k)).catch(()=>{})}return r});
e.waitUntil(net.catch(()=>{}));
e.respondWith(caches.match(e.request,{ignoreSearch:true}).then(old=>old?Promise.race([net.then(r=>r.ok?r:old).catch(()=>old),new Promise(ok=>setTimeout(()=>ok(old),3000))]):net))});