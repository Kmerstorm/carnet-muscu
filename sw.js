const PREFIX='repush-'+new URL(self.registration.scope).pathname+'-';
const VERSION=PREFIX+'v48-20261217-1';
const HOME='./index.html';
const EXTRA=['./icon-192.png','./icon-512.png','./manifest.webmanifest','./confidentialite.html'];
const full=k=>new URL(k,self.registration.scope).href;
self.addEventListener('install',e=>e.waitUntil((async()=>{
 const c=await caches.open(VERSION);
 const r=await fetch(full(HOME),{cache:'reload'});
 if(!r.ok||r.redirected||!(await r.clone().text()).includes('data-repush="48"'))throw Error('Mise à jour REPUSH incomplète');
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
   if(u.href.startsWith(full('./media37/'))&&/\/[ld][tabpi][0-9]+\.js$/.test(u.pathname)){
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
// Match controls to the tab and timer that created them.
let current43
async function clear43(tag){
 for(const n of await self.registration.getNotifications({tag}))n.close()
}
self.addEventListener('message',e=>{
 const d=e.data||{},client=e.source?.id
 if(!client)return
 const running='rest-running-'+client,done='rest-'+client
 if(d.type==='rest-hide'){e.waitUntil(clear43(running));return}
 if(d.type==='rest-cancel'){
  if(current43?.client===client)current43=null
  e.waitUntil(Promise.all([clear43(running),clear43(done)]));return
 }
 const data={client,token:d.token},icons={icon:'icon-192.png',badge:'icon-192.png'}
 if(d.type==='rest-visible'&&d.end>Date.now()){
  e.waitUntil(self.registration.showNotification(d.en?'Rest until '+d.at:'Repos jusqu’à '+d.at,{
   ...icons,body:d.en?'Tap to return to REPUSH':'Toucher pour revenir à REPUSH',tag:running,silent:true,requireInteraction:true,data,
   actions:[{action:'skip',title:d.en?'Skip rest':'Passer le repos'},{action:'extend',title:'+30 s'}]
  }));return
 }
 if(d.type!=='rest-start')return
 current43=data
 e.waitUntil((async()=>{
  await Promise.all([clear43(done),clear43(running)])
  await new Promise(r=>setTimeout(r,Math.max(0,d.end-Date.now())))
  if(current43!==data)return
  await clear43(running)
  const w=await self.clients.get(client)
  if(current43!==data||w?.visibilityState==='visible'&&w.focused)return
  await self.registration.showNotification(d.en?'Time for the next set':'⏱️ C’est à toi — série suivante !',{
   ...icons,data,body:d.body||(d.en?'Rest complete':'Repos terminé'),tag:done,renotify:true,requireInteraction:true,vibrate:[700,150,700],
   actions:[{action:'done',title:d.en?'Log set':'✓ Série faite'},{action:'add30',title:'+30 s'}]
  })
 })())
})
self.addEventListener('notificationclick',e=>{
 const d=e.notification.data||{},act=e.action;e.notification.close()
 e.waitUntil((async()=>{
  const w=d.client&&await self.clients.get(d.client)
  if(!w)return self.clients.openWindow('./')
  if(act)w.postMessage({type:'notif-action',action:act,token:d.token})
  if(!act||act==='done'||act==='skip')await w.focus().catch(()=>{})
 })())
})


