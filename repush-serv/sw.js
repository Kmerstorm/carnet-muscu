/* REPUSH · toute l'interface est gardée sur l'appareil. Chaque version est installée en entier avant de remplacer la précédente. */
const VERSION='079a4e0bba87',SHELL='repush-shell-'+VERSION,MEDIA='repush-media-1',FILES=["./app.html", "./as/10e019e05bd3.webp", "./as/12a914841899.webp", "./as/1e4a9e041436.webp", "./as/207ec5e15f55.woff2", "./as/303fed072f05.webp", "./as/3853b3bfa5bd.webp", "./as/3a2ae42f6758.webp", "./as/3a663bf515e8.webp", "./as/3e3f38a1f01c.webp", "./as/414bab85da8d.webp", "./as/49c4458f1d5a.webp", "./as/5197a7aeb224.woff2", "./as/5bc2c9e130a5.ttf", "./as/60b89e428912.webp", "./as/6137ca0d0a14.webp", "./as/67289ed06818.webp", "./as/68f645c6b6ff.woff2", "./as/6b66c741bf8b.woff2", "./as/6cc19f6facb2.webp", "./as/71d0b04112c3.webp", "./as/7d8e843e9834.webp", "./as/979b700a97d2.webp", "./as/a8d4481052e1.webp", "./as/bf2bf0ea6101.woff2", "./as/bfc806e86ed2.webp", "./as/c59efc1005b8.webp", "./as/c86ca8d04371.webp", "./as/dbee2c4c5765.ttf", "./as/dc7c41baf413.webp", "./as/de33d19b4776.webp", "./as/e0d61f6dc511.woff2", "./as/f5c49f8252e0.webp", "./as/f978567fe8b7.webp", "./as/fdc87e8d04a8.webp", "./auth.js", "./icon-192.png", "./icon-512.png", "./index.html", "./legal/cgu.html", "./legal/cgv.html", "./legal/confidentialite.html", "./legal/licences.html", "./legal/mentions.html", "./legal/suppression.html", "./manifest.webmanifest", "./native84.js", "./offres.html"]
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
