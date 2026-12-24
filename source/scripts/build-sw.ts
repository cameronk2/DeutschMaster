import fs from 'node:fs';import path from 'node:path';import { createHash } from 'node:crypto';
const w=(d:string):string[]=>fs.readdirSync(d,{withFileTypes:true}).flatMap(e=>e.isDirectory()?w(path.join(d,e.name)):[path.join(d,e.name)]);
const f=w('dist').map(x=>path.relative('dist',x).replace(/\\/g,'/')).filter(x=>x!=='sw.js'&&!x.startsWith('content/')&&!/^audio\/.*\.bin$/.test(x)&&!/vietnamese|\.map$|_headers/.test(x));
const v=createHash('sha256').update(w('dist').filter(x=>!x.endsWith('sw.js')).sort().map(x=>x+createHash('md5').update(fs.readFileSync(x)).digest('hex')).join()).digest('hex').slice(0,12);
fs.writeFileSync('dist/sw.js',`const V='dm-shell-${v}',PACK='dm-packs-v1',FILES=${JSON.stringify(['./',...f])};
self.addEventListener('install',e=>e.waitUntil(caches.open(V).then(c=>c.addAll(FILES.map(f=>new Request(f,{cache:'reload'}))))));
self.addEventListener('message',e=>{if(e.data==='skip')self.skipWaiting()});
self.addEventListener('activate',e=>e.waitUntil((async()=>{for(const k of await caches.keys())if(k.startsWith('dm-shell-')&&k!==V)await caches.delete(k);const p=await caches.open(PACK);for(const r of await p.keys()){try{const n=await fetch(r.url,{cache:'reload'});if(n.ok)await p.put(r.url,n)}catch{}}await self.clients.claim()})()));
self.addEventListener('fetch',e=>{const u=new URL(e.request.url);if(e.request.method!=='GET'||u.origin!==location.origin)return;
 if(u.pathname.includes('/audio/')&&u.pathname.endsWith('.bin'))return;
 if(u.pathname.includes('/content/')){e.respondWith(caches.open(PACK).then(c=>c.match(e.request)).then(r=>r&&e.request.cache!=='reload'?r:fetch(e.request)));return}
 if(e.request.mode==='navigate'){e.respondWith(caches.open(V).then(c=>c.match('./')).then(r=>r||fetch(e.request)));return}
 e.respondWith(caches.open(V).then(c=>c.match(e.request,{ignoreSearch:true})).then(r=>r||fetch(e.request)))});
self.addEventListener('notificationclick',e=>{e.notification.close();e.waitUntil(self.clients.matchAll({type:'window'}).then(c=>c[0]?c[0].focus():self.clients.openWindow('./#/achievements')))});
`);console.log('service worker',v,f.length,'files');
