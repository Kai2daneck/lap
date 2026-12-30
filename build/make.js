import fs from 'fs';let h=fs.readFileSync('../src/index.html','utf8');
const add=`<link rel="manifest" href="manifest.webmanifest"><link rel="apple-touch-icon" href="icon-180.png"><link rel="icon" href="icon-192.png"><meta name="apple-mobile-web-app-capable" content="yes"><meta name="apple-mobile-web-app-title" content="Lap"><meta name="apple-mobile-web-app-status-bar-style" content="black-translucent"><meta name="theme-color" content="#1746c8">`,ai=`<script>${fs.readFileSync('../docs/ai.js','utf8').replace(/<\/script/gi,'<\\/script')}</script>`;
// ai.js goes inside the page so the two can never be different versions. docs/ai.js stays for pages opened before this change.
h=h.replace('</head>',()=>add+ai+'</head>').replace(/<title>.*?<\/title>/,'<title>Lap</title>');fs.writeFileSync('../docs/index.html',h);
fs.writeFileSync('../docs/manifest.webmanifest',JSON.stringify({name:'Lap',short_name:'Lap',start_url:'./',scope:'./',display:'standalone',background_color:'#1746c8',theme_color:'#1746c8',icons:[192,512].map(s=>({src:`icon-${s}.png`,sizes:`${s}x${s}`,type:'image/png'}))}));
fs.writeFileSync('../docs/.nojekyll','');
fs.writeFileSync('../docs/sw.js',`const C='lap-3',F=['./','manifest.webmanifest','icon-192.png','icon-180.png'];
self.addEventListener('install',e=>{self.skipWaiting();e.waitUntil(caches.open(C).then(c=>c.addAll(F)))});
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith('lap-')&&x!==C).map(x=>caches.delete(x)))).then(()=>self.clients.claim())));
// newest copy first; the saved copy if the site errors, is unreachable, or takes over 3 seconds
self.addEventListener('fetch',e=>{const u=new URL(e.request.url),own=u.origin===location.origin;if(e.request.method!=='GET'||!(own||/fonts\\.(googleapis|gstatic)\\.com$/.test(u.hostname)))return;
const net=fetch(e.request,own?{cache:'no-cache'}:{}).then(async r=>{if(r.ok){const k=r.clone();await caches.open(C).then(c=>c.put(e.request,k)).catch(()=>{})}return r});
e.waitUntil(net.catch(()=>{}));
e.respondWith(caches.match(e.request,{ignoreSearch:true}).then(old=>old?Promise.race([net.then(r=>r.ok?r:old).catch(()=>old),new Promise(ok=>setTimeout(()=>ok(old),3000))]):net))});`);
