const PREFIX='repush-'+new URL(self.registration.scope).pathname+'-';
const VERSION=PREFIX+'v38.1-20261215';
const HOME='./index.html';
const EXTRA=['./icon-192.png','./icon-512.png','./manifest.webmanifest','./confidentialite.html'];
const full=k=>new URL(k,self.registration.scope).href;
self.addEventListener('install',e=>e.waitUntil((async()=>{
 const c=await caches.open(VERSION);
 const r=await fetch(full(HOME),{cache:'reload'});
 if(!r.ok||r.redirected||!(await r.clone().text()).includes('data-repush="38.1"'))throw Error('Mise à jour REPUSH incomplète');
 await c.put(HOME,r);
 await self.skipWaiting();
})()));
self.addEventListener('activate',e=>e.waitUntil((async()=>{
 await self.clients.claim();
 for(const k of await caches.keys())if(k.startsWith(PREFIX)&&k!==VERSION)await caches.delete(k);
 const c=await caches.open(VERSION);
 await Promise.allSettled(EXTRA.map(k=>c.add(k)));
})()));
self.addEventListener('fetch',e=>{
 const req=e.request;
 if(req.method!=='GET')return;
 const u=new URL(req.url);u.search='';u.hash='';
 const key=(u.href===full('./')||u.href===full(HOME))?HOME:EXTRA.find(k=>u.href===full(k));
 if(!key){
   if(u.href.startsWith(full('./media37/'))&&/\/[ld][tabv][0-9]+\.js$/.test(u.pathname)){
    e.respondWith((async()=>{
     const c=await caches.open(VERSION)
     const hit=await c.match(req)
     if(hit)return hit
     const res=await fetch(req)
     if(res.ok&&!res.redirected&&res.status===200&&/javascript/i.test(res.headers.get('content-type')||''))await c.put(req,res.clone()).catch(()=>{})
     return res
    })())
   }
   return
 }
 e.respondWith((async()=>{
   const c=await caches.open(VERSION);
   const saved=await c.match(key);
   if(saved)return saved;
   const res=await fetch(req);
   if(res.ok&&!res.redirected&&key!==HOME)await c.put(key,res.clone()).catch(()=>{});
   return res
 })())
});
/* Rest-timer notifications: the page tells us when the rest ends; we wait, then notify
   (only if the app isn't on screen — when it is, the page beeps and vibrates itself). */
let restToken = 0;
self.addEventListener('message', e => {
  const d = e.data || {};
  if (d.type === 'rest-cancel') { restToken++; return; }
  if (d.type !== 'rest-start') return;
  const my = ++restToken;
  const ms = Math.max(0, Math.min(d.end - Date.now(), 10 * 60 * 1000));
  e.waitUntil(new Promise(r => setTimeout(r, ms)).then(async () => {
    if (my !== restToken) return;
    const wins = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    if (wins.some(w => w.visibilityState === 'visible' && w.focused)) return;
    await self.registration.showNotification(d.en?'Time for the next set':'⏱️ C’est à toi — série suivante !', {
      body: d.body || (d.en?'Rest complete':'Repos terminé'), tag: 'rest', renotify: true, requireInteraction: true,
      vibrate: [700, 150, 700, 150, 700, 150, 700],
      actions: [{ action: 'done', title: d.en?'Log set':'✓ Série faite' }, { action: 'add30', title: '+30 s' }], icon: 'icon-192.png', badge: 'icon-192.png'
    });
  }));
});
self.addEventListener('notificationclick', e => {
  e.notification.close();
  const act = e.action;
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(ws => {
    if (act && ws.length) { ws.forEach(w => w.postMessage({ type: 'notif-action', action: act })); return act === 'done' ? ws[0].focus().catch(() => {}) : null; }
    return ws.length ? ws[0].focus() : self.clients.openWindow('./');
  }));
});
