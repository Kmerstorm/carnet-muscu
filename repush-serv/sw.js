self.addEventListener('install',e=>e.waitUntil(self.skipWaiting()))
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()))
self.addEventListener('fetch',e=>{
 /* fichiers nommés par leur empreinte : jamais modifiés, donc gardés sur l'appareil */
 if(e.request.method==='GET'&&e.request.url.startsWith(self.registration.scope+'as/')){e.respondWith(caches.open('repush-as').then(async c=>{const k=await c.match(e.request.url);if(k)return k;const r=await fetch(e.request);if(r.ok)c.put(e.request.url,r.clone()).catch(()=>{});return r}));return}
 if(e.request.method==='GET'&&e.request.url.startsWith(self.registration.scope))e.respondWith(fetch(e.request,{cache:'no-cache'}).catch(error=>{
 if(e.request.mode!=='navigate')throw error;
 return new Response('<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><body style="background:#08090c;color:white;text-align:center;padding:35vh 15px;font:16px system-ui"><h1>REPUSH</h1><p>Connexion indisponible</p><button style="padding:14px 28px;border-radius:20px" onclick="location.reload()">Réessayer</button>',{headers:{'Content-Type':'text/html;charset=UTF-8','Cache-Control':'no-store'}})
}))
})

self.addEventListener('push',e=>e.waitUntil(self.registration.showNotification('REPUSH SERV',{body:e.data?.json()?.title||'Mise à jour',icon:'./icon-192.png'})))
self.addEventListener('notificationclick',e=>{e.notification.close();e.waitUntil(clients.openWindow(self.registration.scope))})