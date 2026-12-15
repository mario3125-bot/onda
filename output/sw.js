const name='onda-shell-4', assets=['Onda.html','onda.webmanifest','180.png','192.png','512.png'].map(f=>new URL(f,self.location.href).href)
self.addEventListener('install',e=>e.waitUntil((async()=>{
 const c=await caches.open(name)
 await Promise.all(assets.map(async url=>{
 const r=await fetch(url,{cache:'reload'})
 if(!r.ok||r.redirected)throw Error('Recurso no disponible')
 await c.put(url,r)
 }))
 await self.skipWaiting()
})()))
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()))
self.addEventListener('fetch',e=>{
 if(e.request.method!=='GET'||!assets.includes(e.request.url))return
 e.respondWith((async()=>{
 const cache=await caches.open(name)
 try{
 const r=await fetch(e.request,{signal:AbortSignal.timeout(6000)})
 if(r.ok&&!r.redirected)return r
 return await cache.match(e.request.url)||r
 }catch{return await cache.match(e.request.url)||Response.error()}
 })())
})
