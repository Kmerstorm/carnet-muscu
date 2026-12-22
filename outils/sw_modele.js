/* REPUSH · toute l'interface est gardée sur l'appareil. Chaque version est installée en entier avant de remplacer la précédente. */
const VERSION='__VERSION__',SHELL='repush-shell-'+VERSION,MEDIA='repush-media-1',FILES=__FILES__
self.addEventListener('install',e=>e.waitUntil(caches.open(SHELL).then(c=>c.addAll(FILES.map(f=>new Request(f,{cache:'reload'})))).then(()=>self.skipWaiting())))
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(l=>Promise.all(l.filter(k=>k.startsWith('repush-')&&k!==SHELL&&k!==MEDIA).map(k=>caches.delete(k)))).then(()=>self.clients.claim())))
self.addEventListener('fetch',e=>{
 const r=e.request,u=new URL(r.url);if(r.method!=='GET'||u.origin!==location.origin)return
 const scope=self.registration.scope
 const media=async()=>{const c=await caches.open(MEDIA),k=await c.match(u.origin+u.pathname);if(k)return k;const x=await fetch(r);if(x.ok)c.put(u.origin+u.pathname,x.clone()).catch(()=>{});return x}
 if(r.url.startsWith(scope+'media/'))return e.respondWith(media())
 if(r.url.startsWith(scope)){
  if(/\.apk$/.test(u.pathname))return
  const path=u.origin+u.pathname
  e.respondWith(caches.open(SHELL).then(async c=>{
   const hit=await c.match(path===scope?scope+'index.html':path);if(hit)return hit
   try{return await fetch(r)}catch(x){if(r.mode==='navigate')return (await c.match(scope+'index.html'))||Response.error();throw x}}))
  return}
 if(u.pathname.includes('/media37/'))e.respondWith(media())
})
self.addEventListener('push',e=>{let d={};try{d=e.data.json()}catch{}e.waitUntil(self.registration.showNotification('REPUSH',{body:d.title||'Mise à jour',icon:'./icon-192.png',badge:'./icon-192.png',tag:'repush-'+(d.op||'info')}))})
self.addEventListener('notificationclick',e=>{e.notification.close();e.waitUntil(clients.matchAll({type:'window',includeUncontrolled:true}).then(l=>{const w=l.find(x=>x.url.startsWith(self.registration.scope));return w?w.focus():clients.openWindow(self.registration.scope)}))})
