const V='dm-shell-7cf430c00dc5',PACK='dm-packs-v1',FILES=["./","assets/bricolage-grotesque-latin-ext-wght-normal-BzvOKk0a.woff2","assets/bricolage-grotesque-latin-wght-normal-CSj8YlpE.woff2","assets/figtree-latin-ext-wght-normal-DCwSJGxG.woff2","assets/figtree-latin-wght-normal-D_ZTVpCC.woff2","assets/index-C7X0mFtf.css","assets/index-DAwooVqz.js","audio/index.json","icons/apple-touch-icon.png","icons/icon-192.png","icons/icon-512.png","icons/icon-maskable.png","icons/icon.svg","index.html","manifest.webmanifest"];
self.addEventListener('install',e=>e.waitUntil(caches.open(V).then(c=>c.addAll(FILES.map(f=>new Request(f,{cache:'reload'}))))));
self.addEventListener('message',e=>{if(e.data==='skip')self.skipWaiting()});
self.addEventListener('activate',e=>e.waitUntil((async()=>{for(const k of await caches.keys())if(k.startsWith('dm-shell-')&&k!==V)await caches.delete(k);const p=await caches.open(PACK);for(const r of await p.keys()){try{const n=await fetch(r.url,{cache:'reload'});if(n.ok)await p.put(r.url,n)}catch{}}await self.clients.claim()})()));
self.addEventListener('fetch',e=>{const u=new URL(e.request.url);if(e.request.method!=='GET'||u.origin!==location.origin)return;
 if(u.pathname.includes('/audio/')&&u.pathname.endsWith('.bin'))return;
 if(u.pathname.includes('/content/')){e.respondWith(caches.open(PACK).then(c=>c.match(e.request)).then(r=>r&&e.request.cache!=='reload'?r:fetch(e.request)));return}
 if(e.request.mode==='navigate'){e.respondWith(caches.open(V).then(c=>c.match('./')).then(r=>r||fetch(e.request)));return}
 e.respondWith(caches.open(V).then(c=>c.match(e.request,{ignoreSearch:true})).then(r=>r||fetch(e.request)))});
self.addEventListener('notificationclick',e=>{e.notification.close();e.waitUntil(self.clients.matchAll({type:'window'}).then(c=>c[0]?c[0].focus():self.clients.openWindow('./#/achievements')))});
