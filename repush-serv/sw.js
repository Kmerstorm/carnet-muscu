self.addEventListener('install',e=>e.waitUntil(self.skipWaiting()))
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()))
self.addEventListener('fetch',e=>{
 if(e.request.method==='GET'&&e.request.url.startsWith(self.registration.scope))e.respondWith(fetch(e.request,{cache:'no-cache'}))
})

self.addEventListener('push',e=>e.waitUntil(self.registration.showNotification('REPUSH SERV',{body:e.data?.json()?.title||'Mise à jour',icon:'./icon-192.png'})))
self.addEventListener('notificationclick',e=>{e.notification.close();e.waitUntil(clients.openWindow(self.registration.scope))})