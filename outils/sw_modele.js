/* REPUSH · toute l'interface est gardée sur l'appareil. Chaque version est installée en entier avant de remplacer la précédente. */
const VERSION='__VERSION__',SHELL='repush-shell-'+VERSION,MEDIA='repush-media-1',FILES=__FILES__
/* Empreinte de chaque image : une photo remplacée est retéléchargée seule, les autres restent sur l'appareil. */
const PHOTOS=__PHOTOS__,stamp=path=>{const m=path.match(/\/media\/([^/]+)\/([^/]+)\.webp$/);return m&&PHOTOS[m[1]]?.[decodeURIComponent(m[2])]}
self.addEventListener('install',e=>e.waitUntil(caches.open(SHELL).then(c=>c.addAll(FILES.map(f=>new Request(f,{cache:'reload'})))).then(()=>self.skipWaiting())))
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(l=>Promise.all(l.filter(k=>k.startsWith('repush-')&&k!==SHELL&&k!==MEDIA).map(k=>caches.delete(k)))).then(()=>self.clients.claim())))
self.addEventListener('fetch',e=>{
 const r=e.request,u=new URL(r.url);if(r.method!=='GET'||u.origin!==location.origin)return
 const scope=self.registration.scope
 const media=async()=>{
  const c=await caches.open(MEDIA),plain=u.origin+u.pathname,v=stamp(u.pathname),key=v?plain+'?v='+v:plain
  const hit=await c.match(key);if(hit)return hit
  try{
   const x=await fetch(plain,{cache:v?'reload':'default'})
   if(x.ok){const copy=x.clone();e.waitUntil(c.put(key,copy).then(()=>c.keys(plain,{ignoreSearch:true})).then(l=>Promise.all(l.filter(k=>k.url!==key).map(k=>c.delete(k)))).catch(()=>{}))}
   return x
  }catch(err){const old=await c.match(plain,{ignoreSearch:true});if(old)return old;throw err} /* hors ligne : l'ancienne photo plutôt que rien */
 }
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
